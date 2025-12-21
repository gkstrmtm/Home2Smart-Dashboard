import { NextResponse } from 'next/server';
import { getSupabase, getSupabaseDb1 } from '@/lib/supabase';
import OpenAI from 'openai';

// Initialize OpenAI only if API key exists
const openai = process.env.OPENAI_API_KEY 
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

// Helper to handle CORS
function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders() });
}

export async function GET(request: Request) {
  // STEP 1: Always return 200 - route proof
  const buildMarker = process.env.VERCEL_GIT_COMMIT_SHA || 
                      process.env.VERCEL_GIT_COMMIT_REF || 
                      `build-${new Date().toISOString()}`;
  
  console.log('[TRACK_ROUTE_HIT] GET /api/track', { build: buildMarker });
  
  return NextResponse.json({
    ok: true,
    route: 'api/track',
    build: buildMarker
  }, { 
    status: 200,
    headers: corsHeaders()
  });
}

// Legacy handler (kept for backward compatibility)
export async function GET_LEGACY(request: Request) {
  const { searchParams } = new URL(request.url);
  const fn = searchParams.get('fn');

  if (!fn) {
    return GET(request);
  }

  try {
    let result;

    switch (fn) {
      case 'stats':
        // Get overall stats (sessions, events, etc.)
        const { data: events } = await getSupabase()
          .from('Meta_Pixel_Events')
          .select('Event_ID, Event_Time, Session_ID, User_ID');
        
        const uniqueSessions = new Set(events?.map(e => e.Session_ID).filter(Boolean) || []).size;
        const uniqueUsers = new Set(events?.map(e => e.User_ID).filter(Boolean) || []).size;
        const totalEvents = events?.length || 0;
        
        result = {
          unique_sessions: uniqueSessions,
          unique_users: uniqueUsers,
          total_events: totalEvents
        };
        break;

      case 'revenue':
        // Get revenue stats
        const { data: transactions } = await getSupabase()
          .from('Revenue_Transactions')
          .select('Amount, Transaction_Date');
        
        const totalRevenue = transactions?.reduce((sum, t) => sum + (parseFloat(t.Amount) || 0), 0) || 0;
        const transactionCount = transactions?.length || 0;
        const avgTransaction = transactionCount > 0 ? totalRevenue / transactionCount : 0;
        
        // Last 30 days revenue
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const recentTransactions = transactions?.filter(t => 
          new Date(t.Transaction_Date) >= thirtyDaysAgo
        ) || [];
        const revenueLast30Days = recentTransactions.reduce((sum, t) => sum + (parseFloat(t.Amount) || 0), 0);
        
        result = {
          total_revenue: totalRevenue,
          transaction_count: transactionCount,
          avg_transaction: avgTransaction,
          revenue_last_30_days: revenueLast30Days
        };
        break;

      case 'cohorts':
        // Get cohort data
        const { data: cohorts } = await getSupabase()
          .from('User_Cohorts')
          .select('*')
          .order('Cohort_Date', { ascending: false })
          .limit(100);
        
        result = cohorts || [];
        break;

      case 'meta_pixel_events':
        // Get Meta Pixel events summary
        const { data: pixelEvents } = await getSupabase()
          .from('Meta_Pixel_Events')
          .select('*')
          .order('Event_Time', { ascending: false })
          .limit(1000);
        
        const eventTypes: Record<string, any> = {};
        let totalValue = 0;
        const uniqueSessionsSet = new Set<string>();
        const uniqueUsersSet = new Set<string>();
        
        pixelEvents?.forEach(event => {
          // Count by event type
          if (!eventTypes[event.Event_Type]) {
            eventTypes[event.Event_Type] = { count: 0, value: 0 };
          }
          eventTypes[event.Event_Type].count++;
          if (event.Value) {
            eventTypes[event.Event_Type].value += parseFloat(event.Value) || 0;
            totalValue += parseFloat(event.Value) || 0;
          }
          
          if (event.Session_ID) uniqueSessionsSet.add(event.Session_ID);
          if (event.User_ID) uniqueUsersSet.add(event.User_ID);
        });
        
        result = {
          summary: {
            total_events: pixelEvents?.length || 0,
            unique_sessions: uniqueSessionsSet.size,
            unique_users: uniqueUsersSet.size,
            total_value: totalValue,
            by_event_type: eventTypes
          },
          events: pixelEvents || []
        };
        break;

      case 'funnel':
        // Get funnel data
        const { data: funnelStages } = await getSupabase()
          .from('Funnel_Stages')
          .select('*');
        
        const stageDistribution: Record<string, number> = {
          visitor: 0,
          browser: 0,
          engaged: 0,
          lead: 0,
          customer: 0
        };
        
        const uniqueUsersByStage: Record<string, Set<string>> = {
          visitor: new Set(),
          browser: new Set(),
          engaged: new Set(),
          lead: new Set(),
          customer: new Set()
        };
        
        funnelStages?.forEach(stage => {
          const stageName = stage.Stage_Name?.toLowerCase();
          if (stageName && stageDistribution.hasOwnProperty(stageName)) {
            stageDistribution[stageName]++;
            if (stage.User_ID) {
              uniqueUsersByStage[stageName].add(stage.User_ID);
            }
          }
        });
        
        const visitorCount = uniqueUsersByStage.visitor.size || stageDistribution.visitor;
        const browserCount = uniqueUsersByStage.browser.size || stageDistribution.browser;
        const engagedCount = uniqueUsersByStage.engaged.size || stageDistribution.engaged;
        const leadCount = uniqueUsersByStage.lead.size || stageDistribution.lead;
        const customerCount = uniqueUsersByStage.customer.size || stageDistribution.customer;
        
        result = {
          stage_distribution: {
            visitor: visitorCount,
            browser: browserCount,
            engaged: engagedCount,
            lead: leadCount,
            customer: customerCount
          },
          totals: {
            leads: leadCount,
            customers: customerCount
          },
          conversion_rates: {
            visitor_to_browser: visitorCount > 0 ? `${((browserCount / visitorCount) * 100).toFixed(1)}%` : '0%',
            browser_to_engaged: browserCount > 0 ? `${((engagedCount / browserCount) * 100).toFixed(1)}%` : '0%',
            engaged_to_lead: engagedCount > 0 ? `${((leadCount / engagedCount) * 100).toFixed(1)}%` : '0%',
            lead_to_customer: leadCount > 0 ? `${((customerCount / leadCount) * 100).toFixed(1)}%` : '0%'
          }
        };
        break;

      case 'users':
        // Get user data
        const limit = parseInt(searchParams.get('limit') || '10');
        const { data: userCohorts } = await getSupabase()
          .from('User_Cohorts')
          .select('*')
          .order('Cohort_Date', { ascending: false })
          .limit(limit);
        
        result = userCohorts || [];
        break;

      case 'ai_report':
        // Generate AI report from tracking data
        if (!openai) {
          result = { status: 'error', message: 'OpenAI not configured' };
          break;
        }
        
        // Get all relevant data
        const [statsData, revenueData, funnelData, pixelData] = await Promise.all([
          getSupabase().from('Meta_Pixel_Events').select('*').limit(100),
          getSupabase().from('Revenue_Transactions').select('*').order('Transaction_Date', { ascending: false }).limit(50),
          getSupabase().from('Funnel_Stages').select('*'),
          getSupabase().from('Meta_Pixel_Events').select('*').order('Event_Time', { ascending: false }).limit(200)
        ]);
        
        const reportPrompt = `Analyze this marketing funnel data and provide insights:

Stats: ${JSON.stringify({
          total_events: statsData.data?.length || 0,
          unique_sessions: new Set(statsData.data?.map(e => e.Session_ID).filter(Boolean) || []).size
        })}

Revenue: ${JSON.stringify({
          total: revenueData.data?.reduce((sum, t) => sum + (parseFloat(t.Amount) || 0), 0) || 0,
          transactions: revenueData.data?.length || 0
        })}

Funnel: ${JSON.stringify({
          stages: funnelData.data?.length || 0
        })}

Provide a comprehensive marketing analysis with actionable insights. Format as HTML.`;
        
        const completion = await openai.chat.completions.create({
          messages: [
            { role: "system", content: "You are a marketing analytics expert. Provide detailed, actionable insights in HTML format." },
            { role: "user", content: reportPrompt }
          ],
          model: "gpt-4o",
        });
        
        result = {
          status: 'success',
          report: completion.choices[0].message.content || 'No report generated',
          timestamp: new Date().toISOString()
        };
        break;

      case 'tracking_health':
        // Get tracking system health
        const { data: healthChecks } = await getSupabase()
          .from('Tracking_Health')
          .select('*')
          .order('Check_Date', { ascending: false })
          .limit(1);
        
        const { data: recentEvents } = await getSupabase()
          .from('Meta_Pixel_Events')
          .select('Event_Time')
          .order('Event_Time', { ascending: false })
          .limit(1);
        
        const lastEventTime = recentEvents?.[0]?.Event_Time;
        const hoursSinceLastEvent = lastEventTime 
          ? (Date.now() - new Date(lastEventTime).getTime()) / (1000 * 60 * 60)
          : null;
        
        const healthStatus = hoursSinceLastEvent === null 
          ? 'no_data'
          : hoursSinceLastEvent < 1 
          ? 'healthy'
          : hoursSinceLastEvent < 24 
          ? 'degraded'
          : 'down';
        
        result = {
          status: healthStatus,
          last_event_time: lastEventTime,
          hours_since_last_event: hoursSinceLastEvent,
          meta_pixel_status: healthStatus,
          latest_check: healthChecks?.[0] || null
        };
        break;

      default:
        result = { error: 'Unknown function' };
    }

    return NextResponse.json(result, { headers: corsHeaders() });

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: corsHeaders() });
  }
}

export async function POST(request: Request) {
  const body = await request.json();
  const { searchParams } = new URL(request.url);
  const fn = searchParams.get('fn');

  try {
    // Handle POST requests for tracking (e.g., receiving tracking events)
    if (fn === 'track_event' || !fn) {
      // Try to use Database 1 first (h2s_tracking_events table)
      const db1Client = getSupabaseDb1();
      
      // Extract visitor_id (frontend sends this, not user_id)
      const visitorId = body.visitor_id || body.user_id || body.Visitor_ID || body.User_ID;
      const sessionId = body.session_id || body.Session_ID;
      const eventType = body.event_type || body.Event_Type || body.event_name || 'page_view';
      const occurredAt = body.occurred_at || body.event_time || body.Event_Time || new Date().toISOString();
      
      // Build metadata object if provided
      let metadata = null;
      if (body.metadata) {
        metadata = typeof body.metadata === 'string' ? body.metadata : JSON.stringify(body.metadata);
      }
      
      if (db1Client) {
        // Write to Database 1's h2s_tracking_events table
        const eventId = crypto.randomUUID();
        
        // Prepare event data matching h2s_tracking_events schema
        const eventData: any = {
          event_id: eventId,
          event_type: eventType.toLowerCase(), // Normalize to lowercase
          event_name: eventType, // Keep original for compatibility
          visitor_id: visitorId,
          session_id: sessionId,
          occurred_at: occurredAt,
          page_url: body.page_url || body.Page_URL || null,
          page_path: body.page_path || (body.page_url ? new URL(body.page_url).pathname : null) || null,
          referrer: body.referrer || null,
          user_agent: body.user_agent || body.User_Agent || null,
          utm_source: body.utm_source || body.UTM_Source || null,
          utm_medium: body.utm_medium || body.UTM_Medium || null,
          utm_campaign: body.utm_campaign || body.UTM_Campaign || null,
          utm_term: body.utm_term || body.UTM_Term || null,
          utm_content: body.utm_content || body.UTM_Content || null,
          element_id: body.element_id || body.Element_ID || null,
          element_text: body.element_text || body.Element_Text || null,
          metadata: metadata,
          revenue_amount: body.revenue_amount || body.revenue || body.Value || null,
          order_id: body.order_id || body.Order_ID || null,
          customer_email: body.customer_email || body.Customer_Email || null,
          customer_phone: body.customer_phone || body.Customer_Phone || null
        };
        
        // CRITICAL: Create/upsert visitor record FIRST (foreign key constraint requires it)
        if (visitorId) {
          try {
            await db1Client
              .from('h2s_tracking_visitors')
              .upsert({
                visitor_id: visitorId,
                first_seen_at: occurredAt,
                last_seen_at: occurredAt,
                first_utm_source: body.utm_source || body.UTM_Source || null,
                first_utm_campaign: body.utm_campaign || body.UTM_Campaign || null,
                last_utm_source: body.utm_source || body.UTM_Source || null,
                last_utm_campaign: body.utm_campaign || body.UTM_Campaign || null,
                last_referrer: body.referrer || null,
                device_type: body.device_type || body.Device_Type || null
              }, {
                onConflict: 'visitor_id',
                ignoreDuplicates: false
              });
          } catch (visitorError) {
            // Log but don't fail - we'll try to insert event anyway
            console.warn('Visitor upsert error (non-fatal):', visitorError);
          }
        }
        
        // Remove null values to avoid database errors
        Object.keys(eventData).forEach(key => {
          if (eventData[key] === null || eventData[key] === undefined) {
            delete eventData[key];
          }
        });
        
        const { data: newEvent, error } = await db1Client
          .from('h2s_tracking_events')
          .insert(eventData)
          .select()
          .single();

        if (error) {
          console.error('Database 1 insert error:', error);
          return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: corsHeaders() });
        }

        return NextResponse.json({ ok: true, event_id: eventId }, { headers: corsHeaders() });
      } else {
        // Fallback to Database 2 (Meta_Pixel_Events) for backward compatibility
        const eventId = crypto.randomUUID();
        const { data: newEvent, error } = await getSupabase()
          .from('Meta_Pixel_Events')
          .insert({
            Event_ID: eventId,
            Event_Type: eventType,
            Event_Time: occurredAt,
            User_ID: visitorId, // Map visitor_id to User_ID for backward compat
            Session_ID: sessionId,
            Page_URL: body.page_url || body.Page_URL || null,
            Page_Title: body.page_title || body.Page_Title || null,
            Content_Name: body.content_name || body.Content_Name || null,
            Content_Category: body.content_category || body.Content_Category || null,
            Value: body.value || body.Value || null,
            Currency: body.currency || body.Currency || 'USD',
            UTM_Source: body.utm_source || body.UTM_Source || null,
            UTM_Medium: body.utm_medium || body.UTM_Medium || null,
            UTM_Campaign: body.utm_campaign || body.UTM_Campaign || null,
            UTM_Term: body.utm_term || body.UTM_Term || null,
            UTM_Content: body.utm_content || body.UTM_Content || null,
            Device_Type: body.device_type || body.Device_Type || null,
            Browser: body.browser || body.Browser || null,
            IP_Address: body.ip_address || body.IP_Address || null,
            Raw_Data: metadata || (body.raw_data ? JSON.stringify(body.raw_data) : null)
          })
          .select()
          .single();

        if (error) {
          return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: corsHeaders() });
        }

        return NextResponse.json({ ok: true, event_id: eventId }, { headers: corsHeaders() });
      }
    }

    // Handle other POST functions
    return NextResponse.json({ ok: false, error: 'Unknown function' }, { status: 400, headers: corsHeaders() });

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: corsHeaders() });
  }
}








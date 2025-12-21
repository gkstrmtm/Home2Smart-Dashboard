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
  // PHASE 3: HARD ROUTE PROOF - Always returns 200 with build marker
  const requestId = crypto.randomUUID();
  const buildMarker = process.env.VERCEL_GIT_COMMIT_SHA || 
                      process.env.VERCEL_GIT_COMMIT_REF || 
                      `build-${Date.now()}`;
  
  // Log route hit (this will appear in Vercel logs)
  console.log('[TRACK_ROUTE_HIT]', {
    method: 'GET',
    request_id: requestId,
    route: '/api/track',
    build: buildMarker,
    timestamp: new Date().toISOString(),
    url: request.url
  });
  
  // ALWAYS return 200 with route proof (no conditional logic)
  return NextResponse.json({
    ok: true,
    route: 'api/track',
    build: buildMarker,
    request_id: requestId,
    ts: new Date().toISOString(),
    deployed: true
  }, { 
    status: 200,
    headers: {
      ...corsHeaders(),
      'X-Route-Proof': 'api/track',
      'X-Build': buildMarker
    }
  });

  try {
    let result;

    switch (fn) {
      case 'stats':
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

      default:
        result = { error: 'Unknown function' };
    }

    return NextResponse.json(result, { headers: corsHeaders() });

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json({ ok: false, error: error.message }, { status: 500, headers: corsHeaders() });
  }
}

// Helper: Normalize email/phone for identity linking
function normalizeIdentity(type: 'email' | 'phone', value: string | null | undefined): string | null {
  if (!value) return null;
  if (type === 'email') {
    return value.toLowerCase().trim();
  } else if (type === 'phone') {
    // Remove all non-digit characters
    return value.replace(/\D/g, '');
  }
  return null;
}

// Helper: Generate or validate UUID
function ensureUUID(value: string | null | undefined): string | null {
  if (!value) return null;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(value)) {
    return value;
  }
  return null;
}

export async function POST(request: Request) {
  // PART 3: Deterministic backend contract
  const requestId = crypto.randomUUID();
  const startTime = Date.now();
  
  // PART 5: Observability - log request start
  console.log('[TRACK_POST_START]', {
    request_id: requestId,
    method: 'POST',
    route: '/api/track',
    timestamp: new Date().toISOString()
  });

  let body: any;
  try {
    body = await request.json();
  } catch (error: any) {
    console.error('[TRACK_POST_ERROR]', {
      request_id: requestId,
      error: 'Invalid JSON',
      message: error.message
    });
    return NextResponse.json({
      ok: false,
      code: 'INVALID_JSON',
      request_id: requestId,
      message: 'Invalid JSON payload',
      details: { error: error.message }
    }, { status: 400, headers: corsHeaders() });
  }

  // PART 5: Log payload keys
  console.log('[TRACK_POST_PAYLOAD]', {
    request_id: requestId,
    payload_keys: Object.keys(body),
    has_visitor_id: !!body.visitor_id,
    has_customer_email: !!body.customer_email,
    has_customer_phone: !!body.customer_phone
  });

  try {
    // Get database client
    const db1Client = getSupabaseDb1();
    const mainClient = getSupabase();
    const client = db1Client || mainClient;

    if (!client) {
      console.error('[TRACK_POST_ERROR]', {
        request_id: requestId,
        error: 'NO_DATABASE_CLIENT',
        message: 'No database client available'
      });
      return NextResponse.json({
        ok: false,
        code: 'SUPABASE_ERROR',
        request_id: requestId,
        message: 'Database connection not available',
        details: {}
      }, { status: 500, headers: corsHeaders() });
    }

    // STEP 1: Ensure visitor_id exists (generate if not provided or invalid)
    let visitorId = ensureUUID(body.visitor_id || body.user_id || body.Visitor_ID || body.User_ID);
    
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      console.log('[TRACK_POST_VISITOR_GENERATED]', {
        request_id: requestId,
        visitor_id: visitorId,
        reason: 'No valid visitor_id provided'
      });
    } else {
      console.log('[TRACK_POST_VISITOR_VALID]', {
        request_id: requestId,
        visitor_id: visitorId.substring(0, 20) + '...'
      });
    }

    // Extract event data
    const eventName = body.event_name || body.event_type || body.Event_Type || 'page_view';
    const eventTs = body.occurred_at || body.event_time || body.Event_Time || new Date().toISOString();
    const sessionId = body.session_id || body.Session_ID || null;
    
    // Extract customer identity (for linking)
    const customerEmail = normalizeIdentity('email', body.customer_email || body.Customer_Email);
    const customerPhone = normalizeIdentity('phone', body.customer_phone || body.Customer_Phone);

    // STEP 2: Upsert visitor row (last_seen_at)
    const visitorData: any = {
      visitor_id: visitorId,
      last_seen_at: eventTs,
      user_agent: body.user_agent || body.User_Agent || null,
      last_utm_source: body.utm_source || body.UTM_Source || null,
      last_utm_medium: body.utm_medium || body.UTM_Medium || null,
      last_utm_campaign: body.utm_campaign || body.UTM_Campaign || null,
      last_utm_term: body.utm_term || body.UTM_Term || null,
      last_utm_content: body.utm_content || body.UTM_Content || null,
      last_referrer: body.referrer || null,
      device_type: body.device_type || body.Device_Type || null
    };

    // Set first_seen_at only if this is a new visitor
    const { data: existingVisitor } = await client
      .from('h2s_tracking_visitors')
      .select('visitor_id, first_seen_at')
      .eq('visitor_id', visitorId)
      .maybeSingle();

    if (!existingVisitor) {
      visitorData.first_seen_at = eventTs;
      visitorData.first_utm_source = body.utm_source || body.UTM_Source || null;
      visitorData.first_utm_medium = body.utm_medium || body.UTM_Medium || null;
      visitorData.first_utm_campaign = body.utm_campaign || body.UTM_Campaign || null;
      visitorData.first_utm_term = body.utm_term || body.UTM_Term || null;
      visitorData.first_utm_content = body.utm_content || body.UTM_Content || null;
      visitorData.first_referrer = body.referrer || null;
    }

    const { error: visitorError } = await client
      .from('h2s_tracking_visitors')
      .upsert(visitorData, {
        onConflict: 'visitor_id'
      });

    if (visitorError) {
      console.error('[TRACK_POST_VISITOR_ERROR]', {
        request_id: requestId,
        visitor_id: visitorId.substring(0, 20) + '...',
        error_code: visitorError.code,
        error_message: visitorError.message,
        error_details: visitorError.details,
        error_hint: visitorError.hint
      });
      return NextResponse.json({
        ok: false,
        code: 'SUPABASE_ERROR',
        request_id: requestId,
        message: 'Failed to upsert visitor',
        details: {
          code: visitorError.code,
          message: visitorError.message,
          details: visitorError.details,
          hint: visitorError.hint
        }
      }, { status: 500, headers: corsHeaders() });
    }

    console.log('[TRACK_POST_VISITOR_SUCCESS]', {
      request_id: requestId,
      visitor_id: visitorId.substring(0, 20) + '...',
      is_new: !existingVisitor
    });

    // STEP 3: Insert event row (INSERT ONLY, no upsert)
    const eventId = crypto.randomUUID();
    const eventData: any = {
      id: eventId,
      event_id: eventId,
      visitor_id: visitorId,
      event_name: eventName,
      event_ts: eventTs,
      session_id: sessionId,
      page_url: body.page_url || body.Page_URL || null,
      page_path: body.page_path || (body.page_url ? new URL(body.page_url).pathname : null) || null,
      referrer: body.referrer || null,
      user_agent: body.user_agent || body.User_Agent || null,
      utm_source: body.utm_source || body.UTM_Source || null,
      utm_medium: body.utm_medium || body.UTM_Medium || null,
      utm_campaign: body.utm_campaign || body.UTM_Campaign || null,
      utm_term: body.utm_term || body.UTM_Term || null,
      utm_content: body.utm_content || body.UTM_Content || null,
      revenue_amount: body.revenue_amount || body.revenue || body.Value || null,
      order_id: ensureUUID(body.order_id || body.Order_ID) || null
    };

    // Build properties JSONB from metadata
    const properties: any = {};
    if (body.metadata) {
      Object.assign(properties, typeof body.metadata === 'string' ? JSON.parse(body.metadata) : body.metadata);
    }
    if (body.element_id) properties.element_id = body.element_id;
    if (body.element_text) properties.element_text = body.element_text;
    if (Object.keys(properties).length > 0) {
      eventData.properties = properties;
    }

    const { data: insertedEvent, error: eventError } = await client
      .from('h2s_tracking_events')
      .insert(eventData)
      .select('id')
      .single();

    if (eventError) {
      console.error('[TRACK_POST_EVENT_ERROR]', {
        request_id: requestId,
        visitor_id: visitorId.substring(0, 20) + '...',
        error_code: eventError.code,
        error_message: eventError.message,
        error_details: eventError.details,
        error_hint: eventError.hint
      });
      return NextResponse.json({
        ok: false,
        code: 'SUPABASE_ERROR',
        request_id: requestId,
        message: 'Failed to insert event',
        details: {
          code: eventError.code,
          message: eventError.message,
          details: eventError.details,
          hint: eventError.hint
        }
      }, { status: 500, headers: corsHeaders() });
    }

    console.log('[TRACK_POST_EVENT_SUCCESS]', {
      request_id: requestId,
      event_id: eventId,
      visitor_id: visitorId.substring(0, 20) + '...'
    });

    // STEP 4: Attempt identity linking (non-blocking)
    let customerId: string | null = null;
    const warnings: string[] = [];

    if (customerEmail || customerPhone) {
      try {
        // Check if identity exists
        const identityQueries = [];
        if (customerEmail) {
          identityQueries.push(
            client.from('h2s_customer_identities')
              .select('customer_id')
              .eq('identity_type', 'email')
              .eq('identity_value_normalized', customerEmail)
              .maybeSingle()
          );
        }
        if (customerPhone) {
          identityQueries.push(
            client.from('h2s_customer_identities')
              .select('customer_id')
              .eq('identity_type', 'phone')
              .eq('identity_value_normalized', customerPhone)
              .maybeSingle()
          );
        }

        const identityResults = await Promise.all(identityQueries);
        const foundIdentity = identityResults.find(r => r.data?.customer_id);

        if (foundIdentity?.data?.customer_id) {
          customerId = foundIdentity.data.customer_id;
          
          // Update event with customer_id
          await client
            .from('h2s_tracking_events')
            .update({ customer_id: customerId })
            .eq('id', eventId);

          console.log('[TRACK_POST_IDENTITY_LINKED]', {
            request_id: requestId,
            customer_id: customerId,
            identity_type: customerEmail ? 'email' : 'phone'
          });
        } else {
          warnings.push('Identity linking attempted but no customer_id found');
        }
      } catch (identityError: any) {
        warnings.push(`Identity linking failed: ${identityError.message}`);
        console.warn('[TRACK_POST_IDENTITY_WARNING]', {
          request_id: requestId,
          warning: identityError.message
        });
      }
    }

    // PART 5: Log completion
    const duration = Date.now() - startTime;
    console.log('[TRACK_POST_SUCCESS]', {
      request_id: requestId,
      visitor_id: visitorId.substring(0, 20) + '...',
      event_id: eventId,
      customer_id: customerId,
      duration_ms: duration
    });

    // Build response
    const response: any = {
      ok: true,
      request_id: requestId,
      visitor_id: visitorId,
      customer_id: customerId,
      inserted_event_id: eventId,
      warnings: warnings.length > 0 ? warnings : undefined
    };

    // PART 3: Set cookie fallback (in production)
    const headers: any = { ...corsHeaders() };
    if (process.env.NODE_ENV === 'production') {
      headers['Set-Cookie'] = `visitor_id=${visitorId}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`;
    }

    return NextResponse.json(response, { 
      status: 200, 
      headers 
    });

  } catch (error: any) {
    // PART 5: Comprehensive error handling
    console.error('[TRACK_POST_FATAL_ERROR]', {
      request_id: requestId,
      error_type: error.constructor.name,
      error_message: error.message,
      error_stack: error.stack?.substring(0, 500)
    });

    return NextResponse.json({
      ok: false,
      code: 'INTERNAL_ERROR',
      request_id: requestId,
      message: error.message || 'Internal server error',
      details: {
        type: error.constructor.name,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      }
    }, { status: 500, headers: corsHeaders() });
  }
}

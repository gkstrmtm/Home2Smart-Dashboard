import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const ALLOWED_ORIGINS = new Set([
  'https://home2smart.com',
  'https://www.home2smart.com',
  'http://127.0.0.1:5500',
  'http://127.0.0.1:3000',
  'http://localhost:3000'
]);

function setCors(res, origin) {
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function parseDate(any) {
  if (!any) return null;
  const d = new Date(any);
  return Number.isNaN(d.getTime()) ? null : d;
}

function pickAmount(row) {
  const subtotal = Number(row.subtotal);
  const tax = Number(row.tax);
  const amount =
    Number(row.total) ||
    (Number.isFinite(subtotal) && Number.isFinite(tax) ? subtotal + tax : NaN) ||
    Number(row.total_amount) ||
    Number(row.order_amount) ||
    Number(row.amount);
  return Number.isFinite(amount) ? amount : 0;
}

function parseMetadata(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function fetchEvents(days = 30) {
  const { data, error } = await supabase.from('h2s_tracking_events').select('*');
  if (error) throw new Error(error.message);
  const events = (data || []).map(ev => {
    const metadata = parseMetadata(ev.metadata);
    const destination =
      ev.destination_url ||
      ev.link_url ||
      metadata.destination_url ||
      metadata.url ||
      (typeof ev.content_name === 'string' && ev.content_name.startsWith('http') ? ev.content_name : null);
    return {
      name: String(ev.event_name || ev.event_type || ev.event || ev.name || 'unknown').toLowerCase(),
      ts:
        parseDate(ev.occurred_at) ||
        parseDate(ev.created_at) ||
        parseDate(ev.timestamp) ||
        parseDate(ev.event_time) ||
        parseDate(ev.inserted_at),
      value: Number(ev.value ?? ev.event_value ?? ev.revenue_amount) || 0,
      session: ev.session_id || ev.session,
      user: ev.visitor_id || ev.user_id || ev.external_id,
      destination,
      utm_source: ev.utm_source || metadata.utm_source,
      utm_medium: ev.utm_medium || metadata.utm_medium,
      utm_campaign: ev.utm_campaign || metadata.utm_campaign,
      referrer: ev.referrer || metadata.referrer
    };
  });

  const cutoffMs = Date.now() - days * 24 * 60 * 60 * 1000;
  const recent = events.filter(e => e.ts && e.ts.getTime() >= cutoffMs);
  return { events, recent };
}

async function fetchOrders(days = 30) {
  const { data, error } = await supabase.from('h2s_orders').select('*');
  if (error) throw new Error(error.message);
  const cutoffMs = Date.now() - days * 24 * 60 * 60 * 1000;
  const orders = (data || []).map(row => {
    const ts =
      parseDate(row.created_at) ||
      parseDate(row.order_date) ||
      parseDate(row.placed_at) ||
      parseDate(row.timestamp);
    return {
      ts,
      amount: pickAmount(row),
      status: row.status || row.order_status || 'unknown',
      email: row.customer_email || row.email || null,
      raw: row
    };
  });
  const recent = orders.filter(o => o.ts && o.ts.getTime() >= cutoffMs);
  return { orders, recent };
}

async function fetchSessions(days = 30) {
  const { data, error } = await supabase.from('h2s_tracking_sessions').select('*');
  if (error) throw new Error(error.message);
  const cutoffMs = Date.now() - days * 24 * 60 * 60 * 1000;
  const sessions = (data || []).map(row => ({
    ts:
      parseDate(row.created_at) ||
      parseDate(row.first_seen_at) ||
      parseDate(row.session_start) ||
      parseDate(row.timestamp),
    stage: row.funnel_stage || row.stage || null
  }));
  const recent = sessions.filter(s => s.ts && s.ts.getTime() >= cutoffMs);
  return { sessions, recent };
}

function summarize(events30, orders30, sessions30) {
  const purchases = events30.filter(e => e.name === 'purchase');
  const revenueFromEvents = purchases.reduce((sum, e) => sum + (e.value || 0), 0);

  const revenueFromOrders = orders30.reduce((sum, o) => sum + (o.amount || 0), 0);
  const ordersCount = orders30.length;

  const topEvents = {};
  for (const e of events30) {
    topEvents[e.name] = (topEvents[e.name] || 0) + 1;
  }

  // Forwarding / link clicks
  const linkNames = new Set(['link_click', 'cta_click', 'forward', 'forwarding_click', 'outbound_click']);
  const linkClicks = events30.filter(e => linkNames.has(e.name));
  const topLinks = {};
  const topSources = {};
  for (const e of linkClicks) {
    if (e.destination) {
      topLinks[e.destination] = (topLinks[e.destination] || 0) + 1;
    }
    const src = e.utm_source || e.referrer || 'unknown';
    topSources[src] = (topSources[src] || 0) + 1;
  }

  // Data health signals
  const utmTagged = events30.filter(e => e.utm_source).length;
  const utmCoverage = events30.length > 0 ? Math.round((utmTagged / events30.length) * 100) : 0;
  const devTraffic = events30.filter(e => {
    const ref = (e.referrer || '').toLowerCase();
    return ref.includes('127.0.0.1') || ref.includes('localhost');
  }).length;

  const stages = {};
  for (const s of sessions30) {
    if (!s.stage) continue;
    const key = String(s.stage).toLowerCase();
    stages[key] = (stages[key] || 0) + 1;
  }

  return {
    totals: {
      events_30d: events30.length,
      purchases_30d: purchases.length,
      revenue_events_30d: Number(revenueFromEvents.toFixed(2)),
      orders_30d: ordersCount,
      revenue_orders_30d: Number(revenueFromOrders.toFixed(2)),
      sessions_30d: sessions30.length,
      link_clicks_30d: linkClicks.length
    },
    topEvents,
    stages,
    topLinks,
    topSources,
    health: {
      utm_coverage_pct: utmCoverage,
      dev_traffic_events: devTraffic
    }
  };
}

async function callOpenAI(metrics) {
  const apiKey = process.env.OPENAI_API_KEY || process.env.OPENAI_API_TOKEN;
  if (!apiKey) {
    return {
      report: `<div style="padding:16px;border-radius:8px;background:#f5f7ff;color:#1a1f36;">
        <h3 style="margin:0 0 8px 0;">AI Insights unavailable</h3>
        <p style="margin:0;">Set OPENAI_API_KEY to enable automated insights.</p>
      </div>`
    };
  }

  const body = {
    model: process.env.OPENAI_MODEL || 'gpt-4o',
    messages: [
      {
        role: 'system',
        content: 'You are a concise growth analyst. Provide short, action-focused insights for a marketing/ops dashboard. Avoid fluff. Do not use numbered lists or star bullets; respond in 4-7 short paragraphs with inline bolded lead-ins.'
      },
      {
        role: 'user',
        content: JSON.stringify(metrics)
      }
    ],
    max_tokens: 750,
    temperature: 0.4
  };

  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`OpenAI error ${resp.status}: ${text}`);
  }

  const json = await resp.json();
  const content = json.choices?.[0]?.message?.content || 'No insights returned.';
  return { report: `<div style="padding:16px;border-radius:8px;background:#f5f7ff;color:#1a1f36;white-space:pre-wrap;">${content}</div>` };
}

export default async function handler(req, res) {
  setCors(res, req.headers.origin);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ status: 'error', message: 'Method not allowed' });

  try {
    const [{ events: allEvents }, { recent: orders30 }, { recent: sessions30 }] = await Promise.all([
      fetchEvents(30),
      fetchOrders(30),
      fetchSessions(30)
    ]);

    const metrics = summarize(
      allEvents.filter(e => e.ts && e.ts.getTime() >= Date.now() - 30 * 24 * 60 * 60 * 1000),
      orders30,
      sessions30
    );

    const ai = await callOpenAI(metrics);

    return res.status(200).json({
      status: 'success',
      report: ai.report,
      metrics,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('[ai-insights] error:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
}


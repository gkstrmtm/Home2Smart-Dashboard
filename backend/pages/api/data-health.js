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
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function parseDate(any) {
  if (!any) return null;
  const d = new Date(any);
  return Number.isNaN(d.getTime()) ? null : d;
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
  const cutoffMs = Date.now() - days * 24 * 60 * 60 * 1000;
  const events = (data || []).map(ev => {
    const metadata = parseMetadata(ev.metadata);
    const ts =
      parseDate(ev.occurred_at) ||
      parseDate(ev.created_at) ||
      parseDate(ev.timestamp) ||
      parseDate(ev.event_time) ||
      parseDate(ev.inserted_at);
    return {
      name: String(ev.event_name || ev.event_type || ev.event || ev.name || 'unknown').toLowerCase(),
      ts,
      utm_source: ev.utm_source || metadata.utm_source,
      utm_medium: ev.utm_medium || metadata.utm_medium,
      referrer: ev.referrer || metadata.referrer,
      page_type: ev.page_type || metadata.page_type
    };
  });
  return events.filter(e => e.ts && e.ts.getTime() >= cutoffMs);
}

async function fetchSessions(days = 30) {
  const { data, error } = await supabase.from('h2s_tracking_sessions').select('*');
  if (error) throw new Error(error.message);
  const cutoffMs = Date.now() - days * 24 * 60 * 60 * 1000;
  return (data || []).filter(row => {
    const ts =
      parseDate(row.created_at) ||
      parseDate(row.first_seen_at) ||
      parseDate(row.session_start) ||
      parseDate(row.timestamp);
    return ts && ts.getTime() >= cutoffMs;
  });
}

function summarizeHealth(events, sessions) {
  const totalEvents = events.length;
  const utmTagged = events.filter(e => e.utm_source).length;
  const utmCoverage = totalEvents > 0 ? Math.round((utmTagged / totalEvents) * 100) : 0;
  const devTraffic = events.filter(e => {
    const ref = (e.referrer || '').toLowerCase();
    return ref.includes('127.0.0.1') || ref.includes('localhost');
  }).length;

  // Meta traffic heuristic (Facebook/Instagram)
  const isMeta = (ref = '') => {
    const r = ref.toLowerCase();
    return r.includes('facebook.com') || r.includes('l.facebook.com') || r.includes('m.facebook.com') || r.includes('instagram.com') || r.includes('fb.');
  };
  const metaEvents = events.filter(e => isMeta(e.referrer)).length;
  const metaShare = totalEvents > 0 ? Math.round((metaEvents / totalEvents) * 100) : 0;

  // Guardrails
  const healthNotes = [];
  if (utmCoverage < 50) healthNotes.push('Low UTM coverage (<50% of events tagged).');
  if (devTraffic > 0) healthNotes.push('Dev/localhost traffic detected (excluded from reporting).');
  if (sessions.length === 0) healthNotes.push('No sessions in the last 30d.');

  // Top sources (utm or referrer)
  const sourceBuckets = {};
  for (const e of events) {
    const src = (e.utm_source || e.referrer || 'unknown').toLowerCase();
    sourceBuckets[src] = (sourceBuckets[src] || 0) + 1;
  }
  // Top page types
  const pageBuckets = {};
  for (const e of events) {
    if (!e.page_type) continue;
    const pt = String(e.page_type).toLowerCase();
    pageBuckets[pt] = (pageBuckets[pt] || 0) + 1;
  }

  return {
    totals: {
      events_30d: totalEvents,
      sessions_30d: sessions.length
    },
    utm_coverage_pct: utmCoverage,
    dev_traffic_events: devTraffic,
    meta_events: metaEvents,
    meta_share_pct: metaShare,
    top_sources: sourceBuckets,
    top_page_types: pageBuckets,
    guardrails: healthNotes
  };
}

export default async function handler(req, res) {
  setCors(res, req.headers.origin);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  try {
    const [events, sessions] = await Promise.all([fetchEvents(30), fetchSessions(30)]);
    const health = summarizeHealth(events, sessions);
    return res.status(200).json({ ok: true, health, as_of: new Date().toISOString() });
  } catch (error) {
    console.error('[data-health] error:', error);
    return res.status(200).json({
      ok: true,
      warning: error.message,
      health: {
        totals: { events_30d: 0, sessions_30d: 0 },
        utm_coverage_pct: 0,
        dev_traffic_events: 0,
        guardrails: ['Health check failed; verify Supabase connectivity.']
      },
      as_of: new Date().toISOString()
    });
  }
}


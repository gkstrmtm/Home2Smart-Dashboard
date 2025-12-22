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

function parseTs(ev) {
  const ts =
    ev.occurred_at ||
    ev.created_at ||
    ev.timestamp ||
    ev.event_time ||
    ev.inserted_at;
  if (!ts) return null;
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? null : d;
}

export default async function handler(req, res) {
  setCors(res, req.headers.origin);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const now = Date.now();
  const sinceMs = now - 24 * 60 * 60 * 1000;

  try {
    const { data, error } = await supabase
      .from('h2s_tracking_events')
      .select('*');

    if (error) {
      console.warn('[track-ping] query error:', error.message);
      return res.status(200).json({
        ok: true,
        healthy: false,
        warning: error.message,
        last_event_mins: null,
        total_events_24h: 0,
        total_meta_24h: 0,
        as_of: new Date(now).toISOString()
      });
    }

    const events = data || [];

    let lastTs = null;
    let total24h = 0;

    for (const ev of events) {
      const ts = parseTs(ev);
      if (!ts) continue;
      const ms = ts.getTime();
      if (ms >= sinceMs) total24h += 1;
      if (!lastTs || ms > lastTs) lastTs = ms;
    }

    const last_event_mins = lastTs ? Math.floor((now - lastTs) / 60000) : null;
    const healthy = total24h > 0 && last_event_mins !== null && last_event_mins <= 60;

    return res.status(200).json({
      ok: true,
      healthy,
      last_event_mins,
      total_events_24h: total24h,
      total_meta_24h: total24h,
      as_of: new Date(now).toISOString()
    });
  } catch (err) {
    console.error('[track-ping] unexpected error:', err);
    return res.status(200).json({
      ok: true,
      healthy: false,
      warning: err.message,
      last_event_mins: null,
      total_events_24h: 0,
      total_meta_24h: 0,
      as_of: new Date(now).toISOString()
    });
  }
}

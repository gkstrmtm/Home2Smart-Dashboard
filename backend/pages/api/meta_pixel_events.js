import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const ALLOWED_ORIGINS = new Set([
  'https://home2smart.com',
  'https://www.home2smart.com',
  'http://127.0.0.1:5500'
]);

const EVENT_NAMES = ['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase', 'Lead'];

function setCors(res, origin) {
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function safeNumber(n) {
  return Number.isFinite(n) ? n : 0;
}

export default async function handler(req, res) {
  setCors(res, req.headers.origin);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const days = Number(req.query.days || 30);
  const since = isFinite(days) ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;

  try {
    // Select all columns to avoid missing-column errors across environments
    const { data, error } = await supabase
      .from('h2s_tracking_events')
      .select('*');
    if (error) {
      console.warn('[meta_pixel_events] query error, returning empty fallback:', error.message);
      return res.status(200).json({
        ok: true,
        warning: error.message,
        meta_pixel_events: {
          summary: {
            total_events: 0,
            unique_sessions: 0,
            unique_users: 0,
            total_value: 0,
            by_event_type: {}
          }
        }
      });
    }

    const events = data || [];

    const by_event_type = {};
    const by_page_type = {};
    const by_utm_source = {};
    let total_events = 0;
    const sessionSet = new Set();
    const userSet = new Set();
    let total_value = 0;

    for (const ev of events) {
      const rawName = ev.event_name || ev.event_type || ev.event || ev.name || 'unknown';
      const name = String(rawName || 'unknown').toLowerCase();
      const entry = by_event_type[name] || { count: 0, content_name: ev.content_name || null, avg_per_session: 0 };
      entry.count += 1;
      if (!entry.content_name && ev.content_name) entry.content_name = ev.content_name;
      by_event_type[name] = entry;

      const sid = ev.session_id || ev.session;
      if (sid) sessionSet.add(sid);
      if (ev.visitor_id) userSet.add(ev.visitor_id);

      // page_type aggregation
      const pageType =
        (ev.page_type || ev.page_type_override || ev.page_type_hint || ev.pagecategory || ev.pageCategory || '').toString().toLowerCase() ||
        (ev.metadata && ev.metadata.page_type) ||
        null;
      if (pageType) {
        by_page_type[pageType] = (by_page_type[pageType] || 0) + 1;
      }

      // utm_source aggregation
      const utmSource =
        (ev.utm_source || ev.source || (ev.metadata && ev.metadata.utm_source) || '').toString().toLowerCase().trim() ||
        (ev.referrer || '').toString().toLowerCase().trim() ||
        'direct';
      by_utm_source[utmSource] = (by_utm_source[utmSource] || 0) + 1;

      if (name.toLowerCase() === 'purchase') {
        total_value += safeNumber(ev.value ?? ev.event_value ?? ev.revenue_amount);
      }
      total_events += 1;
    }

    const unique_sessions = sessionSet.size;
    const unique_users = userSet.size;

    // Compute avg_per_session
    Object.keys(by_event_type).forEach(name => {
      const entry = by_event_type[name];
      entry.avg_per_session = unique_sessions > 0 ? safeNumber(entry.count / unique_sessions) : 0;
    });

    return res.status(200).json({
      ok: true,
      meta_pixel_events: {
        summary: {
          total_events,
          unique_sessions,
          unique_users,
          total_value: safeNumber(Number(total_value.toFixed(2))),
          by_event_type,
          by_page_type,
          by_utm_source
        }
      }
    });
  } catch (error) {
    console.error('[meta_pixel_events] error:', error);
    return res.status(200).json({
      ok: true,
      warning: error.message,
      meta_pixel_events: {
        summary: {
          total_events: 0,
          unique_sessions: 0,
          unique_users: 0,
          total_value: 0,
          by_event_type: {}
        }
      }
    });
  }
}


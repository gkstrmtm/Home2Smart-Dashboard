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

function setCors(res, origin) {
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function pct(num, den) {
  if (!den || den === 0) return '0%';
  return `${((num / den) * 100).toFixed(1)}%`;
}

function stagePriority(stage) {
  const order = ['visitor', 'browser', 'engaged', 'lead', 'customer'];
  const idx = order.indexOf(String(stage || '').toLowerCase());
  return idx === -1 ? 0 : idx;
}

export default async function handler(req, res) {
  setCors(res, req.headers.origin);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const days = Number(req.query.days || 30);
  const since = isFinite(days) ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;

  try {
    // Use visitors table only; no stage granularity available
    let vq = supabase
      .from('h2s_tracking_visitors')
      .select('visitor_id, updated_at');
    if (since) vq = vq.gte('updated_at', since.toISOString());
    const { data: vdata, error: verror } = await vq;
    if (verror) {
      console.warn('[funnel] visitors warning:', verror.message);
      return res.status(200).json({
        ok: true,
        warning: verror.message,
        funnel: {
          stage_distribution: { visitor: 0, browser: 0, engaged: 0, lead: 0, customer: 0 },
          totals: { leads: 0, customers: 0 },
          conversion_rates: {
            visitor_to_browser: '0%',
            browser_to_engaged: '0%',
            engaged_to_lead: '0%',
            lead_to_customer: '0%',
            overall_conversion: '0%'
          }
        }
      });
    }

    const sessions = (vdata || []).map(v => ({
      session_id: v.visitor_id,
      visitor_id: v.visitor_id,
      funnel_stage: 'visitor'
    }));
    const userBestStage = new Map();

    for (const s of sessions) {
      const uid = s.visitor_id || s.session_id;
      const stage = String(s.funnel_stage || 'visitor').toLowerCase();
      const current = userBestStage.get(uid);
      if (!current || stagePriority(stage) > stagePriority(current)) {
        userBestStage.set(uid, stage);
      }
    }

    const counts = { visitor: 0, browser: 0, engaged: 0, lead: 0, customer: 0 };
    for (const [, stage] of userBestStage) {
      counts[stage] = (counts[stage] || 0) + 1;
    }

    const visitor = counts.visitor || 0;
    const browser = counts.browser || 0;
    const engaged = counts.engaged || 0;
    const lead = counts.lead || 0;
    const customer = counts.customer || 0;

    const conversion_rates = {
      visitor_to_browser: pct(browser, visitor),
      browser_to_engaged: pct(engaged, browser),
      engaged_to_lead: pct(lead, engaged),
      lead_to_customer: pct(customer, lead),
      overall_conversion: pct(customer, visitor)
    };

    return res.status(200).json({
      ok: true,
      funnel: {
        stage_distribution: counts,
        totals: { leads: lead, customers: customer },
        conversion_rates
      }
    });
  } catch (error) {
    console.error('[funnel] error:', error);
    return res.status(200).json({
      ok: true,
      warning: error.message,
      funnel: {
        stage_distribution: { visitor: 0, browser: 0, engaged: 0, lead: 0, customer: 0 },
        totals: { leads: 0, customers: 0 },
        conversion_rates: {
          visitor_to_browser: '0%',
          browser_to_engaged: '0%',
          engaged_to_lead: '0%',
          lead_to_customer: '0%',
          overall_conversion: '0%'
        }
      }
    });
  }
}


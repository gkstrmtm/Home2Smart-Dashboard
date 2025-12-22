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

function toFixed2(n) {
  return Number.isFinite(n) ? Number(n.toFixed(2)) : 0;
}

export default async function handler(req, res) {
  setCors(res, req.headers.origin);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const days = Number(req.query.days || 30);
  const since = isFinite(days) ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;

  try {
    // Fetch paid orders; select all columns to tolerate schema drift across projects.
    // Client-side filtering handles dates/status to avoid missing-column errors.
    const { data, error } = await supabase
      .from('h2s_orders')
      .select('*');
    if (error) {
      console.warn('[revenue] query error, returning empty fallback:', error.message);
      return res.status(200).json({
        ok: true,
        warning: error.message,
        revenue: {
          total_revenue: 0,
          total_orders: 0,
          average_order_value: 0,
          revenue_by_day: {}
        }
      });
    }

    // Helper to pick first finite amount column
    const pickAmount = (row) => {
      // prefer total, then subtotal+tax if present
      const total = Number(row.total);
      if (Number.isFinite(total)) return total;
      const subtotal = Number(row.subtotal);
      const tax = Number(row.tax);
      if (Number.isFinite(subtotal) && Number.isFinite(tax)) return subtotal + tax;
      const candidates = [
        row.total_amount,
        row.order_amount,
        row.amount,
        row.price,
        row.order_total,
        row.grand_total
      ];
      return candidates.map(Number).find(v => Number.isFinite(v)) || 0;
    };

    const pickStatus = (row) => (row.order_status || row.status || '').toLowerCase();
    const pickDate = (row) => row.order_date || row.created_at;

    const orders = (data || []).filter(o => {
      const status = pickStatus(o);
      const statusOk = status ? ['completed', 'paid', 'success', 'done'].includes(status) : true;
      const dt = pickDate(o);
      const dateOk = since ? (dt ? new Date(dt) >= since : false) : true;
      return statusOk && dateOk;
    });
    let totalRevenue = 0;
    let totalOrders = 0;
    const revenueByDay = {};

    for (const o of orders) {
      const amount = pickAmount(o);
      const d = pickDate(o) ? new Date(pickDate(o)) : null;
      const dayKey = d ? d.toISOString().slice(0, 10) : 'unknown';
      totalRevenue += amount;
      totalOrders += 1;
      revenueByDay[dayKey] = toFixed2((revenueByDay[dayKey] || 0) + amount);
    }

    const averageOrderValue = totalOrders > 0 ? toFixed2(totalRevenue / totalOrders) : 0;

    return res.status(200).json({
      ok: true,
      revenue: {
        total_revenue: toFixed2(totalRevenue),
        total_orders: totalOrders,
        average_order_value: averageOrderValue,
        revenue_by_day: revenueByDay
      }
    });
  } catch (error) {
    console.error('[revenue] error:', error);
    return res.status(200).json({
      ok: true,
      warning: error.message,
      revenue: {
        total_revenue: 0,
        total_orders: 0,
        average_order_value: 0,
        revenue_by_day: {}
      }
    });
  }
}


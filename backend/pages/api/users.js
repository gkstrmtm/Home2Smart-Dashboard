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

function toISO(date) {
  try {
    return new Date(date).toISOString();
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  setCors(res, req.headers.origin);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const limit = Math.min(Number(req.query.limit) || 10, 100);
  const sort = (req.query.sort || 'revenue').toLowerCase();
  const days = Number(req.query.days || 365);
  const since = isFinite(days) ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;

  try {
    const { data, error } = await supabase
      .from('h2s_orders')
      .select('*');
    if (error) {
      console.warn('[users] query error, returning empty fallback:', error.message);
      return res.status(200).json({
        ok: true,
        warning: error.message,
        users: { top_users: [] }
      });
    }

    const pickAmount = (row) => {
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
    const pickEmail = (row) => (row.customer_email || row.email || '').trim().toLowerCase() || 'unknown';

    const orders = (data || []).filter(o => {
      const status = pickStatus(o);
      const statusOk = status ? ['completed', 'paid', 'success', 'done'].includes(status) : true;
      const dt = pickDate(o);
      const dateOk = since ? (dt ? new Date(dt) >= since : false) : true;
      return statusOk && dateOk;
    });
    const agg = new Map(); // email -> aggregate

    for (const o of orders) {
      const email = (o.customer_email || '').trim().toLowerCase() || 'unknown';
      const amount = Number(o.total_amount) || 0;
      const lastDate = o.order_date ? new Date(o.order_date) : null;
      const current = agg.get(email) || { Email: email, Total_Orders: 0, Lifetime_Revenue: 0, Last_Purchase_Date: null, Current_Funnel_Stage: 'customer' };

      current.Total_Orders += 1;
      current.Lifetime_Revenue += amount;
      if (!current.Last_Purchase_Date || (lastDate && lastDate > new Date(current.Last_Purchase_Date))) {
        current.Last_Purchase_Date = toISO(lastDate);
      }
      agg.set(email, current);
    }

    let users = Array.from(agg.values());

    if (sort === 'orders') {
      users = users.sort((a, b) => b.Total_Orders - a.Total_Orders);
    } else if (sort === 'recent') {
      users = users.sort((a, b) => new Date(b.Last_Purchase_Date || 0) - new Date(a.Last_Purchase_Date || 0));
    } else {
      users = users.sort((a, b) => b.Lifetime_Revenue - a.Lifetime_Revenue);
    }

    users = users.slice(0, limit);

    return res.status(200).json({
      ok: true,
      users: {
        top_users: users
      }
    });
  } catch (error) {
    console.error('[users] error:', error);
    return res.status(200).json({
      ok: true,
      warning: error.message,
      users: { top_users: [] }
    });
  }
}


import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Calculate week start (Monday 00:00:00)
function getWeekStart(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday.toISOString().split('T')[0];
}

export default async function handler(req, res) {
  // CORS
  const origin = req.headers.origin;
  const allowedOrigins = [
    'https://home2smart.com',
    'https://www.home2smart.com',
    'https://h2s-backend.vercel.app',
    'http://localhost:3000',
    'http://localhost:3002'
  ];
  
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  
  try {
    const { admin_token, week_start } = req.body;
    
    if (!admin_token) {
      return res.status(401).json({ ok: false, error: 'Admin token required' });
    }
    
    // Use provided week_start or current week
    const weekStart = week_start || getWeekStart();
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);
    
    // Fetch all payouts for this week
    const { data: payouts, error: payoutsError } = await supabase
      .from('h2s_payouts_ledger')
      .select('*')
      .gte('created_at', weekStart)
      .lt('created_at', weekEnd.toISOString());
    
    if (payoutsError) {
      return res.status(500).json({ ok: false, error: payoutsError.message });
    }
    
    // Fetch pros for name resolution
    const { data: pros, error: prosError } = await supabase
      .from('h2s_pros')
      .select('pro_id, name, email, is_active');
    
    if (prosError) {
      console.warn('[Payouts Cockpit] Failed to load pros:', prosError);
    }
    
    const prosMap = {};
    (pros || []).forEach(p => {
      prosMap[p.pro_id] = p;
    });
    
    // Group payouts by pro
    const proGroups = {};
    
    payouts.forEach(p => {
      const proId = p.pro_id;
      if (!proGroups[proId]) {
        const pro = prosMap[proId] || {};
        proGroups[proId] = {
          pro_id: proId,
          pro_name: pro.name || `Pro ${String(proId).substring(0, 8)}`,
          pro_email: pro.email || '',
          is_active: pro.is_active !== false,
          jobs_completed: 0,
          base_payout: 0,
          bonuses: 0,
          adjustments: 0,
          total_due: 0,
          status: 'pending', // Overall status (pending if any pending, approved if all approved, paid if all paid)
          entries: [],
          last_updated: null
        };
      }
      
      const amount = Number(p.amount || p.total_amount || 0);
      const ledgerType = p.ledger_type || 'job';
      
      if (ledgerType === 'weekly_bonus') {
        proGroups[proId].bonuses += amount;
      } else if (ledgerType === 'adjustment') {
        proGroups[proId].adjustments += amount;
      } else {
        proGroups[proId].base_payout += amount;
        proGroups[proId].jobs_completed += 1;
      }
      
      proGroups[proId].total_due += amount;
      proGroups[proId].entries.push({
        entry_id: p.entry_id,
        job_id: p.job_id,
        amount: amount,
        state: p.state || 'pending',
        ledger_type: ledgerType,
        note: p.note || '',
        created_at: p.created_at
      });
      
      // Update last_updated
      const entryDate = new Date(p.created_at || p.updated_at);
      if (!proGroups[proId].last_updated || entryDate > new Date(proGroups[proId].last_updated)) {
        proGroups[proId].last_updated = p.updated_at || p.created_at;
      }
      
      // Determine overall status (most restrictive)
      const state = p.state || 'pending';
      if (state === 'pending' && proGroups[proId].status !== 'pending') {
        proGroups[proId].status = 'pending';
      } else if (state === 'approved' && proGroups[proId].status === 'paid') {
        // Keep paid if already paid
      } else if (state === 'paid' && proGroups[proId].status !== 'paid') {
        proGroups[proId].status = 'paid';
      }
    });
    
    // Convert to array and sort by total_due (highest first)
    const proArray = Object.values(proGroups).sort((a, b) => b.total_due - a.total_due);
    
    // Calculate summary stats
    const summary = {
      total_pending: proArray.filter(p => p.status === 'pending').reduce((sum, p) => sum + p.total_due, 0),
      total_approved: proArray.filter(p => p.status === 'approved').reduce((sum, p) => sum + p.total_due, 0),
      total_paid: proArray.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.total_due, 0),
      week_total: proArray.reduce((sum, p) => sum + p.total_due, 0),
      pros_count: proArray.length,
      jobs_count: proArray.reduce((sum, p) => sum + p.jobs_completed, 0),
      bonuses_count: proArray.filter(p => p.bonuses > 0).length
    };
    
    return res.json({
      ok: true,
      week_start: weekStart,
      summary,
      pros: proArray
    });
    
  } catch (error) {
    console.error('[Payouts Cockpit] Error:', error);
    return res.status(500).json({
      ok: false,
      error: error.message
    });
  }
}


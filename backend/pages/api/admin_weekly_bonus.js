import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Calculate week start (Monday 00:00:00 in server time)
function getWeekStart(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday.toISOString().split('T')[0]; // YYYY-MM-DD format
}

// Check if bonus already exists for this week (idempotency)
async function bonusExists(proId, weekStart) {
  const { data, error } = await supabase
    .from('h2s_payouts_ledger')
    .select('entry_id')
    .eq('pro_id', proId)
    .eq('ledger_type', 'weekly_bonus')
    .eq('week_start', weekStart)
    .maybeSingle();
  
  return !error && data !== null;
}

// Calculate and create weekly bonus if eligible
async function calculateWeeklyBonus(proId, weekStart) {
  // Count completed jobs this week
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);
  
  const { data: jobs, error: jobsError } = await supabase
    .from('h2s_dispatch_jobs')
    .select('job_id, status, completed_at')
    .eq('assigned_pro_id', proId)
    .eq('status', 'completed')
    .gte('completed_at', weekStart)
    .lt('completed_at', weekEnd.toISOString());
  
  if (jobsError) {
    console.error('[Weekly Bonus] Error fetching jobs:', jobsError);
    return { ok: false, error: jobsError.message };
  }
  
  const completedCount = jobs?.length || 0;
  
  // Bonus rule: 3+ jobs = $53 bonus
  if (completedCount < 3) {
    return { ok: true, eligible: false, completed_count: completedCount };
  }
  
  // Check idempotency - don't create duplicate bonus
  const exists = await bonusExists(proId, weekStart);
  if (exists) {
    return { ok: true, eligible: true, already_credited: true, completed_count: completedCount };
  }
  
  // Create bonus ledger entry
  const { data: ledgerEntry, error: ledgerError } = await supabase
    .from('h2s_payouts_ledger')
    .insert({
      pro_id: proId,
      job_id: null, // Bonus not tied to specific job
      total_amount: 53.00,
      amount: 53.00,
      state: 'pending',
      ledger_type: 'weekly_bonus',
      week_start: weekStart,
      note: `Weekly bonus: ${completedCount} jobs completed`
    })
    .select()
    .single();
  
  if (ledgerError) {
    console.error('[Weekly Bonus] Error creating ledger entry:', ledgerError);
    return { ok: false, error: ledgerError.message };
  }
  
  return {
    ok: true,
    eligible: true,
    credited: true,
    completed_count: completedCount,
    bonus_amount: 53.00,
    entry_id: ledgerEntry.entry_id
  };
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
    const { admin_token, pro_id, week_start } = req.body;
    
    // Validate admin token (simplified - use your actual admin auth)
    if (!admin_token) {
      return res.status(401).json({ ok: false, error: 'Admin token required' });
    }
    
    // Use provided week_start or current week
    const weekStart = week_start || getWeekStart();
    
    // If pro_id provided, calculate for that pro only
    if (pro_id) {
      const result = await calculateWeeklyBonus(pro_id, weekStart);
      return res.json(result);
    }
    
    // Otherwise, calculate for all active pros
    const { data: pros, error: prosError } = await supabase
      .from('h2s_pros')
      .select('pro_id')
      .eq('is_active', true);
    
    if (prosError) {
      return res.status(500).json({ ok: false, error: prosError.message });
    }
    
    const results = [];
    for (const pro of pros || []) {
      const result = await calculateWeeklyBonus(pro.pro_id, weekStart);
      results.push({
        pro_id: pro.pro_id,
        ...result
      });
    }
    
    return res.json({
      ok: true,
      week_start: weekStart,
      results
    });
    
  } catch (error) {
    console.error('[Weekly Bonus] Error:', error);
    return res.status(500).json({
      ok: false,
      error: error.message
    });
  }
}


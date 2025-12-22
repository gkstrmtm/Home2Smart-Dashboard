import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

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
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  
  try {
    // Fetch active products
    const { data: products, error } = await supabase
      .from('tv_mounting_products')
      .select('*')
      .eq('is_active', true)
      .order('mount_type', { ascending: true })
      .order('price_usd', { ascending: true });
    
    if (error) {
      console.error('[TV Products] Error:', error);
      return res.status(500).json({ ok: false, error: error.message });
    }
    
    // Group by mount type for easier frontend consumption
    const byoProducts = (products || []).filter(p => p.mount_type === 'BYO');
    const h2sProducts = (products || []).filter(p => p.mount_type === 'H2S');
    
    // Get unique size ranges
    const sizeRanges = [...new Set((products || []).map(p => p.size_range))].sort();
    
    return res.json({
      ok: true,
      products: products || [],
      byo: byoProducts,
      h2s: h2sProducts,
      size_ranges: sizeRanges,
      pricing: {
        byo: Object.fromEntries(byoProducts.map(p => [p.size_range, p.price_usd])),
        h2s: Object.fromEntries(h2sProducts.map(p => [p.size_range, p.price_usd]))
      }
    });
    
  } catch (error) {
    console.error('[TV Products] Error:', error);
    return res.status(500).json({
      ok: false,
      error: error.message
    });
  }
}


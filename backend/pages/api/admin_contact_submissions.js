// Admin API - Get contact form submissions
// Endpoint: /api/admin_contact_submissions

import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  // CORS headers
  const origin = req.headers.origin;
  const allowedOrigins = [
    'https://home2smart.com',
    'https://www.home2smart.com',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
  ];
  
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    // Validate environment
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
    
    if (!process.env.SUPABASE_URL || !supabaseKey) {
      console.error('[Admin Contact Submissions] Missing Supabase credentials');
      return res.status(500).json({ ok: false, error: 'Database not configured' });
    }

    // Parse request body
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch (e) {
        return res.status(400).json({ ok: false, error: 'Invalid JSON body' });
      }
    }

    const { token, status, days = 30, limit = 100 } = body || {};

    // Basic token validation (you can enhance this with proper admin auth)
    if (!token) {
      return res.status(401).json({ ok: false, error: 'Missing admin token' });
    }

    const supabase = createClient(
      process.env.SUPABASE_URL,
      supabaseKey
    );

    // Build query
    let query = supabase
      .from('h2s_contact_submissions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    // Filter by status if provided
    if (status && status !== 'all' && status !== '') {
      query = query.eq('status', status);
    }

    // Filter by date range if days provided
    if (days && days > 0) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      query = query.gte('created_at', cutoffDate.toISOString());
    }

    const { data: submissions, error } = await query;

    if (error) {
      console.error('[Admin Contact Submissions] Database error:', error);
      
      // Check if table doesn't exist
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        return res.status(500).json({ 
          ok: false, 
          error: 'Contact submissions table not found. Please run CONTACT_FORM_SCHEMA.sql in Supabase.',
          error_code: 'table_missing'
        });
      }
      
      return res.status(500).json({ 
        ok: false, 
        error: `Database error: ${error.message}` 
      });
    }

    // Format response
    const formatted = (submissions || []).map(sub => ({
      contact_id: sub.contact_id,
      customer_name: sub.customer_name,
      customer_email: sub.customer_email,
      customer_phone: sub.customer_phone,
      message: sub.message,
      service_interest: sub.service_interest,
      source: sub.source,
      status: sub.status || 'new',
      utm_source: sub.utm_source,
      utm_medium: sub.utm_medium,
      utm_campaign: sub.utm_campaign,
      referrer: sub.referrer,
      sms_sent: sub.sms_sent || false,
      email_sent: sub.email_sent || false,
      created_at: sub.created_at,
      updated_at: sub.updated_at,
      notes: sub.notes
    }));

    return res.status(200).json({
      ok: true,
      submissions: formatted,
      count: formatted.length
    });

  } catch (error) {
    console.error('[Admin Contact Submissions] Error:', error.message);
    return res.status(500).json({
      ok: false,
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
}


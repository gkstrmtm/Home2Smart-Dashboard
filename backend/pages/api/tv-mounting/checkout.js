import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-11-20.acacia'
});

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
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  
  try {
    const {
      tv_count,
      selections,
      customer,
      service_address,
      preferred_date,
      preferred_time,
      notes
    } = req.body;
    
    // Validate input
    if (!tv_count || !selections || !customer || !customer.email) {
      return res.status(400).json({
        ok: false,
        error: 'Missing required fields: tv_count, selections, customer (with email)'
      });
    }
    
    if (selections.length !== tv_count) {
      return res.status(400).json({
        ok: false,
        error: `Selections count (${selections.length}) must match tv_count (${tv_count})`
      });
    }
    
    // Fetch product pricing
    const { data: products, error: productsError } = await supabase
      .from('tv_mounting_products')
      .select('*')
      .eq('is_active', true);
    
    if (productsError) {
      return res.status(500).json({ ok: false, error: 'Failed to load products' });
    }
    
    // Build Stripe line items and calculate total
    const lineItems = [];
    let totalAmount = 0;
    const enrichedSelections = [];
    
    for (const sel of selections) {
      const product = products.find(
        p => p.mount_type === sel.mount && p.size_range === sel.size
      );
      
      if (!product) {
        return res.status(400).json({
          ok: false,
          error: `Product not found: ${sel.mount} / ${sel.size}`
        });
      }
      
      const price = Number(product.price_usd);
      totalAmount += price;
      
      enrichedSelections.push({
        tv_index: sel.tv_index || selections.indexOf(sel) + 1,
        mount_type: sel.mount,
        size_range: sel.size,
        price: price,
        stripe_price_id: product.stripe_price_id || null,
        display_label: product.display_label || `${sel.size} - ${sel.mount}`
      });
      
      // Add to Stripe line items
      if (product.stripe_price_id) {
        // Use existing Stripe Price ID
        lineItems.push({
          price: product.stripe_price_id,
          quantity: 1
        });
      } else {
        // Create line item with custom price
        lineItems.push({
          price_data: {
            currency: 'usd',
            product_data: {
              name: `TV Mounting - ${product.display_label || sel.size}`,
              description: sel.mount === 'H2S' ? 'Mount included' : 'Customer provides mount'
            },
            unit_amount: Math.round(price * 100) // Convert to cents
          },
          quantity: 1
        });
      }
    }
    
    // Create job record in Supabase (pending payment)
    const { data: job, error: jobError } = await supabase
      .from('tv_mounting_jobs')
      .insert({
        customer_name: customer.name || '',
        customer_email: customer.email,
        customer_phone: customer.phone || null,
        service_address: service_address || null,
        tv_count: tv_count,
        selections: enrichedSelections,
        total_amount: totalAmount,
        status: 'pending',
        notes: notes || null,
        preferred_date: preferred_date || null,
        preferred_time: preferred_time || null
      })
      .select()
      .single();
    
    if (jobError) {
      console.error('[TV Checkout] Job creation error:', jobError);
      return res.status(500).json({ ok: false, error: 'Failed to create job: ' + jobError.message });
    }
    
    // Create Stripe checkout session
    const sessionParams = {
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${process.env.STRIPE_SUCCESS_URL || 'https://home2smart.com/tvmounting?success=true'}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.STRIPE_CANCEL_URL || 'https://home2smart.com/tvmounting?canceled=true'}`,
      customer_email: customer.email,
      metadata: {
        job_id: job.id,
        tv_count: tv_count.toString(),
        customer_name: customer.name || '',
        customer_phone: customer.phone || ''
      },
      allow_promotion_codes: true
    };
    
    const session = await stripe.checkout.sessions.create(sessionParams);
    
    // Update job with Stripe session ID
    await supabase
      .from('tv_mounting_jobs')
      .update({ stripe_session_id: session.id })
      .eq('id', job.id);
    
    console.log('[TV Checkout] Created session:', session.id, 'for job:', job.id);
    
    return res.json({
      ok: true,
      checkout_url: session.url,
      session_id: session.id,
      job_id: job.id,
      total_amount: totalAmount
    });
    
  } catch (error) {
    console.error('[TV Checkout] Error:', error);
    return res.status(500).json({
      ok: false,
      error: error.message
    });
  }
}


import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-11-20.acacia'
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  
  const sig = req.headers['stripe-signature'];
  
  if (!sig) {
    return res.status(400).json({ error: 'Missing stripe-signature header' });
  }
  
  let event;
  
  try {
    // Verify webhook signature
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error('[TV Webhook] Signature verification failed:', err.message);
    return res.status(400).json({ error: `Webhook signature verification failed: ${err.message}` });
  }
  
  // Handle the event
  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      
      console.log('[TV Webhook] Payment successful for session:', session.id);
      
      // Find job by session ID
      const { data: job, error: jobError } = await supabase
        .from('tv_mounting_jobs')
        .select('*')
        .eq('stripe_session_id', session.id)
        .single();
      
      if (jobError || !job) {
        console.error('[TV Webhook] Job not found for session:', session.id);
        return res.status(404).json({ error: 'Job not found' });
      }
      
      // Update job status to paid
      const { error: updateError } = await supabase
        .from('tv_mounting_jobs')
        .update({
          status: 'paid',
          paid_at: new Date().toISOString(),
          stripe_payment_intent_id: session.payment_intent || null
        })
        .eq('id', job.id);
      
      if (updateError) {
        console.error('[TV Webhook] Failed to update job:', updateError);
        return res.status(500).json({ error: 'Failed to update job status' });
      }
      
      console.log('[TV Webhook] ✅ Job updated to paid:', job.id);
      
      // Send confirmation email (optional - implement email service)
      // await sendPaymentConfirmationEmail(job);
      
      // Track purchase event
      try {
        await supabase.from('h2s_tracking_events').insert({
          event_type: 'purchase',
          event_name: 'tv_mounting_purchase',
          event_value: job.total_amount,
          customer_email: job.customer_email,
          customer_name: job.customer_name,
          metadata: {
            job_id: job.id,
            tv_count: job.tv_count,
            stripe_session_id: session.id
          },
          created_at: new Date().toISOString()
        });
      } catch (trackError) {
        console.warn('[TV Webhook] Tracking event failed:', trackError);
        // Don't fail webhook if tracking fails
      }
    }
    
    return res.json({ received: true });
    
  } catch (error) {
    console.error('[TV Webhook] Error processing event:', error);
    return res.status(500).json({ error: error.message });
  }
}


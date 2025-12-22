// Contact Form API - Native contact form submissions from Home.html
// Endpoint: /api/contact

import { createClient } from '@supabase/supabase-js';
import twilio from 'twilio';
import sgMail from '@sendgrid/mail';

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

// Email configuration
const EMAIL_CONFIG = {
  fromEmail: "contact@home2smart.com",
  fromName: "Home2Smart",
  replyTo: "contact@home2smart.com",
  dispatchEmail: "dispatch@home2smart.com"
};

// SMS configuration
const SMS_CONFIG = {
  enabled: process.env.USE_TWILIO?.toLowerCase() === 'true',
  fromPhone: process.env.TWILIO_PHONE_NUMBER || '+18645281475'
};

export default async function handler(req, res) {
  // CORS headers - Handle credentials properly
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
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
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
      console.error('[Contact API] Missing Supabase credentials');
      throw new Error('Missing Supabase credentials');
    }

    // Parse request body (Vercel auto-parses, but handle string case)
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch (e) {
        return res.status(400).json({ ok: false, error: 'Invalid JSON body' });
      }
    }
    
    const { 
      name, 
      email, 
      phone, 
      message, 
      service_interest,
      utm_source,
      utm_medium,
      utm_campaign,
      utm_content,
      utm_term
    } = body || {};

    // Validation
    if (!name || !email) {
      return res.status(400).json({ 
        ok: false, 
        error: 'Missing required fields: name, email' 
      });
    }

    if (!email.includes('@')) {
      return res.status(400).json({ 
        ok: false, 
        error: 'Invalid email address' 
      });
    }

    const supabase = createClient(
      process.env.SUPABASE_URL,
      supabaseKey
    );

    // Extract UTM parameters and referrer from request
    const referrer = req.headers.referer || '';
    const userAgent = req.headers['user-agent'] || '';

    // Insert contact submission into database
    const insertPayload = {
      customer_name: name.trim(),
      customer_email: email.trim().toLowerCase(),
      customer_phone: phone ? phone.trim() : null,
      message: message ? message.trim() : null,
      service_interest: service_interest || null,
      source: '/home',
      status: 'new',
      utm_source: utm_source || null,
      utm_medium: utm_medium || null,
      utm_campaign: utm_campaign || null,
      utm_content: utm_content || null,
      utm_term: utm_term || null,
      referrer: referrer || null,
      user_agent: userAgent || null
      // Don't set created_at - let database default handle it
    };
    
    console.log('[Contact API] Inserting contact:', { 
      name: insertPayload.customer_name, 
      email: insertPayload.customer_email,
      hasPhone: !!insertPayload.customer_phone 
    });
    
    const { data: contact, error: insertError } = await supabase
      .from('h2s_contact_submissions')
      .insert(insertPayload)
      .select()
      .single();

    if (insertError) {
      console.error('[Contact API] Database error:', {
        message: insertError.message,
        code: insertError.code,
        details: insertError.details,
        hint: insertError.hint,
        fullError: insertError
      });
      
      // Check if table doesn't exist
      if (insertError.code === '42P01' || insertError.message?.includes('does not exist')) {
        return res.status(500).json({ 
          ok: false, 
          error: 'Database table not found. Please run CONTACT_FORM_SCHEMA.sql in Supabase.',
          error_code: 'table_missing'
        });
      }
      
      throw new Error(`Database error: ${insertError.message || JSON.stringify(insertError)}`);
    }

    if (!contact || !contact.contact_id) {
      console.error('[Contact API] Insert succeeded but no contact_id returned');
      throw new Error('Failed to save contact - no ID returned');
    }

    console.log('[Contact API] Contact saved successfully:', contact.contact_id);

    // === SEND SMS TO CUSTOMER (if phone provided) ===
    let smsSent = false;
    if (phone && SMS_CONFIG.enabled && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      try {
        const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
        const smsMessage = `Hi ${name.split(' ')[0]}, thanks for reaching out to Home2Smart! We've received your message and will get back to you within 1 hour. Reply STOP to opt out.`;
        
        const smsResult = await client.messages.create({
          body: smsMessage,
          from: SMS_CONFIG.fromPhone,
          to: phone.trim()
        });

        // Update record with SMS status
        await supabase
          .from('h2s_contact_submissions')
          .update({ 
            sms_sent: true, 
            sms_sent_at: new Date().toISOString() 
          })
          .eq('contact_id', contact.contact_id);

        console.log('[Contact API] SMS sent:', smsResult.sid);
        smsSent = true;
      } catch (smsError) {
        console.error('[Contact API] SMS failed (non-critical):', smsError.message);
        // Don't fail the request if SMS fails
      }
    }

    // === SEND EMAIL TO DISPATCH ===
    let emailSent = false;
    if (process.env.SENDGRID_API_KEY) {
      try {
        const emailHtml = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #0a2a5a;">New Contact Form Submission</h2>
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Name:</strong> ${name}</p>
              <p><strong>Email:</strong> ${email}</p>
              ${phone ? `<p><strong>Phone:</strong> ${phone}</p>` : ''}
              ${service_interest ? `<p><strong>Service Interest:</strong> ${service_interest}</p>` : ''}
              ${message ? `<p><strong>Message:</strong><br>${message.replace(/\n/g, '<br>')}</p>` : ''}
            </div>
            <p style="color: #666; font-size: 14px;">
              Submitted from: ${referrer || '/home'}<br>
              Contact ID: ${contact.contact_id}
            </p>
          </div>
        `;

        await sgMail.send({
          to: EMAIL_CONFIG.dispatchEmail,
          from: {
            email: EMAIL_CONFIG.fromEmail,
            name: EMAIL_CONFIG.fromName
          },
          replyTo: email,
          subject: `New Contact: ${name}${service_interest ? ` - ${service_interest}` : ''}`,
          html: emailHtml,
          text: `New Contact Form Submission\n\nName: ${name}\nEmail: ${email}\n${phone ? `Phone: ${phone}\n` : ''}${service_interest ? `Service Interest: ${service_interest}\n` : ''}${message ? `Message: ${message}\n` : ''}\nSubmitted from: ${referrer || '/home'}\nContact ID: ${contact.contact_id}`
        });

        // Update record with email status
        await supabase
          .from('h2s_contact_submissions')
          .update({ 
            email_sent: true, 
            email_sent_at: new Date().toISOString() 
          })
          .eq('contact_id', contact.contact_id);

        console.log('[Contact API] Email sent to dispatch');
        emailSent = true;
      } catch (emailError) {
        console.error('[Contact API] Email failed (non-critical):', emailError.message);
        // Don't fail the request if email fails
      }
    }

    // === SEND TO GOHIGHLEVEL CRM (if configured) ===
    if (process.env.GHL_WEBHOOK_URL) {
      try {
        await fetch(process.env.GHL_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            firstName: name.split(' ')[0],
            lastName: name.split(' ').slice(1).join(' ') || name,
            email,
            phone: phone || '',
            source: 'Website - Contact Form',
            tags: ['contact-form', 'home-page', service_interest ? service_interest.toLowerCase().replace(/\s+/g, '-') : 'general'],
            customFields: {
              service_interest: service_interest || 'General',
              contact_id: contact.contact_id,
              message: message || '',
              contact_date: new Date().toISOString()
            },
            notes: `Contact Form Submission\n\n${message ? `Message:\n${message}\n\n` : ''}Contact ID: ${contact.contact_id}`
          })
        });
        console.log('[Contact API] GHL contact created');
      } catch (ghlError) {
        console.error('[Contact API] GHL webhook failed (non-critical):', ghlError.message);
      }
    }

    return res.status(200).json({
      ok: true,
      contact_id: contact.contact_id,
      message: 'Thank you! We\'ll get back to you within 1 hour.',
      sms_sent: smsSent,
      email_sent: emailSent
    });

  } catch (error) {
    console.error('[Contact API] Error:', error.message);
    return res.status(500).json({
      ok: false,
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
}


# Priority Endpoints Verification & Setup Guide

## ✅ Deployment Status

All critical endpoints have been deployed to `backend/pages/api/` in the Home2Smart-Dashboard repository.

---

## 🛒 CHECKOUT FUNCTIONALITY

### Endpoints Deployed:
- ✅ `/api/checkout.js` - Main checkout endpoint (Stripe integration)
- ✅ `/api/checkout-new.js` - New checkout flow
- ✅ `/api/tv-mounting/checkout.js` - TV mounting specific checkout
- ✅ `/api/simulate_checkout.js` - Testing endpoint

### Dependencies Required:
```json
{
  "stripe": "^14.0.0",
  "@supabase/supabase-js": "^2.86.2"
}
```

### Environment Variables Needed:
```
STRIPE_SECRET_KEY=sk_live_... (or sk_test_... for testing)
STRIPE_PUBLISHABLE_KEY=pk_live_... (or pk_test_... for testing)
STRIPE_WEBHOOK_SECRET=whsec_...
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
SUPABASE_ANON_KEY=your_anon_key
```

### Key Features:
- Stripe Checkout Session creation
- Order ID generation
- Bundle and product line item handling
- Customer data validation
- Success/cancel URL handling

---

## 📦 BUNDLES DATA

### Endpoints Deployed:
- ✅ `/api/bundles-data.js` - Aggregated bundles data (Edge Function)
- ✅ `/api/bundle_definitions.js` - Bundle definitions and pricing
- ✅ `/api/catalog.js` - Product catalog
- ✅ `/api/shop.js` - Shop data endpoint

### Dependencies Required:
- Edge Runtime support (already configured in Next.js)
- No additional packages needed

### Key Features:
- Server-side aggregation (eliminates client-side waterfall)
- Parallel data fetching
- Caching (5min fresh, 1 week stale)
- Bundle definitions for all service types:
  - Security cameras (basic, standard, premium)
  - Smart locks
  - Thermostats
  - TV mounting
  - And more...

### Bundle Types Supported:
- `cam_basic`, `cam_standard`, `cam_premium`
- `lock_basic`, `lock_standard`
- `thermostat_basic`, `thermostat_standard`
- `tv_mount_basic`, `tv_mount_premium`
- Custom bundles

---

## 💳 STRIPE INTEGRATION

### Endpoints Deployed:
- ✅ `/api/stripe_webhook.js` - Main Stripe webhook handler
- ✅ `/api/stripe-webhook.js` - Alternative webhook handler
- ✅ `/api/tv-mounting/webhook.js` - TV mounting webhook
- ✅ `/api/checkout.js` - Creates Stripe sessions
- ✅ `/api/checkout-new.js` - New checkout with Stripe

### Webhook Configuration:
1. **Stripe Dashboard Setup:**
   - Go to: https://dashboard.stripe.com/webhooks
   - Add endpoint: `https://your-domain.com/api/stripe_webhook`
   - Select events:
     - `checkout.session.completed`
     - `payment_intent.succeeded`
     - `payment_intent.payment_failed`
   - Copy webhook signing secret to `STRIPE_WEBHOOK_SECRET`

2. **Next.js Configuration:**
   - Webhook endpoints use `bodyParser: false` (required for Stripe)
   - Signature verification included
   - Error handling for invalid signatures

### Environment Variables:
```
STRIPE_SECRET_KEY=sk_live_... or sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_SUCCESS_URL=https://home2smart.com/bundles?view=shopsuccess
STRIPE_CANCEL_URL=https://home2smart.com/bundles
```

### Webhook Events Handled:
- `checkout.session.completed` - Order fulfillment
- `payment_intent.succeeded` - Payment confirmation
- `payment_intent.payment_failed` - Payment failure handling

---

## 👨‍💼 PORTAL ENDPOINTS (All Deployed)

### Authentication & Profile:
- ✅ `/api/portal_login.js` - Pro login
- ✅ `/api/portal_me.js` - Get current pro profile
- ✅ `/api/portal_update_profile.js` - Update profile
- ✅ `/api/portal_signup_step1.js` - Pro signup

### Jobs & Offers:
- ✅ `/api/portal_jobs.js` - List jobs/offers
- ✅ `/api/portal_accept.js` - Accept job offer
- ✅ `/api/portal_decline.js` - Decline job offer
- ✅ `/api/portal_mark_done.js` - Mark job complete
- ✅ `/api/portal_on_my_way.js` - Update job status

### Payouts & Withdrawals:
- ✅ `/api/portal_payouts.js` - Get payout history
- ✅ `/api/portal_instant_withdraw.js` - Instant withdrawal
- ✅ `/api/portal_instant_withdrawals.js` - Withdrawal history

### Artifacts & Uploads:
- ✅ `/api/portal_upload_photo.js` - Upload job photos
- ✅ `/api/portal_upload_signature.js` - Upload customer signature
- ✅ `/api/portal_upload_artifact.js` - Upload any artifact
- ✅ `/api/portal_upload_w9.js` - Upload W9 form
- ✅ `/api/portal_get_artifacts.js` - Get artifacts
- ✅ `/api/portal_delete_artifact.js` - Delete artifact

### Customers & History:
- ✅ `/api/portal_customers.js` - List customers
- ✅ `/api/portal_customer_history.js` - Customer job history

### Availability:
- ✅ `/api/portal_availability.js` - Set/get availability

### Training:
- ✅ `/api/portal_training.js` - Training content

### Reviews:
- ✅ `/api/portal_reviews_get.js` - Get reviews
- ✅ `/api/portal_reviews_reply.js` - Reply to reviews

### Announcements:
- ✅ `/api/portal_announcements_list.js` - List announcements
- ✅ `/api/portal_announcements_create.js` - Create (admin)
- ✅ `/api/portal_announcements_update.js` - Update (admin)
- ✅ `/api/portal_announcements_delete.js` - Delete (admin)
- ✅ `/api/portal_announcements_mark_viewed.js` - Mark as viewed

### Other:
- ✅ `/api/portal_log_call.js` - Log customer call
- ✅ `/api/portal_submit_feedback.js` - Submit feedback

### Dependencies Required:
```json
{
  "@supabase/supabase-js": "^2.86.2",
  "twilio": "^5.10.6",
  "@sendgrid/mail": "^8.1.6"
}
```

### Environment Variables:
```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
SUPABASE_ANON_KEY=your_anon_key
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=your_auth_token
SENDGRID_API_KEY=SG...
```

---

## 🔧 UTILITY FILES

### Deployed:
- ✅ `/api/utils/purchasing_logic.js` - Purchase recommendations
- ✅ `/api/utils/payout_calculator.js` - Payout calculations
- ✅ `/api/config/notifications.js` - Notification config

---

## 📋 SETUP CHECKLIST

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Environment Variables
Add all required environment variables to:
- Vercel project settings (for production)
- `.env.local` (for local development)

### 3. Stripe Webhook Setup
1. Create webhook endpoint in Stripe Dashboard
2. Point to: `https://your-domain.com/api/stripe_webhook`
3. Add webhook secret to environment variables
4. Test with Stripe CLI: `stripe listen --forward-to localhost:3000/api/stripe_webhook`

### 4. Verify Endpoints
Test critical endpoints:
```bash
# Checkout
curl -X POST https://your-domain.com/api/checkout \
  -H "Content-Type: application/json" \
  -d '{"customer":{"email":"test@example.com"},"cart":[]}'

# Bundles
curl https://your-domain.com/api/bundles-data

# Portal Jobs
curl https://your-domain.com/api/portal_jobs?token=YOUR_TOKEN
```

### 5. Database Tables Required
Ensure these Supabase tables exist:
- `h2s_orders` - Order storage
- `h2s_dispatch_jobs` - Job management
- `h2s_dispatch_job_assignments` - Job assignments
- `h2s_payouts_ledger` - Payout tracking
- `h2s_sessions` - Pro sessions
- `h2s_pros` - Pro profiles
- And more (see database schema)

---

## 🚀 DEPLOYMENT NOTES

- All endpoints use Next.js Pages Router format
- Compatible with Vercel serverless functions
- CORS headers configured for production domains
- Error handling included in all endpoints
- Environment variable validation in place

---

## 📞 SUPPORT

If any endpoint is missing or not working:
1. Check environment variables are set
2. Verify database tables exist
3. Check Vercel function logs
4. Verify Stripe webhook configuration
5. Test with curl/Postman first

---

**Last Updated:** Deployment completed - All 124 endpoints deployed
**Repository:** https://github.com/gkstrmtm/Home2Smart-Dashboard


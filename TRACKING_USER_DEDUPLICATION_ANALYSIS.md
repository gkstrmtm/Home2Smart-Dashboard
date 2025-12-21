# Tracking System User Deduplication Analysis

## 🔍 Current State Analysis

### How Visitor ID Works
1. **Frontend (`funnel-track.html` lines 2829-2836):**
   - Uses `localStorage.getItem('h2s_visitor_id')` to persist visitor ID
   - Generates UUID on first visit: `crypto.randomUUID()`
   - Persists across browser sessions (until localStorage cleared)

2. **Backend (`backend/app/api/track/route.ts`):**
   - Accepts `visitor_id` from frontend
   - Stores in `h2s_tracking_visitors` table
   - Uses `visitor_id` as primary identifier

### Current Cross-Reference Logic (PROBLEMATIC)

**In Analytics Endpoints:**
1. **Cohorts endpoint** (line 716): `const visitorId = event.visitor_id || event.customer_email;`
   - ❌ **Problem:** Uses fallback, not true linking. If same email has different visitor_ids, they're separate users.

2. **Top Users endpoint** (line 1118): `const userKey = event.customer_email || event.visitor_id;`
   - ❌ **Problem:** Same issue - treats as separate users

### Issues Causing Inconsistent Unique User Counts

#### 1. **No User Merging Logic** ⚠️ CRITICAL
- **Problem:** Multiple `visitor_id`s for the same person are NOT linked
- **Causes:**
  - User visits on Device A → gets `visitor_id_A`
  - User visits on Device B → gets `visitor_id_B`
  - User clears localStorage → gets new `visitor_id_C`
  - User uses incognito mode → gets new `visitor_id_D`
- **Result:** Same person counted as 4 different users

#### 2. **Forms Don't Send Email/Phone to Tracking** ⚠️ CRITICAL
- **Problem:** Form submissions tracked via `track('form_submit')` don't extract email/phone
- **Current code** (`funnel-track.html` lines 2958-2968):
  ```javascript
  track('form_submit', {
    element_id: formId,
    element_text: formId
  });
  ```
- **Missing:** No code to extract `input[type="email"]` or phone fields and send as `customer_email`/`customer_phone`

#### 3. **No Backend User Linking Logic** ⚠️ CRITICAL
- **Problem:** When event arrives with `customer_email`, backend doesn't link it to existing `visitor_id`s
- **Should:** When we get an event with `customer_email`, update ALL events with that email to use a canonical visitor_id
- **Or:** Create a mapping table: `visitor_email_links` to track `visitor_id` ↔ `email` relationships

#### 4. **Unique User Count Query Issues** ⚠️
- **Current:** `COUNT(DISTINCT visitor_id)` from events
- **Problem:** Doesn't account for users identified by email who may have multiple visitor_ids
- **Better:** Count distinct users by canonical identifier (email if available, else visitor_id)

---

## 🔧 Required Fixes

### Fix 1: Extract Email/Phone from Forms (Frontend)
**File:** `funnel-track.html`

Add logic to automatically extract email/phone from form submissions and send to tracking.

### Fix 2: Update Visitor Record with Email/Phone (Backend)
**File:** `backend/app/api/track/route.ts`

When event contains `customer_email` or `customer_phone`, update the visitor record to store this PII.

### Fix 3: User Linking Logic (Backend)
**File:** `backend/app/api/v1/route.ts`

Implement proper user deduplication in analytics queries:
- For unique users: Use email if available, otherwise visitor_id
- Link multiple visitor_ids to same email when calculating metrics

### Fix 4: Enhanced Unique User Count Query
Update analytics endpoints to:
1. Group by canonical user identifier (email || visitor_id)
2. Count distinct canonical identifiers
3. Optionally create a user mapping view/table

---

## 📊 Expected Behavior After Fixes

1. **Form submissions** automatically capture email/phone and send to tracking
2. **Visitor records** are updated with email/phone when available
3. **Unique user counts** deduplicate by email (if available) across all visitor_ids
4. **Analytics** show accurate user counts regardless of device/browser

---

## 🎯 Implementation Priority

1. **HIGH:** Extract email/phone from forms (frontend)
2. **HIGH:** Update visitor records with email/phone (backend)
3. **MEDIUM:** Fix unique user counting in analytics (backend)
4. **LOW:** Create user mapping table for advanced deduplication



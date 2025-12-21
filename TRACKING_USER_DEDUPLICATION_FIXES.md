# Tracking System User Deduplication Fixes

## ✅ Fixes Implemented

### Fix 1: Extract Email/Phone from Forms (Frontend) ✅
**File:** `funnel-track.html` (lines 2958-2996)

**What Changed:**
- Added automatic email/phone extraction from form submissions
- Scans form for email inputs (`input[type="email"]`, `input[name*="email"]`, etc.)
- Scans form for phone inputs (`input[type="tel"]`, `input[name*="phone"]`, etc.)
- Sends `customer_email` and `customer_phone` to tracking when found

**Impact:**
- Forms now automatically link visitor_id to customer identity
- Enables cross-device user deduplication

---

### Fix 2: Update Visitor Records with Email/Phone (Backend) ✅
**File:** `backend/app/api/track/route.ts` (lines 355-394)

**What Changed:**
- When event contains `customer_email` or `customer_phone`, update visitor record
- Stores email/phone in visitor record (helps with future queries)
- Normalizes email to lowercase for consistency

**Note:** This assumes `h2s_tracking_visitors` table has `customer_email` and `customer_phone` columns. If not, the update will fail gracefully (caught by try-catch), but email/phone will still be stored in events table.

**Impact:**
- Visitor records now contain customer identity when available
- Enables querying visitors by email

---

### Fix 3: Canonical User Identification in Analytics ✅
**Files:** `backend/app/api/v1/route.ts`

#### 3a. Meta Pixel Events Endpoint (lines 1000-1023)
**What Changed:**
- Changed unique user counting from `COUNT(DISTINCT visitor_id)` to canonical identifier
- Uses email as canonical identifier if available: `email:${email}`
- Falls back to visitor_id if no email: `visitor:${visitor_id}`
- Returns both `unique_users` (canonical) and `unique_users_by_visitor_id` (legacy) for reference

**Impact:**
- Unique user counts now deduplicate by email across devices
- Same user on multiple devices/browsers counted once

#### 3b. Cohorts Endpoint (lines 715-748)
**What Changed:**
- Uses canonical user identifier (email if available, else visitor_id)
- Ensures same user counted once in cohort analysis

**Impact:**
- Cohort analysis accurately reflects unique users

#### 3c. Funnel Endpoint (lines 1037-1076)
**What Changed:**
- Uses canonical user identifier throughout funnel stages
- Same user progressing through funnel counted consistently

**Impact:**
- Funnel metrics accurately reflect unique user progression

#### 3d. Top Users Endpoint (lines 1117-1141)
**What Changed:**
- Uses email as canonical identifier for user mapping
- Links multiple visitor_ids to same email
- Updates email in user record if found later

**Impact:**
- Top customers list deduplicates by email
- Accurate revenue attribution per unique customer

---

## 🔍 How Cross-Reference Logic Works

### Canonical User Identifier
```
IF customer_email exists:
  canonical_user_id = "email:" + lowercase(email)
ELSE:
  canonical_user_id = "visitor:" + visitor_id
```

### Example Scenarios

**Scenario 1: Same User, Multiple Devices**
1. User visits on Desktop → `visitor_id_A` (no email yet)
2. User submits form with email → `visitor_id_A` + `customer_email = "user@example.com"`
3. User visits on Mobile → `visitor_id_B` (no email yet)
4. User submits form again → `visitor_id_B` + `customer_email = "user@example.com"`

**Result:**
- Both visitor_ids link to same canonical identifier: `email:user@example.com`
- Counted as 1 unique user in analytics

**Scenario 2: Anonymous User**
1. User visits → `visitor_id_C` (no email)
2. User never submits form

**Result:**
- Canonical identifier: `visitor:visitor_id_C`
- Counted as 1 unique user

**Scenario 3: User Clears localStorage**
1. User visits → `visitor_id_D`
2. User clears browser data → `visitor_id_E`
3. User submits form → `visitor_id_E` + `customer_email = "user@example.com"`

**Result:**
- `visitor_id_D` events: `visitor:visitor_id_D` (1 user)
- `visitor_id_E` events: `email:user@example.com` (same user, but can't link back to visitor_id_D without email)

**Note:** If user submits form with email, all future events from that visitor_id link to email. Past anonymous events from same visitor_id remain separate unless we implement reverse lookup.

---

## 📊 Data Flow

### Frontend → Backend
```
1. User visits page
   → track('page_view') sent with visitor_id

2. User submits form
   → track('form_submit', { customer_email, customer_phone }) sent
   → Email/phone extracted from form fields automatically

3. Backend receives event
   → Updates visitor record with email/phone (if provided)
   → Stores event with visitor_id + customer_email/customer_phone
```

### Analytics Queries
```
1. Query all events
2. For each event, determine canonical identifier:
   - email:${email} if customer_email exists
   - visitor:${visitor_id} otherwise
3. Count distinct canonical identifiers
4. Group/aggregate by canonical identifier
```

---

## ⚠️ Known Limitations

1. **No Reverse Linking of Anonymous Events**
   - If user visits anonymously (visitor_id_A), then later submits form (visitor_id_B + email), past events from visitor_id_A cannot be linked to email
   - Only future events link to email
   - **Mitigation:** Email is usually captured early in user journey via forms

2. **LocalStorage Cleared Before Form Submission**
   - If user clears localStorage, gets new visitor_id, then submits form
   - Old visitor_id and new visitor_id both exist but can't be linked without email
   - **Mitigation:** Email linking prevents future duplication

3. **Visitor Table Schema Assumption**
   - Code attempts to store email/phone in `h2s_tracking_visitors` table
   - If columns don't exist, update fails gracefully (caught by try-catch)
   - Email/phone still stored in events table (which definitely has these fields)

4. **Email Normalization**
   - Email normalized to lowercase
   - Some edge cases (e.g., email with + aliases) may need further normalization

---

## 🎯 Expected Improvements

1. **Unique User Count Accuracy**
   - Before: Same user on 3 devices = 3 unique users
   - After: Same user on 3 devices = 1 unique user (if email captured)

2. **Form Tracking**
   - Before: Form submissions tracked but no customer identity
   - After: Form submissions automatically capture email/phone

3. **Customer Analytics**
   - Before: Customer revenue split across multiple visitor_ids
   - After: Customer revenue aggregated by email

4. **Funnel Accuracy**
   - Before: User progression split across visitor_ids
   - After: User progression tracked consistently by canonical identifier

---

## 🧪 Testing Checklist

- [ ] Submit form with email → verify `customer_email` sent to backend
- [ ] Submit form with phone → verify `customer_phone` sent to backend
- [ ] Check visitor record updated with email/phone
- [ ] Visit from multiple devices → verify unique user count deduplicates by email
- [ ] Check analytics endpoints return canonical unique user count
- [ ] Verify top users list deduplicates by email
- [ ] Verify funnel stages use canonical identifiers



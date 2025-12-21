# Tracking System Audit & Fix - Complete Agent Prompt

## 🎯 MISSION
Audit the entire tracking system, identify all inconsistencies and problems, and implement precise fixes to ensure:
1. Tracking data is correctly written to Database 1
2. Unique users are properly tracked and counted
3. All metrics are consistent across dashboards
4. Tracking health alerts work correctly
5. Data flows correctly from frontend → backend → database → analytics

---

## 📋 SYSTEM ARCHITECTURE OVERVIEW

### Database Structure
**Database 1 (Primary Tracking Database):**
- **Table: `h2s_tracking_visitors`**
  - Primary Key: `visitor_id` (UUID)
  - Foreign Key Relationship: `h2s_tracking_events.visitor_id` → `h2s_tracking_visitors.visitor_id`
  - Fields: `visitor_id`, `first_seen_at`, `last_seen_at`, `first_utm_source`, `first_utm_campaign`, `last_utm_source`, `last_utm_campaign`, `last_referrer`, `device_type`, `created_at`, `updated_at`

- **Table: `h2s_tracking_events`**
  - Primary Key: `event_id` (UUID)
  - Foreign Key: `visitor_id` (must exist in `h2s_tracking_visitors`)
  - Fields: `event_id`, `event_type` (lowercase), `event_name`, `visitor_id`, `session_id`, `occurred_at`, `page_url`, `page_path`, `referrer`, `user_agent`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `element_id`, `element_text`, `metadata` (JSON), `revenue_amount`, `order_id`, `customer_email`, `customer_phone`, `created_at`

**Database 2 (Legacy/Backup):**
- **Table: `Meta_Pixel_Events`** (legacy format, different schema)

### Backend Endpoints
**Primary Backend URL:** `https://backend-rlg3ffco6-tabari-ropers-projects-6f2e090b.vercel.app`

1. **`/api/track`** (POST)
   - Receives tracking events from frontend
   - **MUST write to Database 1** (`h2s_tracking_events` and `h2s_tracking_visitors`)
   - **CRITICAL:** Visitor upsert must happen BEFORE event insert (foreign key constraint)
   - Returns: `{ ok: true, event_id: "..." }`

2. **`/api/track-ping`** (GET)
   - Health check endpoint for tracking system
   - Returns: `{ ok: true, healthy: boolean, last_event_mins: number, total_events_24h: number, total_meta_24h: number, message: string }`

3. **`/api/v1?action=meta_pixel_events`** (GET)
   - Analytics endpoint that queries `h2s_tracking_events` from Database 1
   - Returns aggregated data: summary, by_event_type, by_page_type, etc.

4. **`/api/v1?action=revenue`** (GET)
   - Returns revenue metrics from tracking events

5. **`/api/v1?action=cohorts`** (GET)
   - Returns user cohort data

6. **`/api/v1?action=funnel`** (GET)
   - Returns funnel conversion data

7. **`/api/v1?action=users`** (GET)
   - Returns top users/customers

### Frontend Files

1. **`funnel-track.html`**
   - Analytics dashboard
   - Uses: `API_HOST = 'https://backend-rlg3ffco6-tabari-ropers-projects-6f2e090b.vercel.app'`
   - Uses: `API_BASE = ${API_HOST}/api/v1`
   - Has tracking status widget that calls `/api/track-ping`
   - Displays: KPIs, Meta Pixel data, Funnel data, Top Users

2. **`Dashboard.html`**
   - Main dashboard with Offer Builder
   - Uses: `API_URL = 'https://backend-tabari-ropers-projects-6f2e090b.vercel.app/api/v1'`
   - Has "How this offer is performing" section that calls `?action=meta_pixel_events`
   - Should display: Total Events, Unique Users, Page Views, Orders, Leads, Conversion Rate

---

## 🔍 PROBLEMS TO IDENTIFY AND FIX

### Problem 1: Inconsistent Unique User Counting
**Symptoms:**
- Unique users count stuck at a specific number (e.g., 39)
- New visitors are not being counted
- Dashboard shows same user count repeatedly

**Root Causes to Check:**
1. Visitor records not being created before events (foreign key violation)
2. Visitor upsert failing silently
3. Events writing to wrong database (Database 2 instead of Database 1)
4. `visitor_id` not being properly extracted from frontend payload
5. Unique count query using wrong field or table

**Expected Behavior:**
- Every new visitor should create/upsert a record in `h2s_tracking_visitors`
- Every event should reference an existing `visitor_id` in `h2s_tracking_visitors`
- Unique user count = `COUNT(DISTINCT visitor_id)` from `h2s_tracking_events`

### Problem 2: Page Views Showing Incorrect Values
**Symptoms:**
- Page views showing "1" or very low numbers
- Inconsistency between `funnel-track.html` and `Dashboard.html`

**Root Causes to Check:**
1. Events not being written to database at all
2. Wrong database being queried (Database 2 instead of Database 1)
3. Event type mismatch (looking for `PageView` but database has `page_view`)
4. Query not counting both `page_view` AND `view_content` events
5. Date filtering excluding recent events

**Expected Behavior:**
- Page views = `COUNT(*) WHERE event_type IN ('page_view', 'view_content')`
- Should include events from last 30+ days (or no date filter)
- Should match between both dashboards

### Problem 3: Tracking Health Widget Not Working
**Symptoms:**
- Widget shows "Error" or "Degraded" constantly
- `/api/track-ping` endpoint returning 404 or error
- Last event time showing "Unknown" or stale data

**Root Causes to Check:**
1. `/api/track-ping` endpoint doesn't exist
2. Endpoint exists but queries wrong database
3. Health check logic is broken
4. Widget calling wrong URL

**Expected Behavior:**
- `/api/track-ping` should query Database 1
- Should return: `{ ok: true, healthy: true/false, last_event_mins: number, total_events_24h: number, total_meta_24h: number }`
- Widget should show green "Tracking Active ✓" when healthy
- Should show last event time accurately

### Problem 4: Metrics Inconsistency Between Dashboards
**Symptoms:**
- `funnel-track.html` shows different numbers than `Dashboard.html`
- Same metrics (users, page views, events) showing different values
- One dashboard shows data, other shows zeros

**Root Causes to Check:**
1. Different endpoints being called
2. Different databases being queried
3. Different date ranges being applied
4. Different aggregation logic
5. One endpoint working, other broken

**Expected Behavior:**
- Both dashboards should query same database (Database 1)
- Both should use same endpoint (`/api/v1?action=meta_pixel_events`)
- Both should show same totals for same time period
- Minor differences OK if different date ranges, but should be explainable

### Problem 5: Foreign Key Constraint Violations
**Symptoms:**
- 500 errors when writing events
- Error messages about foreign key violations
- Events not being saved

**Root Causes to Check:**
1. Event insert happening before visitor upsert
2. Visitor upsert failing silently
3. `visitor_id` being null or invalid format
4. Wrong database connection being used

**Expected Behavior:**
- Visitor upsert MUST happen FIRST
- Then event insert happens
- Both operations should succeed
- No foreign key violations should occur

---

## ✅ VERIFICATION CHECKLIST

### Step 1: Verify Database Schema
- [ ] Confirm `h2s_tracking_visitors` table exists in Database 1
- [ ] Confirm `h2s_tracking_events` table exists in Database 1
- [ ] Confirm foreign key constraint: `h2s_tracking_events.visitor_id` → `h2s_tracking_visitors.visitor_id`
- [ ] Verify all expected columns exist in both tables

### Step 2: Verify Backend Endpoint `/api/track`
- [ ] Endpoint exists at `/api/track` (POST)
- [ ] Uses `getSupabaseDb1()` to connect to Database 1
- [ ] Visitor upsert happens BEFORE event insert
- [ ] Visitor upsert handles `onConflict: 'visitor_id'` correctly
- [ ] Event data matches schema (lowercase `event_type`, proper fields)
- [ ] Returns `{ ok: true, event_id: "..." }` on success
- [ ] Handles errors gracefully

### Step 3: Verify Backend Endpoint `/api/track-ping`
- [ ] Endpoint exists at `/api/track-ping` (GET)
- [ ] Queries Database 1 (`h2s_tracking_events`)
- [ ] Calculates `last_event_mins` correctly (minutes since most recent event)
- [ ] Calculates `total_events_24h` correctly (events in last 24 hours)
- [ ] Calculates `total_meta_24h` correctly (Meta Pixel events in last 24h)
- [ ] Returns `healthy: true` if events in last 5 minutes, `false` otherwise
- [ ] Returns proper JSON structure

### Step 4: Verify Backend Endpoint `/api/v1?action=meta_pixel_events`
- [ ] Endpoint exists and handles `action=meta_pixel_events`
- [ ] Queries Database 1 (`h2s_tracking_events`)
- [ ] Returns data in format: `{ ok: true, meta_pixel_events: { summary: {...}, by_event_type: {...}, by_page_type: {...} } }`
- [ ] Summary includes: `total_events`, `unique_users`, `unique_sessions`, `by_event_type`, `latest_event_at`
- [ ] Counts both `page_view` and `view_content` as page views
- [ ] Unique users = `COUNT(DISTINCT visitor_id)`
- [ ] Unique sessions = `COUNT(DISTINCT session_id)`

### Step 5: Verify Frontend Tracking Code
- [ ] `funnel-track.html` uses correct `TRACK_API` URL
- [ ] `funnel-track.html` uses correct `API_BASE` URL (`/api/v1`)
- [ ] `Dashboard.html` uses correct `API_URL` (with `/api/v1`)
- [ ] Both use same backend hostname
- [ ] Tracking widget calls `/api/track-ping` correctly
- [ ] All endpoint calls use correct format (`?action=...`)

### Step 6: Test Data Flow
- [ ] Create test event via `/api/track`
- [ ] Verify visitor record created/updated in `h2s_tracking_visitors`
- [ ] Verify event record created in `h2s_tracking_events`
- [ ] Verify unique user count increases
- [ ] Verify event appears in `/api/v1?action=meta_pixel_events` response
- [ ] Verify metrics update in both dashboards

### Step 7: Test Tracking Health
- [ ] Call `/api/track-ping` endpoint
- [ ] Verify returns proper JSON structure
- [ ] Verify `healthy` flag is correct based on recent events
- [ ] Verify `last_event_mins` is accurate
- [ ] Verify `total_events_24h` matches database count
- [ ] Verify widget displays correctly based on response

---

## 🔧 PRECISE FIXES REQUIRED

### Fix 1: Ensure Visitor Upsert Before Event Insert
**Location:** `backend/app/api/track/route.ts` (POST handler)

**Current Code Pattern (should exist):**
```typescript
// CRITICAL: Create/upsert visitor record FIRST
if (visitorId) {
  await db1Client
    .from('h2s_tracking_visitors')
    .upsert({ visitor_id: visitorId, ... }, { onConflict: 'visitor_id' });
}

// THEN insert event
await db1Client.from('h2s_tracking_events').insert(eventData);
```

**Verify:**
- Visitor upsert happens in try-catch (non-fatal if fails, but should succeed)
- Event insert happens AFTER visitor upsert
- Both use same `db1Client` (Database 1)

### Fix 2: Normalize Event Types
**Location:** `backend/app/api/track/route.ts`

**Ensure:**
- `event_type` is converted to lowercase: `eventType.toLowerCase()`
- `event_name` keeps original value for compatibility
- Both fields are included in event data

### Fix 3: Implement `/api/track-ping` Endpoint
**Location:** Create `backend/app/api/track-ping/route.ts` OR add to existing route

**Required Logic:**
```typescript
// Query Database 1
const { data: recentEvents } = await db1Client
  .from('h2s_tracking_events')
  .select('occurred_at, event_type')
  .order('occurred_at', { ascending: false })
  .limit(1);

// Calculate last_event_mins
const lastEventTime = recentEvents[0]?.occurred_at;
const lastEventMins = lastEventTime 
  ? Math.floor((Date.now() - new Date(lastEventTime).getTime()) / 60000)
  : null;

// Count events in last 24h
const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
const { count: events24h } = await db1Client
  .from('h2s_tracking_events')
  .select('*', { count: 'exact', head: true })
  .gte('occurred_at', twentyFourHoursAgo);

// Determine healthy (events in last 5 minutes)
const healthy = lastEventMins !== null && lastEventMins <= 5;

return NextResponse.json({
  ok: true,
  healthy,
  last_event_mins: lastEventMins,
  total_events_24h: events24h || 0,
  total_meta_24h: events24h || 0, // Same for now, can differentiate later
  message: healthy ? 'All systems operational' : 'No recent events'
});
```

### Fix 4: Ensure Consistent Database Queries
**Location:** `backend/app/api/v1/route.ts` (meta_pixel_events action)

**Verify:**
- Uses `getSupabaseDb1()` to query Database 1
- Queries `h2s_tracking_events` table (not `Meta_Pixel_Events`)
- Counts both `page_view` and `view_content` events
- Calculates unique users correctly: `COUNT(DISTINCT visitor_id)`
- Returns data in expected format

### Fix 5: Fix Frontend Endpoint URLs
**Location:** `funnel-track.html` and `Dashboard.html`

**Verify:**
- All endpoints use correct base URL
- All use `/api/v1?action=...` format (not `/api/...`)
- Tracking widget uses correct `/api/track-ping` URL

---

## 📊 EXPECTED DATABASE STATE

### After Fixes, Database Should Show:

1. **h2s_tracking_visitors:**
   - One record per unique visitor
   - `visitor_id` is UUID format
   - `first_seen_at` = timestamp of first visit
   - `last_seen_at` = timestamp of most recent visit
   - Count should increase with new visitors

2. **h2s_tracking_events:**
   - Multiple events per visitor
   - Every event has valid `visitor_id` that exists in `h2s_tracking_visitors`
   - `event_type` is lowercase
   - `occurred_at` is recent (within hours/days, not stale)
   - Events include: `page_view`, `view_content`, `click`, `lead`, `purchase`, etc.

3. **Metrics Should Match:**
   - Unique Users = COUNT(DISTINCT visitor_id) from events
   - Page Views = COUNT(*) WHERE event_type IN ('page_view', 'view_content')
   - Total Events = COUNT(*) from events
   - Same numbers across both dashboards (if same time period)

---

## 🎯 SUCCESS CRITERIA

The system is fixed when:

1. ✅ New visitors create records in `h2s_tracking_visitors`
2. ✅ Unique user count increases with new visitors
3. ✅ Page views show accurate counts (not stuck at 1)
4. ✅ Tracking health widget shows green "Tracking Active ✓"
5. ✅ `/api/track-ping` returns correct health status
6. ✅ Both dashboards show consistent metrics
7. ✅ No foreign key constraint violations
8. ✅ Events write successfully to Database 1
9. ✅ All endpoints query Database 1 (not Database 2)
10. ✅ Event types are normalized (lowercase)

---

## 📝 DELIVERABLES

After completing the audit and fixes, provide:

1. **Problem Report:**
   - List of all problems found
   - Root cause for each problem
   - Impact of each problem

2. **Fix Report:**
   - Exact changes made to each file
   - Code snippets showing before/after
   - Explanation of why each fix works

3. **Verification Report:**
   - Results of each verification step
   - Test cases run
   - Database state after fixes
   - Screenshots or logs showing fixes working

4. **Remaining Issues:**
   - Any issues that couldn't be fixed
   - Recommended next steps
   - Potential improvements

---

## 🚨 CRITICAL NOTES

1. **DO NOT** change tracking logic or frontend tracking code without understanding impact
2. **DO NOT** write to Database 2 unless explicitly required
3. **DO** test every fix with real database queries
4. **DO** verify foreign key constraints are satisfied
5. **DO** ensure visitor upsert happens before event insert
6. **DO** use Database 1 (`getSupabaseDb1()`) for all tracking operations
7. **DO** normalize event types to lowercase
8. **DO** verify both dashboards show consistent data after fixes

---

## 📚 KEY FILES TO EXAMINE

1. `backend/app/api/track/route.ts` - Event ingestion
2. `backend/app/api/v1/route.ts` - Analytics endpoints
3. `backend/lib/supabase.ts` - Database connections
4. `funnel-track.html` - Analytics dashboard
5. `Dashboard.html` - Main dashboard (Offer Builder performance section)
6. `backend/add_tracking_tables.sql` - Database schema reference

---

**START HERE:** Begin by examining the database state, then verify each endpoint, then test the data flow end-to-end.


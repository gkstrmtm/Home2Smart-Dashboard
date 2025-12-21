# Complete Tracking System Audit & Solution Map

## 🎯 OBJECTIVE

A new agent needs to audit the entire tracking system, identify all inconsistencies and problems, and map out precise solutions. This document provides complete context for understanding the system architecture, current issues, and expected behavior.

---

## 📋 SYSTEM OVERVIEW

### Architecture

**Two Separate Backends:**
1. **Database 1 Backend** (Primary tracking system)
   - URL: `https://backend-rlg3ffco6-tabari-ropers-projects-6f2e090b.vercel.app`
   - Database: Database 1 (Supabase)
   - Tables: `h2s_tracking_events`, `h2s_tracking_visitors`
   - Purpose: Main event tracking and analytics

2. **Database 2 Backend** (Legacy/Secondary)
   - URL: `https://h2s-backend-nrgjyhn31-tabari-ropers-projects-6f2e090b.vercel.app` (old, may be deprecated)
   - Database: Database 2 (Supabase)
   - Tables: `Meta_Pixel_Events` (legacy format)
   - Purpose: Legacy tracking (may still be used by some endpoints)

**Frontend Files:**
- `funnel-track.html` - Analytics dashboard
- `Dashboard.html` - Main dashboard (has Offer Builder with performance tracking)

---

## 🗄️ DATABASE SCHEMA (Database 1 - PRIMARY)

### Table: `h2s_tracking_visitors`
**Purpose:** Stores unique visitor records. **CRITICAL:** Must exist BEFORE events are inserted (foreign key constraint).

**Schema:**
```sql
- visitor_id (TEXT, PRIMARY KEY, UUID)
- first_seen_at (TIMESTAMP)
- last_seen_at (TIMESTAMP)
- first_utm_source (TEXT, nullable)
- first_utm_campaign (TEXT, nullable)
- last_utm_source (TEXT, nullable)
- last_utm_campaign (TEXT, nullable)
- last_referrer (TEXT, nullable)
- device_type (TEXT, nullable)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

**Consistency Rules:**
- Every `visitor_id` in `h2s_tracking_events` MUST exist in `h2s_tracking_visitors`
- Visitor record is created/upserted on FIRST event from that visitor
- `first_seen_at` = timestamp of first event
- `last_seen_at` = timestamp of most recent event (updated on each event)

### Table: `h2s_tracking_events`
**Purpose:** Stores all tracking events (page views, clicks, purchases, etc.)

**Schema:**
```sql
- event_id (TEXT, PRIMARY KEY, UUID)
- event_type (TEXT, lowercase normalized: "page_view", "click", "purchase", etc.)
- event_name (TEXT, original event type for compatibility)
- visitor_id (TEXT, FOREIGN KEY → h2s_tracking_visitors.visitor_id)
- session_id (TEXT, UUID per browser session)
- occurred_at (TIMESTAMP, ISO format)
- page_url (TEXT, nullable)
- page_path (TEXT, nullable, extracted from page_url)
- referrer (TEXT, nullable)
- user_agent (TEXT, nullable)
- utm_source (TEXT, nullable)
- utm_medium (TEXT, nullable)
- utm_campaign (TEXT, nullable)
- utm_term (TEXT, nullable)
- utm_content (TEXT, nullable)
- element_id (TEXT, nullable, for click events)
- element_text (TEXT, nullable, for click events)
- metadata (TEXT, JSON string, nullable)
- revenue_amount (DECIMAL, nullable, for purchase events)
- order_id (TEXT, nullable)
- customer_email (TEXT, nullable)
- customer_phone (TEXT, nullable)
- dedupe_key (TEXT, nullable, for deduplication)
- created_at (TIMESTAMP)
```

**Consistency Rules:**
- `event_type` MUST be lowercase (backend normalizes automatically)
- `visitor_id` MUST exist in `h2s_tracking_visitors` BEFORE insert
- `occurred_at` MUST be valid ISO timestamp
- `session_id` is generated per browser session (stored in sessionStorage)

---

## 🔌 API ENDPOINTS

### Backend: `backend-rlg3ffco6-tabari-ropers-projects-6f2e090b.vercel.app`

#### 1. `/api/track` (POST)
**Purpose:** Receives tracking events from frontend

**Request Format:**
```json
{
  "event_type": "page_view",
  "visitor_id": "uuid-here",
  "session_id": "uuid-here",
  "occurred_at": "2025-01-16T12:00:00.000Z",
  "page_url": "https://home2smart.com/page",
  "page_path": "/page",
  "referrer": "https://google.com",
  "user_agent": "Mozilla/5.0...",
  "utm_source": "google",
  "utm_campaign": "campaign_name",
  // ... other fields
}
```

**Response Format:**
```json
{
  "ok": true,
  "event_id": "uuid-here"
}
```

**CRITICAL BEHAVIOR:**
1. Extract `visitor_id` from payload
2. **UPSERT visitor record FIRST** in `h2s_tracking_visitors` (foreign key requirement)
3. Then insert event into `h2s_tracking_events`
4. If visitor upsert fails, log warning but continue (non-fatal)
5. If event insert fails due to foreign key constraint, return error

**File Location:** `backend/app/api/track/route.ts`

---

#### 2. `/api/track-ping` (GET)
**Purpose:** Health check endpoint for tracking system

**Expected Response:**
```json
{
  "ok": true,
  "healthy": true,  // true if events received in last few minutes
  "last_event_mins": 5,  // Minutes since last event
  "total_events_24h": 150,  // Total events in last 24 hours
  "total_meta_24h": 80,  // Meta Pixel events in last 24h
  "message": "All systems operational"
}
```

**Status Logic:**
- `healthy: true` if events received in last 5-10 minutes
- `healthy: false` if no events in last 10+ minutes (degraded)
- `ok: false` if backend error

**File Location:** Needs to be verified/created

---

#### 3. `/api/v1?action=meta_pixel_events` (GET)
**Purpose:** Get aggregated Meta Pixel event data

**Expected Response:**
```json
{
  "ok": true,
  "meta_pixel_events": {
    "summary": {
      "total_events": 250,
      "unique_users": 45,
      "unique_sessions": 50,
      "total_revenue": 0.00,
      "latest_event_at": "2025-01-16T12:00:00.000Z",
      "by_event_type": {
        "page_view": { "count": 120 },
        "view_content": { "count": 80 },
        "lead": { "count": 30 },
        "purchase": { "count": 20 }
      },
      "by_page_type": {
        "/bundles": 50,
        "/tvmounting": 30,
        "/cameras": 20
      },
      "top_page_path": "/bundles",
      "top_page_path_count": 50
    }
  }
}
```

**Query Logic:**
- Query `h2s_tracking_events` table from Database 1
- Aggregate by `event_type`, `page_path`, `visitor_id`
- Calculate unique users (distinct `visitor_id`)
- Calculate unique sessions (distinct `session_id`)
- Count `page_view` + `view_content` = total page views
- Count `lead` + `complete_registration` = total leads
- Count `purchase` events = total orders

**File Location:** `backend/app/api/v1/route.ts` (case: `meta_pixel_events`)

---

#### 4. `/api/v1?action=revenue` (GET)
**Purpose:** Get revenue analytics

**Expected Response:**
```json
{
  "ok": true,
  "revenue": {
    "total_revenue": 5000.00,
    "total_orders": 25,
    "average_order_value": 200.00
  }
}
```

**Query Logic:**
- Sum `revenue_amount` from `h2s_tracking_events` where `event_type = 'purchase'`
- Count purchase events = total orders
- Calculate average order value

**File Location:** `backend/app/api/v1/route.ts` (case: `revenue`)

---

#### 5. `/api/v1?action=cohorts` (GET)
**Purpose:** Get user cohort data

**Expected Response:**
```json
{
  "ok": true,
  "cohorts": {
    "total_users": 100,
    "user_cohorts": {
      "customer": 30,
      "lead": 50,
      "visitor": 20
    }
  }
}
```

**File Location:** `backend/app/api/v1/route.ts` (case: `cohorts`)

---

#### 6. `/api/v1?action=funnel` (GET)
**Purpose:** Get funnel conversion data

**File Location:** `backend/app/api/v1/route.ts` (case: `funnel`)

---

#### 7. `/api/v1?action=users&limit=10` (GET)
**Purpose:** Get top users by activity/value

**File Location:** `backend/app/api/v1/route.ts` (case: `users`)

---

## 🎨 FRONTEND CONFIGURATION

### funnel-track.html

**API Configuration:**
```javascript
const API_HOST = 'https://backend-rlg3ffco6-tabari-ropers-projects-6f2e090b.vercel.app';
const TRACK_API = `${API_HOST}/api/track`;
const TRACK_PING_API = `${API_HOST}/api/track-ping`;
const API_BASE = `${API_HOST}/api/v1`;
```

**Endpoint Calls:**
- KPIs: `${API_BASE}?action=revenue`, `${API_BASE}?action=cohorts`
- Meta Pixel: `${API_BASE}?action=meta_pixel_events`
- Funnel: `${API_BASE}?action=funnel`
- Users: `${API_BASE}?action=users&limit=10`
- AI Insights: `${API_BASE}?action=ai-insights` (POST)

**Tracking Client:**
- Sends events to `${TRACK_API}` on page load and user interactions
- Stores `visitor_id` in `localStorage` (key: `h2s_visitor_id`)
- Stores `session_id` in `sessionStorage` (key: `h2s_session_id`)
- Tracks: `page_view`, `click` (on elements with `data-track` attribute)

**Tracking Status Widget:**
- Calls `${TRACK_PING_API}` every 2 minutes
- Displays health status (healthy/degraded/error)
- Shows last event time, events (24h), meta pixel events (24h)

---

### Dashboard.html

**API Configuration:**
```javascript
const API_URL = 'https://backend-tabari-ropers-projects-6f2e090b.vercel.app/api/v1';
```

**Offer Builder Performance Data:**
- Calls: `${API_URL}?action=meta_pixel_events`
- Displays: Total Events, Unique Users, Page Views, Orders, Leads, Conversion Rate
- **NOTE:** Does NOT display revenue (user requested removal)

---

## ⚠️ KNOWN PROBLEMS & INCONSISTENCIES

### 1. Unique User Count Stuck
**Symptom:** Unique users count stays at 39 (or any fixed number)

**Root Cause:**
- Foreign key constraint violation when inserting events
- Visitor record not created BEFORE event insert
- Events failing silently or being rejected

**Solution (IMPLEMENTED):**
- Visitor upsert happens BEFORE event insert in `/api/track`
- Code location: `backend/app/api/track/route.ts` lines 345-368

**Verification:**
- Check if new `visitor_id` values are being created in `h2s_tracking_visitors`
- Check if events with new `visitor_id` values are being inserted successfully
- Monitor foreign key constraint errors in backend logs

---

### 2. Page Views Showing 1 or Incorrect Count
**Symptom:** Page views shows "1" or very low number despite many visits

**Root Causes:**
- Events not writing to database (tracking endpoint failing)
- Querying wrong database/table
- `event_type` mismatch (looking for "PageView" but stored as "page_view")
- Date filtering excluding events

**Solution:**
- Verify `/api/track` endpoint is receiving and processing events
- Check `meta_pixel_events` endpoint queries `h2s_tracking_events` from Database 1
- Ensure event type normalization (lowercase) matches query logic
- Verify page view calculation: `page_view` + `view_content` events

**Verification:**
- Query `h2s_tracking_events` directly: `SELECT COUNT(*) WHERE event_type IN ('page_view', 'view_content')`
- Check backend logs for event insert success/failure
- Verify frontend tracking client is calling `/api/track` correctly

---

### 3. Tracking Status Widget Shows Error/Degraded
**Symptom:** Widget shows "Tracking Error" or "Tracking Alert ⚠"

**Root Causes:**
- `/api/track-ping` endpoint doesn't exist or is failing
- Backend unreachable
- No events in last 10+ minutes (normal during quiet periods)

**Solution:**
- Verify `/api/track-ping` endpoint exists and returns correct format
- Check backend health and connectivity
- Determine appropriate threshold for "healthy" vs "degraded" (currently ~5-10 minutes)

**Verification:**
- Test endpoint: `curl https://backend-rlg3ffco6-tabari-ropers-projects-6f2e090b.vercel.app/api/track-ping`
- Check response format matches expected structure
- Verify `last_event_mins` calculation logic

---

### 4. Endpoint 404 Errors
**Symptom:** `GET /api/revenue 404`, `GET /api/meta_pixel_events 404`, etc.

**Root Cause:**
- Frontend calling wrong endpoint format
- Backend routes don't match frontend calls

**Solution (IMPLEMENTED):**
- Changed `API_BASE` from `/api` to `/api/v1`
- Updated all fetch calls to use `?action=` format:
  - `/api/revenue` → `/api/v1?action=revenue`
  - `/api/meta_pixel_events` → `/api/v1?action=meta_pixel_events`
  - etc.

**Verification:**
- Check `funnel-track.html` all endpoints use `/api/v1?action=...` format
- Verify backend `route.ts` has matching action cases

---

### 5. Data Inconsistency Between Dashboards
**Symptom:** `Dashboard.html` shows different metrics than `funnel-track.html`

**Root Cause:**
- Different endpoints being called
- Different database queries
- Different calculation logic

**Solution:**
- Ensure both use same endpoint: `/api/v1?action=meta_pixel_events`
- Verify both query Database 1 (`h2s_tracking_events`)
- Align metric calculation logic

**Verification:**
- Compare KPI calculations between both dashboards
- Verify both query same database/table

---

### 6. Revenue Display (Removed)
**Symptom:** User doesn't want revenue displayed to VAs

**Solution (IMPLEMENTED):**
- Removed "Total Revenue" and "Avg Order Value" from `Dashboard.html` Offer Builder performance section
- Revenue data still fetched but not displayed

**Verification:**
- Check `Dashboard.html` does not display revenue metrics
- Verify `funnel-track.html` still shows revenue (different audience)

---

## ✅ EXPECTED BEHAVIOR

### Database Consistency

1. **Visitor-Event Relationship:**
   - Every event has a valid `visitor_id` that exists in `h2s_tracking_visitors`
   - No orphaned events (events with non-existent `visitor_id`)
   - Visitor record created on first event from that visitor

2. **Event Type Normalization:**
   - All `event_type` values are lowercase
   - `event_name` preserves original format for compatibility
   - Queries check both formats if needed

3. **Unique User Counting:**
   - Count distinct `visitor_id` values in `h2s_tracking_events`
   - Should increase as new visitors arrive
   - Should match count in `h2s_tracking_visitors`

4. **Page View Counting:**
   - Sum of `event_type = 'page_view'` + `event_type = 'view_content'`
   - Should match total page visits across all pages

5. **Session Counting:**
   - Count distinct `session_id` values
   - Each browser session gets new `session_id`
   - Sessions expire when browser closes

---

### Tracking Status Widget

**Healthy State:**
- Green indicator
- "Tracking Active ✓"
- "Connected" backend status
- "Just now" or "X mins ago" for last event
- Shows metrics: Events (24h), Meta Pixel (24h)
- Message: "✓ All systems operational • X events tracked today"

**Degraded State:**
- Yellow/orange indicator
- "Tracking Alert ⚠"
- "Degraded" backend status
- Warning message about no recent events
- Hides metrics grid

**Error State:**
- Red indicator
- "Tracking Error ✗" or "Connection Error ✗"
- "Error" or "Offline" backend status
- Error message about backend unreachable
- Hides metrics grid

---

## 🔍 AUDIT CHECKLIST

### Phase 1: Database Verification

- [ ] Verify `h2s_tracking_visitors` table exists and has correct schema
- [ ] Verify `h2s_tracking_events` table exists and has correct schema
- [ ] Check foreign key constraint exists: `h2s_tracking_events.visitor_id → h2s_tracking_visitors.visitor_id`
- [ ] Count total visitors: `SELECT COUNT(*) FROM h2s_tracking_visitors`
- [ ] Count total events: `SELECT COUNT(*) FROM h2s_tracking_events`
- [ ] Check for orphaned events: `SELECT COUNT(*) FROM h2s_tracking_events e LEFT JOIN h2s_tracking_visitors v ON e.visitor_id = v.visitor_id WHERE v.visitor_id IS NULL`
- [ ] Verify event type normalization: `SELECT DISTINCT event_type FROM h2s_tracking_events` (should all be lowercase)
- [ ] Check recent events: `SELECT * FROM h2s_tracking_events ORDER BY occurred_at DESC LIMIT 10`
- [ ] Count unique users: `SELECT COUNT(DISTINCT visitor_id) FROM h2s_tracking_events`
- [ ] Count unique sessions: `SELECT COUNT(DISTINCT session_id) FROM h2s_tracking_events`

---

### Phase 2: Endpoint Verification

- [ ] Test `/api/track` (POST): Send test event, verify it's inserted
- [ ] Test `/api/track-ping` (GET): Verify response format and health logic
- [ ] Test `/api/v1?action=meta_pixel_events`: Verify response structure and data accuracy
- [ ] Test `/api/v1?action=revenue`: Verify revenue calculations
- [ ] Test `/api/v1?action=cohorts`: Verify cohort data
- [ ] Test `/api/v1?action=funnel`: Verify funnel data
- [ ] Test `/api/v1?action=users&limit=10`: Verify user list

**Test Event Payload:**
```json
{
  "event_type": "page_view",
  "visitor_id": "test-visitor-" + Date.now(),
  "session_id": "test-session-" + Date.now(),
  "occurred_at": new Date().toISOString(),
  "page_url": "https://home2smart.com/test",
  "page_path": "/test"
}
```

---

### Phase 3: Frontend Verification

- [ ] Verify `funnel-track.html` API endpoints match backend structure
- [ ] Verify `Dashboard.html` API endpoints match backend structure
- [ ] Test tracking client in browser console: Check if events are being sent
- [ ] Verify `visitor_id` stored in `localStorage.getItem('h2s_visitor_id')`
- [ ] Verify `session_id` stored in `sessionStorage.getItem('h2s_session_id')`
- [ ] Check browser Network tab: Verify POST requests to `/api/track` are succeeding
- [ ] Verify Tracking Status Widget displays correctly
- [ ] Test widget health check: Verify it calls `/api/track-ping` every 2 minutes

---

### Phase 4: Data Flow Verification

1. **Event Creation Flow:**
   - [ ] User visits page → `page_view` event triggered
   - [ ] Frontend creates/retrieves `visitor_id` from localStorage
   - [ ] Frontend creates/retrieves `session_id` from sessionStorage
   - [ ] Frontend sends POST to `/api/track`
   - [ ] Backend upserts visitor record FIRST
   - [ ] Backend inserts event record
   - [ ] Event appears in database

2. **Analytics Query Flow:**
   - [ ] Dashboard loads → Calls `/api/v1?action=meta_pixel_events`
   - [ ] Backend queries `h2s_tracking_events` from Database 1
   - [ ] Backend aggregates data (unique users, page views, etc.)
   - [ ] Frontend receives and displays data

3. **Health Check Flow:**
   - [ ] Tracking widget calls `/api/track-ping`
   - [ ] Backend checks last event timestamp
   - [ ] Backend calculates `last_event_mins`
   - [ ] Backend returns health status
   - [ ] Widget updates UI based on status

---

### Phase 5: Consistency Checks

- [ ] Unique users count matches between:
  - `SELECT COUNT(*) FROM h2s_tracking_visitors`
  - `SELECT COUNT(DISTINCT visitor_id) FROM h2s_tracking_events`
  - Dashboard displayed value

- [ ] Page views count matches:
  - Manual query: `SELECT COUNT(*) FROM h2s_tracking_events WHERE event_type IN ('page_view', 'view_content')`
  - Dashboard displayed value

- [ ] Recent events are being recorded:
  - Check `SELECT MAX(occurred_at) FROM h2s_tracking_events` (should be within last few minutes during active usage)

- [ ] No duplicate events (if deduplication is implemented):
  - Check for events with same `dedupe_key` or same `event_id`

---

## 🛠️ SOLUTION MAPPING

### If Unique Users Stuck:
1. Verify visitor upsert happens BEFORE event insert
2. Check for foreign key constraint errors in logs
3. Test with new `visitor_id` to see if it creates new visitor record
4. Monitor database: Check if `h2s_tracking_visitors` count increases

### If Page Views Incorrect:
1. Verify events are being inserted: Check `h2s_tracking_events` table
2. Verify query logic: Should sum `page_view` + `view_content`
3. Check event type normalization: All should be lowercase
4. Verify date filtering: Should include recent events

### If Endpoints 404:
1. Verify frontend uses `/api/v1?action=...` format
2. Verify backend has matching action cases in `route.ts`
3. Check backend deployment: Ensure latest code is deployed

### If Tracking Widget Shows Error:
1. Verify `/api/track-ping` endpoint exists
2. Test endpoint manually: `curl https://backend-rlg3ffco6-tabari-ropers-projects-6f2e090b.vercel.app/api/track-ping`
3. Check response format matches expected structure
4. Verify `last_event_mins` calculation logic

### If Data Inconsistent:
1. Verify both dashboards use same endpoint
2. Verify both query same database/table
3. Compare calculation logic between endpoints
4. Check for caching issues

---

## 📝 NOTES FOR NEW AGENT

1. **Start with Database:** Verify schema and data first, then trace to endpoints

2. **Test Endpoints Individually:** Don't assume endpoints work - test each one

3. **Check Logs:** Backend logs will show errors (foreign key violations, insert failures, etc.)

4. **Verify Foreign Key Order:** Visitor upsert MUST happen before event insert

5. **Event Type Consistency:** All `event_type` should be lowercase in database

6. **Two Backends:** Be aware there are two separate backend deployments - verify which one is being used

7. **No Code Changes Yet:** First complete audit, then propose solutions

8. **Document Findings:** Create a findings document before proposing fixes

---

## 🎯 SUCCESS CRITERIA

The system is working correctly when:

1. ✅ New visitors create new records in `h2s_tracking_visitors`
2. ✅ Events are successfully inserted into `h2s_tracking_events`
3. ✅ No foreign key constraint violations
4. ✅ Unique user count increases as new visitors arrive
5. ✅ Page views accurately reflect total page visits
6. ✅ All endpoints return 200 OK (not 404)
7. ✅ Tracking Status Widget shows "Healthy" when events are recent
8. ✅ Data is consistent between `Dashboard.html` and `funnel-track.html`
9. ✅ Metrics update in real-time as events occur

---

**END OF AUDIT DOCUMENT**

This document should give a new agent complete context to understand the system, identify problems, and map out solutions without needing to ask clarifying questions.



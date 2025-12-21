# Production Analytics Tracking Fix - Complete Summary

## DELIVERABLES

### 1. Root Cause for 404
**Issue**: Route exists but GET handler was checking for `fn` parameter, causing 404 when accessed directly.

**Proof**: 
- Added GET handler that returns route proof when no `fn` parameter
- Returns: `{ ok: true, route: '/api/track', commit: <sha>, ts: <timestamp>, request_id: <uuid> }`
- Test: `curl -i https://h2s-backend.vercel.app/api/track` should return 200

**Vercel Settings Check**:
- If repo is monorepo, ensure Vercel Root Directory is set to `backend`
- Verify by checking GET response contains `commit` field (proves correct deployment)

### 2. Full Updated route.ts Code
**File**: `backend/app/api/track/route.ts`

**Key Changes**:
- **GET Handler**: Returns route proof with commit SHA
- **POST Handler**: Completely rewritten with deterministic logic:
  1. Always generates/recover visitor_id before writing events
  2. Upserts visitor (handles race conditions)
  3. Inserts event (INSERT ONLY, no upsert)
  4. Attempts identity linking (non-blocking)
  5. Returns comprehensive response with request_id, visitor_id, customer_id, inserted_event_id, warnings
  6. Sets cookie fallback in production

**Observability**:
- Every request logs: request_id, method, route, visitor_id validity, payload keys
- Supabase errors include: code, message, details, hint
- Never returns generic 400 without details

### 3. SQL Migrations Required
**File**: `backend/migrations/fix_tracking_schema.sql`

**Changes**:
1. **Identity Linking Table**: `h2s_customer_identities`
   - Maps email/phone to customer_id
   - Unique constraint on (identity_type, identity_value_normalized)
   - Helper function: `normalize_identity()`

2. **Visitors Table**: `h2s_tracking_visitors`
   - Migrate visitor_id from TEXT to UUID
   - Add user_agent, ip_hash columns
   - Ensure proper indexes

3. **Events Table**: `h2s_tracking_events`
   - Migrate event_id and visitor_id to UUID
   - Add id (primary key), event_ts, properties (JSONB), customer_id
   - **REMOVE any unique constraints on visitor_id** (allows multiple events per visitor)
   - Ensure foreign key to visitors table

**Run Migration**:
```sql
-- Execute in Supabase SQL Editor
-- File: backend/migrations/fix_tracking_schema.sql
```

### 4. Client-Side Updates (PART 4 - Pending)
**Status**: Needs implementation in frontend tracking code

**Requirements**:
1. Single source of truth for visitor_id:
   - Read cookie/localStorage on first load
   - If missing, generate immediately (before attaching scroll listeners)
   - Persist to both cookie and localStorage

2. Ensure every event payload includes visitor_id

3. Lightweight queue:
   - If visitor_id not ready, queue events
   - Flush queue once visitor_id is ready

**Files to Update**:
- `GLOBAL-TRACKING-HEADER-FIXED.html` (or equivalent)
- Any page-specific tracking code

### 5. Verification Script
**File**: `test_tracking_fix.js`

**Tests**:
1. Routing proof (GET)
2. Visitor persistence (POST with visitor_id)
3. Event writes (multiple events, same visitor)
4. Identity linking (email/phone)
5. Early events (auto-generate visitor_id)

**Run**:
```bash
node test_tracking_fix.js
```

## DEPLOYMENT STEPS

1. **Run SQL Migration**:
   - Open Supabase SQL Editor
   - Execute `backend/migrations/fix_tracking_schema.sql`

2. **Deploy Backend**:
   ```bash
   cd backend
   git add app/api/track/route.ts
   git commit -m "Fix tracking: deterministic visitor_id, identity linking, observability"
   git push origin main
   ```

3. **Verify Deployment**:
   ```bash
   # Test routing proof
   curl -i https://h2s-backend.vercel.app/api/track
   
   # Run full test suite
   node test_tracking_fix.js
   ```

4. **Update Client-Side** (PART 4):
   - Implement visitor_id persistence in global tracking header
   - Test early events (scroll, page_view) work correctly

## KEY IMPROVEMENTS

1. **No More 404s**: GET handler proves route exists
2. **Deterministic Visitor ID**: Always generated/recovered before events
3. **No Lost Events**: Identity linking failures don't block event insertion
4. **Comprehensive Observability**: Every request logged with request_id
5. **Proper Error Handling**: Never generic 400s, always detailed errors
6. **Cookie Fallback**: Visitor ID persisted in cookie for cross-session tracking

## TESTING CHECKLIST

- [ ] GET /api/track returns 200 with route proof
- [ ] POST /api/track with visitor_id persists correctly
- [ ] POST /api/track without visitor_id generates one
- [ ] Multiple events for same visitor_id all insert
- [ ] Identity linking works (email/phone -> customer_id)
- [ ] Early events (scroll, page_view) work without visitor_id
- [ ] Cookie is set in production
- [ ] All errors include request_id and details


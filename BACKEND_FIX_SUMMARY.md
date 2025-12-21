# Backend Foreign Key Constraint Fix

## 🐛 Problem
- Visitor auto-creation was silently failing
- Code was catching errors but continuing anyway
- Events were being inserted without visitor records
- Foreign key constraint `h2s_tracking_events_visitor_id_fkey` was being violated
- Stuck at 39 visitors because events couldn't be inserted

## ✅ Fixes Applied

### 1. **Fixed Visitor Check** (Line 349)
- **Before:** Used `.single()` which throws error if visitor doesn't exist
- **After:** Use `.maybeSingle()` which returns null if no match (no error)

### 2. **Made Visitor Creation Required** (Line 400-403)
- **Before:** Errors were caught and ignored - code continued to event insert
- **After:** Visitor creation MUST succeed before event insert
- Returns proper error if visitor creation fails

### 3. **Added Race Condition Handling** (Line 423-443)
- Handles case where visitor is created by concurrent request
- Detects duplicate key error (code 23505)
- Retries with update instead of insert

### 4. **Added UUID Validation** (Line 308-325)
- Validates visitor_id and session_id are valid UUID v4 format
- Rejects invalid UUIDs before attempting database operations
- Prevents foreign key violations from invalid IDs

### 5. **Improved Error Messages**
- All errors now include detailed messages
- Logs full error details for debugging
- Returns proper HTTP status codes

## 📋 Changes Made

**File:** `backend/app/api/track/route.ts`

1. ✅ Changed `.single()` to `.maybeSingle()` for visitor check
2. ✅ Made visitor creation required (no silent failures)
3. ✅ Added UUID format validation
4. ✅ Added race condition handling for concurrent requests
5. ✅ Improved error handling and logging

## 🚀 Expected Results

After deployment:
- ✅ Visitor records will be created successfully
- ✅ Events will insert without foreign key violations
- ✅ Visitor count will increase past 39
- ✅ Invalid UUIDs will be rejected with clear errors
- ✅ Proper error messages for debugging

## 🧪 Testing

Run verification:
```bash
node test-tracking-verification.js
```

Should now see:
- ✅ Tracking API: PASS
- ✅ Events successfully inserted
- ✅ Clear error messages for invalid UUIDs


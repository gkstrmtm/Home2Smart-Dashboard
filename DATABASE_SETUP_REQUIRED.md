# ⚠️ CRITICAL: Database Tables Missing

## 🚨 Problem

The backend code is trying to insert into `h2s_tracking_visitors` and `h2s_tracking_events` tables, but these tables **may not exist** in your Supabase database.

This is why you're getting:
```
foreign key constraint "h2s_tracking_events_visitor_id_fkey" violation
```

## ✅ Solution

**Run this SQL in your Supabase SQL Editor:**

1. Go to Supabase Dashboard → SQL Editor
2. Copy and paste the contents of `backend/create_h2s_tracking_tables.sql`
3. Click "Run" to create the tables

## 📋 Tables Created

1. **`h2s_tracking_visitors`**
   - Primary key: `visitor_id` (TEXT/UUID)
   - Tracks first/last seen, UTM attribution, customer identity
   - Must exist before events (foreign key requirement)

2. **`h2s_tracking_events`**
   - Primary key: `event_id` (TEXT/UUID)
   - Foreign key: `visitor_id` → `h2s_tracking_visitors.visitor_id`
   - Stores all tracking events

## 🔍 Verification

After running the SQL:

1. Check Supabase Table Editor - you should see both tables
2. Run verification test:
   ```bash
   node verify-backend-fix.js
   ```
3. Should now see: ✅ Test 1 (Valid UUID): PASS

## 🎯 Why This Happened

The `add_tracking_tables.sql` file only creates the old `Meta_Pixel_Events` table, not the new `h2s_tracking_visitors` and `h2s_tracking_events` tables that the backend code expects.

**Next Step:** Run the SQL migration, then test again.


# Vercel Environments Setup

## The Problem
You have **two Vercel environments**:
1. **Deployment URL** (has new code): `https://backend-2fajdv2tu-tabari-ropers-projects-6f2e090b.vercel.app`
2. **Production URL** (has old code): `https://h2s-backend.vercel.app`

## What You Need to Do

### Step 1: Identify Your Vercel Projects
1. Go to Vercel Dashboard
2. You should see two projects:
   - One that deploys to `h2s-backend.vercel.app` (Production)
   - One that deployed to the long URL (Deployment/Preview)

### Step 2: Check Environment Variables in BOTH Projects

**For Production Project (`h2s-backend.vercel.app`):**
1. Go to Vercel Dashboard → Production Project → Settings → Environment Variables
2. Verify:
   - `SUPABASE_URL` = `https://ulbzmgmxrqyipclrbohi.supabase.co`
   - `SUPABASE_SERVICE_KEY` = Your service_role key (not anon key)
   - `SUPABASE_URL_DB1` = (optional, if using separate DB)
   - `SUPABASE_SERVICE_KEY_DB1` = (optional, if using separate DB)

**For Deployment/Preview Project:**
1. Go to Vercel Dashboard → Deployment Project → Settings → Environment Variables
2. Verify the same variables are set

### Step 3: Deploy New Code to Production

**Option A: Deploy from the deployment project to production**
```bash
cd backend
vercel --prod
```

**Option B: Update production project to use new code**
1. Make sure production project is connected to the same GitHub repo
2. Push changes and let Vercel auto-deploy
3. Or manually trigger a deployment

### Step 4: Verify Both Environments Use Same Supabase Project

Both environments should point to:
- **Supabase URL**: `https://ulbzmgmxrqyipclrbohi.supabase.co`
- **Tables exist**: ✅ Confirmed (visitors_table and events_table both exist)

## Quick Test After Setup

Run this to test production:
```bash
node test-backend-supabase-url.js
```

If it works, you should see:
- ✅ NEW CODE: Backend is running updated code
- ✅ SUCCESS! Visitor and event created successfully!

## Common Issues

### Issue: Production still has old code
**Fix**: Deploy new code to production environment

### Issue: Different Supabase URLs in different environments
**Fix**: Make sure both environments have `SUPABASE_URL = https://ulbzmgmxrqyipclrbohi.supabase.co`

### Issue: Wrong service key
**Fix**: Make sure both use `SUPABASE_SERVICE_KEY` (service_role key), not anon key


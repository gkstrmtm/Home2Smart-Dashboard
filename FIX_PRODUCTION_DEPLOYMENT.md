# Fix Production Deployment

## Current Situation
- ✅ Tables exist in Supabase: `https://ulbzmgmxrqyipclrbohi.supabase.co`
- ✅ New code is deployed to: `backend-2fajdv2tu-tabari-ropers-projects-6f2e090b.vercel.app`
- ❌ Production URL still has old code: `h2s-backend.vercel.app`

## The Problem
`h2s-backend.vercel.app` is either:
1. A custom domain on a different Vercel project
2. A completely different Vercel project

## Solution Steps

### Step 1: Find the Production Project
1. Go to Vercel Dashboard
2. Search for projects or check domains
3. Find which project has `h2s-backend.vercel.app` as its domain
4. Note the project name

### Step 2: Verify Environment Variables
In the production project (`h2s-backend.vercel.app`):
1. Go to Settings → Environment Variables
2. Verify:
   - `SUPABASE_URL` = `https://ulbzmgmxrqyipclrbohi.supabase.co`
   - `SUPABASE_SERVICE_KEY` = Your service_role key (NOT anon key)
3. If missing or wrong, add/update them
4. **Redeploy** after changing env vars

### Step 3: Deploy New Code to Production
**Option A: If production project is connected to same GitHub repo**
```bash
# Just push to main branch and Vercel will auto-deploy
git push origin main
```

**Option B: Manual deployment**
```bash
cd backend
vercel --prod
# Select the production project when prompted
```

**Option C: Link and deploy**
```bash
cd backend
vercel link  # Link to the production project
vercel --prod
```

### Step 4: Verify It Works
After deployment, test:
```bash
node test-backend-supabase-url.js
```

You should see:
- ✅ NEW CODE: Backend is running updated code
- ✅ SUCCESS! Visitor and event created successfully!

## Quick Checklist
- [ ] Found the Vercel project for `h2s-backend.vercel.app`
- [ ] Verified `SUPABASE_URL` = `https://ulbzmgmxrqyipclrbohi.supabase.co`
- [ ] Verified `SUPABASE_SERVICE_KEY` = service_role key (not anon)
- [ ] Deployed new code to production project
- [ ] Tested and confirmed it works


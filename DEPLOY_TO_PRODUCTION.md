# Deploy Backend to Production

## The Issue
- ✅ Tables exist in Supabase: `https://ulbzmgmxrqyipclrbohi.supabase.co`
- ✅ New code is deployed to: `backend-2fajdv2tu-tabari-ropers-projects-6f2e090b.vercel.app`
- ❌ Production URL is still on old code: `https://h2s-backend.vercel.app`

## You Have Two Vercel Environments

### Option 1: Deploy to Production Project
1. Find which Vercel project `h2s-backend.vercel.app` belongs to
2. Deploy the backend code to that project

### Option 2: Update Production Domain
1. Point `h2s-backend.vercel.app` to the new deployment
2. Or use the new deployment URL directly

## Steps to Deploy

### Step 1: Identify Production Vercel Project
1. Go to Vercel Dashboard
2. Look for project with domain `h2s-backend.vercel.app`
3. Note the project name

### Step 2: Check Environment Variables
In the production Vercel project, verify:
- `SUPABASE_URL` = `https://ulbzmgmxrqyipclrbohi.supabase.co`
- `SUPABASE_SERVICE_KEY` = service_role key (not anon key)
- `SUPABASE_URL_DB1` = (if using separate DB, otherwise leave empty)
- `SUPABASE_SERVICE_KEY_DB1` = (if using separate DB, otherwise leave empty)

### Step 3: Deploy Backend Code
From the backend directory:
```bash
cd backend
vercel --prod
```

Or if it's a different project:
```bash
cd backend
vercel link  # Link to the production project
vercel --prod
```

### Step 4: Verify Deployment
After deployment, test:
```bash
node test-backend-supabase-url.js
```

Should see:
- ✅ NEW CODE: Backend is running updated code
- ✅ SUCCESS: Visitor and event created successfully!

## Quick Check: Which Project is Production?

Run this to see all your Vercel projects:
```bash
vercel ls --yes
```

Look for the project that has `h2s-backend.vercel.app` as a domain.


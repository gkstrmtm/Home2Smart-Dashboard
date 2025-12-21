# Vercel Routing Fix - 404 Issue

## Problem
Route `/api/track` returns 404 even though file exists at `backend/app/api/track/route.ts`

## Root Cause
Vercel is not finding the route because the **Root Directory** is not set correctly.

## Solution

### Option 1: Set Vercel Root Directory (Recommended)

1. Go to Vercel Dashboard → Your Project (`h2s-backend`)
2. Go to **Settings** → **General**
3. Find **Root Directory** setting
4. Set it to: `backend`
5. Save and redeploy

### Option 2: Verify Current Root Directory

Check what Vercel thinks the root is:
- If Root Directory is empty or set to `/`, Vercel expects routes at `app/api/track/route.ts`
- If Root Directory is set to `backend`, Vercel expects routes at `backend/app/api/track/route.ts` (which is correct)

### Option 3: Check Build Settings

1. Go to **Settings** → **Build & Development Settings**
2. Verify:
   - **Framework Preset**: Next.js
   - **Root Directory**: `backend`
   - **Build Command**: `npm run build` (or `cd backend && npm run build`)
   - **Output Directory**: `.next` (or leave empty for Next.js)

## Verification

After fixing Root Directory:

```bash
# Test GET (should return 200 with JSON)
curl -i https://h2s-backend.vercel.app/api/track

# Expected response:
# HTTP/1.1 200 OK
# {
#   "ok": true,
#   "route": "/api/track",
#   "commit": "...",
#   "ts": "...",
#   "request_id": "..."
# }
```

## Current File Structure

```
backend/
  app/
    api/
      track/
        route.ts  ← This is the route file
  package.json
  next.config.js
  vercel.json
```

## If Root Directory is NOT set to `backend`:

Vercel will look for routes at:
- `app/api/track/route.ts` (doesn't exist)

But the actual file is at:
- `backend/app/api/track/route.ts` (exists)

## Quick Fix Command (if you have Vercel CLI)

```bash
vercel --prod --cwd backend
```

Or set root directory via CLI:
```bash
vercel env pull
# Then manually set in dashboard
```


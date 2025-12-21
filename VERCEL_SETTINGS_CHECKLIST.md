# Vercel Settings Checklist - Fix 404

## STEP 2: Prove Vercel is serving the backend folder

### Check Root Directory

1. Go to: https://vercel.com/dashboard
2. Select project: **h2s-backend**
3. Go to: **Settings** → **General**
4. Scroll to: **Root Directory**
5. **MUST BE SET TO**: `backend`
   - If empty or `/` → Change to `backend`
   - If already `backend` → Skip to STEP 3

### Verify Deployment

1. Go to: **Deployments** tab
2. Check latest deployment:
   - **Commit**: Should match latest push (includes "STEP 1: GET /api/track")
   - **Status**: Should be "Ready"
   - **Build Log**: Should show `next build` completed successfully

## STEP 3: Verify Route Works

### Using Vercel Logs

1. Go to: **Logs** tab (or **Functions** → **View Logs**)
2. Filter: `/api/track`
3. Open browser: https://h2s-backend.vercel.app/api/track
4. Check logs for: `[TRACK_ROUTE_HIT] GET /api/track`
5. Response should be: `200 OK` with JSON `{ ok: true, route: "api/track", build: "..." }`

### If Still 404

**Root Directory is wrong** - Fix in Settings → General → Root Directory = `backend`

**OR**

**Wrong project** - Verify domain `h2s-backend.vercel.app` points to project `h2s-backend`

## After GET Returns 200

Only then proceed to fix 400 errors in POST handler.


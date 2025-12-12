# H2S Dashboard

This repo contains the static dashboard pages and a Next.js backend app under `backend/`.

## Quick Start (Local)

Requirements:
- Node.js 18+ (recommended 20)
- Vercel CLI (`npm i -g vercel`) if pulling envs from Vercel

Clone and install:

```bash
# Clone
git clone <YOUR_REPO_URL> "H2S Dashboard"
cd "H2S Dashboard"

# Backend setup
cd backend
npm install
npm run build # optional, dev is fine
```

### Environment Variables

Option A: Pull from Vercel (recommended)
```bash
# Authenticate once (opens browser)
vercel login
# Link this folder to the Vercel project (select or provide scope/project)
vercel link --yes
# Pull envs into backend/.env.local
vercel env pull .env.local
```

Option B: Manual
```bash
cp .env.example .env.local
# Fill values for: DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_KEY, OPENAI_API_KEY, CALENDLY_API_KEY
```

Prisma client:
```bash
npx prisma generate
```

Run the app:
```bash
npm run dev
```

## Cursor One-Liners

If you are in Cursor’s terminal:
```bash
# Replace URL and project name as needed
REPO_URL="<YOUR_REPO_URL>"; REPO_DIR="H2S Dashboard"; git clone "$REPO_URL" "$REPO_DIR"; cd "$REPO_DIR"; cd backend; npm install; vercel login; vercel link --yes; vercel env pull .env.local; npx prisma generate; npm run dev
```

If you prefer manual envs (no Vercel):
```bash
REPO_URL="<YOUR_REPO_URL>"; REPO_DIR="H2S Dashboard"; git clone "$REPO_URL" "$REPO_DIR"; cd "$REPO_DIR"; cd backend; npm install; cp .env.example .env.local; npx prisma generate; npm run dev
```

## Notes
- Do not commit any `.env*` files or secrets. They are ignored by `.gitignore`.
- The `backend/` project is a Next.js app with Prisma and Supabase.
- Use `vercel env pull` to replicate production/staging env vars locally.

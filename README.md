# Foodclub

MUJ campus food ordering app. Standalone repo (extracted from MUJFOODCLUB monorepo).

## Supabase

- **Project:** `kblazvxfducwviyyiwde`
- **Dashboard:** https://supabase.com/dashboard/project/kblazvxfducwviyyiwde

## Setup

```bash
cp env.template .env.local
# Edit .env.local with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

## Deploy

- **Vercel:** Connect repo, Root Directory = `.`, set env vars (mujfoodclub project)

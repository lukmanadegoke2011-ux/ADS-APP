# AffiliateHub — Deployment Guide

## Prerequisites

1. A **PostgreSQL database** (free options below)
2. A **Vercel** or **Netlify** account

---

## Step 1: Get a Free PostgreSQL Database

| Provider | Free Tier | Connection String Format |
|----------|-----------|--------------------------|
| [Neon](https://neon.tech) | 512MB, always free | `postgresql://user:pass@host/db?sslmode=require` |
| [Supabase](https://supabase.com) | 500MB, 2 projects | `postgresql://postgres:pass@host:5432/postgres` |
| [Vercel Postgres](https://vercel.com/storage) | 256MB | Auto-populated when linked |
| [Railway](https://railway.app) | $5 free credit | `postgresql://postgres:pass@host:port/railway` |

Copy your connection string — you'll need it in Step 3.

---

## Step 2: Deploy to Vercel

1. Push this code to a **GitHub repository**
2. Go to [vercel.com/new](https://vercel.com/new) → Import your repo
3. In **Environment Variables**, add:
   ```
   DATABASE_URL = postgresql://user:pass@host/db?sslmode=require
   ```
4. Click **Deploy**
5. Vercel auto-detects Next.js — no extra config needed

## Step 2 (Alt): Deploy to Netlify

1. Push this code to a **GitHub repository**
2. Go to [app.netlify.com](https://app.netlify.com) → Add new site → Import from Git
3. Build settings are auto-configured via `netlify.toml`
4. In **Site Settings → Environment Variables**, add:
   ```
   DATABASE_URL = postgresql://user:pass@host/db?sslmode=require
   ```
5. Click **Deploy site**

---

## Step 3: Set Up the Database

After the first deploy, run these commands locally:

```bash
# 1. Clone your repo and install dependencies
git clone <your-repo-url>
cd <your-repo>
npm install

# 2. Create a .env.local file with your database URL
echo 'DATABASE_URL=postgresql://user:pass@host/db?sslmode=require' > .env.local

# 3. Push the database schema (creates all tables)
npx drizzle-kit push

# 4. Seed the database with admin user + sample data
npx tsx scripts/seed.ts
```

This creates:
- Admin account: `admin@gmail.com` / `admin123`
- Sample videos and offers
- App configuration (withdrawal threshold, referral rewards)

---

## Step 4: Verify

1. Open your deployed URL
2. Log in with `admin@gmail.com` / `admin123`
3. You should see the dashboard with stats

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |

---

## Architecture Notes for Serverless

- **Video uploads** are stored as base64 in the database (not on disk), so they persist across serverless function restarts
- **Video file size limit** is 50MB for uploads (stored in DB)
- **External video URLs** (YouTube, CDN links) have no size limit
- **Database connection pool** is configured for serverless (max 5 connections, fast idle timeout)
- **SSL** is auto-detected from the connection string

---

## Updating After Deploy

Any push to your GitHub `main` branch will trigger an automatic redeploy on both Vercel and Netlify.

To update the database schema after code changes:
```bash
npx drizzle-kit push
```

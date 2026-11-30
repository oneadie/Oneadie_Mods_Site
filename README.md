# ONEADIE MODS

Official custom Fabric Minecraft mods catalog built for the **ONEADIE** YouTube channel.

## Stack

- **Framework:** Next.js 16 (App Router, Cache Components, TypeScript)
- **Styling & Motion:** Tailwind CSS v4, Framer Motion (`LazyMotion`), Lucide Icons
- **Backend & Realtime:** Supabase (PostgreSQL + Auth + Storage + Realtime Presence)
- **Deployment:** Vercel

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run [`supabase/schema.sql`](./supabase/schema.sql) in your Supabase SQL Editor (and optionally [`supabase/seed.sql`](./supabase/seed.sql)).
3. In **Supabase Dashboard -> Authentication -> Sign In / Providers**, disable **Enable Sign Ups** and manually create your single administrator account.
4. Copy `.env.example` to `.env.local` and fill in your Supabase keys:
   ```bash
   cp .env.example .env.local
   ```
5. Start the development server:
   ```bash
   npm run dev
   ```

## Hidden Vault Admin

- Protected by an unindexed random route path (not listed in `robots.txt` or `sitemap.xml`).
- Authentication: Email + Password only (no public registration) with server-side rate limiting (5 failed attempts -> 10-minute cooldown).

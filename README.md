# EventMadeEasy — Event Hosting & Onsite Attendance Management Platform

Production-ready full-stack event operations platform built with **Next.js App Router**, **TypeScript (strict)**, **Tailwind CSS**, **Supabase (PostgreSQL + Auth + RLS)**, **Recharts**, and a **Ghana-friendly SMS adapter** (Arkesel, Hubtel, and dev Mock mode).

---

## Core Deliverables Built End-to-End

1. **Onsite Registration** — Rapid walk-in capture at `/kiosk/[eventId]` with duplicate detection and instant ticket generation.
2. **Registration with SMS Notification** — Two-stage automated SMS (`registration` confirmation with `{ticket_code}` online; personalized `welcome` SMS upon physical check-in) via `src/lib/sms.ts`.
3. **Tablets & Stands with Attendance Software** — PIN-protected touch-first Tablet Kiosk (`/kiosk/[eventId]`) featuring Walk-In mode, Express Check-In search, live camera QR scanning (`jsqr`), and hardware sizing calculator on `/book`.
4. **Access to Participant Database** — Searchable & filterable directory (`/admin/events/[id]/participants`) with manual check-in toggle, bulk CSV import, and CSV export (`/api/admin/events/[id]/participants/export`).
5. **Event Report** — Live turnout KPIs, Recharts hourly check-in timeline & registration source mix, SMS delivery summary, and clean Print-to-PDF layout (`/admin/events/[id]/report`).
6. **Post-Event Thank You Message** — Targeted Thank You SMS composer (`/admin/events/[id]/messaging`) with `{name}` / `{event_name}` interpolation, GSM/Unicode segment counter, single test SMS, batch dispatch, `sms_logs` audit trail, and duplicate prevention (`thank_you_sms_sent`).

---

## Quick Setup

### 1. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in your Supabase project keys (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) and generate a random `KIOSK_SESSION_SECRET`.

> Without `.env.local` configured, public pages (`/`, `/events`, `/events/[slug]`) display preview sample events with a setup banner so you can inspect the storefront immediately.

### 2. Run Database Schema & Seed Data

In your **Supabase SQL Editor** (or local Supabase CLI), execute in order:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/seed.sql`

### 3. Bootstrap Your First Admin User

1. Create a user in **Supabase Dashboard -> Authentication -> Users -> Add User** (e.g. `admin@eventmadeeasy.com`).
2. Promote that user in SQL Editor:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'admin@eventmadeeasy.com';
```

3. Sign in at `/admin/login`.

---

## SMS Provider Modes (`src/lib/sms.ts`)

- **Mock Mode** (default when `SMS_PROVIDER=mock` or `SMS_API_KEY` is blank): Logs formatted messages to the server console and marks `sms_logs.status = 'mocked'` so full workflows can be tested immediately without paid credits.
- **Arkesel**: Set `SMS_PROVIDER=arkesel`, `SMS_API_KEY=<your-arkesel-v2-key>`, `SMS_SENDER_ID=EventEasy`.
- **Hubtel**: Set `SMS_PROVIDER=hubtel`, `SMS_API_KEY=<clientId>`, `SMS_API_SECRET=<clientSecret>` (or `clientId:clientSecret` in `SMS_API_KEY`), `SMS_SENDER_ID=EventEasy`.

---

## Development & Verification

```bash
npm run dev
npm run typecheck
npm run lint
npm run build
```

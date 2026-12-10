# Veltrixtoken

Mobile-first token wallet demo built with Next.js App Router, TypeScript, and Tailwind CSS.

Members register, choose a deposit package, submit payment proof (token number, secret code, phone and screenshot), request withdrawals, follow their activity and contact support. An administrator reviews requests at `/admin`. **A deposit credits the wallet 10 times the amount paid: the paid amount plus a 9x promotional bonus.** Each request keeps the amount paid and the bonus in separate columns, and the database checks the arithmetic. An administrator can change the rate or switch the promotion off under "Packages & settings", and every rate change goes to the audit log.

## Backend on Neon
Accounts, balances, requests, tickets and settings live in a Postgres database on Neon. Sign-in is email and password through Neon Auth (Managed Better Auth), and payment screenshots are stored in a private Neon Object Storage bucket and read through short-lived signed URLs. Nothing about a wallet is kept in the browser.

- `neon.ts` declares the services for every branch (Auth on, bucket `deposit-screenshots` private). Apply it with `neon deploy`.
- `db/migrations/0001_init.sql` is the schema: tables, constraints and the SQL functions that move balances. `db/migrations/0002_promotion.sql` adds the promotion columns and replaces the old 1-to-1 credit check with `credit = amount + bonus`. Apply both with `node scripts/db-migrate.mjs`.
- `scripts/e2e.mjs` checks the whole flow against a running server (sign-up, the 10x calculation for seven amounts, duplicate and concurrent approvals, a rejected deposit, the promotion switched off, screenshot, withdrawal, refund). Run `npm start` in one terminal, then `node scripts/e2e.mjs`.

Admin access is a database role, not a passcode. Promote an account with:

```sql
update members set role = 'admin' where email = 'owner@example.com';
```

Then sign in and open `/admin`. Members get a 404 there.

First-time setup: sign in as the admin, then add the payment instructions and (optionally) the WhatsApp number under "Packages & settings". The deposit rate is set on the same tab. No real money is collected or moved.

## Screens
- `/` landing page, `/auth/register`, `/auth/login`
- `/user/home`, `/user/deposit`, `/user/withdraw`, `/user/activity`, `/user/support` (bottom navigation)
- `/admin` (requests with screenshot viewer, packages and settings, members, tickets)
- `/about`, `/faq`, `/contact` (contact form emails via Resend)

## Stack
- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4
- Framer Motion (about, FAQ and contact pages)
- React Hook Form + Zod (contact form)
- Lucide React
- PWA: manifest + service worker + offline fallback

## Setup
1. Install Node.js 20+ and npm.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create env file (optional for demo):
   ```bash
   cp .env.example .env.local
   ```
4. Run dev server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.

## Scripts
- `npm run dev` - start development server
- `npm run lint` - run ESLint
- `npm run build` - production build
- `npm start` - run production server

## Environment variables
See `.env.example`. The wallet needs `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET` and the `AWS_*` storage variables; `neon deploy` and `neon env pull` write them into `.env.local`. The contact form needs the Resend variables.

## Contact form email
Messages from `/contact` are sent through [Resend](https://resend.com).

1. Create a Resend account and an API key.
2. Set these variables, in `.env.local` for local use and in your host's settings for the deployed site:
   - `RESEND_API_KEY` - the API key
   - `CONTACT_TO_EMAIL` - the inbox that receives messages
   - `CONTACT_FROM_EMAIL` - sender address, for example `Veltrixtoken <contact@your-domain.com>`
3. To receive mail at any address, verify your domain in Resend and use it in `CONTACT_FROM_EMAIL`. Without one, the default sender `onboarding@resend.dev` only delivers to the email address of your Resend account.
4. Restart the server (or redeploy), send a test message and check the inbox and spam folder.

If the variables are missing or Resend rejects the message, the form says it was not sent and the server log shows the reason.

## Deployment (Vercel)
1. Push the `veltrixtoken-site` project to Git.
2. Import the project in Vercel.
3. Framework preset: Next.js. Build command: `npm run build`. Install: `npm install`.
4. Configure env vars from `.env.example` as needed.
5. Update domain URLs in `src/app/layout.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`.
6. Deploy and verify routes, manifest, service worker, and contact API.

## Notes
- Reference site (`https://blexx.site/index.php`) was used for layout/UX inspiration only; branding/assets/content are original.
- Accounts, requests and balances are real server data now. Still missing before real money: payment verification, terms and privacy pages, and the legal checks in `plan-neon.md` section 8.

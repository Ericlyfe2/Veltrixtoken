# Veltrixtoken

Mobile-first token wallet demo built with Next.js App Router, TypeScript, and Tailwind CSS.

Members register, choose a deposit package, submit payment proof (token number, secret code, phone and screenshot), request withdrawals, follow their activity and contact support. An administrator reviews requests at `/admin`. **A deposit credits the wallet 10 times the amount paid: the paid amount plus a 9x promotional bonus.** Each request keeps the amount paid and the bonus in separate columns, and the database checks the arithmetic. An administrator can change the rate or switch the promotion off on the admin Promotion page, and every rate change goes to the audit log.

## Backend on Neon
Accounts, balances, requests, tickets and settings live in a Postgres database on Neon. Sign-in is email and password through Neon Auth (Managed Better Auth), and payment screenshots are stored in a private Neon Object Storage bucket and read through short-lived signed URLs. Nothing about a wallet is kept in the browser.

- `neon.ts` declares the services for every branch (Auth on, bucket `deposit-screenshots` private). Apply it with `neon deploy`.
- `db/migrations/0001_init.sql` is the schema: tables, constraints and the SQL functions that move balances. `db/migrations/0002_promotion.sql` adds the promotion columns and replaces the old 1-to-1 credit check with `credit = amount + bonus`. `0003_super_admin.sql` and `0004_admin_extras.sql` add the admin console's tables (wallet ledger, payment methods, FAQs, notifications, website text) and make the ledger and activity log append-only. Apply them all with `node scripts/db-migrate.mjs`.
- `scripts/e2e.mjs` checks the whole flow against a running server (sign-up, the 10x calculation for seven amounts, duplicate and concurrent approvals, a rejected deposit, the promotion switched off, screenshot, withdrawal, refund). Run `npm start` in one terminal, then `node scripts/e2e.mjs`.

## Administrator setup
Admin access is a database role checked on the server. Create the first administrator once, from a terminal, with these variables set privately (in `.env.local` or the shell, never in git):

- `VELTRIX_ADMIN_PHONE` - the administrator's phone number
- `VELTRIX_ADMIN_EMAIL` - the account's email address
- `VELTRIX_ADMIN_BOOTSTRAP_PASSWORD` - a first password
- `VELTRIX_ADMIN_USERNAME` - the name used to sign in (defaults to `owner`)

```bash
node scripts/db-migrate.mjs
node scripts/admin-bootstrap.mjs
```

Then sign in at `/admin/login`. The console stays locked until you replace the first password. Remove `VELTRIX_ADMIN_BOOTSTRAP_PASSWORD` afterwards. Running the script again never resets a password.

Next, add a payment method under "Payment settings" and check the rate under "Promotion". No payment is collected or verified automatically.

## Screens
- `/` landing page, `/auth/register`, `/auth/login`
- `/user/home`, `/user/deposit`, `/user/withdraw`, `/user/activity`, `/user/support` (bottom navigation)
- `/admin/login` admin sign-in (username + password)
- `/admin` Super Admin console (phone and desktop layouts, light and dark): overview, members, wallet management, transactions, deposits, withdrawals, packages, payment settings, promotion, support, website content and FAQ, notifications, reports, activity log, security and access, system health, settings
- `/about`, `/faq`, `/contact` (contact form emails via Resend)

## Stack
- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4
- Framer Motion (admin console, about, FAQ and contact pages)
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
- `node scripts/db-migrate.mjs` - apply the SQL migrations
- `node scripts/admin-bootstrap.mjs` - create or repair the super admin (needs `VELTRIX_ADMIN_*` secrets)
- `node scripts/e2e.mjs` - member and wallet end-to-end checks
- `node scripts/admin-e2e.mjs` - admin API end-to-end checks
- `node scripts/admin-browser.mjs` - admin console checks in a real browser (needs Playwright and Chrome; see the top of the file)

The test scripts write to the database in `.env.local` and clean up after themselves. Point them at a development branch once the site holds real data.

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

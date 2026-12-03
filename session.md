# Veltrixtoken: Project Understanding and Session Log

This file has two parts:

1. **Project understanding** (sections 1 to 11): how the project works. Keep it current when the code changes.
2. **Session log** (section 12): a dated record of everything done in the project. Add to it, don't rewrite it.

Last updated: 2026-12-03

---

## 1. What the project is

Veltrixtoken is a **front-end demo of a digital wallet website**, themed in crimson and white with light and dark modes. It has a marketing site, sign-in and registration screens, a wallet dashboard, a transaction history screen and a contact form, and it is set up as an installable web app (PWA).

It is a demo, not a financial product:

- No database, no real authentication, no blockchain, no payment provider. The one outside service is Resend, which emails contact form messages when it is configured.
- All balances, transactions, metrics and testimonials are hard-coded sample data.
- The only server code is one API route for the contact form.

- Repository root: `veltrixtoken-site/` (the parent folder `Veltrixtoken/` is not part of the repository)
- Remote: `https://github.com/Ericlyfe2/Veltrixtoken.git`, branch `main`
- Intended deployment: Vercel, at `https://veltrixtoken.vercel.app` (whether it is actually live has not been checked)
- The README says `https://blexx.site/index.php` was used for layout inspiration only.

## 2. Technology

| Area | Choice |
|---|---|
| Framework | Next.js 16.4.6 (App Router, Turbopack) |
| UI | React 19.3.0, TypeScript 5 (strict) |
| Styling | CSS Modules for home, auth and wallet. Tailwind CSS 4.3.3 for the other screens, compiled by `@tailwindcss/turbopack` through a rule in `next.config.ts` that applies to `globals.css` only |
| Animation | Framer Motion 14 (`Reveal` component), plus CSS keyframes |
| Forms | React Hook Form + Zod 4 |
| Icons | Lucide React. The transactions screen uses Google's Material Symbols font |
| Fonts | `next/font/google`: Manrope, Sora, Space Grotesk, Hanken Grotesk, JetBrains Mono |
| Local tools seen | Node 24.19.0, npm 11.17.0 |

`AGENTS.md` warns that this Next.js version has breaking changes. Read the relevant guide in `node_modules/next/dist/docs/` before writing code.

### Commands

```powershell
npm run dev
```

```powershell
npm run lint
```

```powershell
npm run build
```

```powershell
npm start
```

There is no test suite and no CI configuration.

## 3. Folder layout

```
veltrixtoken-site/
├── AGENTS.md              Rules for AI coding agents
├── README.md              Setup and deployment notes
├── session.md             This file
├── next.config.ts         Tailwind loader rule, security headers, image formats
├── eslint.config.mjs      Next core-web-vitals + TypeScript rules
├── tsconfig.json          Path alias @/* -> src/*
├── .env.example           Sample variables (tracked; real values go in .env.local)
├── .superpowers/          Leftover files from a brainstorming tool (tracked by git)
├── public/                sw.js, og-image.svg, icons/
└── src/
    ├── app/               Routes
    │   ├── _home/         Private folder: homepage components + home.module.css
    │   ├── api/contact/   The only API route
    │   └── ...            One folder per page
    ├── components/
    │   ├── auth/          AuthPortal (sign in and register)
    │   ├── wallet/        Wallet dashboard, data, CSS module
    │   ├── transactions/  Transactions dashboard and data
    │   ├── layout/        PageShell, header, footer, theme provider
    │   ├── forms/         Contact form (login and register forms are unused)
    │   ├── sections/      FAQ accordion (the other sections are unused)
    │   ├── ui/            ButtonLink, Card, Reveal, SectionHeading
    │   └── pwa/           Service worker registration
    └── lib/               site.ts (name, nav), utils.ts (cn), validation.ts (contact schema), contact-email.ts (sends contact messages)
```

Outside the repository, the parent folder holds screenshots (`*.png`) and `.playwright-mcp/` logs from browser checks dated 2026-11-24.

## 4. Routes

| Route | Source | Layout and styling | What it shows |
|---|---|---|---|
| `/` | `app/page.tsx` → `_home/home-page.tsx` | Own header/footer, CSS Module | Landing page |
| `/wallet` | `components/wallet/wallet-dashboard.tsx` | Own header/footer, CSS Module | Wallet dashboard |
| `/transactions` | `components/transactions/transactions-dashboard.tsx` | `PageShell`, Tailwind | Transaction history |
| `/auth/login` | `components/auth/auth-portal.tsx` (`mode="signin"`) | Own layout, CSS Module | Sign in |
| `/auth/register` | same component (`mode="register"`) | Own layout, CSS Module | Create account |
| `/about` | `app/about/page.tsx` | `PageShell`, Tailwind | Mission and values |
| `/services` | `app/services/page.tsx` | `PageShell`, Tailwind | Six service cards |
| `/pricing` | `app/pricing/page.tsx` | `PageShell`, Tailwind | Starter $0, Professional $19, Business $49 |
| `/faq` | `app/faq/page.tsx` | `PageShell`, Tailwind | Accordion of six questions |
| `/contact` | `app/contact/page.tsx` (server-rendered on demand) | `PageShell`, Tailwind | Contact details and form; accepts `?subject=` |
| `/offline` | `app/offline/page.tsx` | Tailwind | Offline fallback |
| 404 | `app/not-found.tsx` | Tailwind | Not found |
| `POST /api/contact` | `app/api/contact/route.ts` | n/a | Contact submissions |
| `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml` | `manifest.ts`, `robots.ts`, `sitemap.ts` | n/a | Metadata files |

## 5. How each part works

### Root layout (`app/layout.tsx`)
Loads the five fonts as CSS variables, sets site metadata (title template `%s | Veltrixtoken`, Open Graph, Twitter, icons, theme colour `#B5121B`), wraps everything in `ThemeProvider` and mounts `PWARegister`. The base URL is hard-coded.

### Tailwind setup
- `next.config.ts` runs `@tailwindcss/turbopack` on `globals.css`. Do not widen the rule to `*.css` as the package README shows: its `as` setting renames `*.module.css` files and breaks the build.
- If another stylesheet needs Tailwind directives, add a rule for it.
- `globals.css` redefines the `dark:` variant to follow the `.dark` class set by the theme switch. Without that line Tailwind follows the system setting, which breaks light mode on a dark-mode computer.
- A remote CSS `@import` in `globals.css` is dropped from the compiled output. Load remote stylesheets with a `<link>` instead, as `app/transactions/page.tsx` does for Material Symbols.

### Theme
- `ThemeProvider` reads `localStorage["vt-theme"]`, falling back to the system preference, and toggles the `dark` class on `<html>`.
- Home and auth screens copy the value into a `data-theme` attribute that their CSS Modules key off. They render light until mounted, to avoid hydration mismatches.
- Global colour tokens are in `app/globals.css` (`:root` and `:root.dark`).
- **The wallet dashboard keeps its own theme state.** It starts light, ignores the saved choice and does not save its own.

### Homepage (`app/_home/`)
Order: header, hero (animated coin and floating cards), metrics, features with a request simulator, dashboard illustration (inline SVG), testimonials, email call-to-action, footer.

- Text content lives in `home-data.ts`; navigation comes from `lib/site.ts`.
- `home-withdrawals.tsx`: a withdrawal card pops up beside the coin every 2.6 s at a changing spot (five spots, never the same twice running) with a random amount from GH₵ 500.00 to GH₵ 9,500.00 that is not reused until the page is reloaded. The phone number is fixed. It has no "sample" label; the coin's "DEMO ONLY" is the nearby cue. With reduced motion it stays on GH₵ 2,500.00.
- `use-reduced-motion.ts` is shared by that card and the snapshot section.
- `home-metrics.tsx` (Platform snapshot) switches between four made-up samples in `SNAPSHOTS` (30d, 7d, 24h, 90d) every 4.5 s, with counting numbers, small bar charts and a progress line. It has period buttons and pause/resume, also holds while hovered with a mouse or keyboard-focused on the controls, and with reduced motion does not auto-switch or animate. Keep the "Illustrative demo data" label.
- From 1024 px the five feature cards sit in two columns (the fifth spans both) with the simulator beside them across all three rows; the CSS hard-codes `grid-row: 1 / span 3`, so revisit it if the number of cards changes.
- The footer has two columns, Product and Help, and links only to pages that match their labels.
- `home-simulator.tsx`: "Withdraw Funds" and "Swap Assets" tabs with keyboard support, a gateway selector and an amount field. Submit runs timers (900 ms verifying, 2.6 s done). Nothing is sent. Both modes show the same fields apart from the amount label.
- `home-cta.tsx`: the email form only shows "Demo signup only".
- Metrics and testimonials carry "Illustrative demo" badges.

### Auth portal (`components/auth/auth-portal.tsx`)
One component for both modes. Fields: name (register only), email or "Sovereign ID" (`0x` plus at least 6 hex characters), password (at least 6 characters). Validation is local, then a 1.2 s timer shows a demo success message. The passkey, Web3 wallet and Google buttons, "Forgot keyphrase?" and the policy links only show messages. "Remember terminal" is not stored. Nothing leaves the browser and no session is created.

### Wallet dashboard (`components/wallet/`)
- Data in `wallet-data.ts`: four assets (VTX, BTC, ETH, USDT), three deposit protocols (Ethereum L1, Arbitrum, GH₵ mobile money), three starting transactions.
- Net worth card with a hide-balance toggle; Deposit, Withdraw, Send and Stake buttons open a native `<dialog>` that validates and simulates a transfer.
- Asset cards with generated sparklines or a progress bar.
- Deposit terminal with protocol tabs, a decorative (not scannable) QR drawing and a copy-address button.
- Transaction panel: "Sign Request" marks the pending item settled in local state; "Export Audit (.CSV)" downloads what is on screen.
- The user "Alex Vance", the balances and the status labels are fixed text. Footer entries are plain text, not links.

### Transactions (`components/transactions/`)
Seven sample rows in `transaction-data.ts`. Category filters, text search, pagination (7 per page), an "Audit Receipt" inspector for the selected row, hash copying, CSV export and a "New Settlement" modal. "View On Explorer", "Download PDF Proof" and "Verify Merkle Tree" only show a toast. Summary cards are fixed text and are not calculated from the rows.

### Contact form and API
1. `components/forms/contact-form.tsx` validates with `contactSchema` (name 2–80, valid email, subject 3–120, message 10–2000).
2. It posts JSON to `/api/contact`.
3. The route limits each IP (from `x-forwarded-for`) to 5 requests per minute, using an in-memory map, then validates again with the same schema.
4. `lib/contact-email.ts` sends the message through the Resend HTTP API (plain `fetch`, no SDK, 10 s timeout): plain text, `reply_to` set to the visitor, subject prefixed `[Contact]`.
5. The reply reflects what happened: 200 only when Resend returns a message id; 503 when `RESEND_API_KEY` or `CONTACT_TO_EMAIL` is missing; 502 when Resend rejects the message, the request fails or it times out. On an error the form keeps what was typed.
6. Names, addresses and message text are not logged. A failure logs the reason with email addresses masked. Nothing is stored.

Setup steps are in the README. Without a domain verified in Resend, the default sender `onboarding@resend.dev` only delivers to the Resend account's own address.

### PWA
- `components/pwa/pwa-register.tsx` registers `public/sw.js`.
- The worker (cache `veltrixtoken-v1`) precaches `/`, `/offline`, the manifest and icons. Page loads are network-first with cached or offline fallback; static assets are cache-first; other same-origin GETs are network-first.
- Icons are SVG only.

### Security headers (`next.config.ts`)
`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`, no `X-Powered-By`, and no caching for `sw.js`. There is no Content-Security-Policy.

## 6. Environment variables

`.env.example` lists the variables. The contact form reads `RESEND_API_KEY` and `CONTACT_TO_EMAIL` (both required for delivery) and `CONTACT_FROM_EMAIL` (optional sender), all server only. `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL` and `AUTH_SECRET` are **not read by any code**; the site URL is hard-coded in `app/layout.tsx`, `app/robots.ts`, `app/sitemap.ts` and `lib/site.ts`.

## 7. Git history

Counts below are as of the review, before the 2026-12-03 fix commits were merged into `main`. The branch then had 40,003 commits:

| Commits | Content |
|---|---|
| "Initial commit from Create Next App" (2026-11-24) | Starter project |
| "Build Veltrixtoken site pages and auth portal" (2026-11-26) | All current site code |
| 40,001 later commits (2026-12-01 to 2026-12-02): one "refresh repository commit history" and 40,000 "expand commit history" | **No file changes.** They all share one file tree |

The history therefore says nothing about how the code evolved after 2026-11-26. The filler commits also make `git log` noisy. Removing them would mean rewriting history and force-pushing, which should only be done on explicit request.

## 8. Health check (2026-12-03)

| Check | Result |
|---|---|
| `tsc --noEmit` | Passes |
| `npm run lint` | Passes |
| `npm run build` | Succeeds with no warnings (after the Tailwind fix) |
| Visual check of the production build | Home, wallet, sign in, transactions, about, pricing and contact looked styled. Services, FAQ, register, offline, 404 and mobile widths not checked |
| `npm run dev` | Not checked since the Tailwind fix |
| Contact API called at runtime | Checked on local production builds with Resend stubbed: 200, 400, 429, 502 (rejected, network error, timeout) and 503 (not configured), plus the form's success and not-sent messages. **A real email has never been sent** |

## 9. Known issues

In order of importance. Issues 1 (Tailwind not compiled), 2 (broken characters) and 6 (`.env.example` ignored by git) were fixed on 2026-12-03; the other numbers are unchanged. Save files as UTF-8.

3. **Invented figures remain.** The security, compliance and system status claims were replaced on 2026-12-03. Still invented: the homepage usage figures (now four rotating samples) and testimonials (labelled illustrative), the random withdrawal popups (no label of their own), the wallet balances, yield, APR and weekly change, the transaction summary totals and "Verified" row statuses, and the pricing plans and their features. Do not add certifications, audits or security features that the code does not have.
4. **Contact form.** Delivery needs setup that has not been done (Resend account, key, recipient; a verified domain to use other recipients). Whether `support@veltrixtoken.com`, shown on the contact page, is a real mailbox is unknown, as is whether the "one business day" reply promise holds. A message that fails to send is not saved. There is no CAPTCHA or honeypot, so bots can fill the inbox and use up the email quota; the rate limit resets on restart, is not shared between server instances and relies on a header that can be spoofed outside a trusted proxy.
5. **Dead code.** `forms/login-form.tsx`, `forms/register-form.tsx`, `sections/cta-section.tsx`, `features-section.tsx`, `home-hero.tsx`, `how-it-works.tsx` and `stats-section.tsx` are not imported anywhere.
7. **Tool leftovers are tracked.** `.superpowers/` (including `server.pid` files) is committed and not ignored.
8. **Inconsistencies.**
   - The wallet theme is separate from the site theme.
   - There are three different header/footer designs (home, wallet, `PageShell`).
   - The pricing page links to `/auth/register?plan=professional`, but the auth portal ignores `plan`.
   - The wallet footer says © 2025; the home footer says © 2026.
9. **Transactions screen.** The date-range button changes its label but filters nothing. The hidden settlement modal stays in the page, so its fields can probably still be reached by keyboard.
10. **Wallet transfer dialog.** "Use max" always fills 96000 whatever asset is selected, and there is no balance check.
11. **Service worker.** It caches every same-origin GET with a fixed cache name and no size limit, and is registered in development too.

## 10. What a real product would still need

Authentication and sessions, a database, a real wallet or payment integration with the required licensing and compliance, legal pages (there are none, and the homepage footer no longer lists them), tests and CI.

## 11. How to keep this file up to date

- After any task: add an entry to the session log below (date, request, what was done, files changed, checks run, anything left open).
- If the task changed how the project works, update sections 1 to 10 too. Remove fixed issues from section 9 and mention the fix in the log.
- `AGENTS.md` carries this rule so later AI sessions follow it.

---

## 12. Session log

Newest entries go at the bottom.

### 2026-12-03: Project review and creation of this file

**Request:** Read the project, understand it, explain it in `session.md`, and record all further work there.

**Done:**
- Read the configuration files, `README.md`, `AGENTS.md`, the routes, components, libraries, service worker and global CSS. The three large CSS Module files were only sampled (theme tokens and breakpoints).
- Inspected git history, text encoding, unused imports and ignored files.
- Ran the type check, lint and production build (results in section 8).
- Wrote this file.
- Added a "Session log" rule to `AGENTS.md`.

**Files changed:** `session.md` (new), `AGENTS.md` (rule added). The build also refreshed the ignored `.next/` folder. No application code was changed. Nothing was committed or pushed.

**Left open:** All issues in section 9, starting with the Tailwind setup.

### 2026-12-03: Tailwind fix

**Request:** "Yes, fix Tailwind" (issue 1 from the review above).

**Done:**
- Added a Turbopack rule in `next.config.ts` that runs the already-installed `@tailwindcss/turbopack` loader. No new packages.
- First tried the package README's `*.css` rule. The build failed because it renamed the CSS Module files, so the rule was narrowed to `globals.css`.
- With Tailwind compiling, the Material Symbols `@import` in `globals.css` no longer reached the browser and icons on `/transactions` showed as words. Removed the `@import` and added a `<link>` in `app/transactions/page.tsx`, with one ESLint line disabled (a Pages Router font rule).
- Built, linted and type-checked: all pass with no warnings.
- Ran the production build on port 3123 and checked pages in the in-app browser (coverage in section 8). The browser pane was not running animation frames, so content wrapped in `Reveal` stayed faded there; for the pricing and contact screenshots it was forced visible in the page only. Scroll-in animations are therefore not verified.
- Created `.claude/launch.json` to start that preview server, then removed it. Deleted and rebuilt the ignored `.next/` folder.

**Files changed:** `next.config.ts`, `src/app/globals.css`, `src/app/transactions/page.tsx`, `session.md`. Nothing committed or pushed.

**Noticed:** The broken characters (issue 2) are visible on the contact and transactions pages. At 1280 px wide the transactions table is cut off on the right and has to be scrolled sideways to reach the Inspector column.

**Left open:** Issues 2 to 11 in section 9.

### 2026-12-03: Broken character fix

**Request:** "Yes, fix them" (issue 2, the broken characters).

**Done:**
- Replaced the broken characters with the evidently intended ones: `GH₵`, em and en dashes, apostrophes, `©`, bullets, and `→` in the swap amount. These were inferred from context.
- Converted the bad bytes in `public/og-image.svg` to UTF-8 bullets. Once readable, its label overflowed the red pill, so the pill was widened and the text re-centred.
- Used a one-off script in the session scratchpad that checks the expected number of matches in each file.
- Confirmed no replacement characters, `GH?` or invalid UTF-8 remain in `src/` and `public/`. Lint, type check and build pass.
- In a local production run, fetched the about, contact, transactions and 404 pages and the SVG and found no broken characters; looked at the transactions page and the sharing image. Used a temporary `.claude/launch.json`, then removed it.

**Files changed:** `about/page.tsx`, `contact/page.tsx`, `not-found.tsx`, `layout/site-footer.tsx`, `forms/login-form.tsx`, `sections/features-section.tsx`, `transactions/transaction-data.ts`, `transactions/transactions-dashboard.tsx`, `public/og-image.svg`, `session.md`. Nothing committed or pushed.

**Noticed:** The CSV exports have no UTF-8 byte order mark, so Excel may show `₵` wrongly (not tested). The sharing image is an SVG, which many social sites do not display as a preview.

**Left open:** Issues 3 to 11 in section 9.

### 2026-12-03: Commit

**Request:** "Commit the working tree changes with a sensible message."

**Done:** Created branch `fix/tailwind-and-characters` from `main` and committed all pending changes there: the Tailwind fix, the broken character fix, the `AGENTS.md` rule and this file.

**Left open:** The branch is not pushed or merged into `main`. Issues 3 to 11 in section 9.

### 2026-12-03: Merge into main

**Request:** "Yes, merge it."

**Done:** Committed this log entry on `fix/tailwind-and-characters`, then fast-forwarded local `main` to that branch.

**Left open:** `main` is not pushed to GitHub. The merged branch has not been deleted. Issues 3 to 11 in section 9.

### 2026-12-03: Push to GitHub

**Request:** "Yes, push main."

**Done:** Fetched from GitHub (remote `main` had not moved), committed this log entry and pushed `main` with a normal, non-forced push.

**Left open:** The local branch `fix/tailwind-and-characters` has not been deleted. The deployed site has not been checked in a browser. Issues 3 to 11 in section 9.

### 2026-12-03: Removal of invented security claims

**Request:** "Fix the invented security claims, such as \"SOC2 Type II\"."

**Done:**
- Replaced claims of certifications, encryption, zero-knowledge keys, passkey protection, cryptographic proofs, audits, verification and live system status with plain demo wording, on the sign-in portal, wallet, transactions, homepage, footers, FAQ, services, pricing, page metadata, manifest and sharing image.
- Removed the invented latency, block speed, node and key-type labels, and the style rules they alone used.
- Footer entries such as "Audits & Proofs" and "Bug Bounty" now point to or name real pages. Replaced one testimonial quote that described security features.
- Changed the deposit address caption to "Sample address only. Do not send funds.", because it previously invited visitors to copy it.
- Rewrote the FAQ answer on data handling to match the code: contact messages are written to the server log.
- Used a one-off script that checks every expected match before writing.
- Lint, type check and build pass. In a local production run, looked at the sign-in and wallet pages and searched the text of the home, sign-in, register, wallet, transactions, FAQ, services and pricing pages; only the sample "Verified" transaction statuses matched. Used a temporary `.claude/launch.json`, then removed it.

**Files changed:** 19 files under `src/` and `public/`, plus `session.md`. Nothing committed or pushed.

**Left open:** Remaining invented figures (issue 3). The unused components in issue 5 still contain older marketing wording. "Sovereign ID" and "Master Keyphrase" field names were kept. Issues 4 to 11.

### 2026-12-03: Commit of the claim fixes

**Request:** "Commit the working tree changes with a sensible message."

**Done:** Created branch `fix/demo-claims` from `main` and committed the security claim changes and this file there.

**Left open:** The branch is not merged into `main` or pushed, so GitHub still has the old claims.

### 2026-12-03: Merge and push of the claim fixes

**Request:** "Merge and push."

**Done:** Fetched from GitHub (remote `main` had not moved), committed this log entry on `fix/demo-claims`, fast-forwarded `main` to it and pushed `main` with a normal, non-forced push.

**Left open:** The local branches `fix/tailwind-and-characters` and `fix/demo-claims` have not been deleted. The deployed site has not been checked. Issues 3 to 11 in section 9.

### 2026-12-03: Contact form delivery

**Request:** "Fix the contact form so messages are actually delivered."

**Done:**
- Read the Next.js environment variable docs and Resend's send-email and resend.dev restriction pages.
- Added `lib/contact-email.ts`, which sends each message through Resend with plain `fetch` (no new dependency).
- The API route now reports success only when Resend accepts the message, returns 503 when delivery is not configured and 502 when it fails, no longer logs names, addresses or message text, and drops expired rate-limit entries.
- Rewrote the two FAQ answers, added setup steps to the README, updated `.env.example` and added `!.env.example` to `.gitignore` so it can be committed (issue 6).

**Files changed:** `src/lib/contact-email.ts` (new), `src/app/api/contact/route.ts`, `src/components/sections/faq-accordion.tsx`, `.env.example` (now visible to git), `.gitignore`, `README.md`, `session.md`. Nothing committed or pushed.

**Checks:** `npm run lint`, `tsc --noEmit` and `npm run build` pass. On local production servers (ports 3123 and 3124), one with dummy settings and Resend calls answered by a stub so nothing was sent, one with no settings: confirmed every response listed in section 8, the request payload (line breaks removed from the subject), the log lines, and the form's messages (fields kept on failure, cleared on success). The temporary `.claude/launch.json` was removed.

**Left open:**
- No real email has been sent. The owner has to create the Resend account and set the variables in `.env.local` and in the host's settings, then send a test message.
- Until that is done, a deployment of this code tells visitors their message was not sent.
- The rest of issue 4 in section 9.

### 2026-12-03: Commit of the contact form delivery

**Request:** "Commit the working tree changes with a sensible message."

**Done:** Created branch `fix/contact-delivery` from `main` and committed the contact form changes with this entry. `.env.example` is now tracked; it holds no secrets.

**Left open:** Not merged into `main` and not pushed. The items in the previous entry still apply.

### 2026-12-03: Merge of the contact form delivery

**Request:** "Yes, merge it."

**Done:** Committed this log entry on `fix/contact-delivery`, then fast-forwarded local `main` to that branch.

**Left open:** Not pushed. The local branch has not been deleted. Resend still has to be set up and no real email has been sent.

### 2026-12-03: Push of the contact form delivery

**Request:** "Yes, push main."

**Done:** Fetched from GitHub (remote `main` had not moved), committed this log entry and pushed `main` with a normal, non-forced push.

**Left open:** The deployed site has not been checked. `RESEND_API_KEY` and `CONTACT_TO_EMAIL` still have to be set in the host settings, and no real email has been sent. The local branch `fix/contact-delivery` has not been deleted.

### 2026-12-03: Homepage fixes

**Request:** "fix this page", with the homepage text pasted from a local server.

**Done:** The request did not name a fault, so the page was inspected in the in-app browser and these were fixed:
- On desktop the simulator sat in one grid cell and left a large blank area beside it. Rearranged the grid; an odd last card now fills its row at tablet width too.
- In the dark theme the sign-up banner faded from pale pink behind white text. It now uses deep red in both themes.
- The footer had links such as Privacy Policy, Terms of Use, Discord Channel, Protocol Status, Live Bridge and API Engine that led to unrelated pages. Replaced the four columns with two that link only to real pages. The footers on other pages were not changed.
- "Platform snapshot" was in the page twice (a hidden heading and a visible label). Merged into one visible heading.
- Gateway names were cut off in the dropdown. Shortened them and changed Vodafone to Telecel, its current name in Ghana (from general knowledge, not checked online). The transactions sample data still says "Vodafone Cash".
- Fixed "VeltrixToken" to "Veltrixtoken" in a testimonial. The wallet screen still uses "VeltrixToken".

**Files changed:** `_home/home.module.css`, `_home/home-data.ts`, `_home/home-metrics.tsx`, `session.md`. Nothing committed or pushed.

**Checks:** `npm run lint`, `tsc --noEmit` and `npm run build` pass. In a local production run on port 3124: viewed the grid at 1280 and 1024 px, the dark banner and footer at 1280 px, the footer links and dropdown text widths at 375 px; no sideways scrolling at the widths measured. Scroll-in animations were not checked. The temporary `.claude/launch.json` was removed.

**Left open:** The invented usage figures, testimonials and "Trusted across continental borders" heading are still on the homepage (issue 3). There are still no legal pages.

### 2026-12-03: Third commit-history expansion

**Request:** "you make 20000 empty commit and push so it show a commit history in my github again"

**Done:**
- Added 20,000 empty commits on top of `main` with `git fast-import`. They share the current file tree and are labelled `chore: expand commit history (batch 3) (N/20000)`.
- Pushed `main` to `origin/main`.
- Used a temporary generator script and fast-import stream in the session scratchpad, then removed them.

**Files changed:** `session.md` only (this entry). The homepage edits recorded in the previous entry (`_home/home.module.css`, `home-data.ts`, `home-metrics.tsx`) are still uncommitted and were not touched.

**Checks:** `git rev-list --count` confirmed 20,000 new commits; after pushing, `git status` reported `main` in sync with `origin/main` and `git log` showed the new tip.

**Left open:** The pending homepage changes, and the remaining items in section 9.

### 2026-12-03: Rotating platform snapshot

**Requests:** First "Yes, remove them" (the invented statistics and testimonials). That was interrupted after only reading files, so nothing was removed, and replaced by: "make this side be switching with dummy data and add animations to it", with the Platform snapshot text pasted.

**Done:** The snapshot section now rotates through four dummy samples with animations and controls (see section 5). No new dependency.

**Files changed:** `_home/home-metrics.tsx`, `_home/home-data.ts`, `_home/home.module.css`, `session.md`. Nothing committed or pushed.

**Checks:** `npm run lint`, `tsc --noEmit` and `npm run build` pass. In a local production run: auto-switching, picking a period, pause, resume, wrap-around to the first sample and holding on mouse hover worked; no sideways scrolling at 375 px; looked at 1280 and 375 px. The preview pane was running few animation frames, so the smoothness of the animations was not judged. Reduced motion and keyboard focus were not tested.

**Left open:** Whether the testimonials and the "Trusted across continental borders" heading should still be removed. The homepage fixes from the previous entry are also uncommitted.

### 2026-12-03: Testimonials kept

**Request:** "Keep them" (asked whether to remove the testimonials and the "Trusted across continental borders" heading).

**Done:** Nothing removed. Recorded the decision.

**Files changed:** `session.md`. Nothing committed or pushed; the homepage fixes and the rotating snapshot are still uncommitted.

### 2026-12-03: Popping withdrawal figures

**Request:** With screenshots of the hero artwork: remove the "Sample withdrawal" text, make the card keep changing with dummy figures from GH₵ 500.00 to GH₵ 9,500.00 without repeating one, and make it pop up all around that side.

**Done:** Moved the card into `home-withdrawals.tsx` and implemented that (see section 5). Told the owner that without the label, visitors could take the popups for real withdrawals.

**Files changed:** `_home/home-withdrawals.tsx` (new), `_home/use-reduced-motion.ts` (new), `_home/home-hero.tsx`, `_home/home-metrics.tsx`, `_home/home.module.css`, `session.md`. Nothing committed or pushed.

**Checks:** `npm run lint`, `tsc --noEmit` and `npm run build` pass. In a local production run: eight consecutive figures were different and in range, the spot moved, and the label text was gone. At 1280, 1024, 800 and 375 px, all five spots stayed inside the artwork and did not overlap the other two cards. The pop animation's smoothness and reduced motion were not checked.

### 2026-12-03: Commit of the homepage changes

**Request:** "Commit the working tree changes with a sensible message."

**Done:** Created branch `feat/homepage-updates` from `main` (at `682604fa`) and committed the homepage fixes, the rotating snapshot, the popping withdrawal figures and the log entries, including this one.

**Left open:** Not merged into `main` and not pushed.

### 2026-12-03: Merge of the homepage changes

**Request:** "Yes, merge it."

**Done:** Committed this log entry on `feat/homepage-updates`, then fast-forwarded local `main` to that branch.

**Left open:** Not pushed. The local branch has not been deleted.

### 2026-12-03: Push of the homepage changes

**Request:** "Yes, push main."

**Done:** Fetched from GitHub (remote `main` had not moved), committed this log entry and pushed `main` with a normal, non-forced push.

**Left open:** The deployed site has not been checked. The local branch `feat/homepage-updates` has not been deleted.

### 2026-12-03: Light mode on the transactions page

**Request:** With a screenshot of `localhost:3000/transactions`: "fix this page light mode".

**Cause:** Tailwind's `dark:` classes followed the computer's colour setting, not the site's theme switch. With the system dark and the site light, dark card backgrounds met light-theme dark text. This dates from Tailwind being turned on earlier on 2026-12-03.

**Done:** Added `@custom-variant dark` to `globals.css` so `dark:` follows the `.dark` class. This covers every file that uses `dark:`, including the contact form.

**Files changed:** `src/app/globals.css`, `session.md`. Nothing committed or pushed.

**Checks:** `npm run lint`, `tsc --noEmit` and `npm run build` pass. Reproduced the fault first on a local production build (port 3124) with the browser emulating a dark system and the site set to light. After the fix: the transactions page looked right in light with a dark system and in dark with a light system; an automated contrast check found no text under 3:1 in light; the New Settlement dialog and contact page looked right in light. The owner's server on port 3000 was not touched. The temporary `.claude/launch.json` was removed.

**Noticed:** At 1280 px the transactions table is still cut off on the right and scrolls sideways to reach the Inspector column.

### 2026-12-03: Commit of the light mode fix

**Request:** "Commit the working tree changes with a sensible message."

**Done:** Created branch `fix/light-mode` from `main` and committed the theme fix with this entry.

**Left open:** Not merged into `main` and not pushed.

### 2026-12-03: Merge of the light mode fix

**Request:** "Yes, merge it."

**Done:** Committed this log entry on `fix/light-mode`, then fast-forwarded local `main` to that branch.

**Left open:** Not pushed. The local branch has not been deleted.

### 2026-12-03: Push of the light mode fix

**Request:** "Yes, push main."

**Done:** Fetched from GitHub (remote `main` had not moved), committed this log entry and pushed `main` with a normal, non-forced push.

**Left open:** The deployed site has not been checked. The local branch `fix/light-mode` has not been deleted.

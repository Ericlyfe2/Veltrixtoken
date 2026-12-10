# Plan: move Veltrixtoken off browser storage onto Neon

Status: **built and applied on 2026-12-09.** Date: 2026-12-09. Kept as the design record; the app now runs on this setup (see `session.md`).

This plan replaces the demo data layer (`src/lib/wallet/store.ts`, `localStorage["vt-demo-db-v1"]`) and the demo admin passcode with a real server backend on **Neon**:

| Need today | Neon service | Why |
|---|---|---|
| Accounts, balances, requests, packages, tickets, settings | **Lakebase Postgres** (Neon) | One Postgres database. Branch per test, so changes are easy to undo |
| Real sign-in with server sessions | **Neon Auth** (Managed Better Auth) | Users and sessions live in the database. No hand-written login code, no client password hashing |
| Deposit screenshots | **Neon Object Storage** | Files leave the browser. No 5 MB limit, no base64 in the database |
| Live admin queue (optional, later) | **Neon Realtime** | Admin sees new requests without a page reload |

Not used: Neon Functions (the Next.js route handlers on Vercel already do this work), Neon AI Gateway, Data API. The contact form keeps Resend. No payment provider is added by this plan.

## 1. What stays the same

- The design, the crimson theme, the five member tabs, the admin tabs and every screen's layout.
- **Credit equals the amount paid, 1 to 1.** No multiplier, no "returns" wording. This becomes a database constraint, not just a code constant.
- Money stays a whole number of **pesewas** (GH₵ 1.00 = 100). No floats, no decimals.
- The 4-digit secret code stays as the confirmation step for deposits and withdrawals.
- Withdrawals still hold the amount at once and give it back on rejection.
- Phone numbers still use `normalizePhone` (`0XXXXXXXXX`).
- Admin still approves or rejects by hand after looking at the screenshot.

## 2. What changes

| Area | Now | After |
|---|---|---|
| Data | `localStorage` in one browser | Postgres on Neon; every browser sees the same data |
| Sign-in | Phone + password, hashed in the browser | **Email + password** through Neon Auth, session in an HttpOnly cookie (see decision D1) |
| Secret code | Salted SHA-256 in the browser | Hashed on the server with a slow hash (bcrypt or argon2), never sent back |
| Admin | Passcode stored in the same document, chosen by the first visitor | A real account with `role = 'admin'`, set by SQL. Every admin route checks the role |
| Screenshots | Compressed JPEG data URL inside `localStorage` | JPEG in a private Object Storage bucket, shown through a short-lived signed URL |
| Validation | Client only | Client **and** server (same rules in `src/lib/wallet/validate.ts`, reused) |
| Storage error | "This browser has no storage space left" | Gone |
| Demo banner | "Demo build · your account is saved in this browser only" | Removed (with the legal wording in section 8 of the plan below) |

## 3. Database design (Postgres, `public` schema)

Money columns are `integer` pesewas. Times are `timestamptz`. IDs are `uuid` (`gen_random_uuid()`), except `ref` and `wallet_id` which are the human strings the app already shows.

```sql
-- One row per member. Linked to the Neon Auth user by auth_user_id.
create table members (
  id              uuid primary key default gen_random_uuid(),
  auth_user_id    text unique not null,          -- neon_auth.users.id
  email           text unique not null,          -- from Neon Auth
  username        text unique not null,
  phone           text unique not null,
  wallet_id       text unique not null,          -- VTX-WAL-123456
  balance         integer not null default 0 check (balance >= 0),
  pin_hash        text not null,                 -- hash of the 4-digit code
  role            text not null default 'member' check (role in ('member','admin')),
  notif_read_at   timestamptz,
  created_at      timestamptz not null default now()
);
create unique index members_username_lower on members (lower(username));

create table packages (
  id         uuid primary key default gen_random_uuid(),
  amount     integer not null check (amount > 0),   -- pesewas
  active     boolean not null default true,
  unique (amount)
);

create table requests (
  id            uuid primary key default gen_random_uuid(),
  ref           text unique not null,               -- DEP-7K2M9QXA
  member_id     uuid not null references members(id) on delete restrict,
  type          text not null check (type in ('deposit','withdrawal')),
  status        text not null default 'pending' check (status in ('pending','approved','rejected')),
  amount        integer not null check (amount > 0),
  credit        integer not null check (credit >= 0),
  phone         text not null,
  token_number  text,                               -- 12 chars, deposits only
  network       text,                               -- withdrawals only
  screenshot_key text,                              -- deposits only, Object Storage key
  note          text check (char_length(note) <= 200),
  created_at    timestamptz not null default now(),
  decided_at    timestamptz,
  decided_by    uuid references members(id),
  -- the 1-to-1 rule, enforced by the database
  constraint credit_is_amount check (type <> 'deposit' or credit = amount),
  constraint deposit_needs_token check (type <> 'deposit' or token_number ~ '^[A-Z0-9]{12}$'),
  constraint withdrawal_has_no_token check (type <> 'withdrawal' or token_number is null)
);
create unique index requests_token_once on requests (token_number)
  where type = 'deposit' and status <> 'rejected';
create index requests_member on requests (member_id, created_at desc);
create index requests_queue on requests (status, created_at desc);

create table tickets (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null references members(id) on delete cascade,
  subject    text not null check (char_length(subject) between 3 and 100),
  message    text not null check (char_length(message) between 10 and 1000),
  created_at timestamptz not null default now()
);

create table settings (            -- single row
  id                   boolean primary key default true check (id),
  payment_instructions text not null default '',
  whatsapp_number      text not null default ''
);

-- audit trail: who decided what, and when. Append only.
create table audit_log (
  id         bigserial primary key,
  actor_id   uuid references members(id),
  action     text not null,
  target_id  uuid,
  detail     jsonb,
  created_at timestamptz not null default now()
);
```

Balance changes are **not** a plain `update ... set balance = ...`. Each one goes through a function so the check and the write cannot drift:

```sql
create function approve_request(p_request uuid, p_admin uuid, p_note text)
returns requests language plpgsql as $$
declare r requests; m members;
begin
  select * into r from requests where id = p_request for update;
  if r.status <> 'pending' then raise exception 'already decided'; end if;
  if r.type = 'deposit' then
    update members set balance = balance + r.credit where id = r.member_id returning * into m;
  else
    update members set balance = balance + r.amount where id = r.member_id returning * into m;
  end if;
  update requests set status = 'approved', decided_at = now(), decided_by = p_admin,
         note = coalesce(nullif(trim(p_note), ''), note)
   where id = p_request returning * into r;
  insert into audit_log (actor_id, action, target_id) values (p_admin, 'approve', p_request);
  return r;
end $$;
```

A matching `reject_request` (deposit: nothing to refund; withdrawal: give the held amount back) and `request_withdrawal(member, amount, phone, network, pin_check)`. One row lock per request means two admins clicking approve cannot pay twice.

Row Level Security is optional here: every read and write goes through a route handler that uses the server key, so RLS adds nothing. Skip it in phase 1; revisit if a mobile or third-party client is added.

## 4. Sign-in design

**Decision D1 (needed before phase 2).** Neon Auth's managed login is **email + password**. It cannot create accounts from a phone number first (the phone plugin only links a number to an existing account and needs an SMS webhook and provider). So:

- **Option A (recommended): email + password.** Add an email field to sign up and sign in. Phone stays a required profile field on `members`, shown everywhere it is shown today. This keeps the managed service, takes the least code and is checked by Neon.
- **Option B: keep phone + password.** This needs self-managed Better Auth with the `phoneNumber` plugin plus an SMS provider (paid, e.g. Twilio), a new `@neon/auth`-free setup, and your own OTP testing. More work and more cost. The plan below assumes A; B changes only phase 2.

Keep the `/auth/login` and `/auth/register` card layout either way; only the field list and the error messages change.

**The 4-digit secret code is not a login factor.** It becomes a confirmation code for deposits and withdrawals:
- Stored as `members.pin_hash`, hashed on the server (bcrypt/argon2), never returned to the browser.
- Every deposit and withdrawal handler checks it server-side with a failure counter (5 wrong tries per 15 minutes, then a delay) so it cannot be brute-forced. Four digits behind 8+ character sessions is weak on its own; the counter is not optional.

**Sessions.** Neon Auth writes an HttpOnly cookie. Server code reads the session, finds the `members` row by `auth_user_id`, and uses only that row's `role` for admin rights.

**Admin.** No more `adminSetup`. An operator promotes an account with SQL:
```sql
update members set role = 'admin' where email = 'owner@example.com';
```
`/admin` and every `/api/admin/*` route return 404 (not 403) for a member. The `settings.admin` passcode field, `useAdminSession`, `adminSetup`, `adminSignIn` and `adminSignOut` are deleted.

**Trusted domains.** Add the production origin, and each preview origin used, with `neon neon-auth domain add <https://origin>`.

## 5. API routes (Next.js route handlers)

Every route: read the session, load the member, validate the body with Zod, run the query, return a typed result. Error shape matches today's `Result<T>` so the screens need the smallest change.

| Route | Method | Who | Job |
|---|---|---|---|
| `/api/auth/[...path]` | all | anyone | Neon Auth handler (sign up, sign in, sign out, session) |
| `/api/me` | GET | member | Member row, package list, settings needed by member screens |
| `/api/me/notifications` | POST | member | Mark notifications read |
| `/api/deposits` | POST | member | Validate PIN, package, token, phone; create pending request |
| `/api/deposits/upload` | POST | member | Receive the JPEG, put it in Object Storage, return the key |
| `/api/withdrawals` | POST | member | Validate PIN and balance; call `request_withdrawal` |
| `/api/requests` | GET | member | Own requests |
| `/api/tickets` | POST | member | Create a ticket |
| `/api/admin/requests` | GET | admin | Queue, filter by status and type |
| `/api/admin/requests/:id/decision` | POST | admin | `approve_request` / `reject_request` |
| `/api/admin/requests/:id/screenshot` | GET | admin | 60-second signed URL (or a streamed image) |
| `/api/admin/packages` | GET, POST, PATCH, DELETE | admin | Packages |
| `/api/admin/members` | GET | admin | Member list with balances |
| `/api/admin/tickets` | GET | admin | Tickets |
| `/api/admin/settings` | GET, PUT | admin | Payment instructions, WhatsApp number |

Rules:
- Balance and status changes only through the SQL functions, never a client-supplied number.
- The screenshot upload route checks the type and size again on the server (5 MB, JPEG/PNG/WebP) and stores it as JPEG. Keep the client-side shrink in `image.ts` to save upload time; raise its limit from 1000 px to 1600 px.
- Rate limits: the in-memory map used by `/api/contact` is fine for a demo, and it is not fine for money. Use a small table (`rate_events`) or Upstash Redis for: sign-in attempts, PIN attempts, deposit submissions per member per hour. Pick one in phase 4.
- No secrets or PINs in logs. Log `member_id`, never phone or email.

## 6. Client changes

| File | Change |
|---|---|
| `src/lib/wallet/store.ts` | Delete the localStorage store, the hash helper, `mutate`, `useDb`, `useAdminSession`, admin passcode functions. Keep `randomRef`/`randomWalletId` **only** on the server side (move them to `src/lib/server/ids.ts`) |
| `src/lib/wallet/types.ts` | Keep the shapes; add `email`, drop `salt`/`passwordHash`, rename `pinHash` to server-only |
| `src/lib/api/client.ts` (new) | `fetch` wrappers that return `Result<T>` |
| `src/components/app/user-shell.tsx` | Load the member from `/api/me` instead of `useDb()`; redirect to `/auth/login` on 401 |
| Member screens (5) | Replace store reads and writes with the client wrappers |
| `src/components/app/admin/admin-screen.tsx` | No passcode gate; 404 path for non-admins; data from `/api/admin/*` |
| `src/components/auth/auth-portal.tsx` | Call Neon Auth sign up / sign in; add email; show server errors |
| `src/lib/wallet/image.ts` | Same job, larger limit |
| `src/app/layout.tsx`, `manifest.ts` | Remove "saved in this browser" copy |

Keep `validate.ts` as the single source of validation rules, imported by both the client and the route handlers, so the messages stay identical.

## 7. Phases

Each phase leaves the app working, is one commit, and can be undone by resetting the Neon branch.

**Phase 0 — account and project (30 min).** Neon CLI 9.15.0 is installed and an account is already signed in on this computer. `neon projects list`, then create project `veltrixtoken` in the nearest region (`aws-eu-central-1` for Ghana; check Object Storage support — only `aws-us-east-1`, `aws-us-east-2`, `aws-eu-central-1`, `aws-ap-southeast-1` support the newer services). Write `neon.ts`, run `neon link`, then `neon env pull` to get `DATABASE_URL` (pooled) into `.env.local`. Add the variables to Vercel. Check: a `select 1` from a script.

**Phase 1 — schema (half a day).** Apply section 3 as `db/migrations/0001_init.sql`. Seed packages 250/500/700/1000 and the empty settings row. Check: insert a bad deposit with `credit <> amount` and confirm Postgres refuses it; insert a duplicate token number and confirm the partial unique index refuses it.

**Phase 2 — real sign-in (1 day).** `auth: true` in `neon.ts`, `neon deploy`. Add `/api/auth/[...path]`, the client, a `members` row created on first sign-in (server-side, from the Neon Auth user), the PIN field on sign up, and route protection. Check: sign up, sign out, sign in, reload keeps the session, a signed-out visit to `/user/home` redirects, a member gets 404 on `/admin`.

**Phase 3 — reads (half a day).** `/api/me`, `/api/requests`, member list, packages, tickets, settings. Member screens read from the server. Check: two different browsers signed in as two members see the same request once the admin decides it.

**Phase 4 — writes (1 day).** Deposits, withdrawals, decisions, packages, tickets, settings, audit rows, rate limits. Check: approve once and confirm the balance rises once; click approve twice and confirm the second call fails; withdraw more than the balance and confirm it is refused; reject a withdrawal and confirm the refund.

**Phase 5 — screenshots (half a day).** Create bucket `deposit-screenshots` (private). Upload route, admin signed-URL route, lightbox uses the URL. Remove data URLs from the database and from `types.ts`. Check: upload 4 MB, view it as admin, confirm the URL expires and an unauthenticated GET fails.

**Phase 6 — cutover (half a day).** Remove the demo banner, the passcode gate and localStorage code; keep only `vt-theme` and the service worker. Bump the service worker cache name so old tabs refresh. Update `README.md`, `.env.example` and `session.md` sections 1, 5, 6, 9 and 10. Deploy to Vercel, set env vars, add the trusted domain, then test on the real URL.

**Phase 7 — after go-live (optional).** Neon Realtime for the admin queue. Tests (Vitest for the route handlers, Playwright for the two flows that matter: deposit approved, withdrawal refunded). CI. Content-Security-Policy. Terms, privacy and the fundraising statement (section 8 below).

Total: about 4–5 working days.

## 8. Not covered by this plan (say no to real money without them)

- **Payment.** Nothing checks that a payment happened. Approval is still a person comparing a screenshot. A mobile money or Paystack integration is a separate job.
- **Cause and legal pages.** The site still does not say who is helped, the goal, or how money is used, and has no terms or privacy page. Add them before real deposits.
- **Licensing.** Check what Ghana requires for collecting and holding other people's money, with a qualified person.
- **Email.** Neon Auth sends its own sign-in and reset emails. The app's contact form still needs the Resend setup.
- **Data migration.** The demo data has no real value and stays in the browsers it is in. Nothing is imported. If the owner wants a copy, add a one-off export before phase 6.

## 9. Environment variables

| Variable | Where | Notes |
|---|---|---|
| `DATABASE_URL` | server | Pooled connection string, from `neon env pull` |
| `NEON_AUTH_BASE_URL` | server + client | Auth URL for the branch |
| `NEON_AUTH_JWKS_URL` | server | Token check |
| Object Storage keys (endpoint, bucket, access key, secret) | server | From `neon env pull` once the bucket exists |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` | server | Unchanged |
| `NEXT_PUBLIC_SITE_URL` | build | Finally used, replacing the four hard-coded URLs |

`.env.example` keeps the names with empty values. `.env.local` is never committed. Vercel holds production values.

## 10. Risks

| Risk | Handling |
|---|---|
| A phase half-done blocks the site | Each phase keeps the old path working until the new one is checked; the branch can be reset |
| Sign-in change locks out the owner | Promote the owner's account by SQL in phase 2, before removing the passcode |
| PIN guessing | Server hash plus attempt counter; the PIN is not a session credential |
| Double credit on retry | `for update` row lock inside the SQL function |
| Screenshot keys leak | Private bucket, short-lived signed URLs, admin-only route |
| Service worker serves an old page after cutover | Bump the cache name in `public/sw.js` |
| Next.js 16 differences | Read `node_modules/next/dist/docs/` for route handlers, `proxy.ts` and `cookies()` before writing phase 2 and 3 code |

/**
 * End-to-end check of the wired services: Neon Auth sign-up, Postgres rows, Object Storage
 * screenshots, the deposit promotion (credit = amount x rate, bonus kept apart) and the
 * duplicate-credit guards. Run it against a running app:
 *   npm start            (in another terminal)
 *   node scripts/e2e.mjs
 */
import pg from "pg";
import { readFileSync } from "node:fs";
import path from "node:path";

const BASE = process.env.E2E_BASE ?? "http://localhost:3000";
const root = path.resolve(import.meta.dirname, "..");

for (const line of readFileSync(path.join(root, ".env.local"), "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}

let passed = 0;
const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  if (ok) passed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}

/* ---------- a cookie jar for one browser ---------- */
class Jar {
  constructor() {
    this.cookies = new Map();
  }
  store(response) {
    const raw = response.headers.getSetCookie?.() ?? [];
    for (const line of raw) {
      const [pair] = line.split(";");
      const index = pair.indexOf("=");
      const name = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      if (value === "" || /max-age=0/i.test(line)) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }
  header() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  async fetch(url, init = {}) {
    const headers = new Headers(init.headers);
    const cookie = this.header();
    if (cookie) headers.set("cookie", cookie);
    if (!headers.has("origin")) headers.set("origin", BASE);
    const response = await fetch(`${BASE}${url}`, { ...init, headers, redirect: "manual" });
    this.store(response);
    return response;
  }
  json(url, method = "GET", body) {
    return this.fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }
}

const stamp = Date.now();
const memberEmail = `e2e-member-${stamp}@example.com`;
const adminEmail = `e2e-admin-${stamp}@example.com`;
const memberPhone = `024${String(stamp).slice(-7)}`;
const adminPhone = `055${String(stamp).slice(-7)}`;
const password = "Passw0rd!2026x";
const pin = "4821";

let tokenSeq = 0;
/** A fresh 12-character token. Each deposit needs its own. */
function nextToken() {
  tokenSeq += 1;
  return `E2E${String(stamp).slice(-7)}${String(tokenSeq).padStart(2, "0")}`.toUpperCase();
}

const member = new Jar();
const admin = new Jar();
const createdPackageIds = [];

const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(1_200_000, 7), Buffer.from([0xff, 0xd9])]);

async function signUp(jar, email, username, phone) {
  const res = await jar.json("/api/auth/sign-up/email", "POST", { email, password, name: username });
  check(`auth: sign up ${username}`, res.ok, `status ${res.status}`);
  const profile = await jar.json("/api/profile", "POST", { username, phone, pin });
  check(`auth: create wallet row for ${username}`, profile.ok, `status ${profile.status}`);
}

function depositForm(packageId, tokenNumber, pinValue = pin) {
  const form = new FormData();
  form.set("packageId", packageId);
  form.set("tokenNumber", tokenNumber);
  form.set("pin", pinValue);
  form.set("phone", memberPhone);
  form.set("screenshot", new Blob([jpeg], { type: "image/jpeg" }), "screenshot.jpg");
  return form;
}

async function submitDeposit(packageId, tokenNumber = nextToken(), pinValue = pin) {
  const res = await member.fetch("/api/deposits", { method: "POST", body: depositForm(packageId, tokenNumber, pinValue) });
  const body = await res.json().catch(() => null);
  return { res, body };
}

/** Reads the member's own view of the data. */
async function loadMember() {
  return (await member.json("/api/me")).json();
}

async function ensurePackage(cedis) {
  const me = await loadMember();
  const found = me.packages.find((p) => p.amount === cedis * 100 && p.active);
  if (found) return found;
  const res = await admin.json("/api/admin/packages", "POST", { cedis });
  const body = await res.json();
  if (!res.ok) throw new Error(`could not add the ${cedis} cedi package: ${body?.error ?? res.status}`);
  createdPackageIds.push(body.id);
  return body;
}

async function decide(requestId, decision, note = "e2e") {
  const res = await admin.json(`/api/admin/requests/${requestId}/decision`, "POST", { decision, note });
  return { res, body: await res.json().catch(() => null) };
}

/* ---------- 1. sign up and profile ---------- */
await signUp(member, memberEmail, `member${String(stamp).slice(-5)}`, memberPhone);
await signUp(admin, adminEmail, `admin${String(stamp).slice(-5)}`, adminPhone);

let me = await loadMember();
check("db: /api/me returns the member", me?.member?.email === memberEmail, `balance ${me?.member?.balance}`);
check("db: seed packages are readable", me?.packages?.length === 4, `${me?.packages?.length} packages`);
check("db: a new wallet starts at zero", me?.member?.balance === 0);
check("promo: the default rate is 10x and on", me?.settings?.depositMultiplier === 10 && me?.settings?.promotionEnabled === true);

/* ---------- 2. non-admin gets 404 ---------- */
const forbidden = await member.json("/api/admin/overview");
check("admin: a member gets 404", forbidden.status === 404, `status ${forbidden.status}`);
const forbiddenSettings = await member.json("/api/admin/settings", "PUT", { depositMultiplier: 1000 });
check("admin: a member cannot change the promotion", forbiddenSettings.status === 404, `status ${forbiddenSettings.status}`);

/* ---------- 3. promote the second account to admin ---------- */
const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL });
await client.connect();
await client.query("update members set role = 'admin' where email = $1", [adminEmail]);
const promoted = await client.query("select role from members where email = $1", [adminEmail]);
check("db: admin role set by SQL", promoted.rows[0]?.role === "admin");

const overviewRes = await admin.json("/api/admin/overview");
const overview = await overviewRes.json();
check("admin: overview loads for an admin", overviewRes.ok, `status ${overviewRes.status}`);
check("admin: overview counts bonus paid and promised", typeof overview.promotionTotals?.bonusPaid === "number");

/* ---------- 4. the promotion cannot be set to a bad value, and saves when valid ---------- */
const badRate = await admin.json("/api/admin/settings", "PUT", { depositMultiplier: 0, promotionEnabled: true });
check("promo: a rate below 1 is refused", badRate.status === 400, `status ${badRate.status}`);
const tooBig = await admin.json("/api/admin/settings", "PUT", { depositMultiplier: 101, promotionEnabled: true });
check("promo: a rate above 100 is refused", tooBig.status === 400, `status ${tooBig.status}`);
const changedRate = await admin.json("/api/admin/settings", "PUT", { depositMultiplier: 11, promotionEnabled: true });
check("promo: a new rate saves", changedRate.ok && (await changedRate.json()).depositMultiplier === 11);
me = await loadMember();
check("promo: the member reads the live rate", me.settings.depositMultiplier === 11 && me.settings.promotionEnabled === true);
const auditRows = await client.query("select count(*)::int as n from audit_log where action = 'update_promotion'");
check("promo: the change is in the audit log", auditRows.rows[0].n >= 1, `${auditRows.rows[0].n} entries`);
const savedRate = await admin.json("/api/admin/settings", "PUT", { depositMultiplier: 10, promotionEnabled: true });
check("promo: rate saved back to 10x", savedRate.ok && (await savedRate.json()).depositMultiplier === 10);

/* ---------- 5. calculation: every listed amount gets exactly ten times the credit ---------- */
const cases = [10, 20, 50, 100, 200, 500, 1000];
let expectedBalance = 0;
const sample = {};

for (const cedis of cases) {
  const pkg = await ensurePackage(cedis);
  const usedToken = nextToken();
  const { res, body } = await submitDeposit(pkg.id, usedToken);
  check(`promo: ${cedis} cedi deposit is saved`, res.ok, `${res.status} ${body?.error ?? ""}`);
  const paid = cedis * 100;
  check(
    `promo: ${cedis} cedi deposit is ${paid} paid + ${paid * 9} bonus`,
    body?.amount === paid && body?.bonus === paid * 9 && body?.credit === paid * 10,
    `${body?.amount} + ${body?.bonus} = ${body?.credit}`,
  );
  check(`promo: ${cedis} cedi deposit records its rate`, body?.multiplier === 10, `${body?.multiplier}`);
  if (cedis === 100) {
    sample.deposit = body;
    sample.token = usedToken;
  }
  if (!body?.id) continue;

  const { res: approveRes } = await decide(body.id, "approved");
  check(`promo: ${cedis} cedi deposit is approved`, approveRes.ok, `status ${approveRes.status}`);
  expectedBalance += paid * 10;
  me = await loadMember();
  check(`wallet: balance is ${expectedBalance} after ${cedis} cedis`, me.member.balance === expectedBalance, `balance ${me.member.balance}`);

  const twice = await decide(body.id, "approved");
  check(`wallet: approving ${cedis} cedis twice credits nothing`, twice.res.status === 400, `status ${twice.res.status}`);
  me = await loadMember();
  check(`wallet: balance stays ${expectedBalance} after the second approval`, me.member.balance === expectedBalance);
}

/* ---------- 6. the acceptance case: GH₵100 -> 100 paid + 900 bonus = 1,000 credit ---------- */
check(
  "promo: GH₵100 gives GH₵100 deposit, GH₵900 bonus and GH₵1,000 credit",
  sample.deposit?.amount === 10000 && sample.deposit?.bonus === 90000 && sample.deposit?.credit === 100000,
  `${sample.deposit?.amount} + ${sample.deposit?.bonus} = ${sample.deposit?.credit}`,
);
const stored = await client.query("select amount, bonus, credit, multiplier, status from requests where id = $1", [sample.deposit?.id]);
const storedRow = stored.rows[0];
check(
  "db: the row keeps the deposit and the bonus apart",
  storedRow?.amount === 10000 && storedRow?.bonus === 90000 && storedRow?.credit === 100000 && storedRow?.status === "approved",
  JSON.stringify(storedRow),
);
let blocked = false;
try {
  await client.query("update requests set credit = amount where id = $1", [sample.deposit.id]);
} catch (error) {
  blocked = /credit_matches_bonus/.test(error.message);
}
check("db: the database refuses credit that does not match amount + bonus", blocked);

/* ---------- 7. duplicate token, wrong secret code ---------- */
const reusePackage = await ensurePackage(10);
const reuse = await submitDeposit(reusePackage.id, sample.token);
const reuseBody = reuse.body ?? {};
check(
  "deposit: a used token number is refused",
  reuse.res.status === 400 && /already been submitted/.test(reuseBody.error ?? ""),
  `${reuse.res.status} ${reuseBody.error ?? ""}`,
);
const afterReuse = await loadMember();
const sameToken = afterReuse.requests.filter((r) => r.tokenNumber === sample.token);
check("deposit: the refused duplicate created no second request", sameToken.length === 1, `${sameToken.length} requests with that token`);

const wrongPin = await submitDeposit((await ensurePackage(10)).id, nextToken(), "0000");
check("auth: wrong secret code is refused", wrongPin.res.status === 400 && /secret code/.test(wrongPin.body?.error ?? ""), wrongPin.body?.error);

/* ---------- 8. two approvals at the same time credit once ---------- */
const racePackage = await ensurePackage(500);
const race = await submitDeposit(racePackage.id);
check("race: deposit saved", race.res.ok, `status ${race.res.status}`);
const beforeRace = (await loadMember()).member.balance;
const [first, second] = await Promise.all([decide(race.body.id, "approved"), decide(race.body.id, "approved")]);
const okCount = [first, second].filter((r) => r.res.ok).length;
check("race: exactly one approval wins", okCount === 1, `${okCount} succeeded`);
expectedBalance = beforeRace + race.body.credit;
me = await loadMember();
check("race: the credit was added once", me.member.balance === expectedBalance, `balance ${me.member.balance}`);

/* ---------- 9. pending and rejected deposits credit nothing ---------- */
const pendingDeposit = await submitDeposit((await ensurePackage(20)).id);
check("deposit: pending deposit saved", pendingDeposit.res.ok);
me = await loadMember();
check("wallet: a pending deposit credits nothing", me.member.balance === expectedBalance, `balance ${me.member.balance}`);

const rejected = await decide(pendingDeposit.body.id, "rejected", "e2e rejection");
check("db: reject works", rejected.res.ok, `status ${rejected.res.status}`);
me = await loadMember();
check("wallet: a rejected deposit credits nothing", me.member.balance === expectedBalance, `balance ${me.member.balance}`);

/* ---------- 10. switching the promotion off falls back to 1 to 1 ---------- */
const off = await admin.json("/api/admin/settings", "PUT", { depositMultiplier: 10, promotionEnabled: false });
check("promo: the promotion can be switched off", off.ok);
const plain = await submitDeposit((await ensurePackage(50)).id);
check(
  "promo: with the promotion off a deposit is credited 1 to 1",
  plain.body?.credit === plain.body?.amount && plain.body?.bonus === 0 && plain.body?.multiplier === 1,
  `${plain.body?.amount} + ${plain.body?.bonus} = ${plain.body?.credit}`,
);
const backOff = await admin.json("/api/admin/settings", "PUT", { depositMultiplier: 10, promotionEnabled: true });
check("promo: the promotion is switched back on", backOff.ok);
const plainApproved = await decide(plain.body.id, "approved");
expectedBalance += plain.body.amount;
me = await loadMember();
check("wallet: the 1-to-1 deposit adds only the amount paid", plainApproved.res.ok && me.member.balance === expectedBalance, `balance ${me.member.balance}`);

/* ---------- 11. screenshot through a signed URL ---------- */
const shotRes = await admin.json(`/api/admin/requests/${sample.deposit.id}/screenshot`);
const shot = await shotRes.json();
check("storage: signed URL issued", shotRes.ok && typeof shot.url === "string");
if (shot.url) {
  const image = await fetch(shot.url);
  const bytes = await image.arrayBuffer();
  check("storage: screenshot downloads", image.ok && bytes.byteLength > 1_000_000, `status ${image.status}, ${bytes.byteLength} bytes`);
}
const memberShot = await member.json(`/api/admin/requests/${sample.deposit.id}/screenshot`);
check("admin: a member cannot read the screenshot URL", memberShot.status === 404, `status ${memberShot.status}`);

/* ---------- 12. withdrawal hold, over-balance refusal and refund ---------- */
const withdrawal = await member.json("/api/withdrawals", "POST", { amount: 10000, phone: memberPhone, network: "MTN Mobile Money", pin });
const wdr = await withdrawal.json();
check("db: withdrawal request created", withdrawal.ok, `status ${withdrawal.status} ${wdr?.error ?? ""}`);
me = await loadMember();
check("db: withdrawal amount is held", me.member.balance === expectedBalance - 10000, `balance ${me.member.balance}`);

const tooMuch = await member.json("/api/withdrawals", "POST", { amount: 99999999, phone: memberPhone, network: "MTN Mobile Money", pin });
check("db: over-balance withdrawal is refused", tooMuch.status === 400, `status ${tooMuch.status}`);

const refunded = await decide(wdr.id, "rejected", "e2e refund");
check("db: reject works", refunded.res.ok, `status ${refunded.res.status}`);
me = await loadMember();
check("db: rejected withdrawal is refunded", me.member.balance === expectedBalance, `balance ${me.member.balance}`);

/* ---------- 13. tickets, settings, packages ---------- */
const ticketRes = await member.json("/api/tickets", "POST", { subject: "e2e subject", message: "This ticket comes from the end-to-end check." });
check("db: ticket saved", ticketRes.ok, `status ${ticketRes.status}`);
const afterTicket = await (await admin.json("/api/admin/overview")).json();
check("admin: ticket is in the admin list", Boolean(afterTicket.tickets?.find((t) => t.subject === "e2e subject")));
check(
  "admin: the queue shows the credit and the bonus",
  afterTicket.requests?.some((r) => r.id === sample.deposit.id && r.credit === 100000 && r.bonus === 90000),
);

const savedSettings = await admin.json("/api/admin/settings", "PUT", { paymentInstructions: "Pay to e2e test account", whatsappNumber: "233241234567" });
check("db: settings saved", savedSettings.ok, `status ${savedSettings.status}`);
me = await loadMember();
check("db: member sees the new settings", me.settings.paymentInstructions === "Pay to e2e test account");

const newPackage = await admin.json("/api/admin/packages", "POST", { cedis: 333 });
const pkg = await newPackage.json();
check("db: package added", newPackage.ok, `status ${newPackage.status}`);
if (pkg.id) {
  const hidden = await admin.json("/api/admin/packages", "PATCH", { id: pkg.id, active: false });
  check("db: package hidden", hidden.ok);
  await admin.json("/api/admin/packages", "DELETE", { id: pkg.id });
}

/* ---------- 14. sign out, then a protected read ---------- */
const out = await member.json("/api/auth/sign-out", "POST", {});
check("auth: sign out", out.ok, `status ${out.status}`);
const afterOut = await member.json("/api/me");
check("auth: /api/me is 401 after sign out", afterOut.status === 401, `status ${afterOut.status}`);

/* ---------- 15. sign in again ---------- */
const back = new Jar();
const signIn = await back.json("/api/auth/sign-in/email", "POST", { email: memberEmail, password });
check("auth: sign in again", signIn.ok, `status ${signIn.status}`);
const backMe = await (await back.json("/api/me")).json();
check("auth: session survives a new request", backMe?.member?.email === memberEmail && backMe.member.balance === expectedBalance);

const badPassword = await new Jar().json("/api/auth/sign-in/email", "POST", { email: memberEmail, password: "wrongwrongwrong" });
check("auth: wrong password is refused", !badPassword.ok, `status ${badPassword.status}`);

/* ---------- cleanup: keep the test members out of the real data ---------- */
for (const id of createdPackageIds) await client.query("delete from packages where id = $1", [id]);
// The audit log is append-only by trigger; this is test cleanup, so lift it briefly.
await client.query("alter table audit_log disable trigger audit_log_immutable");
await client.query("delete from audit_log where actor_id in (select id from members where email = any($1))", [[memberEmail, adminEmail]]);
await client.query("alter table audit_log enable trigger audit_log_immutable");
await client.query("delete from tickets where member_id in (select id from members where email = any($1))", [[memberEmail, adminEmail]]);
await client.query("delete from requests where member_id in (select id from members where email = any($1))", [[memberEmail, adminEmail]]);
await client.query("delete from rate_events");
await client.query("delete from members where email = any($1)", [[memberEmail, adminEmail]]);
await client.query(
  "update settings set payment_instructions = '', whatsapp_number = '', deposit_multiplier = 10, promotion_enabled = true where id = true",
);
await client.end();

console.log(`\n${passed}/${results.length} checks passed`);
process.exit(results.every((r) => r.ok) ? 0 : 1);

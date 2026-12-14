/**
 * End-to-end check of the wired services: Neon Auth sign-up, Postgres rows, Object Storage
 * screenshots, independent package pay/credit split (withdrawable amount plus
 * non-withdrawable promo credit) and the duplicate-credit guards. Run it against a running app:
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

/** Finds or creates a package with an exact pay/credit split, in cedis. */
async function ensurePackage(payCedis, creditCedis = payCedis) {
  const pay = Math.round(payCedis * 100);
  const credit = Math.round(creditCedis * 100);
  const overview = await (await admin.json("/api/admin/overview")).json();
  const found = (overview?.packages ?? []).find((p) => p.payAmount === pay && p.creditAmount === credit);
  if (found) {
    if (!found.isShown) await admin.json("/api/admin/packages", "PATCH", { id: found.id, isShown: true });
    return { ...found, isShown: true };
  }
  const res = await admin.json("/api/admin/packages", "POST", { payCedis, creditCedis });
  const body = await res.json();
  if (!res.ok) throw new Error(`could not add the ${payCedis}/${creditCedis} package: ${body?.error ?? res.status}`);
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
check("credit: settings offer no deposit rate", me?.settings?.depositMultiplier === undefined && me?.settings?.promotionEnabled === undefined);

/* ---------- 2. non-admin gets 404 ---------- */
const forbidden = await member.json("/api/admin/overview");
check("admin: a member gets 404", forbidden.status === 404, `status ${forbidden.status}`);
const forbiddenSettings = await member.json("/api/admin/settings", "PUT", { depositMultiplier: 1000 });
check("admin: a member cannot change the settings", forbiddenSettings.status === 404, `status ${forbiddenSettings.status}`);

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

/* ---------- 4. no setting can turn a deposit bonus back on ---------- */
const askForRate = await admin.json("/api/admin/settings", "PUT", { depositMultiplier: 10, promotionEnabled: true });
check("credit: a rate sent by an admin is ignored", askForRate.ok && (await askForRate.json()).depositMultiplier === undefined, `status ${askForRate.status}`);

/* ---------- 5. calculation: pay and credit are independent ---------- */
const cases = [
  { pay: 250, credit: 2500 },
  { pay: 500, credit: 5000 },
  { pay: 700, credit: 7000 },
  { pay: 1000, credit: 10000 },
  { pay: 100, credit: 100 },
];
let expectedBalance = 0;
let expectedPromo = 0;
const sample = {};

for (const { pay, credit } of cases) {
  const pkg = await ensurePackage(pay, credit);
  const usedToken = nextToken();
  const { res, body } = await submitDeposit(pkg.id, usedToken);
  check(`credit: ${pay} cedi deposit is saved`, res.ok, `${res.status} ${body?.error ?? ""}`);
  const paid = pay * 100;
  const total = credit * 100;
  const promo = total - paid;
  check(
    `credit: ${pay} cedi package snapshots ${total} credit (${credit / pay}x)`,
    body?.amount === paid && body?.credit === total && body?.bonus === promo && body?.promoCredit === promo && body?.multiplier === credit / pay,
    `amount ${body?.amount} + promo ${body?.bonus} = credit ${body?.credit}`,
  );
  if (pay === 250) {
    sample.deposit = body;
    sample.token = usedToken;
  }
  if (!body?.id) continue;

  const { res: approveRes } = await decide(body.id, "approved");
  check(`credit: ${pay} cedi deposit is approved`, approveRes.ok, `status ${approveRes.status}`);
  expectedBalance += paid;
  expectedPromo += promo;
  me = await loadMember();
  check(`wallet: balance is ${expectedBalance} after ${pay} cedis`, me.member.balance === expectedBalance, `balance ${me.member.balance}`);
  check(`wallet: promo credit is ${expectedPromo} after ${pay} cedis`, me.member.promoBalance === expectedPromo, `promo ${me.member.promoBalance}`);

  const twice = await decide(body.id, "approved");
  check(`wallet: approving ${pay} cedis twice credits nothing`, twice.res.status === 400, `status ${twice.res.status}`);
  me = await loadMember();
  check(`wallet: both balances stay after the second approval`, me.member.balance === expectedBalance && me.member.promoBalance === expectedPromo);
}

/* ---------- 6. the database itself refuses a dishonest split ---------- */
const stored = await client.query("select amount, bonus, credit, promo_credit, multiplier, status from requests where id = $1", [sample.deposit?.id]);
const storedRow = stored.rows[0];
check(
  "db: the stored split matches the package snapshot",
  storedRow?.amount === 25000 && storedRow?.credit === 250000 && storedRow?.bonus === 225000 && storedRow?.promo_credit === 225000 && storedRow?.status === "approved",
  JSON.stringify(storedRow),
);
let splitBlocked = false;
try {
  await client.query("update requests set promo_credit = promo_credit + 1 where id = $1", [sample.deposit.id]);
} catch (error) {
  splitBlocked = /deposit_credit_split/.test(error.message);
}
check("db: the database refuses a mismatched promo amount", splitBlocked);
let underBlocked = false;
try {
  await client.query("update requests set credit = amount - 1, bonus = 0, promo_credit = 0 where id = $1", [sample.deposit.id]);
} catch (error) {
  underBlocked = /deposit_credit_split/.test(error.message);
}
check("db: the database refuses credit below the payment", underBlocked);
const belowPay = await admin.json("/api/admin/packages", "POST", { payCedis: 10, creditCedis: 5 });
check("admin: a package cannot credit less than it costs", belowPay.status === 400, `status ${belowPay.status}`);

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
const racePackage = await ensurePackage(500, 5000);
const race = await submitDeposit(racePackage.id);
check("race: deposit saved", race.res.ok, `status ${race.res.status}`);
const beforeRace = (await loadMember()).member;
const [first, second] = await Promise.all([decide(race.body.id, "approved"), decide(race.body.id, "approved")]);
const okCount = [first, second].filter((r) => r.res.ok).length;
check("race: exactly one approval wins", okCount === 1, `${okCount} succeeded`);
expectedBalance = beforeRace.balance + race.body.amount;
expectedPromo = beforeRace.promoBalance + race.body.promoCredit;
me = await loadMember();
check("race: the split was added once", me.member.balance === expectedBalance && me.member.promoBalance === expectedPromo, `balance ${me.member.balance}, promo ${me.member.promoBalance}`);

/* ---------- 9. pending and rejected deposits credit nothing ---------- */
const pendingDeposit = await submitDeposit((await ensurePackage(20)).id);
check("deposit: pending deposit saved", pendingDeposit.res.ok);
me = await loadMember();
check("wallet: a pending deposit credits nothing", me.member.balance === expectedBalance && me.member.promoBalance === expectedPromo, `balance ${me.member.balance}, promo ${me.member.promoBalance}`);

const rejected = await decide(pendingDeposit.body.id, "rejected", "e2e rejection");
check("db: reject works", rejected.res.ok, `status ${rejected.res.status}`);
me = await loadMember();
check("wallet: a rejected deposit credits nothing", me.member.balance === expectedBalance && me.member.promoBalance === expectedPromo);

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

/* ---------- 12. withdrawal hold, promo protection, refund ---------- */
const withdrawal = await member.json("/api/withdrawals", "POST", { amount: 10000, phone: memberPhone, network: "MTN Mobile Money", pin });
const wdr = await withdrawal.json();
check("db: withdrawal request created", withdrawal.ok, `status ${withdrawal.status} ${wdr?.error ?? ""}`);
me = await loadMember();
check("db: withdrawal amount is held", me.member.balance === expectedBalance - 10000, `balance ${me.member.balance}`);
check("db: withdrawal leaves promo credit untouched", me.member.promoBalance === expectedPromo, `promo ${me.member.promoBalance}`);

// Promo credit is never withdrawable, so the whole visible total is refused.
check("wallet: the test has promo credit to protect", expectedPromo > 0, `promo ${expectedPromo}`);
const promoWithdrawal = await member.json("/api/withdrawals", "POST", {
  amount: me.member.balance + me.member.promoBalance,
  phone: memberPhone,
  network: "MTN Mobile Money",
  pin,
});
check("db: promo credit cannot be withdrawn", promoWithdrawal.status === 400, `status ${promoWithdrawal.status}`);

const tooMuch = await member.json("/api/withdrawals", "POST", { amount: 99999999, phone: memberPhone, network: "MTN Mobile Money", pin });
check("db: over-balance withdrawal is refused", tooMuch.status === 400, `status ${tooMuch.status}`);

const refunded = await decide(wdr.id, "rejected", "e2e refund");
check("db: reject works", refunded.res.ok, `status ${refunded.res.status}`);
me = await loadMember();
check("db: rejected withdrawal is refunded", me.member.balance === expectedBalance && me.member.promoBalance === expectedPromo);

/* ---------- 13. tickets, settings, packages ---------- */
const ticketRes = await member.json("/api/tickets", "POST", { subject: "e2e subject", message: "This ticket comes from the end-to-end check." });
check("db: ticket saved", ticketRes.ok, `status ${ticketRes.status}`);
const afterTicket = await (await admin.json("/api/admin/overview")).json();
check("admin: ticket is in the admin list", Boolean(afterTicket.tickets?.find((t) => t.subject === "e2e subject")));
check(
  "admin: the queue shows the split",
  afterTicket.requests?.some((r) => r.id === sample.deposit.id && r.credit === 250000 && r.bonus === 225000 && r.promoCredit === 225000),
);

const savedSettings = await admin.json("/api/admin/settings", "PUT", { paymentInstructions: "Pay to e2e test account", whatsappNumber: "233241234567" });
check("db: settings saved", savedSettings.ok, `status ${savedSettings.status}`);
me = await loadMember();
check("db: member sees the new settings", me.settings.paymentInstructions === "Pay to e2e test account");

const newPackage = await admin.json("/api/admin/packages", "POST", {
  payCedis: 333,
  creditCedis: 999,
  label: "E2E package",
  description: "E2E package description",
  orderIndex: 7,
});
const pkg = await newPackage.json();
check("db: package added", newPackage.ok, `status ${newPackage.status}`);
check(
  "db: package stores independent pay, credit, label and description",
  pkg.payAmount === 33300 &&
    pkg.creditAmount === 99900 &&
    pkg.label === "E2E package" &&
    pkg.description === "E2E package description" &&
    pkg.orderIndex === 7 &&
    pkg.isShown === true &&
    typeof pkg.createdAt === "string" &&
    typeof pkg.updatedAt === "string",
  JSON.stringify(pkg),
);
if (pkg.id) {
  me = await loadMember();
  const listed = me.packages.find((p) => p.id === pkg.id);
  check(
    "member: the package page reads the same database row",
    listed?.payAmount === 33300 && listed?.creditAmount === 99900 && listed?.label === "E2E package" && listed?.description === "E2E package description",
    JSON.stringify(listed),
  );

  const below = await admin.json("/api/admin/packages", "PATCH", { id: pkg.id, creditCedis: 100 });
  check("admin: a credit below the payment is refused", below.status === 400, `status ${below.status}`);

  const raisedRes = await admin.json("/api/admin/packages", "PATCH", { id: pkg.id, creditCedis: 1332 });
  const raised = await raisedRes.json();
  check("admin: the credit can be raised independently", raisedRes.ok && raised.creditAmount === 133200, `status ${raisedRes.status} ${raised?.error ?? ""}`);

  const hidden = await admin.json("/api/admin/packages", "PATCH", { id: pkg.id, isShown: false });
  const hiddenBody = await hidden.json();
  check("db: package hidden", hidden.ok && hiddenBody.isShown === false);
  me = await loadMember();
  check("member: a hidden package is not offered", me.packages.every((p) => p.id !== pkg.id));
  await admin.json("/api/admin/packages", "PATCH", { id: pkg.id, isShown: true });
  me = await loadMember();
  check("member: showing the package offers it again", me.packages.some((p) => p.id === pkg.id));

  await admin.json("/api/admin/packages", "DELETE", { id: pkg.id });
  me = await loadMember();
  check("member: a removed package disappears", me.packages.every((p) => p.id !== pkg.id));
}

/* ---------- 13b. a package edit never re-prices a pending deposit ---------- */
const snapPackage = await ensurePackage(150, 3000);
const snapDeposit = await submitDeposit(snapPackage.id);
check("snapshot: deposit saved", snapDeposit.res.ok, `status ${snapDeposit.res.status}`);
check(
  "snapshot: the request copied pay and credit",
  snapDeposit.body?.amount === 15000 && snapDeposit.body?.credit === 300000 && snapDeposit.body?.promoCredit === 285000,
  `${snapDeposit.body?.amount} -> ${snapDeposit.body?.credit}`,
);
const repricedRes = await admin.json("/api/admin/packages", "PATCH", { id: snapPackage.id, creditCedis: 4500 });
const repriced = await repricedRes.json();
check("snapshot: the package edit is saved", repricedRes.ok && repriced.creditAmount === 450000, `status ${repricedRes.status} ${repriced?.error ?? ""}`);
me = await loadMember();
const stillPending = me.requests.find((r) => r.id === snapDeposit.body?.id);
check(
  "snapshot: the pending request keeps its original amounts",
  stillPending?.amount === 15000 && stillPending?.credit === 300000 && stillPending?.promoCredit === 285000,
  JSON.stringify(stillPending),
);
const snapApproved = await decide(snapDeposit.body.id, "approved");
check("snapshot: the pending deposit approves", snapApproved.res.ok, `status ${snapApproved.res.status}`);
expectedBalance += 15000;
expectedPromo += 285000;
me = await loadMember();
check(
  "snapshot: approval credits the snapshot, not the edited package",
  me.member.balance === expectedBalance && me.member.promoBalance === expectedPromo,
  `balance ${me.member.balance}, promo ${me.member.promoBalance}`,
);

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
check("auth: session survives a new request", backMe?.member?.email === memberEmail && backMe.member.balance === expectedBalance && backMe.member.promoBalance === expectedPromo);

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
  "update settings set payment_instructions = '', whatsapp_number = '' where id = true",
);
await client.end();

console.log(`\n${passed}/${results.length} checks passed`);
process.exit(results.every((r) => r.ok) ? 0 : 1);

/**
 * End-to-end check of the wired services: Neon Auth sign-up, Postgres rows, Object Storage
 * screenshots, and the 1-to-1 credit rule. Run it against a running app:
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
const token = `E2E${String(stamp).slice(-9)}`.toUpperCase().slice(0, 12);

const member = new Jar();
const admin = new Jar();

async function signUp(jar, email, username, phone) {
  const res = await jar.json("/api/auth/sign-up/email", "POST", { email, password, name: username });
  check(`auth: sign up ${username}`, res.ok, `status ${res.status}`);
  const profile = await jar.json("/api/profile", "POST", { username, phone, pin });
  check(`auth: create wallet row for ${username}`, profile.ok, `status ${profile.status}`);
}

/* ---------- 1. sign up and profile ---------- */
await signUp(member, memberEmail, `member${String(stamp).slice(-5)}`, memberPhone);
await signUp(admin, adminEmail, `admin${String(stamp).slice(-5)}`, adminPhone);

let me = await (await member.json("/api/me")).json();
check("db: /api/me returns the member", me?.member?.email === memberEmail, `balance ${me?.member?.balance}`);
check("db: seed packages are readable", me?.packages?.length === 4, `${me?.packages?.length} packages`);
check("db: a new wallet starts at zero", me?.member?.balance === 0);

/* ---------- 2. non-admin gets 404 ---------- */
const forbidden = await member.json("/api/admin/overview");
check("admin: a member gets 404", forbidden.status === 404, `status ${forbidden.status}`);

/* ---------- 3. deposit with a screenshot ---------- */
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(1_200_000, 7), Buffer.from([0xff, 0xd9])]);
const form = new FormData();
form.set("packageId", me.packages.find((p) => p.amount === 25000).id);
form.set("tokenNumber", token);
form.set("pin", pin);
form.set("phone", memberPhone);
form.set("screenshot", new Blob([jpeg], { type: "image/jpeg" }), "screenshot.jpg");
const depositRes = await member.fetch("/api/deposits", { method: "POST", body: form });
const deposit = await depositRes.json();
check("db: deposit saved", depositRes.ok, `status ${depositRes.status} ${deposit?.error ?? ""}`);
check("db: credit equals amount (1 to 1)", deposit?.credit === deposit?.amount, `${deposit?.credit} / ${deposit?.amount}`);
check("storage: screenshot key recorded", deposit?.hasScreenshot === true);

/* ---------- 4. wrong secret code and duplicate token ---------- */
const wrongForm = new FormData();
wrongForm.set("packageId", me.packages.find((p) => p.amount === 25000).id);
wrongForm.set("tokenNumber", `E2E${String(stamp + 1).slice(-9)}`.toUpperCase().slice(0, 12));
wrongForm.set("pin", "0000");
wrongForm.set("phone", memberPhone);
wrongForm.set("screenshot", new Blob([jpeg], { type: "image/jpeg" }), "screenshot.jpg");
const wrongPin = await member.fetch("/api/deposits", { method: "POST", body: wrongForm });
const wrongPinBody = await wrongPin.json();
check("auth: wrong secret code is refused", wrongPin.status === 400 && /secret code/.test(wrongPinBody.error ?? ""), wrongPinBody.error);

const dupForm = new FormData();
dupForm.set("packageId", me.packages.find((p) => p.amount === 25000).id);
dupForm.set("tokenNumber", token);
dupForm.set("pin", pin);
dupForm.set("phone", memberPhone);
dupForm.set("screenshot", new Blob([jpeg], { type: "image/jpeg" }), "screenshot.jpg");
const dupRes = await member.fetch("/api/deposits", { method: "POST", body: dupForm });
check("db: duplicate token number is refused", dupRes.status === 400, `status ${dupRes.status}`);

/* ---------- 5. promote the second account to admin ---------- */
const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL });
await client.connect();
await client.query("update members set role = 'admin' where email = $1", [adminEmail]);
const promoted = await client.query("select role from members where email = $1", [adminEmail]);
check("db: admin role set by SQL", promoted.rows[0]?.role === "admin");

const overviewRes = await admin.json("/api/admin/overview");
const overview = await overviewRes.json();
check("admin: overview loads for an admin", overviewRes.ok, `status ${overviewRes.status}`);
const adminSees = overview.requests?.find((r) => r.id === deposit.id);
check("admin: queue shows the new deposit", Boolean(adminSees));

/* ---------- 6. screenshot through a signed URL ---------- */
const shotRes = await admin.json(`/api/admin/requests/${deposit.id}/screenshot`);
const shot = await shotRes.json();
check("storage: signed URL issued", shotRes.ok && typeof shot.url === "string");
if (shot.url) {
  const image = await fetch(shot.url);
  const bytes = await image.arrayBuffer();
  check("storage: screenshot downloads", image.ok && bytes.byteLength > 1_000_000, `status ${image.status}, ${bytes.byteLength} bytes`);
}
const memberShot = await member.json(`/api/admin/requests/${deposit.id}/screenshot`);
check("admin: a member cannot read the screenshot URL", memberShot.status === 404, `status ${memberShot.status}`);

/* ---------- 7. approve, then approve again ---------- */
const approved = await admin.json(`/api/admin/requests/${deposit.id}/decision`, "POST", { decision: "approved", note: "e2e" });
check("db: approve works", approved.ok, `status ${approved.status}`);
me = await (await member.json("/api/me")).json();
check("db: balance rose once by the credit", me.member.balance === 25000, `balance ${me.member.balance}`);
const again = await admin.json(`/api/admin/requests/${deposit.id}/decision`, "POST", { decision: "approved" });
check("db: a second approval is refused", again.status === 400, `status ${again.status}`);

/* ---------- 8. withdrawal hold, refusal and refund ---------- */
const withdrawal = await member.json("/api/withdrawals", "POST", { amount: 10000, phone: memberPhone, network: "MTN Mobile Money", pin });
const wdr = await withdrawal.json();
check("db: withdrawal request created", withdrawal.ok, `status ${withdrawal.status} ${wdr?.error ?? ""}`);
me = await (await member.json("/api/me")).json();
check("db: withdrawal amount is held", me.member.balance === 15000, `balance ${me.member.balance}`);

const tooMuch = await member.json("/api/withdrawals", "POST", { amount: 999999, phone: memberPhone, network: "MTN Mobile Money", pin });
check("db: over-balance withdrawal is refused", tooMuch.status === 400, `status ${tooMuch.status}`);

const rejected = await admin.json(`/api/admin/requests/${wdr.id}/decision`, "POST", { decision: "rejected", note: "e2e refund" });
check("db: reject works", rejected.ok, `status ${rejected.status}`);
me = await (await member.json("/api/me")).json();
check("db: rejected withdrawal is refunded", me.member.balance === 25000, `balance ${me.member.balance}`);

/* ---------- 9. tickets, settings, packages ---------- */
const ticketRes = await member.json("/api/tickets", "POST", { subject: "e2e subject", message: "This ticket comes from the end-to-end check." });
check("db: ticket saved", ticketRes.ok, `status ${ticketRes.status}`);
const afterTicket = await (await admin.json("/api/admin/overview")).json();
check("admin: ticket is in the admin list", Boolean(afterTicket.tickets?.find((t) => t.subject === "e2e subject")));

const savedSettings = await admin.json("/api/admin/settings", "PUT", { paymentInstructions: "Pay to e2e test account", whatsappNumber: "233241234567" });
check("db: settings saved", savedSettings.ok, `status ${savedSettings.status}`);
me = await (await member.json("/api/me")).json();
check("db: member sees the new settings", me.settings.paymentInstructions === "Pay to e2e test account");

const newPackage = await admin.json("/api/admin/packages", "POST", { cedis: 333 });
const pkg = await newPackage.json();
check("db: package added", newPackage.ok, `status ${newPackage.status}`);
if (pkg.id) {
  const hidden = await admin.json("/api/admin/packages", "PATCH", { id: pkg.id, active: false });
  check("db: package hidden", hidden.ok);
  await admin.json("/api/admin/packages", "DELETE", { id: pkg.id });
}

/* ---------- 10. sign out, then a protected read ---------- */
const out = await member.json("/api/auth/sign-out", "POST", {});
check("auth: sign out", out.ok, `status ${out.status}`);
const afterOut = await member.json("/api/me");
check("auth: /api/me is 401 after sign out", afterOut.status === 401, `status ${afterOut.status}`);

/* ---------- 11. sign in again ---------- */
const back = new Jar();
const signIn = await back.json("/api/auth/sign-in/email", "POST", { email: memberEmail, password });
check("auth: sign in again", signIn.ok, `status ${signIn.status}`);
const backMe = await (await back.json("/api/me")).json();
check("auth: session survives a new request", backMe?.member?.email === memberEmail && backMe.member.balance === 25000);

const badPassword = await new Jar().json("/api/auth/sign-in/email", "POST", { email: memberEmail, password: "wrongwrongwrong" });
check("auth: wrong password is refused", !badPassword.ok, `status ${badPassword.status}`);

/* ---------- cleanup: keep the test members out of the real data ---------- */
await client.query("delete from audit_log where actor_id in (select id from members where email = any($1))", [[memberEmail, adminEmail]]);
await client.query("delete from tickets where member_id in (select id from members where email = any($1))", [[memberEmail, adminEmail]]);
await client.query("delete from requests where member_id in (select id from members where email = any($1))", [[memberEmail, adminEmail]]);
await client.query("delete from rate_events");
await client.query("delete from members where email = any($1)", [[memberEmail, adminEmail]]);
await client.query("update settings set payment_instructions = '', whatsapp_number = '' where id = true");
await client.end();

console.log(`\n${passed}/${results.length} checks passed`);
process.exit(results.every((r) => r.ok) ? 0 : 1);

#!/usr/bin/env node
/**
 * End-to-end check of the Super Admin console against the real API and database.
 * It creates its own accounts, promotes one to admin by SQL, then removes everything.
 *
 *   PORT=3000 npm start   (in another shell)
 *   node scripts/admin-e2e.mjs
 */
import { readFileSync } from "node:fs";
import pg from "pg";

const { Client } = pg;
const base = process.env.BASE_URL ?? "http://localhost:3000";
const stamp = Date.now().toString().slice(-8);

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    try {
      for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
        const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
        if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    } catch {
      /* no file */
    }
  }
}

let pass = 0;
const failures = [];
function check(name, ok, detail) {
  if (ok) {
    pass += 1;
    console.log(`  ok   ${name}`);
  } else {
    failures.push(name);
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

class Jar {
  constructor() {
    this.cookies = new Map();
  }
  take(res) {
    for (const line of res.headers.getSetCookie?.() ?? []) {
      const [pair] = line.split(";");
      const index = pair.indexOf("=");
      const name = pair.slice(0, index);
      const value = pair.slice(index + 1);
      if (!value || /max-age=0/i.test(line)) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }
  header() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  async json(path, method = "GET", body) {
    const headers = {};
    const cookie = this.header();
    if (cookie) headers.cookie = cookie;
    if (body !== undefined) headers["content-type"] = "application/json";
    const res = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    this.take(res);
    const text = await res.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
    return { res, ok: res.ok, status: res.status, body: data };
  }
}

loadEnv();

const adminEmail = `adm-${stamp}@example.com`;
const adminPhone = `059${stamp.slice(-7)}`;
const adminName = `adm${stamp.slice(-5)}`;
const memberEmail = `mem-${stamp}@example.com`;
const memberPhone = `055${stamp.slice(-7)}`;
const password = "Admin-e2e-pass-1";
const pin = "1234";

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const ids = { admin: null, member: null, method: null };

const originalContent = (await client.query("select key, value from site_content")).rows;

// Keep the real settings so the test can restore them, instead of resetting the site.
const originalSettings = (await client.query("select * from settings where id = true")).rows[0] ?? null;

async function signUp(jar, email, username, phone) {
  const res = await jar.json("/api/auth/sign-up/email", "POST", { email, password, name: username });
  check(`auth: sign up ${username}`, res.ok, `status ${res.status}`);
  const profile = await jar.json("/api/profile", "POST", { username, phone, pin });
  check(`auth: wallet row for ${username}`, profile.ok, `status ${profile.status}`);
}

try {
  const admin = new Jar();
  const member = new Jar();
  await signUp(admin, adminEmail, adminName, adminPhone);
  await signUp(member, memberEmail, `mem${stamp.slice(-5)}`, memberPhone);

  const rows = await client.query("select id, email from members where email = any($1::text[])", [[adminEmail, memberEmail]]);
  ids.admin = rows.rows.find((r) => r.email === adminEmail)?.id;
  ids.member = rows.rows.find((r) => r.email === memberEmail)?.id;
  check("db: both accounts exist", Boolean(ids.admin && ids.member));
  await client.query("update members set role = 'admin' where id = $1", [ids.admin]);

  /* ---------- 1. administrator sign in by username ---------- */

  const login = new Jar();
  const wrong = await login.json("/api/admin/login", "POST", { username: adminName, password: "wrong-password-1" });
  check("login: wrong password is refused", wrong.status === 401, `status ${wrong.status}`);
  const unknown = await new Jar().json("/api/admin/login", "POST", { username: "nobody-e2e", password });
  check("login: unknown username is refused", unknown.status === 401, `status ${unknown.status}`);
  const empty = await new Jar().json("/api/admin/login", "POST", { username: "", password: "" });
  check("login: empty fields are refused", empty.status === 400, `status ${empty.status}`);

  const good = await login.json("/api/admin/login", "POST", { username: adminName.toUpperCase(), password });
  check("login: admin signs in with username and password, any capitals", good.ok, JSON.stringify(good.body).slice(0, 140));
  check("login: cookie is set", login.cookies.size > 0);

  const session = await login.json("/api/admin/session");
  check("session: admin identity loads", session.ok && session.body?.phone === adminPhone);

  /* ---------- 2. members cannot reach the admin API ---------- */

  for (const path of ["/api/admin/members", "/api/admin/wallet", "/api/admin/stats", "/api/admin/payment-methods", "/api/admin/health", "/api/admin/audit"]) {
    const res = await member.json(path);
    check(`authz: member gets 404 on ${path}`, res.status === 404, `status ${res.status}`);
  }
  const anon = await fetch(`${base}/api/admin/stats`);
  check("authz: signed-out request is 401", anon.status === 401, `status ${anon.status}`);
  const memberAdjust = await member.json("/api/admin/wallet", "POST", { memberId: ids.member, kind: "credit", amount: 10, reason: "self", key: `k-${stamp}` });
  check("authz: member cannot adjust a wallet", memberAdjust.status === 404, `status ${memberAdjust.status}`);

  /* ---------- 3. overview and stats ---------- */

  const stats = await login.json("/api/admin/stats?days=30");
  check("stats: overview loads", stats.ok && typeof stats.body?.members?.total === "number");
  check("stats: series has points", Array.isArray(stats.body?.series) && stats.body.series.length >= 7);

  const list = await login.json(`/api/admin/members?q=${memberPhone}`);
  check("members: search by phone finds the member", list.ok && list.body?.rows?.length === 1);

  /* ---------- 4. wallet credit and debit ---------- */

  const before = (await client.query("select balance from members where id = $1", [ids.member])).rows[0].balance;
  const key = `e2e-${stamp}-credit`;
  const credit = await login.json("/api/admin/wallet", "POST", { memberId: ids.member, kind: "credit", amount: 100, reason: "e2e test credit", key });
  check("wallet: credit succeeds", credit.ok, JSON.stringify(credit.body).slice(0, 140));
  check("wallet: balance grows by 10,000 pesewas", credit.ok && credit.body.balanceAfter === before + 10_000);

  const replay = await login.json("/api/admin/wallet", "POST", { memberId: ids.member, kind: "credit", amount: 100, reason: "e2e test credit", key });
  check("wallet: same key does not credit twice", replay.ok && replay.body?.id === credit.body?.id);
  const afterReplay = (await client.query("select balance from members where id = $1", [ids.member])).rows[0].balance;
  check("wallet: balance after replay", afterReplay === before + 10_000, `${afterReplay}`);

  const debit = await login.json("/api/admin/wallet", "POST", { memberId: ids.member, kind: "debit", amount: 50, reason: "e2e test debit", key: `e2e-${stamp}-debit` });
  check("wallet: debit succeeds", debit.ok);
  check("wallet: balance after debit", debit.ok && debit.body.balanceAfter === before + 5_000);

  const tooMuch = await login.json("/api/admin/wallet", "POST", { memberId: ids.member, kind: "debit", amount: 9_999_999, reason: "over balance", key: `e2e-${stamp}-bad` });
  check("wallet: over-balance debit is refused", tooMuch.status === 400, `status ${tooMuch.status}`);
  const zero = await login.json("/api/admin/wallet", "POST", { memberId: ids.member, kind: "credit", amount: 0, reason: "zero", key: `e2e-${stamp}-zero` });
  check("wallet: zero amount is refused", zero.status === 400, `status ${zero.status}`);
  const noReason = await login.json("/api/admin/wallet", "POST", { memberId: ids.member, kind: "credit", amount: 10, reason: "x", key: `e2e-${stamp}-noreason` });
  check("wallet: short reason is refused", noReason.status === 400, `status ${noReason.status}`);

  const ledger = await login.json("/api/admin/wallet");
  check("wallet: ledger lists the entries", ledger.ok && ledger.body.rows.some((r) => r.id === credit.body?.id));
  const immutable = await client.query("update wallet_adjustments set amount = 1 where id = $1", [credit.body?.id]).then(() => false).catch(() => true);
  check("wallet: ledger row cannot be edited", immutable);

  const audit = await login.json("/api/admin/audit?q=wallet_credit");
  check("audit: wallet credit is logged", audit.ok && audit.body.rows.length > 0);

  /* ---------- 5. suspend and reactivate ---------- */

  const suspend = await login.json("/api/admin/members", "PATCH", { id: ids.member, status: "suspended" });
  check("members: suspend works", suspend.ok && suspend.body.status === "suspended");
  const blocked = await member.json("/api/admin/login", "POST", { username: `mem${stamp.slice(-5)}`, password });
  check("members: a signed-in member still reads the app", (await member.json("/api/me")).ok);
  void blocked;
  const reactivate = await login.json("/api/admin/members", "PATCH", { id: ids.member, status: "active" });
  check("members: reactivate works", reactivate.ok && reactivate.body.status === "active");

  /* ---------- 6. payment methods ---------- */

  const created = await login.json("/api/admin/payment-methods", "POST", {
    name: "E2E Mobile Money",
    network: "MTN",
    recipientName: "Veltrixtoken",
    recipientPhone: "0244000111",
    accountRef: "E2E-REF",
    instructions: "Send exactly the package amount.",
    sortOrder: 1,
    active: true,
  });
  check("payments: a method is created", created.ok, JSON.stringify(created.body).slice(0, 140));
  const methodId = created.body?.id;
  ids.method = methodId;

  const me = await member.json("/api/me");
  check("payments: the member deposit page receives the active method", me.ok && me.body.paymentMethods?.some((m) => m.id === methodId));

  const hidden = await login.json("/api/admin/payment-methods", "PATCH", { id: methodId, active: false });
  check("payments: a method can be hidden", hidden.ok && hidden.body.active === false);
  const meAfter = await member.json("/api/me");
  check("payments: hidden method leaves the member page", meAfter.ok && !meAfter.body.paymentMethods?.some((m) => m.id === methodId));

  /* ---------- 7. packages and settings ---------- */

  const pkg = await login.json("/api/admin/packages", "POST", {
    payCedis: 321,
    creditCedis: 963,
    label: "E2E",
    description: "E2E description",
    orderIndex: 5,
  });
  check("packages: a package is created", pkg.ok, JSON.stringify(pkg.body).slice(0, 120));
  check(
    "packages: pay and credit are stored independently",
    pkg.body?.payAmount === 32100 && pkg.body?.creditAmount === 96300 && pkg.body?.description === "E2E description",
    JSON.stringify(pkg.body).slice(0, 160),
  );
  const pkgId = pkg.body?.id;
  const meWithPackage = await member.json("/api/me");
  check(
    "packages: the member page receives the same row",
    meWithPackage.ok &&
      meWithPackage.body.packages?.some(
        (p) => p.id === pkgId && p.payAmount === 32100 && p.creditAmount === 96300 && p.label === "E2E" && p.description === "E2E description",
      ),
  );
  const renamed = await login.json("/api/admin/packages", "PATCH", { id: pkgId, label: "E2E renamed", creditCedis: 1284 });
  check("packages: a package can be relabelled and re-priced", renamed.ok && renamed.body.label === "E2E renamed" && renamed.body.creditAmount === 128400);
  const below = await login.json("/api/admin/packages", "PATCH", { id: pkgId, creditCedis: 100 });
  check("packages: a credit below the payment is refused", below.status === 400, `status ${below.status}`);
  const hiddenPackage = await login.json("/api/admin/packages", "PATCH", { id: pkgId, isShown: false });
  check("packages: a package can be hidden", hiddenPackage.ok && hiddenPackage.body.isShown === false);
  const meAfterHide = await member.json("/api/me");
  check("packages: a hidden package leaves the member page", meAfterHide.ok && !meAfterHide.body.packages?.some((p) => p.id === pkgId));
  const removed = await login.json("/api/admin/packages", "DELETE", { id: pkgId });
  check("packages: a package can be removed", removed.ok);

  const savedSettings = await login.json("/api/admin/settings", "PUT", {
    paymentInstructions: "E2E instructions",
    withdrawMin: 1000,
    withdrawMax: 1_000_000,
    announcement: "",
  });
  check("settings: general settings save", savedSettings.ok && savedSettings.body.paymentInstructions === "E2E instructions");
  const badLimits = await login.json("/api/admin/settings", "PUT", { withdrawMin: 500000, withdrawMax: 100 });
  check("settings: min above max is refused", badLimits.status === 400, `status ${badLimits.status}`);

  const rate = await login.json("/api/admin/settings", "PUT", { depositMultiplier: 10, promotionEnabled: true });
  check("settings: a deposit rate is ignored", rate.ok && rate.body.depositMultiplier === undefined);

  /* ---------- 8. support, notifications, health, reports ---------- */

  const ticket = await member.json("/api/tickets", "POST", { subject: "E2E ticket", message: "This ticket exists for the admin test." });
  check("support: member opens a ticket", ticket.ok);
  const tickets = await login.json("/api/admin/tickets?q=E2E ticket");
  check("support: the ticket appears for the admin", tickets.ok && tickets.body.rows.length > 0);
  const reply = await login.json("/api/admin/tickets", "PATCH", { id: ticket.body?.id, status: "resolved", adminReply: "We have answered this." });
  check("support: the admin replies and resolves", reply.ok && reply.body.status === "resolved");

  const notes = await login.json("/api/admin/notifications");
  check("notifications: list loads", notes.ok && Array.isArray(notes.body.rows));
  const markRead = await login.json("/api/admin/notifications", "POST", { all: true });
  check("notifications: mark all read", markRead.ok);

  const health = await login.json("/api/admin/health");
  check("health: checks run", health.ok && health.body.checks.some((c) => c.name === "Database" && c.status === "ok"));

  const today = new Date().toISOString().slice(0, 10);
  const reports = await login.json(`/api/admin/reports?from=${today}&to=${today}`);
  check("reports: report loads", reports.ok && Array.isArray(reports.body.rows));

  /* ---------- 9. audit log, concurrency, cross-site writes ---------- */

  const auditEdit = await client.query("update audit_log set action = 'x' where actor_id = $1", [ids.admin]).then(() => false).catch(() => true);
  check("audit: rows cannot be edited", auditEdit);
  const auditDelete = await client.query("delete from audit_log where actor_id = $1", [ids.admin]).then(() => false).catch(() => true);
  check("audit: rows cannot be deleted", auditDelete);

  const startBalance = (await client.query("select balance from members where id = $1", [ids.member])).rows[0].balance;
  const burst = await Promise.all(
    [1, 2, 3, 4, 5].map((i) => login.json("/api/admin/wallet", "POST", { memberId: ids.member, kind: "credit", amount: 1, reason: "e2e parallel", key: `e2e-${stamp}-par-${i}` })),
  );
  check("wallet: five simultaneous credits all succeed", burst.every((r) => r.ok));
  const sameKey = await Promise.all(
    [1, 2, 3, 4, 5].map(() => login.json("/api/admin/wallet", "POST", { memberId: ids.member, kind: "credit", amount: 1, reason: "e2e same key", key: `e2e-${stamp}-same` })),
  );
  check("wallet: five simultaneous submits of one key all answer", sameKey.every((r) => r.ok));
  const endBalance = (await client.query("select balance from members where id = $1", [ids.member])).rows[0].balance;
  check("wallet: parallel credits add up exactly (5 + 1)", endBalance === startBalance + 600, `${startBalance} -> ${endBalance}`);
  const negative = await login.json("/api/admin/wallet", "POST", { memberId: ids.member, kind: "credit", amount: -5, reason: "negative", key: `e2e-${stamp}-neg` });
  check("wallet: negative amount is refused", negative.status === 400, `status ${negative.status}`);

  const crossSite = await fetch(`${base}/api/admin/wallet`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie: login.header(), origin: "https://evil.example" },
    body: JSON.stringify({ memberId: ids.member, kind: "credit", amount: 1, reason: "cross site", key: `e2e-${stamp}-csrf` }),
  });
  check("security: a write from another site is refused", crossSite.status === 403, `status ${crossSite.status}`);

  const badId = await login.json("/api/admin/members/not-a-real-id");
  check("members: an invalid id is 404", badId.status === 404, `status ${badId.status}`);

  /* ---------- 10. transactions, exports, ranges, security page ---------- */

  const tx = await login.json(`/api/admin/transactions?q=mem${stamp.slice(-5)}`);
  check("transactions: lists the member's adjustments", tx.ok && tx.body.rows.some((r) => r.type === "credit") && tx.body.rows.some((r) => r.type === "debit"), JSON.stringify(tx.body).slice(0, 140));
  const onlyDebits = await login.json(`/api/admin/transactions?type=debit&q=mem${stamp.slice(-5)}`);
  check("transactions: type filter works", onlyDebits.ok && onlyDebits.body.total === 1 && onlyDebits.body.rows[0].type === "debit");
  const txCsv = await login.json("/api/admin/transactions?format=csv");
  check("transactions: CSV downloads", txCsv.ok && String(txCsv.body).includes("Reference,Member,Type") && txCsv.res.headers.get("content-type")?.includes("text/csv"));
  const memberCsv = await login.json("/api/admin/members?format=csv");
  check("members: CSV downloads without hashes", memberCsv.ok && String(memberCsv.body).includes(memberPhone) && !String(memberCsv.body).includes("scrypt"));
  const memberTx = await member.json("/api/admin/transactions?format=csv");
  check("authz: member cannot export", memberTx.status === 404, `status ${memberTx.status}`);
  const future = await login.json("/api/admin/members?from=2999-01-01");
  check("members: registration date filter works", future.ok && future.body.total === 0);

  const todayOnly = await login.json("/api/admin/stats?days=1");
  check("stats: today returns one day", todayOnly.ok && todayOnly.body.series.length === 1, JSON.stringify(todayOnly.body).slice(0, 140));
  const customRange = await login.json("/api/admin/stats?from=2026-01-01&to=2026-01-10");
  check("stats: custom range returns ten days", customRange.ok && customRange.body.series.length === 10);
  const backwards = await login.json("/api/admin/stats?from=2026-02-01&to=2026-01-01");
  check("stats: a backwards range is refused", backwards.status === 400, `status ${backwards.status}`);

  const securityPage = await login.json("/api/admin/security");
  check("security: lists administrators", securityPage.ok && securityPage.body.admins.some((a) => a.you));

  /* ---------- 11. FAQ, website content, payment text, maintenance ---------- */

  const faq = await login.json("/api/admin/faqs", "POST", { question: `E2E question ${stamp}?`, answer: "E2E answer text.", sortOrder: 0, active: true });
  check("faq: create", faq.ok, JSON.stringify(faq.body).slice(0, 140));
  const page = async (path) => (await fetch(`${base}${path}`, { cache: "no-store" })).text();
  check("faq: the public page shows it without a rebuild", (await page("/faq")).includes(`E2E question ${stamp}`));
  const faqEdit = await login.json("/api/admin/faqs", "PATCH", { id: faq.body?.id, question: `E2E edited ${stamp}?` });
  check("faq: edit keeps the answer", faqEdit.ok && faqEdit.body.answer === "E2E answer text.");
  await login.json("/api/admin/faqs", "PATCH", { id: faq.body?.id, active: false });
  check("faq: a hidden entry leaves the public page", !(await page("/faq")).includes(`E2E edited ${stamp}`));
  const faqGone = await login.json("/api/admin/faqs", "DELETE", { id: faq.body?.id });
  check("faq: delete", faqGone.ok);

  const content = await login.json("/api/admin/content", "PUT", { heroHeadline: `E2E headline ${stamp}`, supportEmail: "e2e-support@example.com" });
  check("content: saves", content.ok);
  check("content: the landing page shows the new headline", (await page("/")).includes(`E2E headline ${stamp}`));
  check("content: the contact page shows the support email", (await page("/contact")).includes("e2e-support@example.com"));

  const method = await login.json("/api/admin/payment-methods", "PATCH", { id: ids.method, warningMessage: "E2E warning" });
  check("payments: editing one field keeps the others", method.ok && method.body.recipientPhone === "0244000111" && method.body.network === "MTN" && method.body.active === false, JSON.stringify(method.body).slice(0, 200));

  await login.json("/api/admin/settings", "PUT", { maintenanceMode: true, maintenanceMessage: "E2E maintenance" });
  const paused = await member.json("/api/withdrawals", "POST", { amount: 10, phone: memberPhone, network: "MTN", pin });
  check("maintenance: withdrawals are refused", paused.status === 503, `status ${paused.status}`);
  const pausedPage = await member.json("/user/home");
  check("maintenance: member screens show the notice", String(pausedPage.body).includes("E2E maintenance"));
  await login.json("/api/admin/settings", "PUT", { maintenanceMode: false });

  /* ---------- 12. forced first password change ---------- */

  await client.query("update members set must_change_password = true where id = $1", [ids.admin]);
  const locked = await login.json("/api/admin/stats");
  check("password: console is locked until the first password is changed", locked.status === 403, `status ${locked.status}`);
  check("password: session still readable", (await login.json("/api/admin/session")).ok);
  const same = await login.json("/api/admin/password", "POST", { currentPassword: password, newPassword: password });
  check("password: the same password is refused", same.status === 400, `status ${same.status}`);
  const wrongCurrent = await login.json("/api/admin/password", "POST", { currentPassword: "not-the-password", newPassword: "A-new-strong-pass-2" });
  check("password: a wrong current password is refused", wrongCurrent.status === 400, `status ${wrongCurrent.status}`);
  check("password: still locked after refusals", (await login.json("/api/admin/stats")).status === 403);
  const changed = await login.json("/api/admin/password", "POST", { currentPassword: password, newPassword: "A-new-strong-pass-2" });
  check("password: change succeeds", changed.ok, JSON.stringify(changed.body).slice(0, 140));
  const unlocked = await login.json("/api/admin/stats");
  check("password: console opens after the change", unlocked.ok, `status ${unlocked.status}`);
  const oldPass = await new Jar().json("/api/admin/login", "POST", { username: adminName, password });
  check("password: the old password no longer signs in", oldPass.status === 401, `status ${oldPass.status}`);

  /* ---------- 13. sign-in lockout ---------- */

  let last = 0;
  for (let i = 0; i < 6; i += 1) last = (await new Jar().json("/api/admin/login", "POST", { username: "lockout-e2e", password: "wrong" })).status;
  check("login: sixth wrong try is rate limited", last === 429, `status ${last}`);
  await client.query("delete from rate_events where bucket in ('admin-login-fail:lockout-e2e', 'admin-login-fail:nobody-e2e')");

  /* ---------- 14. sign out ---------- */

  const out = await login.json("/api/admin/logout", "POST", {});
  check("login: sign out works", out.ok);
  const after = await login.json("/api/admin/stats");
  check("login: admin API is closed after sign out", after.status === 401, `status ${after.status}`);
} finally {
  // Remove everything this run created. Financial rows go first.
  try {
    // The ledger is immutable by trigger; this is test cleanup, so lift it briefly.
    await client.query("alter table wallet_adjustments disable trigger wallet_adjustments_immutable");
    await client.query("alter table audit_log disable trigger audit_log_immutable");
    for (const id of [ids.admin, ids.member].filter(Boolean)) {
      // Adjustments reference both the member and the admin; clear either side first.
      await client.query("delete from wallet_adjustments where member_id = $1 or admin_id = $1", [id]);
    }
    for (const id of [ids.admin, ids.member].filter(Boolean)) {
      await client.query("delete from admin_notifications where link like $1 or body like $2", [`%${id}%`, `%${id}%`]);
      await client.query("delete from tickets where member_id = $1", [id]);
      await client.query("delete from requests where member_id = $1", [id]);
      await client.query("delete from audit_log where actor_id = $1 or target_id = $1", [id]);
      await client.query("delete from rate_events where bucket like $1", [`%${id}%`]);
      await client.query("delete from members where id = $1", [id]);
    }
    // Ticket notifications carry no member id in their link, so match the run's username stamp.
    await client.query("delete from admin_notifications where body like $1", [`%${stamp.slice(-5)}%`]);
    await client.query("alter table wallet_adjustments enable trigger wallet_adjustments_immutable");
    await client.query("alter table audit_log enable trigger audit_log_immutable");
    await client.query("delete from faqs where question like $1", [`E2E %${stamp}%`]);
    await client.query("delete from site_content");
    for (const row of originalContent) await client.query("insert into site_content (key, value) values ($1, $2)", [row.key, row.value]);
    await client.query("delete from rate_events where bucket like $1", [`%${adminPhone.slice(1)}`]);
    if (ids.method) await client.query("delete from payment_methods where id = $1", [ids.method]);
    if (originalSettings) {
      await client.query("delete from settings");
      await client.query("insert into settings select * from json_populate_record(null::settings, $1::json)", [JSON.stringify(originalSettings)]);
    }
    await client.query("delete from admin_notifications where kind = 'new_member' and title = 'New member registered' and created_at > now() - interval '10 minutes'");
  } catch (error) {
    console.error("cleanup:", error instanceof Error ? error.message : error);
  }
  await client.end();
}

console.log(`\n${pass} checks passed, ${failures.length} failed`);
if (failures.length > 0) {
  console.log(failures.map((f) => ` - ${f}`).join("\n"));
  process.exitCode = 1;
}

#!/usr/bin/env node
/**
 * Opens the admin console in a real browser: every section at eight widths, both
 * themes, plus the main money and content actions through the interface.
 * It creates its own accounts and removes them afterwards.
 *
 *   PORT=3100 npm start                       (in another shell)
 *   node scripts/admin-browser.mjs            needs Playwright and Google Chrome
 *
 * PLAYWRIGHT_PATH  folder of the playwright package, if it is not installed here
 * SHOTS_DIR        where to save screenshots (none are saved without it)
 */
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import pg from "pg";

const base = process.env.BASE_URL ?? "http://localhost:3100";
const shots = process.env.SHOTS_DIR ?? "";
const playwright = process.env.PLAYWRIGHT_PATH
  ? await import(pathToFileURL(path.join(process.env.PLAYWRIGHT_PATH, "index.mjs")).href)
  : await import("playwright");

for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}

const stamp = Date.now().toString().slice(-7);
const password = "Browser-pass-12345";
const people = {
  admin: { email: `ui-adm-${stamp}@example.com`, username: `uiadm${stamp.slice(-5)}`, phone: `054${stamp}` },
  member: { email: `ui-mem-${stamp}@example.com`, username: `uimem${stamp.slice(-5)}`, phone: `024${stamp}` },
};
const SECTIONS = ["overview", "members", "wallet", "transactions", "deposits", "withdrawals", "packages", "payments", "promotion", "support", "content", "notifications", "reports", "audit", "access", "health", "settings"];
const WIDTHS = [375, 390, 430, 768, 1024, 1280, 1440, 1920];

let passed = 0;
const failures = [];
function check(name, ok, detail = "") {
  if (ok) {
    passed += 1;
    console.log(`  ok   ${name}`);
  } else {
    failures.push(name);
    console.log(`  FAIL ${name} ${detail}`);
  }
}

/* ---------- accounts and sample data, through the real API ---------- */

function client() {
  const cookies = new Map();
  return async (url, init = {}) => {
    const headers = new Headers(init.headers);
    headers.set("origin", base);
    if (cookies.size) headers.set("cookie", [...cookies].map(([k, v]) => `${k}=${v}`).join("; "));
    const res = await fetch(`${base}${url}`, { ...init, headers });
    for (const line of res.headers.getSetCookie()) {
      const [pair] = line.split(";");
      cookies.set(pair.slice(0, pair.indexOf("=")), pair.slice(pair.indexOf("=") + 1));
    }
    return res;
  };
}
const json = (body) => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

const db = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL });
await db.connect();
const ids = {};
const originalFaqIds = (await db.query("select id from faqs")).rows.map((r) => r.id);
let browser;

try {
  const member = client();
  for (const [role, p] of Object.entries(people)) {
    const call = role === "member" ? member : client();
    const signUp = await call("/api/auth/sign-up/email", json({ email: p.email, password, name: p.username }));
    const profile = await call("/api/profile", json({ username: p.username, phone: p.phone, pin: "1234" }));
    if (!signUp.ok || !profile.ok) throw new Error(`could not create the ${role}: ${signUp.status} ${profile.status}`);
    ids[role] = (await db.query("select id from members where email = $1", [p.email])).rows[0].id;
  }
  await db.query("update members set role = 'admin' where id = $1", [ids.admin]);

  const pkg = (await db.query("select id from packages where active order by amount limit 1")).rows[0];
  const form = new FormData();
  form.set("packageId", pkg.id);
  form.set("tokenNumber", `UI${stamp}ABC`);
  form.set("pin", "1234");
  form.set("phone", people.member.phone);
  form.set("screenshot", new Blob([readFileSync("public/og-image.svg")], { type: "image/jpeg" }), "proof.jpg");
  const deposit = await member("/api/deposits", { method: "POST", body: form });
  if (!deposit.ok) throw new Error(`deposit: ${deposit.status} ${await deposit.text()}`);
  await member("/api/tickets", json({ subject: "My payment is waiting", message: "I sent the money this morning, please check it." }));

  /* ---------- browser ---------- */

  browser = await playwright.chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const problems = [];
  let expectFailure = false;
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error" && !expectFailure) problems.push(`console: ${m.text()}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && !expectFailure) problems.push(`${r.status()} ${r.url()}`);
  });
  const clean = (name) => {
    check(`${name}: no errors or failed requests`, problems.length === 0, problems.slice(0, 3).join(" | "));
    problems.length = 0;
  };
  const settle = async () => {
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
  };
  const shot = async (name, fullPage = false) => {
    if (!shots) return;
    mkdirSync(shots, { recursive: true });
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage });
  };
  const go = async (section) => {
    await page.goto(`${base}/admin?section=${section}`);
    await page.locator("#admin-main h1").first().waitFor({ timeout: 20000 });
    await settle();
  };
  const toast = (text) => page.getByText(text).first().waitFor({ timeout: 15000 }).then(() => true, () => false);

  // Signed out, /admin leads to the admin sign-in page.
  expectFailure = true;
  await page.goto(`${base}/admin`);
  await page.waitForURL("**/admin/login", { timeout: 15000 });
  check("signed out: /admin goes to the admin sign-in", page.url().endsWith("/admin/login"));
  await settle();
  await shot("login-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("login-phone");
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.getByRole("button", { name: "Sign in" }).click();
  check("login: empty form shows a message", await toast("Enter the administrator phone number."));
  await page.getByLabel("Phone number").fill(people.admin.phone);
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  check("login: wrong password shows a message", await toast("Phone number or password is not correct."));
  await page.getByRole("button", { name: "Show password" }).click();
  check("login: show password works", (await page.getByLabel("Password", { exact: true }).getAttribute("type")) === "text");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(`${base}/admin`, { timeout: 20000 });
  await page.locator("#admin-main h1").first().waitFor({ timeout: 20000 });
  await settle();
  check("login: correct details open the console", true);
  problems.length = 0;
  expectFailure = false;

  await page.reload();
  await settle();
  check("session: survives a reload", page.url().includes("/admin") && !page.url().includes("login"));

  /* every section at every width */
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
    const overflow = [];
    for (const section of SECTIONS) {
      await go(section);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (extra > 1) overflow.push(`${section} +${extra}px`);
      if (width === 390 || width === 1440) await shot(`${width === 390 ? "phone" : "desktop"}-${section}`, true);
    }
    check(`${width}px: all ${SECTIONS.length} sections render without sideways scrolling`, overflow.length === 0, overflow.join(", "));
    clean(`${width}px`);
  }

  /* phone navigation */
  await page.setViewportSize({ width: 390, height: 844 });
  await go("overview");
  await shot("phone-overview-top");
  const tabs = page.getByRole("navigation", { name: "Quick navigation" });
  await tabs.getByRole("button", { name: "Members" }).click();
  await page.getByRole("heading", { name: "Members", level: 1 }).waitFor();
  check("phone: bottom tabs switch section", page.url().includes("section=members"));
  await settle();
  await tabs.getByRole("button", { name: "More" }).click();
  await shot("phone-drawer");
  await page.getByRole("navigation", { name: "Admin sections" }).filter({ visible: true }).getByRole("button", { name: "System health" }).click();
  await page.getByRole("heading", { name: "System health", level: 1 }).waitFor();
  check("phone: drawer opens any section", page.url().includes("section=health"));
  await page.goBack();
  await page.getByRole("heading", { name: "Members", level: 1 }).waitFor({ timeout: 10000 });
  check("phone: Back returns to the previous section", true);
  await page.locator("header").getByRole("button", { name: /^Notifications/ }).click();
  await page.getByText("Mark all read").waitFor();
  await shot("phone-bell");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Search", exact: true }).first().click();
  const phoneSearch = page.locator("#search-phone");
  await phoneSearch.fill(people.member.phone);
  await phoneSearch.press("Enter");
  await page.locator("tbody").getByText(people.member.username).first().waitFor({ timeout: 15000 });
  check("phone: search finds a member", true);
  await settle();
  await page.locator("tbody").getByRole("button", { name: "Open" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Adjust wallet" }).waitFor({ timeout: 15000 });
  await shot("phone-member-sheet");
  check("phone: member profile opens", true);
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  check("dialog: Escape closes it", true);
  clean("phone interactions");

  /* desktop actions */
  await page.setViewportSize({ width: 1440, height: 900 });
  await go("deposits");
  await page.locator("tbody tr", { hasText: people.member.username }).getByRole("button", { name: "Open" }).click();
  await page.getByRole("button", { name: "View payment screenshot" }).click();
  await page.getByAltText("Payment screenshot submitted by the member").waitFor({ timeout: 15000 });
  check("deposit: screenshot link opens", true);
  await shot("desktop-deposit-detail");
  problems.length = 0; // The test picture is not a real JPEG.
  const credit = Number((await db.query("select credit from requests where member_id = $1", [ids.member])).rows[0].credit);
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await page.getByRole("dialog", { name: "Approve this request?" }).getByRole("button", { name: "Approve" }).click();
  check("deposit: approve shows success", await toast("Request approved."));
  const afterApprove = (await db.query("select balance from members where id = $1", [ids.member])).rows[0].balance;
  check("deposit: wallet credited once", afterApprove === credit, `${afterApprove} vs ${credit}`);
  await settle();
  clean("deposit approval");

  await go("wallet");
  await page.getByLabel("Find a member").fill(people.member.phone);
  await page.getByRole("button", { name: new RegExp(people.member.username) }).click();
  await page.getByLabel("Amount in GH₵").fill("100");
  await page.getByLabel("Reason (required, kept forever)").fill("Browser test credit");
  await page.getByRole("button", { name: "Review adjustment" }).click();
  await shot("desktop-wallet-confirm");
  await page.getByRole("dialog").getByRole("button", { name: "Add money" }).click();
  check("wallet: credit through the screen succeeds", await toast("New balance"));
  const afterCredit = (await db.query("select balance from members where id = $1", [ids.member])).rows[0].balance;
  check("wallet: database balance matches", afterCredit === afterApprove + 10000);
  await settle();
  clean("wallet credit");

  const withdrawal = await member("/api/withdrawals", json({ amount: 2000, phone: people.member.phone, network: "MTN Mobile Money", pin: "1234" }));
  check("withdrawal: member request accepted", withdrawal.ok, String(withdrawal.status));
  await go("withdrawals");
  const row = page.locator("tbody tr", { hasText: people.member.username });
  await row.getByRole("button", { name: "Open" }).click();
  await page.getByRole("button", { name: "Reject", exact: true }).click();
  await page.getByRole("dialog", { name: "Reject this request?" }).getByRole("button", { name: "Reject" }).click();
  check("withdrawal: reject shows success", await toast("Request rejected."));
  const afterReject = (await db.query("select balance from members where id = $1", [ids.member])).rows[0].balance;
  check("withdrawal: held money returned", afterReject === afterCredit, `${afterReject} vs ${afterCredit}`);
  await settle();
  clean("withdrawal rejection");

  await go("support");
  await page.getByRole("button", { name: /My payment is waiting/ }).first().click();
  await page.getByLabel("Reply to the member (they see this)").fill("Checked and approved.");
  await page.getByLabel("Status", { exact: true }).selectOption("resolved");
  await page.getByRole("button", { name: "Save ticket" }).click();
  check("support: reply saves", await toast("Ticket saved."));
  await settle();

  await go("content");
  await page.getByRole("button", { name: "FAQ", exact: true }).click();
  await page.getByRole("button", { name: "Add question" }).click();
  await page.getByLabel("Question", { exact: true }).fill(`Browser question ${stamp}?`);
  await page.getByLabel("Answer", { exact: true }).fill("Browser answer.");
  await page.getByRole("button", { name: "Save question" }).click();
  check("faq: new question saves", await toast("Question saved."));
  await settle();
  clean("support and FAQ");

  /* sidebar, theme, menu */
  await go("overview");
  await shot("desktop-overview-top");
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await shot("desktop-collapsed");
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  check("sidebar: collapses and expands", true);
  await page.getByRole("button", { name: "Switch between light and dark theme" }).click();
  check("theme: switches to light", !(await page.evaluate(() => document.documentElement.classList.contains("dark"))));
  await shot("desktop-overview-light");
  for (const section of ["members", "wallet", "settings"]) {
    await go(section);
    await shot(`light-${section}`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await go("overview");
  await shot("phone-overview-light");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Switch between light and dark theme" }).click();
  clean("themes");

  /* reduced motion still renders */
  await page.emulateMedia({ reducedMotion: "reduce" });
  await go("overview");
  check("reduced motion: overview renders", await page.getByText("Registered members").isVisible());
  await page.emulateMedia({ reducedMotion: null });
  clean("reduced motion");

  /* the member app still works, and a member cannot use the console */
  const memberContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const memberPage = await memberContext.newPage();
  const memberErrors = [];
  memberPage.on("pageerror", (e) => memberErrors.push(e.message));
  await memberPage.goto(`${base}/auth/login`);
  await memberPage.locator('input[type="email"]').fill(people.member.email);
  await memberPage.locator('input[type="password"]').fill(password);
  await memberPage.locator('form button[type="submit"]').click();
  await memberPage.waitForURL("**/user/home", { timeout: 20000 });
  for (const route of ["home", "deposit", "withdraw", "activity", "support"]) {
    await memberPage.goto(`${base}/user/${route}`);
    await memberPage.waitForLoadState("networkidle");
    check(`member app: ${route} renders`, (await memberPage.locator("main").innerText()).length > 40);
  }
  check("member app: sees the support reply", (await memberPage.locator("main").innerText()).includes("Checked and approved."));
  await memberPage.goto(`${base}/admin`);
  await memberPage.waitForURL("**/admin/login", { timeout: 15000 });
  check("member: is sent away from /admin", true);
  await memberPage.goto(`${base}/faq`);
  check("public FAQ shows the new question", (await memberPage.content()).includes(`Browser question ${stamp}`));
  for (const route of ["/", "/about", "/contact"]) {
    const res = await memberPage.goto(`${base}${route}`);
    check(`public page ${route} loads`, res?.status() === 200);
  }
  check("member app: no page errors", memberErrors.length === 0, memberErrors.slice(0, 3).join(" | "));
  await memberContext.close();

  /* sign out */
  await go("overview");
  await page.getByRole("button", { name: "Account menu" }).click();
  expectFailure = true;
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/admin/login", { timeout: 15000 });
  check("sign out returns to the sign-in page", true);
} catch (error) {
  check("script ran to the end", false, error instanceof Error ? error.message : String(error));
} finally {
  await browser?.close();
  const list = Object.values(ids);
  // Ledger and audit rows are protected by triggers; this removes only the test accounts' rows.
  await db.query("alter table wallet_adjustments disable trigger wallet_adjustments_immutable");
  await db.query("alter table audit_log disable trigger audit_log_immutable");
  try {
    await db.query("delete from wallet_adjustments where member_id = any($1) or admin_id = any($1)", [list]);
    await db.query("delete from audit_log where actor_id = any($1) or target_id = any($1)", [list]);
    await db.query("delete from tickets where member_id = any($1)", [list]);
    await db.query("delete from requests where member_id = any($1)", [list]);
    await db.query("delete from admin_notifications where body like $1 or body like $2", [`%${stamp.slice(-5)}%`, `%${stamp}%`]);
    await db.query("delete from faqs where question like $1 and not (id = any($2))", [`Browser question ${stamp}%`, originalFaqIds]);
    await db.query("delete from members where id = any($1)", [list]);
  } finally {
    await db.query("alter table wallet_adjustments enable trigger wallet_adjustments_immutable");
    await db.query("alter table audit_log enable trigger audit_log_immutable");
    await db.end();
  }
}

console.log(`\n${passed} browser checks passed, ${failures.length} failed`);
if (failures.length) process.exitCode = 1;

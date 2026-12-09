/**
 * Demo data store. Everything (members, requests, screenshots, balances) lives in this
 * browser's localStorage. Nothing is sent to a server, so members and the admin only see
 * each other's data when they use the same browser. A real launch needs a server database
 * (see session.md) and this file is the only place that would have to change.
 */
import { useSyncExternalStore } from "react";
import type { Db, DepositPackage, Member, RequestStatus, Result, Settings, WalletRequest } from "./types";
import { normalizePhone, normalizeToken, validatePassword, validatePin, validateUsername } from "./validate";

/** Deposits add exactly what was paid. This is deliberately a constant, not a setting. */
export const CREDIT_RATE = 1;

const KEY = "vt-demo-db-v1";
const ADMIN_KEY = "vt-demo-admin-session";

const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = <T = never,>(error: string): Result<T> => ({ ok: false, error });

/* ---------- helpers ---------- */

function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n);
  crypto.getRandomValues(out);
  return out;
}

function randomId(prefix: string): string {
  return `${prefix}_${Array.from(randomBytes(9), (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function randomRef(prefix: string): string {
  return `${prefix}-${Array.from(randomBytes(8), (b) => REF_ALPHABET[b % REF_ALPHABET.length]).join("")}`;
}

function randomWalletId(): string {
  const digits = Array.from(randomBytes(6), (b) => b % 10).join("");
  return `VTX-WAL-${digits}`;
}

/** SHA-256 where the browser allows it (HTTPS or localhost); a simple fallback otherwise. */
async function hash(value: string, salt: string): Promise<string> {
  const text = `${salt}:${value}`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  return `f${(h1 >>> 0).toString(16)}${(h2 >>> 0).toString(16)}`;
}

const newSalt = () => Array.from(randomBytes(12), (b) => b.toString(16).padStart(2, "0")).join("");

function defaultPackages(): DepositPackage[] {
  return [250, 500, 700, 1000].map((cedis) => ({ id: `pkg_${cedis}`, amount: cedis * 100, active: true }));
}

function emptyDb(): Db {
  return {
    version: 1,
    members: [],
    requests: [],
    packages: defaultPackages(),
    tickets: [],
    settings: { paymentInstructions: "", whatsappNumber: "", admin: null },
    sessionMemberId: null,
  };
}

/* ---------- storage + subscription ---------- */

let cache: Db | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Db>;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.members) && Array.isArray(parsed.requests)) {
        const base = emptyDb();
        // Demo data saved before the username change used an email address; keep its first part as the username.
        const members = parsed.members.map((m) => ({ ...m, username: m.username ?? (m as unknown as { email?: string }).email?.split("@")[0] ?? "member" }));
        return {
          ...base,
          ...parsed,
          members,
          packages: Array.isArray(parsed.packages) ? parsed.packages : base.packages,
          tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
          settings: { ...base.settings, ...(parsed.settings ?? {}) },
        } as Db;
      }
    }
  } catch {
    /* fall through to an empty store */
  }
  return emptyDb();
}

function getSnapshot(): Db | null {
  if (typeof window === "undefined") return null;
  if (!cache) cache = load();
  return cache;
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) {
      cache = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** The whole store, or null while rendering on the server / before the browser has loaded it. */
export function useDb(): Db | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

/** Runs `fn` on a copy of the store and saves the copy only if `fn` succeeds. */
function mutate<T>(fn: (draft: Db) => Result<T>): Result<T> {
  const current = getSnapshot();
  if (!current) return fail("The store is not ready yet. Try again.");
  const draft = structuredClone(current);
  const result = fn(draft);
  if (!result.ok) return result;
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    return fail("This browser has no storage space left. Remove old requests or use a smaller screenshot.");
  }
  cache = draft;
  emit();
  return result;
}

/* ---------- selectors ---------- */

export function currentMember(db: Db | null): Member | null {
  if (!db || !db.sessionMemberId) return null;
  return db.members.find((m) => m.id === db.sessionMemberId) ?? null;
}

export function memberRequests(db: Db, memberId: string): WalletRequest[] {
  return db.requests.filter((r) => r.memberId === memberId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/* ---------- members ---------- */

export async function registerMember(input: { username: string; phone: string; password: string; pin: string }): Promise<Result<Member>> {
  const usernameError = validateUsername(input.username);
  if (usernameError) return fail(usernameError);
  const phone = normalizePhone(input.phone);
  if (!phone) return fail("Enter a valid 10-digit phone number, like 0241234567.");
  const passwordError = validatePassword(input.password);
  if (passwordError) return fail(passwordError);
  const pinError = validatePin(input.pin);
  if (pinError) return fail("Choose a 4-digit secret code (numbers only).");

  const username = input.username.trim();
  const salt = newSalt();
  const [passwordHash, pinHash] = await Promise.all([hash(input.password, salt), hash(input.pin, salt)]);

  return mutate((db) => {
    if (db.members.some((m) => m.username.toLowerCase() === username.toLowerCase())) return fail("That username is taken. Choose another one.");
    if (db.members.some((m) => m.phone === phone)) return fail("An account with this phone number already exists. Sign in instead.");
    let walletId = randomWalletId();
    while (db.members.some((m) => m.walletId === walletId)) walletId = randomWalletId();
    const member: Member = {
      id: randomId("mem"),
      username,
      phone,
      walletId,
      balance: 0,
      salt,
      passwordHash,
      pinHash,
      createdAt: new Date().toISOString(),
      notifReadAt: null,
    };
    db.members.push(member);
    db.sessionMemberId = member.id;
    return ok(member);
  });
}

export async function signIn(phoneInput: string, password: string): Promise<Result<Member>> {
  const db = getSnapshot();
  if (!db) return fail("The store is not ready yet. Try again.");
  const phone = normalizePhone(phoneInput);
  const wrong = "Those details do not match an account on this device.";
  if (!phone) return fail("Enter a valid 10-digit phone number, like 0241234567.");
  const member = db.members.find((m) => m.phone === phone);
  if (!member) return fail(wrong);
  if ((await hash(password, member.salt)) !== member.passwordHash) return fail(wrong);
  return mutate((draft) => {
    draft.sessionMemberId = member.id;
    return ok(member);
  });
}

export function signOut(): void {
  mutate((db) => {
    db.sessionMemberId = null;
    return ok(undefined);
  });
}

export function markNotificationsRead(): void {
  mutate((db) => {
    const member = currentMember(db);
    if (!member) return fail("No member");
    member.notifReadAt = new Date().toISOString();
    return ok(undefined);
  });
}

async function checkPin(member: Member, pin: string): Promise<boolean> {
  return (await hash(pin, member.salt)) === member.pinHash;
}

/* ---------- deposits and withdrawals ---------- */

export async function submitDeposit(input: {
  packageId: string;
  tokenNumber: string;
  pin: string;
  phone: string;
  screenshot: string | null;
}): Promise<Result<WalletRequest>> {
  const db = getSnapshot();
  const member = currentMember(db);
  if (!db || !member) return fail("Please sign in again.");
  const pkg = db.packages.find((p) => p.id === input.packageId && p.active);
  if (!pkg) return fail("Choose one of the deposit packages.");
  const token = normalizeToken(input.tokenNumber);
  if (!token) return fail("The token number must be exactly 12 letters or digits.");
  if (validatePin(input.pin)) return fail("Enter your 4-digit secret code.");
  const phone = normalizePhone(input.phone);
  if (!phone) return fail("Enter the 10-digit phone number you paid with.");
  if (!input.screenshot) return fail("Attach a screenshot of your payment.");
  if (!(await checkPin(member, input.pin))) return fail("That secret code is not correct.");

  return mutate((draft) => {
    if (!draft.sessionMemberId || draft.sessionMemberId !== member.id) return fail("Please sign in again.");
    if (draft.requests.some((r) => r.type === "deposit" && r.tokenNumber === token && r.status !== "rejected")) {
      return fail("This token number has already been submitted.");
    }
    const request: WalletRequest = {
      id: randomId("req"),
      ref: randomRef("DEP"),
      memberId: member.id,
      type: "deposit",
      status: "pending",
      amount: pkg.amount,
      credit: Math.round(pkg.amount * CREDIT_RATE),
      phone,
      tokenNumber: token,
      screenshot: input.screenshot ?? undefined,
      createdAt: new Date().toISOString(),
    };
    draft.requests.push(request);
    return ok(request);
  });
}

export async function submitWithdrawal(input: { amount: number; phone: string; network: string; pin: string }): Promise<Result<WalletRequest>> {
  const db = getSnapshot();
  const member = currentMember(db);
  if (!db || !member) return fail("Please sign in again.");
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) return fail("Enter an amount greater than zero.");
  const phone = normalizePhone(input.phone);
  if (!phone) return fail("Enter the 10-digit phone number for the payout.");
  if (validatePin(input.pin)) return fail("Enter your 4-digit secret code.");
  if (!(await checkPin(member, input.pin))) return fail("That secret code is not correct.");

  return mutate((draft) => {
    const m = draft.members.find((x) => x.id === member.id);
    if (!m || draft.sessionMemberId !== m.id) return fail("Please sign in again.");
    if (input.amount > m.balance) return fail("That is more than your available balance.");
    // The amount is held straight away so the same money cannot be requested twice.
    m.balance -= input.amount;
    const request: WalletRequest = {
      id: randomId("req"),
      ref: randomRef("WDR"),
      memberId: m.id,
      type: "withdrawal",
      status: "pending",
      amount: input.amount,
      credit: 0,
      phone,
      network: input.network,
      createdAt: new Date().toISOString(),
    };
    draft.requests.push(request);
    return ok(request);
  });
}

/** Admin action. Approving a deposit credits the wallet; rejecting a withdrawal returns the held money. */
export function decideRequest(requestId: string, decision: Exclude<RequestStatus, "pending">, note?: string): Result<WalletRequest> {
  return mutate((db) => {
    const request = db.requests.find((r) => r.id === requestId);
    if (!request) return fail("That request no longer exists.");
    if (request.status !== "pending") return fail("This request has already been decided.");
    const member = db.members.find((m) => m.id === request.memberId);
    if (!member) return fail("The member for this request no longer exists.");
    if (decision === "approved" && request.type === "deposit") member.balance += request.credit;
    if (decision === "rejected" && request.type === "withdrawal") member.balance += request.amount;
    request.status = decision;
    request.decidedAt = new Date().toISOString();
    const trimmed = note?.trim();
    if (trimmed) request.note = trimmed.slice(0, 200);
    return ok(request);
  });
}

/* ---------- support ---------- */

export function submitTicket(input: { subject: string; message: string }): Result {
  const subject = input.subject.trim();
  const message = input.message.trim();
  if (subject.length < 3 || subject.length > 100) return fail("Write a subject of 3 to 100 characters.");
  if (message.length < 10 || message.length > 1000) return fail("Write a message of 10 to 1,000 characters.");
  return mutate((db) => {
    if (!db.sessionMemberId) return fail("Please sign in again.");
    db.tickets.push({ id: randomId("tkt"), memberId: db.sessionMemberId, subject, message, createdAt: new Date().toISOString() });
    return ok(undefined);
  });
}

/* ---------- admin ---------- */

const adminListeners = new Set<() => void>();
function adminSnapshot(): boolean {
  return typeof window !== "undefined" && sessionStorage.getItem(ADMIN_KEY) === "1";
}
function adminSubscribe(cb: () => void): () => void {
  adminListeners.add(cb);
  return () => {
    adminListeners.delete(cb);
  };
}
function setAdminSession(on: boolean) {
  if (on) sessionStorage.setItem(ADMIN_KEY, "1");
  else sessionStorage.removeItem(ADMIN_KEY);
  adminListeners.forEach((l) => l());
}

/** true when signed in as admin in this tab, false when not, null on the server. */
export function useAdminSession(): boolean | null {
  return useSyncExternalStore(adminSubscribe, adminSnapshot, () => null);
}

export async function adminSetup(passcode: string): Promise<Result> {
  if (passcode.length < 8) return fail("Use at least 8 characters for the admin passcode.");
  const salt = newSalt();
  const digest = await hash(passcode, salt);
  const result = mutate((db) => {
    if (db.settings.admin) return fail("An admin passcode is already set on this browser.");
    db.settings.admin = { salt, hash: digest };
    return ok(undefined);
  });
  if (result.ok) setAdminSession(true);
  return result;
}

export async function adminSignIn(passcode: string): Promise<Result> {
  const db = getSnapshot();
  const admin = db?.settings.admin;
  if (!admin) return fail("No admin passcode has been set yet.");
  if ((await hash(passcode, admin.salt)) !== admin.hash) return fail("That passcode is not correct.");
  setAdminSession(true);
  return ok(undefined);
}

export function adminSignOut(): void {
  setAdminSession(false);
}

export function addPackage(cedis: number): Result {
  if (!Number.isInteger(cedis) || cedis < 1 || cedis > 1_000_000) return fail("Enter a whole number of cedis between 1 and 1,000,000.");
  return mutate((db) => {
    if (db.packages.some((p) => p.amount === cedis * 100)) return fail("A package with that amount already exists.");
    db.packages.push({ id: randomId("pkg"), amount: cedis * 100, active: true });
    db.packages.sort((a, b) => a.amount - b.amount);
    return ok(undefined);
  });
}

export function setPackageActive(id: string, active: boolean): Result {
  return mutate((db) => {
    const pkg = db.packages.find((p) => p.id === id);
    if (!pkg) return fail("Package not found.");
    pkg.active = active;
    return ok(undefined);
  });
}

export function removePackage(id: string): Result {
  return mutate((db) => {
    db.packages = db.packages.filter((p) => p.id !== id);
    return ok(undefined);
  });
}

export function saveSettings(input: Pick<Settings, "paymentInstructions" | "whatsappNumber">): Result {
  const digits = input.whatsappNumber.replace(/[^\d]/g, "");
  if (input.whatsappNumber.trim() && (digits.length < 10 || digits.length > 15)) {
    return fail("Enter the WhatsApp number with its country code, like 233241234567.");
  }
  return mutate((db) => {
    db.settings.paymentInstructions = input.paymentInstructions.trim().slice(0, 600);
    db.settings.whatsappNumber = digits;
    return ok(undefined);
  });
}

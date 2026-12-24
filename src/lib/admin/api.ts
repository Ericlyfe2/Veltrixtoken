/** Browser helpers for the admin API. Every call returns a Result. */
import type { DepositPackage, Result, Settings, WalletRequest } from "@/lib/wallet/types";
import type {
  AdminMemberRow,
  AdminNotification,
  AdminStats,
  AdminTicket,
  AuditEntry,
  Faq,
  HealthCheck,
  PaymentMethod,
  SecurityOverview,
  SiteContent,
  Transaction,
  WalletAdjustment,
} from "./types";

async function call<T>(url: string, init?: RequestInit): Promise<Result<T>> {
  try {
    const response = await fetch(url, init);
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    if (!response.ok) {
      if (response.status === 401 && url !== "/api/admin/login") window.dispatchEvent(new Event("vt-admin-expired"));
      const error =
        body && typeof body === "object" && typeof (body as { error?: unknown }).error === "string"
          ? (body as { error: string }).error
          : response.status === 401
            ? "Please sign in again."
            : response.status === 403
              ? "You do not have permission for this action."
              : "Something went wrong. Try again.";
      return { ok: false, error, status: response.status };
    }
    return { ok: true, value: body as T };
  } catch {
    return { ok: false, error: "No connection to the server. Check your network and try again.", status: 0 };
  }
}

const json = (body: unknown, method = "POST"): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export interface MemberListResponse {
  rows: AdminMemberRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface MemberDetailResponse {
  member: AdminMemberRow;
  requests: WalletRequest[];
  adjustments: WalletAdjustment[];
  tickets: AdminTicket[];
  audit: AuditEntry[];
  totals: { depositsPending: number; withdrawalsPending: number; bonusCredited: number };
}

export interface RequestListResponse {
  rows: (WalletRequest & { memberName: string; memberPhone: string; memberWallet: string })[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReportResponse {
  from: string;
  to: string;
  rows: { kind: string; status: string | null; count: number; amount: number; credit: number; bonus: number }[];
  daily: { day: string; members: number; deposits: number; withdrawals: number; adjustments: number }[];
  topMembers: { username: string; wallet_id: string; balance: number; deposits: number }[];
}

export interface TransactionListResponse {
  rows: Transaction[];
  total: number;
  page: number;
  pageSize: number;
}

/** A query string without empty values. */
export function qs(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  return search.toString();
}

export const adminLoginApi = {
  login: (username: string, password: string) =>
    call<{ ok: true; mustChangePassword: boolean; member: { id: string; username: string; phone: string } }>(
      "/api/admin/login",
      json({ username, password }),
    ),
  logout: () => call<{ ok: true }>("/api/admin/logout", json({})),
  session: () => call<{ id: string; username: string; phone: string; mustChangePassword: boolean }>("/api/admin/session"),
  changePassword: (currentPassword: string, newPassword: string) =>
    call<{ ok: true }>("/api/admin/password", json({ currentPassword, newPassword })),
};

export const adminApi = {
  stats: (range: number | { from: string; to: string } = 30) =>
    call<AdminStats>(`/api/admin/stats?${qs(typeof range === "number" ? { days: range } : range)}`),

  members: (params: { q?: string; status?: string; sort?: string; page?: number; from?: string; to?: string }) =>
    call<MemberListResponse>(`/api/admin/members?${qs(params)}`),

  transactions: (params: { type?: string; status?: string; q?: string; from?: string; to?: string; page?: number }) =>
    call<TransactionListResponse>(`/api/admin/transactions?${qs(params)}`),

  security: () => call<SecurityOverview>("/api/admin/security"),

  faqs: () => call<{ rows: Faq[] }>("/api/admin/faqs"),
  createFaq: (input: Omit<Faq, "id">) => call<Faq>("/api/admin/faqs", json(input)),
  updateFaq: (input: Partial<Faq> & { id: string }) => call<Faq>("/api/admin/faqs", json(input, "PATCH")),
  deleteFaq: (id: string) => call<{ ok: true }>("/api/admin/faqs", json({ id }, "DELETE")),
  member: (id: string) => call<MemberDetailResponse>(`/api/admin/members/${id}`),
  updateMember: (input: {
    id: string;
    status?: "active" | "suspended";
    canDeposit?: boolean;
    canWithdraw?: boolean;
    adminNote?: string;
    username?: string;
    phone?: string;
    stage?: number | null;
    blocked?: boolean;
    mustChangePassword?: boolean;
  }) => call<AdminMemberRow>("/api/admin/members", json(input, "PATCH")),

  deleteMember: (id: string) => call<{ ok: true }>(`/api/admin/members/${id}`, { method: "DELETE" }),

  clearMemberHistory: (id: string) =>
    call<{ ok: true; deleted: number }>(`/api/admin/members/${id}`, json({ action: "clear_history" })),

  adjustments: (q = "") => call<{ rows: WalletAdjustment[] }>(`/api/admin/wallet?q=${encodeURIComponent(q)}`),
  adjustWallet: (input: { memberId: string; kind: "credit" | "debit"; amount: number; reason: string; key: string }) =>
    call<WalletAdjustment>("/api/admin/wallet", json(input)),

  requests: (params: { type?: string; status?: string; q?: string; page?: number }) => {
    const search = new URLSearchParams();
    if (params.type) search.set("type", params.type);
    if (params.status) search.set("status", params.status);
    if (params.q) search.set("q", params.q);
    if (params.page) search.set("page", String(params.page));
    return call<RequestListResponse>(`/api/admin/requests?${search.toString()}`);
  },
  decide: (id: string, decision: "approved" | "rejected", note: string) =>
    call<WalletRequest>(`/api/admin/requests/${id}/decision`, json({ decision, note })),
  screenshotUrl: (id: string) => call<{ url: string }>(`/api/admin/requests/${id}/screenshot`),

  createPackage: (input: {
    payCedis: number;
    creditCedis: number;
    label?: string;
    description?: string;
    orderIndex?: number;
    isShown?: boolean;
  }) => call<DepositPackage>("/api/admin/packages", json(input)),
  updatePackage: (input: {
    id: string;
    payCedis?: number;
    creditCedis?: number;
    label?: string;
    description?: string;
    isShown?: boolean;
    orderIndex?: number;
  }) => call<DepositPackage>("/api/admin/packages", json(input, "PATCH")),
  removePackage: (id: string) => call<{ ok: true }>("/api/admin/packages", json({ id }, "DELETE")),

  paymentMethods: () => call<{ rows: PaymentMethod[] }>("/api/admin/payment-methods"),
  createPaymentMethod: (input: Omit<PaymentMethod, "id">) =>
    call<PaymentMethod>("/api/admin/payment-methods", json(input)),
  updatePaymentMethod: (input: Partial<PaymentMethod> & { id: string }) =>
    call<PaymentMethod>("/api/admin/payment-methods", json(input, "PATCH")),
  deletePaymentMethod: (id: string) => call<{ ok: true }>("/api/admin/payment-methods", json({ id }, "DELETE")),

  saveSettings: (input: Partial<Settings>) => call<Settings>("/api/admin/settings", json(input, "PUT")),

  tickets: (params: { status?: string; q?: string }) => {
    const search = new URLSearchParams();
    if (params.status) search.set("status", params.status);
    if (params.q) search.set("q", params.q);
    return call<{ rows: AdminTicket[] }>(`/api/admin/tickets?${search.toString()}`);
  },
  updateTicket: (input: { id: string; status?: string; priority?: string; adminReply?: string; internalNote?: string }) =>
    call<AdminTicket>("/api/admin/tickets", json(input, "PATCH")),

  notifications: () => call<{ rows: AdminNotification[]; unread: number }>("/api/admin/notifications"),
  markRead: (id?: string) => call<{ ok: true }>("/api/admin/notifications", json(id ? { id } : { all: true })),

  audit: (q = "") => call<{ rows: AuditEntry[]; actions: string[] }>(`/api/admin/audit?q=${encodeURIComponent(q)}`),
  content: () => call<SiteContent>("/api/admin/content"),
  saveContent: (input: SiteContent) => call<SiteContent>("/api/admin/content", json(input, "PUT")),
  reports: (from: string, to: string) => call<ReportResponse>(`/api/admin/reports?from=${from}&to=${to}`),
  health: () =>
    call<{ environment: string; checks: HealthCheck[]; failedAdminLogins24h: number; checkedAt: string }>(
      "/api/admin/health",
    ),
  stages: () =>
    call<{ stages: { stage: number | null; label: string; count: number }[]; base: number }>(
      "/api/admin/stages",
    ),
  stageMembers: (params: { stage: number | null; q?: string; page?: number }) =>
    call<StageMembersResponse>(
      `/api/admin/stages?${qs({ stage: params.stage === null ? "null" : params.stage, q: params.q, page: params.page })}`,
    ),
};

export interface StageMemberRow {
  id: string;
  username: string;
  phone: string;
  walletId: string;
  email: string;
  status: "active" | "suspended";
  balance: number;
  country: string;
  createdAt: string;
  lastLoginAt: string | null;
  stage: number | null;
  blocked: boolean;
  depositsTotal: number;
  withdrawalsTotal: number;
}

export interface StageMembersResponse {
  label: string;
  stage: number | null;
  rows: StageMemberRow[];
  total: number;
  page: number;
  pageSize: number;
}

/**

 * Browser helpers for the app's own API routes. Every call returns a Result, so the
 * screens keep the same shape they had with the old browser store.
 */
import type { AdminData, AppData, DepositPackage, Result, Settings, Ticket, WalletRequest } from "@/lib/wallet/types";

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
      const error =
        body && typeof body === "object" && typeof (body as { error?: unknown }).error === "string"
          ? (body as { error: string }).error
          : response.status === 401
            ? "Please sign in again."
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

export const api = {
  /** The member, packages, settings, own requests and own tickets. */
  me: () => call<AppData>("/api/me"),

  /** Creates the wallet row for the signed-in Neon Auth user. */
  createProfile: (input: { username: string; phone: string; pin: string }) => call<AppData>("/api/profile", json(input)),

  markNotificationsRead: () => call<{ ok: true }>("/api/me/notifications", json({})),

  submitDeposit: (input: { packageId: string; tokenNumber: string; pin: string; phone: string; screenshot: File }) => {
    const form = new FormData();
    form.set("packageId", input.packageId);
    form.set("tokenNumber", input.tokenNumber);
    form.set("pin", input.pin);
    form.set("phone", input.phone);
    form.set("screenshot", input.screenshot, "screenshot.jpg");
    return call<WalletRequest>("/api/deposits", { method: "POST", body: form });
  },

  submitWithdrawal: (input: { amount: number; phone: string; network: string; pin: string }) =>
    call<WalletRequest>("/api/withdrawals", json(input)),

  submitTicket: (input: { subject: string; message: string }) => call<Ticket>("/api/tickets", json(input)),
};

export const adminApi = {
  overview: () => call<AdminData>("/api/admin/overview"),

  decide: (id: string, decision: "approved" | "rejected", note: string) =>
    call<WalletRequest>(`/api/admin/requests/${id}/decision`, json({ decision, note })),

  screenshotUrl: (id: string) => call<{ url: string }>(`/api/admin/requests/${id}/screenshot`),

  addPackage: (cedis: number) => call<DepositPackage>("/api/admin/packages", json({ cedis })),
  setPackageActive: (id: string, active: boolean) => call<{ ok: true }>("/api/admin/packages", json({ id, active }, "PATCH")),
  removePackage: (id: string) => call<{ ok: true }>("/api/admin/packages", json({ id }, "DELETE")),

  saveSettings: (input: Settings) => call<Settings>("/api/admin/settings", json(input, "PUT")),
};

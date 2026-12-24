import type { DepositPackage, Member, RequestStatus, RequestType, Settings, Ticket, WalletRequest } from "@/lib/wallet/types";

/** Rows as Postgres returns them. */

export interface MemberRow {
  id: string;
  auth_user_id: string;
  email: string;
  username: string;
  phone: string;
  wallet_id: string;
  balance: number;
  promo_balance?: number;
  pin_hash: string;
  role: "member" | "admin";
  notif_read_at: Date | null;
  created_at: Date;
  status?: "active" | "suspended";
  can_deposit?: boolean;
  can_withdraw?: boolean;
  admin_note?: string;
  must_change_password?: boolean;
  last_login_at?: Date | null;
  stage?: number | null;
  blocked?: boolean;
}

export interface RequestRow {
  id: string;
  ref: string;
  member_id: string;
  type: RequestType;
  status: RequestStatus;
  amount: number;
  credit: number;
  bonus: number;
  promo_credit?: number;
  multiplier: number;
  phone: string;
  token_number: string | null;
  network: string | null;
  screenshot_key: string | null;
  note: string | null;
  created_at: Date;
  decided_at: Date | null;
  decided_by: string | null;
}

export interface PackageRow {
  id: string;
  pay_amount: number;
  credit_amount: number;
  label: string;
  description: string;
  order_index: number;
  is_shown: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface TicketRow {
  id: string;
  member_id: string;
  subject: string;
  message: string;
  created_at: Date;
  member_name?: string | null;
  member_phone?: string | null;
  status?: string;
  admin_reply?: string;
  replied_at?: Date | null;
}

export interface SettingsRow {
  payment_instructions: string;
  whatsapp_number: string;
  support_email?: string;
  withdraw_min?: number;
  withdraw_max?: number;
  maintenance_mode?: boolean;
  maintenance_message?: string;
  announcement?: string;
}

const iso = (value: Date | null | undefined): string | undefined => (value ? new Date(value).toISOString() : undefined);

export function toMember(row: MemberRow & { total_deposited?: number }): Member {
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    phone: row.phone,
    walletId: row.wallet_id,
    balance: row.balance,
    promoBalance: row.promo_balance ?? 0,
    role: row.role,
    createdAt: new Date(row.created_at).toISOString(),
    notifReadAt: row.notif_read_at ? new Date(row.notif_read_at).toISOString() : null,
    status: row.status ?? "active",
    canDeposit: row.can_deposit ?? true,
    canWithdraw: row.can_withdraw ?? true,
    mustChangePassword: row.must_change_password ?? false,
    lastLoginAt: row.last_login_at ? new Date(row.last_login_at).toISOString() : null,
    stage: row.stage ?? null,
    blocked: row.blocked ?? false,
    totalDeposited: Number(row.total_deposited ?? 0),
  };
}

export function toRequest(row: RequestRow): WalletRequest {
  const promo = row.promo_credit ?? row.bonus ?? 0;
  const ratio =
    row.type === "deposit" && row.amount > 0
      ? row.credit / row.amount
      : 1;
  return {
    id: row.id,
    ref: row.ref,
    memberId: row.member_id,
    type: row.type,
    status: row.status,
    amount: row.amount,
    credit: row.credit,
    bonus: row.bonus ?? 0,
    promoCredit: promo,
    // Historical promotion rows stored the rate; newer rows store 1 and the
    // exact ratio is derived from the snapshotted amounts.
    multiplier: row.multiplier > 1 ? row.multiplier : ratio,
    phone: row.phone,
    tokenNumber: row.token_number ?? undefined,
    network: row.network ?? undefined,
    hasScreenshot: Boolean(row.screenshot_key),
    createdAt: new Date(row.created_at).toISOString(),
    decidedAt: iso(row.decided_at),
    note: row.note ?? undefined,
  };
}

export function toPackage(row: PackageRow): DepositPackage {
  return {
    id: row.id,
    payAmount: row.pay_amount,
    // The total deposit value, snapshotted onto each request. The part above
    // pay_amount is promotional credit and stays out of the withdrawable balance.
    creditAmount: row.credit_amount,
    label: row.label ?? "",
    description: row.description ?? "",
    orderIndex: row.order_index ?? 0,
    isShown: row.is_shown,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
  };
}

export function toTicket(row: TicketRow): Ticket {
  return {
    id: row.id,
    memberId: row.member_id,
    memberName: row.member_name ?? undefined,
    memberPhone: row.member_phone ?? undefined,
    subject: row.subject,
    message: row.message,
    createdAt: new Date(row.created_at).toISOString(),
    status: (row.status as Ticket["status"]) ?? "open",
    adminReply: row.admin_reply || undefined,
    repliedAt: iso(row.replied_at),
  };
}

export function toSettings(row: SettingsRow | null): Settings {
  return {
    paymentInstructions: row?.payment_instructions ?? "",
    whatsappNumber: row?.whatsapp_number ?? "",
    supportEmail: row?.support_email ?? "",
    withdrawMin: row?.withdraw_min ?? 1000,
    withdrawMax: row?.withdraw_max ?? 1_000_000,
    maintenanceMode: row?.maintenance_mode ?? false,
    maintenanceMessage: row?.maintenance_message ?? "",
    announcement: row?.announcement ?? "",
  };
}

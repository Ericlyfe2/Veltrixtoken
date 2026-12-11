import { clampMultiplier, DEPOSIT_CREDIT_MULTIPLIER } from "@/lib/wallet/promotion";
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
  amount: number;
  active: boolean;
  name?: string;
  sort_order?: number;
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
  deposit_multiplier: number;
  promotion_enabled: boolean;
  support_email?: string;
  withdraw_min?: number;
  withdraw_max?: number;
  maintenance_mode?: boolean;
  maintenance_message?: string;
  announcement?: string;
}

const iso = (value: Date | null | undefined): string | undefined => (value ? new Date(value).toISOString() : undefined);

export function toMember(row: MemberRow): Member {
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    phone: row.phone,
    walletId: row.wallet_id,
    balance: row.balance,
    role: row.role,
    createdAt: new Date(row.created_at).toISOString(),
    notifReadAt: row.notif_read_at ? new Date(row.notif_read_at).toISOString() : null,
    status: row.status ?? "active",
    canDeposit: row.can_deposit ?? true,
    canWithdraw: row.can_withdraw ?? true,
    mustChangePassword: row.must_change_password ?? false,
    lastLoginAt: row.last_login_at ? new Date(row.last_login_at).toISOString() : null,
  };
}

export function toRequest(row: RequestRow): WalletRequest {
  return {
    id: row.id,
    ref: row.ref,
    memberId: row.member_id,
    type: row.type,
    status: row.status,
    amount: row.amount,
    credit: row.credit,
    bonus: row.bonus ?? 0,
    multiplier: row.multiplier ?? 1,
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
  return { id: row.id, amount: row.amount, active: row.active, name: row.name ?? "", sortOrder: row.sort_order ?? 0 };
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
    depositMultiplier: clampMultiplier(row?.deposit_multiplier ?? DEPOSIT_CREDIT_MULTIPLIER),
    promotionEnabled: row?.promotion_enabled ?? true,
    supportEmail: row?.support_email ?? "",
    withdrawMin: row?.withdraw_min ?? 1000,
    withdrawMax: row?.withdraw_max ?? 1_000_000,
    maintenanceMode: row?.maintenance_mode ?? false,
    maintenanceMessage: row?.maintenance_message ?? "",
    announcement: row?.announcement ?? "",
  };
}

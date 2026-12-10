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
}

export interface TicketRow {
  id: string;
  member_id: string;
  subject: string;
  message: string;
  created_at: Date;
  member_name?: string | null;
  member_phone?: string | null;
}

export interface SettingsRow {
  payment_instructions: string;
  whatsapp_number: string;
  deposit_multiplier: number;
  promotion_enabled: boolean;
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
  return { id: row.id, amount: row.amount, active: row.active };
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
  };
}

export function toSettings(row: SettingsRow | null): Settings {
  return {
    paymentInstructions: row?.payment_instructions ?? "",
    whatsappNumber: row?.whatsapp_number ?? "",
    depositMultiplier: clampMultiplier(row?.deposit_multiplier ?? DEPOSIT_CREDIT_MULTIPLIER),
    promotionEnabled: row?.promotion_enabled ?? true,
  };
}

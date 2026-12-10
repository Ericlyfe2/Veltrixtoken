/** Money is always stored as whole pesewas (GH₵ 1.00 = 100) to avoid rounding errors. */

export type RequestType = "deposit" | "withdrawal";
export type RequestStatus = "pending" | "approved" | "rejected";
export type Role = "member" | "admin";

export interface Member {
  id: string;
  /** Sign-in address. One account per email. */
  email: string;
  /** Display name chosen at sign-up (3 to 20 letters, digits, dots or underscores). */
  username: string;
  phone: string;
  /** Format VTX-WAL-123456 */
  walletId: string;
  /** Available balance in pesewas. */
  balance: number;
  role: Role;
  createdAt: string;
  /** Updates decided after this time show as unread in the bell menu. */
  notifReadAt: string | null;
}

export interface WalletRequest {
  id: string;
  /** Short reference shown to people, e.g. DEP-7K2M9QXA */
  ref: string;
  memberId: string;
  type: RequestType;
  status: RequestStatus;
  /** Money the member paid (deposit) or withdrew (withdrawal), in pesewas. */
  amount: number;
  /** Wallet credit a deposit adds once approved: `amount` + `bonus`, in pesewas. */
  credit: number;
  /** Promotional part of `credit`, funded by Veltrixtoken, in pesewas. */
  bonus: number;
  /** The promotion rate saved on this request when it was created. 1 means no bonus. */
  multiplier: number;
  /** Phone used for payment (deposit) or payout (withdrawal). */
  phone: string;
  tokenNumber?: string;
  network?: string;
  /** True when a payment screenshot is stored. Admins load it through a signed URL. */
  hasScreenshot?: boolean;
  createdAt: string;
  decidedAt?: string;
  note?: string;
}

export interface DepositPackage {
  id: string;
  /** Amount to pay, in pesewas. */
  amount: number;
  active: boolean;
}

export interface Ticket {
  id: string;
  memberId: string;
  /** Set on the admin ticket list. */
  memberName?: string;
  memberPhone?: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface Settings {
  /** Shown on the deposit page: where and how to pay. Set by the admin. */
  paymentInstructions: string;
  /** Digits only, with country code. Empty hides the WhatsApp button. */
  whatsappNumber: string;
  /** Deposit credit rate: 1 gives no bonus, 10 gives ten times the amount paid. */
  depositMultiplier: number;
  /** When false, every new deposit is credited 1 to 1 whatever the multiplier is. */
  promotionEnabled: boolean;
}

/** Everything the member screens need, from GET /api/me. */
export interface AppData {
  member: Member;
  packages: DepositPackage[];
  settings: Settings;
  requests: WalletRequest[];
  tickets: Ticket[];
}

/** Everything the admin dashboard needs, from GET /api/admin/overview. */
export interface PromotionTotals {
  /** Bonus already credited on approved deposits, in pesewas. */
  bonusPaid: number;
  /** Bonus promised on deposits that are still pending, in pesewas. */
  bonusPending: number;
}

export interface AdminData {
  members: Member[];
  requests: WalletRequest[];
  packages: DepositPackage[];
  tickets: Ticket[];
  settings: Settings;
  promotionTotals: PromotionTotals;
}

export type Result<T = void> = { ok: true; value: T } | { ok: false; error: string; status?: number };

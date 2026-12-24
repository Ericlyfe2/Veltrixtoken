/** Types shared by the admin API routes and the admin screens. */

export type MemberStatus = "active" | "suspended";
export type TicketStatus = "open" | "in_progress" | "awaiting_response" | "resolved" | "closed";
export type TicketPriority = "low" | "normal" | "high" | "urgent";

export interface AdminMemberRow {
  id: string;
  email: string;
  username: string;
  phone: string;
  walletId: string;
  balance: number;
  /** Promotional credit in pesewas. It cannot be withdrawn. */
  promoBalance: number;
  role: "member" | "admin";
  status: MemberStatus;
  canDeposit: boolean;
  canWithdraw: boolean;
  adminNote: string;
  mustChangePassword: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  depositsTotal: number;
  withdrawalsTotal: number;
  pendingCount: number;
  /** Withdrawal stage: null = neutral (not assigned), 0-4. */
  stage: number | null;
  /** Blocked from withdrawals (separate from suspension). */
  blocked: boolean;
}

export interface WalletAdjustment {
  id: string;
  ref: string;
  memberId: string;
  memberName?: string;
  adminId: string;
  kind: "credit" | "debit";
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
}

export interface AdminTicket {
  id: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  subject: string;
  message: string;
  status: TicketStatus;
  priority: TicketPriority;
  adminReply: string;
  internalNote: string;
  repliedAt: string | null;
  createdAt: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  network: string;
  recipientName: string;
  recipientPhone: string;
  accountRef: string;
  instructions: string;
  supportContact: string;
  confirmationMessage: string;
  warningMessage: string;
  sortOrder: number;
  active: boolean;
}

export interface AdminNotification {
  id: string;
  kind: string;
  title: string;
  body: string;
  link: string;
  readAt: string | null;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  actorName: string | null;
  action: string;
  targetId: string | null;
  detail: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminStats {
  members: { total: number; active: number; suspended: number; newToday: number };
  balances: number;
  deposits: { pending: number; approved: number; rejected: number; amount: number };
  withdrawals: { pending: number; approved: number; rejected: number; amount: number };
  tickets: { open: number; total: number };
  promotion: { bonusPaid: number; bonusPending: number; bonusPaidMonth: number };
  adjustments: { count: number; credits: number; debits: number };
  from: string;
  to: string;
  series: { day: string; members: number; deposits: number; withdrawals: number; bonus: number; transactions: number }[];
  distribution: { label: string; count: number }[];
  recent: {
    actions: { id: string; action: string; actorName: string; createdAt: string }[];
    adjustments: { id: string; ref: string; kind: "credit" | "debit"; amount: number; memberId: string; username: string; createdAt: string }[];
    members: { id: string; username: string; phone: string; createdAt: string }[];
    requests: { id: string; ref: string; type: string; status: string; amount: number; username: string; createdAt: string }[];
    tickets: { id: string; subject: string; username: string; createdAt: string; status: string }[];
  };
}

export interface SiteContent {
  heroHeadline: string;
  heroSubheading: string;
  heroDescription: string;
  announcement: string;
  aboutHeading: string;
  aboutBody: string;
  supportEmail: string;
  footerText: string;
}

export interface HealthCheck {
  name: string;
  status: "ok" | "warn" | "fail";
  detail: string;
}

export interface Transaction {
  id: string;
  ref: string;
  memberId: string;
  memberName: string;
  type: "deposit" | "withdrawal" | "credit" | "debit";
  amount: number;
  /** Total deposit value; 0 for manual adjustments and withdrawals. */
  credit: number;
  bonus: number;
  /** Only manual adjustments record the balance on both sides. */
  balanceBefore: number | null;
  balanceAfter: number | null;
  status: "pending" | "approved" | "rejected";
  adminName: string | null;
  createdAt: string;
}

export interface SecurityOverview {
  admins: { id: string; username: string; phone: string; lastLoginAt: string | null; mustChangePassword: boolean; you: boolean }[];
  events: { id: string; action: string; actorName: string | null; createdAt: string }[];
  attempts: { kind: string; count: number; latest: string }[];
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
  active: boolean;
}

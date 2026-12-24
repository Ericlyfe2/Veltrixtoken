import { query, queryOne } from "./db";
import {
  toMember,
  toPackage,
  toRequest,
  toSettings,
  toTicket,
  type MemberRow,
  type PackageRow,
  type RequestRow,
  type SettingsRow,
  type TicketRow,
} from "./mappers";
import type { AdminData, AppData } from "@/lib/wallet/types";

const PACKAGE_COLUMNS = "id, pay_amount, credit_amount, label, description, order_index, is_shown, created_at, updated_at";

export async function activePackages() {
  const rows = await query<PackageRow>(
    `select ${PACKAGE_COLUMNS} from packages where is_shown = true order by order_index asc, pay_amount asc`,
  );
  return rows.map(toPackage);
}

export async function readSettings() {
  const row = await queryOne<SettingsRow>(
    `select payment_instructions, whatsapp_number, support_email, withdraw_min, withdraw_max, maintenance_mode, maintenance_message, announcement
       from settings where id = true`,
  );
  return toSettings(row);
}

/** Payment accounts the administrator made active, for the member deposit page. */
export async function activePaymentMethods() {
  return query<{
    id: string;
    name: string;
    network: string;
    recipient_name: string;
    recipient_phone: string;
    account_ref: string;
    instructions: string;
    support_contact: string;
    confirmation_message: string;
    warning_message: string;
  }>(
    `select id, name, network, recipient_name, recipient_phone, account_ref, instructions,
            support_contact, confirmation_message, warning_message
       from payment_methods where active = true order by sort_order asc, name asc`,
  );
}

/** Everything the member screens need. */
export async function memberData(member: MemberRow): Promise<AppData> {
  const [packages, settings, requests, tickets, methods, depositSum] = await Promise.all([
    activePackages(),
    readSettings(),
    query<RequestRow>("select * from requests where member_id = $1 order by created_at desc", [member.id]),
    query<TicketRow>("select * from tickets where member_id = $1 order by created_at desc", [member.id]),
    activePaymentMethods(),
    query<{ total: string }>(
      "select coalesce(sum(amount), 0)::text as total from requests where member_id = $1 and type = 'deposit' and status = 'approved'",
      [member.id],
    ),
  ]);
  const memberWithDeposits = { ...member, total_deposited: Number(depositSum[0]?.total ?? 0) };
  return {
    member: toMember(memberWithDeposits),
    packages,
    settings,
    requests: requests.map(toRequest),
    tickets: tickets.map(toTicket),
    paymentMethods: methods.map((m) => ({
      id: m.id,
      name: m.name,
      network: m.network,
      recipientName: m.recipient_name,
      recipientPhone: m.recipient_phone,
      accountRef: m.account_ref,
      instructions: m.instructions,
      supportContact: m.support_contact,
      confirmationMessage: m.confirmation_message,
      warningMessage: m.warning_message,
    })),
  };
}

/** Everything the admin dashboard needs. */
export async function adminData(): Promise<AdminData> {
  const [members, requests, packages, tickets, settings, totals] = await Promise.all([
    query<MemberRow>("select * from members order by created_at desc"),
    query<RequestRow>("select * from requests order by created_at desc limit 200"),
    query<PackageRow>(
      `select ${PACKAGE_COLUMNS} from packages order by order_index asc, pay_amount asc`,
    ),
    query<TicketRow>(
      `select t.*, m.username as member_name, m.phone as member_phone
         from tickets t join members m on m.id = t.member_id
        order by t.created_at desc limit 200`,
    ),
    readSettings(),
    queryOne<{ bonus_paid: string; bonus_pending: string }>(
      `select coalesce(sum(bonus) filter (where type = 'deposit' and status = 'approved'), 0)::text as bonus_paid,
              coalesce(sum(bonus) filter (where type = 'deposit' and status = 'pending'), 0)::text as bonus_pending
         from requests`,
    ),
  ]);
  return {
    members: members.map(toMember),
    requests: requests.map(toRequest),
    packages: packages.map(toPackage),
    tickets: tickets.map(toTicket),
    settings,
    promotionTotals: {
      bonusPaid: Number(totals?.bonus_paid ?? 0),
      bonusPending: Number(totals?.bonus_pending ?? 0),
    },
  };
}

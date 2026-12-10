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

export async function activePackages() {
  const rows = await query<PackageRow>("select id, amount, active from packages order by amount asc");
  return rows.map(toPackage);
}

export async function readSettings() {
  const row = await queryOne<SettingsRow>(
    "select payment_instructions, whatsapp_number, deposit_multiplier, promotion_enabled from settings where id = true",
  );
  return toSettings(row);
}

/** Everything the member screens need. */
export async function memberData(member: MemberRow): Promise<AppData> {
  const [packages, settings, requests, tickets] = await Promise.all([
    activePackages(),
    readSettings(),
    query<RequestRow>("select * from requests where member_id = $1 order by created_at desc", [member.id]),
    query<TicketRow>("select * from tickets where member_id = $1 order by created_at desc", [member.id]),
  ]);
  return {
    member: toMember(member),
    packages,
    settings,
    requests: requests.map(toRequest),
    tickets: tickets.map(toTicket),
  };
}

/** Everything the admin dashboard needs. */
export async function adminData(): Promise<AdminData> {
  const [members, requests, packages, tickets, settings, totals] = await Promise.all([
    query<MemberRow>("select * from members order by created_at desc"),
    query<RequestRow>("select * from requests order by created_at desc limit 200"),
    query<PackageRow>("select id, amount, active from packages order by amount asc"),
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

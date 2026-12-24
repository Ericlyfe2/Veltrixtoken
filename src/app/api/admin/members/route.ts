import { z } from "zod";
import { ApiError, readJson, requireAdmin, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import { cedis, csvResponse, dateParam } from "@/lib/server/csv";
import type { AdminMemberRow } from "@/lib/admin/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

const SORTS: Record<string, string> = {
  recent: "m.created_at desc",
  oldest: "m.created_at asc",
  balance: "m.balance desc",
  username: "m.username asc",
  deposits: "deposits_total desc",
};

interface Row {
  id: string;
  email: string;
  username: string;
  phone: string;
  wallet_id: string;
  balance: number;
  promo_balance: number;
  role: "member" | "admin";
  status: "active" | "suspended";
  can_deposit: boolean;
  can_withdraw: boolean;
  admin_note: string;
  must_change_password: boolean;
  created_at: Date;
  last_login_at: Date | null;
  deposits_total: number;
  withdrawals_total: number;
  pending_count: number;
  stage: number | null;
  blocked: boolean;
}

function toRow(row: Row): AdminMemberRow {
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    phone: row.phone,
    walletId: row.wallet_id,
    balance: Number(row.balance),
    promoBalance: Number(row.promo_balance ?? 0),
    role: row.role,
    status: row.status,
    canDeposit: row.can_deposit,
    canWithdraw: row.can_withdraw,
    adminNote: row.admin_note,
    mustChangePassword: row.must_change_password,
    createdAt: new Date(row.created_at).toISOString(),
    lastLoginAt: row.last_login_at ? new Date(row.last_login_at).toISOString() : null,
    depositsTotal: Number(row.deposits_total),
    withdrawalsTotal: Number(row.withdrawals_total),
    pendingCount: Number(row.pending_count),
    stage: row.stage ?? null,
    blocked: row.blocked ?? false,
  };
}

const SELECT = `
  select m.id, m.email, m.username, m.phone, m.wallet_id, m.balance, m.promo_balance, m.role, m.status,
         m.can_deposit, m.can_withdraw, m.admin_note, m.must_change_password,
         m.created_at, m.last_login_at, m.stage, m.blocked,
         coalesce((select sum(amount) from requests r
                    where r.member_id = m.id and r.type = 'deposit' and r.status = 'approved'), 0)::int as deposits_total,
         coalesce((select sum(amount) from requests r
                    where r.member_id = m.id and r.type = 'withdrawal' and r.status = 'approved'), 0)::int as withdrawals_total,
         coalesce((select count(*) from requests r
                    where r.member_id = m.id and r.status = 'pending'), 0)::int as pending_count
    from members m
   where ($1::text = '' or m.username ilike $1 or m.email ilike $1 or m.phone ilike $1 or m.wallet_id ilike $1)
     and ($2::text = 'all' or m.status = $2)
     and ($3::text = '' or m.created_at >= $3::date)
     and ($4::text = '' or m.created_at < $4::date + 1)
`;

/** Server-side search, filter, sort and page. The browser never gets the whole table. */
export async function GET(request: Request) {
  return route(async () => {
    await requireAdmin();
    const url = new URL(request.url);
    const term = (url.searchParams.get("q") ?? "").trim().slice(0, 60);
    const status = url.searchParams.get("status") ?? "all";
    const sort = SORTS[url.searchParams.get("sort") ?? "recent"] ?? SORTS.recent;
    const page = Math.max(1, Math.min(2000, Number(url.searchParams.get("page") ?? 1) || 1));
    const like = term ? `%${term}%` : "";
    const filter = status === "active" || status === "suspended" ? status : "all";

    const filters = [like, filter, dateParam(url.searchParams.get("from")), dateParam(url.searchParams.get("to"))];

    if (url.searchParams.get("format") === "csv") {
      // Only account and money columns. Hashes, auth ids and notes are never exported.
      const all = await query<Row>(`${SELECT} order by ${sort} limit 10000`, filters);
      return csvResponse(
        "veltrixtoken-members.csv",
        ["Username", "Phone", "Email", "Wallet ID", "Status", "Role", "Balance GHS", "Approved deposits GHS", "Approved withdrawals GHS", "Joined (UTC)"],
        all.map((m) => [
          m.username, m.phone, m.email, m.wallet_id, m.status, m.role, cedis(Number(m.balance)),
          cedis(Number(m.deposits_total)), cedis(Number(m.withdrawals_total)), new Date(m.created_at).toISOString(),
        ]),
      );
    }

    const rows = await query<Row>(`${SELECT} order by ${sort} limit $5 offset $6`, [
      ...filters,
      PAGE_SIZE,
      (page - 1) * PAGE_SIZE,
    ]);
    const counted = await query<{ count: string }>(`select count(*)::text as count from (${SELECT}) t`, filters);

    return Response.json({
      rows: rows.map(toRow),
      total: Number(counted[0]?.count ?? 0),
      page,
      pageSize: PAGE_SIZE,
    });
  });
}

const patchSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["active", "suspended"]).optional(),
  canDeposit: z.boolean().optional(),
  canWithdraw: z.boolean().optional(),
  adminNote: z.string().max(1000).optional(),
  username: z.string().trim().min(3).max(20).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{9,15}$/, "Enter a phone number of 9 to 15 digits.")
    .optional(),
  stage: z.union([z.number().int().min(0).max(4), z.null()]).optional(),
  blocked: z.boolean().optional(),
  mustChangePassword: z.boolean().optional(),
});

/** Changes one member account and writes what changed to the audit log. */
export async function PATCH(request: Request) {
  return route(async () => {
    const admin = await requireAdmin();
    const parsed = patchSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message ?? "The member details are not valid.");
    const body = parsed.data;

    const before = await query<{ status: string; can_deposit: boolean; can_withdraw: boolean; admin_note: string; username: string; phone: string; stage: number | null; blocked: boolean }>(
      "select status, can_deposit, can_withdraw, admin_note, username, phone, stage, blocked from members where id = $1",
      [body.id],
    );
    if (!before[0]) throw new ApiError("Member not found.", 404);

    const sets: string[] = [];
    const params: unknown[] = [body.id];
    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (body.status !== undefined) push("status", body.status);
    if (body.canDeposit !== undefined) push("can_deposit", body.canDeposit);
    if (body.canWithdraw !== undefined) push("can_withdraw", body.canWithdraw);
    if (body.adminNote !== undefined) push("admin_note", body.adminNote);
    if (body.username !== undefined) push("username", body.username);
    if (body.phone !== undefined) push("phone", body.phone.replace(/[^\d+]/g, ""));
    if (body.stage !== undefined) push("stage", body.stage);
    if (body.blocked !== undefined) push("blocked", body.blocked);
    if (body.mustChangePassword !== undefined) push("must_change_password", body.mustChangePassword);

    if (sets.length === 0) throw new ApiError("Nothing to change.");

    const updated = await query<Row>(
      `update members set ${sets.join(", ")} where id = $1
       returning id, email, username, phone, wallet_id, balance, role, status,
                 can_deposit, can_withdraw, admin_note, must_change_password, created_at, last_login_at,
                 stage, blocked,
                 coalesce((select sum(amount) from requests r where r.member_id = members.id and r.type = 'deposit' and r.status = 'approved'), 0)::int as deposits_total,
                 coalesce((select sum(amount) from requests r where r.member_id = members.id and r.type = 'withdrawal' and r.status = 'approved'), 0)::int as withdrawals_total,
                 coalesce((select count(*) from requests r where r.member_id = members.id and r.status = 'pending'), 0)::int as pending_count`,
      params,
    ).catch((error: { code?: string }) => {
      if (error.code === "23505") throw new ApiError("That username or phone number is already used.");
      throw error;
    });

    const row = updated[0];
    if (!row) throw new ApiError("Member not found.", 404);

    const action =
      body.status === "suspended"
        ? "member_suspend"
        : body.status === "active"
          ? "member_reactivate"
          : body.stage !== undefined
            ? "member_stage_change"
            : body.blocked !== undefined
              ? "member_blocked_change"
              : "member_update";

    await query(
      `insert into audit_log (actor_id, action, target_id, detail)
       values ($1::uuid, $2::text, $3::uuid, $4::jsonb)`,
      [
        admin.id,
        action,
        body.id,
        JSON.stringify({
          before: before[0],
          after: { status: row.status, canDeposit: row.can_deposit, canWithdraw: row.can_withdraw, username: row.username },
          reason: body.adminNote ?? "",
        }),
      ],
    );

    return Response.json(toRow(row));
  });
}

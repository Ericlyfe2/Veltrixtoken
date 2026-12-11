-- Super Admin dashboard support.
-- Everything here extends the existing schema. No table is dropped and no old row is
-- rewritten, so member accounts, balances, requests and sessions keep working.

/* ---------- member account controls ---------- */

alter table members
  add column if not exists status text not null default 'active',
  add column if not exists can_deposit boolean not null default true,
  add column if not exists can_withdraw boolean not null default true,
  add column if not exists admin_note text not null default '',
  add column if not exists must_change_password boolean not null default false,
  add column if not exists last_login_at timestamptz;

alter table members drop constraint if exists members_status_check;
alter table members add constraint members_status_check check (status in ('active', 'suspended'));
alter table members drop constraint if exists members_admin_note_length;
alter table members add constraint members_admin_note_length check (char_length(admin_note) <= 1000);

create index if not exists members_created on members (created_at desc);
create index if not exists members_status on members (status);

/* ---------- manual wallet adjustments: an immutable ledger ---------- */

create table if not exists wallet_adjustments (
  id              uuid primary key default gen_random_uuid(),
  ref             text unique not null,
  member_id       uuid not null references members(id) on delete restrict,
  admin_id        uuid not null references members(id) on delete restrict,
  kind            text not null check (kind in ('credit', 'debit')),
  amount          integer not null check (amount > 0),
  balance_before  integer not null check (balance_before >= 0),
  balance_after   integer not null check (balance_after >= 0),
  reason          text not null check (char_length(reason) between 3 and 300),
  idempotency_key text not null,
  created_at      timestamptz not null default now(),
  -- The arithmetic is held by the database, so a code change cannot invent money.
  constraint adjustment_math check (
    balance_after = balance_before + case when kind = 'credit' then amount else -amount end
  )
);
create unique index if not exists wallet_adjustments_once on wallet_adjustments (idempotency_key);
create index if not exists wallet_adjustments_member on wallet_adjustments (member_id, created_at desc);
create index if not exists wallet_adjustments_created on wallet_adjustments (created_at desc);

-- A ledger row is never edited or removed. Mistakes are fixed with a new entry.
create or replace function block_ledger_change() returns trigger
language plpgsql as $$
begin
  raise exception 'ledger_is_immutable';
end $$;

drop trigger if exists wallet_adjustments_immutable on wallet_adjustments;
create trigger wallet_adjustments_immutable
  before update or delete on wallet_adjustments
  for each row execute function block_ledger_change();

/**
 * Adds or removes money by hand. One row lock on the member, one advisory lock on the
 * idempotency key, so a double click or two open tabs cannot move money twice.
 */
create or replace function adjust_wallet(
  p_member uuid,
  p_admin uuid,
  p_kind text,
  p_amount integer,
  p_reason text,
  p_key text
)
returns wallet_adjustments
language plpgsql
as $$
declare
  m members;
  a wallet_adjustments;
  before integer;
begin
  if p_kind is null or p_kind not in ('credit', 'debit') then raise exception 'bad_kind'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'bad_amount'; end if;
  if char_length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'reason_required'; end if;
  if p_key is null or char_length(trim(p_key)) < 8 then raise exception 'key_required'; end if;

  perform pg_advisory_xact_lock(hashtext(p_key));

  select * into a from wallet_adjustments where idempotency_key = p_key;
  if found then return a; end if;

  select * into m from members where id = p_member for update;
  if not found then raise exception 'member_not_found'; end if;
  if p_kind = 'debit' and p_amount > m.balance then raise exception 'insufficient_balance'; end if;

  before := m.balance;

  update members
     set balance = balance + case when p_kind = 'credit' then p_amount else -p_amount end
   where id = p_member
  returning * into m;

  insert into wallet_adjustments (ref, member_id, admin_id, kind, amount, balance_before, balance_after, reason, idempotency_key)
  values ('ADJ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
          p_member, p_admin, p_kind, p_amount, before, m.balance, trim(p_reason), p_key)
  returning * into a;

  insert into audit_log (actor_id, action, target_id, detail)
  values (p_admin,
          case when p_kind = 'credit' then 'wallet_credit' else 'wallet_debit' end,
          p_member,
          jsonb_build_object('amount', p_amount, 'reason', trim(p_reason),
                             'adjustment_id', a.id, 'balance_before', before, 'balance_after', m.balance));

  insert into admin_notifications (kind, title, body, link)
  values ('wallet_adjustment',
          case when p_kind = 'credit' then 'Wallet credited' else 'Wallet debited' end,
          p_amount::text || ' pesewas on member ' || m.username,
          '/admin?section=members&member=' || p_member::text);

  return a;
end $$;

/* ---------- payment methods the admin configures ---------- */

create table if not exists payment_methods (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (char_length(name) between 2 and 60),
  network         text not null default '',
  recipient_name  text not null default '',
  recipient_phone text not null default '',
  account_ref     text not null default '',
  instructions    text not null default '',
  sort_order      integer not null default 0,
  active          boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists payment_methods_order on payment_methods (active, sort_order, name);

/* ---------- administrator notifications ---------- */

create table if not exists admin_notifications (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null,
  title      text not null,
  body       text not null default '',
  link       text not null default '',
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists admin_notifications_unread on admin_notifications (created_at desc) where read_at is null;

/* ---------- support tickets ---------- */

alter table tickets
  add column if not exists status text not null default 'open',
  add column if not exists priority text not null default 'normal',
  add column if not exists admin_reply text not null default '',
  add column if not exists internal_note text not null default '',
  add column if not exists replied_at timestamptz;

alter table tickets drop constraint if exists tickets_status_check;
alter table tickets add constraint tickets_status_check
  check (status in ('open', 'in_progress', 'awaiting_response', 'resolved', 'closed'));
alter table tickets drop constraint if exists tickets_priority_check;
alter table tickets add constraint tickets_priority_check
  check (priority in ('low', 'normal', 'high', 'urgent'));

create index if not exists tickets_queue on tickets (status, created_at desc);

/* ---------- settings, packages and editable site copy ---------- */

alter table settings
  add column if not exists support_email text not null default '',
  add column if not exists withdraw_min integer not null default 1000,
  add column if not exists withdraw_max integer not null default 1000000,
  add column if not exists maintenance_mode boolean not null default false,
  add column if not exists maintenance_message text not null default '',
  add column if not exists announcement text not null default '';

alter table packages
  add column if not exists name text not null default '',
  add column if not exists sort_order integer not null default 0;

-- Short, validated text overrides for the public pages. An empty value means the
-- built-in copy is used, so the site never shows a blank headline.
create table if not exists site_content (
  key        text primary key,
  value      text not null default '' check (char_length(value) <= 2000),
  updated_at timestamptz not null default now()
);

/* ---------- notify administrators about new work ---------- */

create or replace function notify_admin_new_work() returns trigger
language plpgsql as $$
declare m members;
begin
  if tg_table_name = 'requests' and new.status = 'pending' then
    select * into m from members where id = new.member_id;
    insert into admin_notifications (kind, title, body, link)
    values (case when new.type = 'deposit' then 'new_deposit' else 'new_withdrawal' end,
            case when new.type = 'deposit' then 'New deposit request' else 'New withdrawal request' end,
            coalesce(m.username, 'A member') || ' · ' || new.ref,
            '/admin?section=' || case when new.type = 'deposit' then 'deposits' else 'withdrawals' end);
  elsif tg_table_name = 'tickets' then
    select * into m from members where id = new.member_id;
    insert into admin_notifications (kind, title, body, link)
    values ('new_ticket', 'New support ticket',
            coalesce(m.username, 'A member') || ' · ' || new.subject,
            '/admin?section=support');
  elsif tg_table_name = 'members' then
    insert into admin_notifications (kind, title, body, link)
    values ('new_member', 'New member registered', new.username || ' · ' || new.phone,
            '/admin?section=members&member=' || new.id::text);
  end if;
  return new;
end $$;

drop trigger if exists notify_new_request on requests;
create trigger notify_new_request after insert on requests
  for each row execute function notify_admin_new_work();

drop trigger if exists notify_new_ticket on tickets;
create trigger notify_new_ticket after insert on tickets
  for each row execute function notify_admin_new_work();

drop trigger if exists notify_new_member on members;
create trigger notify_new_member after insert on members
  for each row execute function notify_admin_new_work();

/* ---------- audit log reads ---------- */

create index if not exists audit_log_created on audit_log (created_at desc);
create index if not exists audit_log_actor on audit_log (actor_id, created_at desc);

insert into settings (id) values (true) on conflict (id) do nothing;

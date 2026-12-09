-- Veltrixtoken schema. Money is whole pesewas (GH₵ 1.00 = 100). Times are timestamptz.
-- Credit always equals the amount paid, 1 to 1. The database enforces that rule.

create extension if not exists pgcrypto;

create table if not exists members (
  id              uuid primary key default gen_random_uuid(),
  auth_user_id    text unique not null,
  email           text unique not null,
  username        text unique not null,
  phone           text unique not null,
  wallet_id       text unique not null,
  balance         integer not null default 0 check (balance >= 0),
  pin_hash        text not null,
  role            text not null default 'member' check (role in ('member', 'admin')),
  notif_read_at   timestamptz,
  created_at      timestamptz not null default now()
);
create unique index if not exists members_username_lower on members (lower(username));
create unique index if not exists members_phone on members (phone);
create unique index if not exists members_wallet_id on members (wallet_id);

create table if not exists packages (
  id      uuid primary key default gen_random_uuid(),
  amount  integer not null check (amount > 0),
  active  boolean not null default true,
  unique (amount)
);

create table if not exists requests (
  id             uuid primary key default gen_random_uuid(),
  ref            text unique not null,
  member_id      uuid not null references members(id) on delete restrict,
  type           text not null check (type in ('deposit', 'withdrawal')),
  status         text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  amount         integer not null check (amount > 0),
  credit         integer not null check (credit >= 0),
  phone          text not null,
  token_number   text,
  network        text,
  screenshot_key text,
  note           text check (char_length(note) <= 200),
  created_at     timestamptz not null default now(),
  decided_at     timestamptz,
  decided_by     uuid references members(id),
  constraint credit_is_amount check (type <> 'deposit' or credit = amount),
  constraint deposit_needs_token check (type <> 'deposit' or token_number ~ '^[A-Z0-9]{12}$'),
  constraint withdrawal_has_no_token check (type <> 'withdrawal' or token_number is null)
);
create unique index if not exists requests_token_once on requests (token_number)
  where type = 'deposit' and status <> 'rejected';
create index if not exists requests_member on requests (member_id, created_at desc);
create index if not exists requests_queue on requests (status, created_at desc);

create table if not exists tickets (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null references members(id) on delete cascade,
  subject    text not null check (char_length(subject) between 3 and 100),
  message    text not null check (char_length(message) between 10 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists settings (
  id                   boolean primary key default true check (id),
  payment_instructions text not null default '',
  whatsapp_number      text not null default ''
);

create table if not exists audit_log (
  id         bigserial primary key,
  actor_id   uuid references members(id),
  action     text not null,
  target_id  uuid,
  detail     jsonb,
  created_at timestamptz not null default now()
);

-- Attempt counters (PIN tries, deposit submissions). Rows older than a day are ignored.
create table if not exists rate_events (
  id         bigserial primary key,
  bucket     text not null,
  created_at timestamptz not null default now()
);
create index if not exists rate_events_bucket on rate_events (bucket, created_at desc);

/* ---------- balance changes go through these functions only ---------- */

create or replace function approve_request(p_request uuid, p_admin uuid, p_note text default null)
returns requests
language plpgsql
as $$
declare r requests;
begin
  select * into r from requests where id = p_request for update;
  if not found then raise exception 'request_not_found'; end if;
  if r.status <> 'pending' then raise exception 'already_decided'; end if;

  if r.type = 'deposit' then
    update members set balance = balance + r.credit where id = r.member_id;
  else
    update members set balance = balance + r.amount where id = r.member_id;
  end if;

  update requests
     set status = 'approved', decided_at = now(), decided_by = p_admin,
         note = coalesce(nullif(trim(coalesce(p_note, '')), ''), note)
   where id = p_request
   returning * into r;

  insert into audit_log (actor_id, action, target_id, detail)
  values (p_admin, 'approve_request', p_request, jsonb_build_object('type', r.type, 'amount', r.amount));

  return r;
end $$;

create or replace function reject_request(p_request uuid, p_admin uuid, p_note text default null)
returns requests
language plpgsql
as $$
declare r requests;
begin
  select * into r from requests where id = p_request for update;
  if not found then raise exception 'request_not_found'; end if;
  if r.status <> 'pending' then raise exception 'already_decided'; end if;

  -- A rejected withdrawal returns the held money. A rejected deposit credits nothing.
  if r.type = 'withdrawal' then
    update members set balance = balance + r.amount where id = r.member_id;
  end if;

  update requests
     set status = 'rejected', decided_at = now(), decided_by = p_admin,
         note = coalesce(nullif(trim(coalesce(p_note, '')), ''), note)
   where id = p_request
   returning * into r;

  insert into audit_log (actor_id, action, target_id, detail)
  values (p_admin, 'reject_request', p_request, jsonb_build_object('type', r.type, 'amount', r.amount));

  return r;
end $$;

create or replace function create_withdrawal(
  p_member uuid,
  p_amount integer,
  p_phone text,
  p_network text,
  p_ref text
)
returns requests
language plpgsql
as $$
declare m members; r requests;
begin
  select * into m from members where id = p_member for update;
  if not found then raise exception 'member_not_found'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'bad_amount'; end if;
  if p_amount > m.balance then raise exception 'insufficient_balance'; end if;

  -- Hold the amount at once so the same money cannot be requested twice.
  update members set balance = balance - p_amount where id = p_member;

  insert into requests (ref, member_id, type, status, amount, credit, phone, network)
  values (p_ref, p_member, 'withdrawal', 'pending', p_amount, 0, p_phone, p_network)
  returning * into r;

  insert into audit_log (actor_id, action, target_id, detail)
  values (p_member, 'create_withdrawal', r.id, jsonb_build_object('amount', p_amount));

  return r;
end $$;

/* ---------- seed ---------- */

insert into packages (amount) values (25000), (50000), (70000), (100000)
on conflict (amount) do nothing;

insert into settings (id) values (true) on conflict (id) do nothing;

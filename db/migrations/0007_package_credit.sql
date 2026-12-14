-- Independent package pay and credit amounts.
--
-- A package stores what the member pays (`amount` / `pay_amount`) and what the
-- deposit is worth (`credit_amount`). The difference is promotional credit:
-- it is recorded on the request and paid into `members.promo_balance`, which
-- withdrawals never touch. Only `members.balance` (the money actually paid in)
-- can be withdrawn, so a package can advertise 10x without creating a
-- withdrawable balance the platform cannot fund.
--
-- Historical rows are preserved. The old `credit_is_amount`,
-- `no_deposit_bonus` and `credit_matches_bonus` checks are replaced by one rule
-- that keeps the split arithmetic honest, and approval credits the split once.

/* ---------- drop the 1:1 rules first ---------- */

-- These must go before the backfill below: a NOT VALID constraint is still
-- checked on every later update of a row, and historical promotion deposits
-- carry a bonus.
alter table requests drop constraint if exists no_deposit_bonus;
alter table requests drop constraint if exists credit_matches_bonus;
alter table requests drop constraint if exists credit_is_amount;

/* ---------- packages: writable credit, description, timestamps ---------- */

alter table packages drop constraint if exists packages_credit_is_pay;
alter table packages drop column if exists credit_amount;

alter table packages
  add column if not exists credit_amount integer not null default 0,
  add column if not exists description   text    not null default '',
  add column if not exists created_at    timestamptz not null default now(),
  add column if not exists updated_at    timestamptz not null default now();

-- The payment amount used to be unique. Two packages may now share a payment
-- amount as long as the credit differs (for example a 250 -> 1,250 and a
-- 250 -> 2,500 offer). An exact duplicate is still refused.
alter table packages drop constraint if exists packages_amount_key;
create unique index if not exists packages_pay_credit_once on packages (amount, credit_amount);

-- Existing packages advertised 1:1. The owner asked for the 250/500/700/1,000
-- examples to show 10x, so the one-time backfill sets the new credit to 10x.
-- The administrator can change every value afterwards.
update packages
   set credit_amount = greatest(least(amount::bigint * 10, 1000000000), amount)::integer
 where credit_amount = 0;

alter table packages alter column credit_amount drop default;
alter table packages
  add constraint packages_credit_positive check (credit_amount > 0),
  add constraint packages_credit_max check (credit_amount <= 1000000000),
  add constraint packages_credit_at_least_pay check (credit_amount >= amount),
  add constraint packages_description_length check (char_length(description) <= 500);

create or replace function touch_packages_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists packages_touch_updated_at on packages;
create trigger packages_touch_updated_at
  before update on packages
  for each row execute function touch_packages_updated_at();

create index if not exists packages_shown_order on packages (is_shown, order_index, amount);

/* ---------- members: a separate, non-withdrawable promo balance ---------- */

alter table members
  add column if not exists promo_balance integer not null default 0
    constraint members_promo_balance_non_negative check (promo_balance >= 0);

/* ---------- requests: snapshot the pay/credit split ---------- */

alter table requests
  add column if not exists promo_credit integer not null default 0
    constraint requests_promo_credit_non_negative check (promo_credit >= 0);

-- Historical promotion deposits kept their bonus in `bonus`; mirror it so the
-- new split rule validates. Their money is already in `balance`, so
-- `promo_balance` stays 0 for them and no balance changes.
update requests
   set promo_credit = bonus
 where type = 'deposit' and bonus > 0 and promo_credit = 0;

-- Deposits: credit is the total package value, bonus/promo_credit is the part
-- above the money paid. Withdrawals never carry a credit or promo part.
alter table requests
  add constraint deposit_credit_split check (
    (type = 'deposit'
       and credit >= amount
       and bonus = credit - amount
       and promo_credit = bonus)
    or (type = 'withdrawal'
       and credit = 0
       and bonus = 0
       and promo_credit = 0
       and multiplier = 1)
  ) not valid;

alter table requests validate constraint deposit_credit_split;

/* ---------- approval credits the split, once ---------- */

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
    -- The money paid becomes withdrawable; the promotional part does not.
    update members
       set balance = balance + r.amount,
           promo_balance = promo_balance + r.promo_credit
     where id = r.member_id;
  else
    update members set balance = balance + r.amount where id = r.member_id;
  end if;

  update requests
     set status = 'approved', decided_at = now(), decided_by = p_admin,
         note = coalesce(nullif(trim(coalesce(p_note, '')), ''), note)
   where id = p_request
   returning * into r;

  insert into audit_log (actor_id, action, target_id, detail)
  values (p_admin, 'approve_request', p_request,
          jsonb_build_object('type', r.type, 'amount', r.amount, 'credit', r.credit, 'promo_credit', r.promo_credit));

  return r;
end $$;

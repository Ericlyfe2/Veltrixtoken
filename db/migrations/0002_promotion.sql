-- Deposit promotion.
-- Total wallet credit = the amount the member paid x the configured multiplier.
-- `amount` stays the money the member paid. `bonus` is the promotional part that
-- Veltrixtoken adds. Existing rows keep multiplier 1 and bonus 0, so old requests
-- are unchanged and nothing is credited twice.

alter table settings
  add column if not exists deposit_multiplier integer not null default 10
    constraint settings_multiplier_range check (deposit_multiplier between 1 and 100),
  add column if not exists promotion_enabled boolean not null default true;

alter table requests
  add column if not exists bonus integer not null default 0
    constraint requests_bonus_non_negative check (bonus >= 0),
  add column if not exists multiplier integer not null default 1
    constraint requests_multiplier_range check (multiplier between 1 and 100);

-- The old 1-to-1 rule is replaced by the promotion rule. One check still holds the
-- whole arithmetic in the database, so a code change cannot invent money.
alter table requests drop constraint if exists credit_is_amount;
alter table requests drop constraint if exists credit_matches_bonus;

alter table requests add constraint credit_matches_bonus check (
  (type = 'deposit'
     and credit = amount + bonus
     and bonus = amount * (multiplier - 1))
  or (type = 'withdrawal' and credit = 0 and bonus = 0 and multiplier = 1)
);

create index if not exists requests_promotion on requests (type, status) where bonus > 0;

insert into settings (id) values (true) on conflict (id) do nothing;

-- Explicit package fields for the admin deposit-package screen.
--
-- `pay_amount`, `credit_amount`, `label`, `order_index` and `is_shown` are
-- generated from the existing authoritative columns. A generated column is
-- read-only, so `credit_amount` can never differ from `pay_amount`, and no API
-- or admin form can write a larger credit into a package.
--
-- The real 1-to-1 rule for deposits remains on `requests`
-- (`credit_matches_bonus` plus `no_deposit_bonus` from 0005_one_to_one.sql).
-- Nothing in this file drops, bypasses or weakens either constraint.

alter table packages
  add column if not exists pay_amount    integer generated always as (amount)     stored,
  add column if not exists credit_amount integer generated always as (amount)     stored,
  add column if not exists label         text    generated always as (name)       stored,
  add column if not exists order_index   integer generated always as (sort_order) stored,
  add column if not exists is_shown      boolean generated always as (active)     stored;

alter table packages drop constraint if exists packages_credit_is_pay;
alter table packages add constraint packages_credit_is_pay check (credit_amount = pay_amount);

comment on column packages.credit_amount is
  'Generated 1:1 wallet credit for display. Read-only; the real deposit credit is requests.credit, protected by no_deposit_bonus.';

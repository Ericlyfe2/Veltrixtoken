-- Add stage-based withdrawal gating columns to members.
-- stage: null = neutral (no stage assigned yet), 0-4 = progression stages.
-- blocked: separate from suspended; used for stage 3 lock and manual admin blocks.
-- These are lightweight admin-controlled fields; totalDeposited is computed from requests.

alter table members
  add column if not exists stage smallint default null
    check (stage is null or (stage >= 0 and stage <= 4)),
  add column if not exists blocked boolean not null default false;

comment on column members.stage is 'Withdrawal stage: null=neutral, 0-4=progression. Admin-controlled.';
comment on column members.blocked is 'Blocked from withdrawals (separate from account suspension). Used for stage-3 lock.';

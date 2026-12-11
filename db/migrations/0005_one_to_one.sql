-- Deposits are credited 1 to 1: wallet credit equals the money the member paid.
-- This ends the deposit promotion added in 0002.

-- Deposits still waiting for a decision are re-priced, so none can be approved at the old rate.
update requests
   set credit = amount, bonus = 0, multiplier = 1
 where type = 'deposit' and status = 'pending' and bonus > 0;

-- NOT VALID: deposits already decided under the promotion stay as history, while every
-- new or changed row has to be 1 to 1. This also stops an older build from adding a bonus.
alter table requests drop constraint if exists no_deposit_bonus;
alter table requests add constraint no_deposit_bonus check (bonus = 0 and multiplier = 1) not valid;

-- The columns stay so an older build can still read the settings row.
update settings set deposit_multiplier = 1, promotion_enabled = false where id = true;
alter table settings
  alter column deposit_multiplier set default 1,
  alter column promotion_enabled set default false;

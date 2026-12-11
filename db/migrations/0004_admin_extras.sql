-- Editable FAQ, extra payment-method text and an append-only audit log.
-- Extends the schema only; no existing row is changed.

/* ---------- FAQ entries the administrator manages ---------- */

create table if not exists faqs (
  id         uuid primary key default gen_random_uuid(),
  question   text not null check (char_length(question) between 5 and 200),
  answer     text not null check (char_length(answer) between 5 and 1000),
  sort_order integer not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists faqs_order on faqs (active, sort_order);

-- Seeded with the text the public FAQ page already showed, so nothing changes on screen.
insert into faqs (question, answer, sort_order)
select question, answer, sort_order from (values
  ('How much wallet credit do I get for a deposit?', 'The Deposit page shows exactly how much wallet credit each package gives before you pay. Credit is added only after an administrator checks and approves your payment.', 1),
  ('When is my credit added?', 'Only after an administrator checks your payment screenshot and token number and approves the request. Until then the request shows as Pending.', 2),
  ('What if my deposit is rejected?', 'Nothing is credited. The administrator may leave a note, such as an unclear screenshot, and you can submit a new deposit.', 3),
  ('How do withdrawals work?', 'You request an amount up to your available balance. It is held straight away. If it is approved it is paid out to your phone number, and if it is rejected it returns to your wallet.', 4),
  ('Is real money moving on this site?', 'Not yet. This is a demo build: accounts, balances and requests are stored on the server, but there is no payment connection and no real money moves.', 5),
  ('Can I install Veltrixtoken on my phone?', 'Yes. The site is a Progressive Web App, so supported phones offer to add it to your home screen.', 6),
  ('Does the contact form really work?', 'The form checks your input and sends your message to the site team by email. It only confirms once the email service has accepted the message. If delivery is not set up or fails, it tells you the message was not sent. Messages are passed to Resend, a third-party email service, and are not saved on this site.', 7)
) as seed(question, answer, sort_order)
where not exists (select 1 from faqs);

/* ---------- extra payment-method text ---------- */

alter table payment_methods
  add column if not exists support_contact text not null default '',
  add column if not exists confirmation_message text not null default '',
  add column if not exists warning_message text not null default '';

/* ---------- the audit log is append-only ---------- */

create or replace function block_audit_change() returns trigger
language plpgsql as $$
begin
  raise exception 'audit_log_is_immutable';
end $$;

drop trigger if exists audit_log_immutable on audit_log;
create trigger audit_log_immutable
  before update or delete on audit_log
  for each row execute function block_audit_change();

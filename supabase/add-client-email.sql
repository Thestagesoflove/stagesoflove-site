-- Adds what the welcome email needs. Safe to run more than once.
alter table clients add column if not exists email text not null default '';
alter table clients add column if not exists welcome_sent_at timestamptz;

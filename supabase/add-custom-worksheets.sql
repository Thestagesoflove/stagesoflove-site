-- Run this ONCE if you already ran thomas-members.sql before the worksheet builder existed.
-- (New projects do not need it: thomas-members.sql already includes it.)
-- It adds the table that holds the fillable worksheets Thomas builds in the admin page.
create table if not exists custom_worksheets (
  id text primary key,
  def jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table custom_worksheets enable row level security;

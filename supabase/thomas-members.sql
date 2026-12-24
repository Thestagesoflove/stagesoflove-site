-- The Stages of Love members area. Run once in the Supabase SQL editor.
-- All access goes through the server (api/members.js) using the service key, so row level security
-- is switched on with no public policies: nothing here is reachable from a browser directly.

create table if not exists programs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references programs(id) on delete cascade,
  kind text not null check (kind in ('video','file','audio','text','link')),
  title text not null,
  body text not null default '',      -- instructions or notes shown with the item
  section text not null default '',    -- group in the menu, like "Week One"
  lesson text not null default '',     -- items with the same lesson show on one page
  url text not null default '',       -- YouTube / Podbean / any link
  file_path text not null default '', -- path inside the private "members-files" bucket
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists items_program_idx on items(program_id, sort);

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,                 -- a person or a couple, as Thomas knows them
  code text not null unique,          -- the access code, stored upper case
  active boolean not null default true,
  note text not null default '',
  last_seen timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists client_programs (
  client_id uuid not null references clients(id) on delete cascade,
  program_id uuid not null references programs(id) on delete cascade,
  primary key (client_id, program_id)
);

create table if not exists progress (
  client_id uuid not null references clients(id) on delete cascade,
  item_id uuid not null references items(id) on delete cascade,
  opened_at timestamptz,
  done_at timestamptz,
  primary key (client_id, item_id)
);

-- What each client typed into the fillable worksheets. One row per client per worksheet.
create table if not exists worksheet_answers (
  client_id uuid not null references clients(id) on delete cascade,
  worksheet_id text not null,         -- the worksheet's id, like 'heart-path-1' or 'ls-trust'
  answers jsonb not null default '{}',
  done boolean not null default false, -- the client tapped I am finished
  updated_at timestamptz not null default now(),
  primary key (client_id, worksheet_id)
);

alter table worksheet_answers enable row level security;

-- Fillable worksheets Thomas builds himself in the admin page (Worksheets tab)
create table if not exists custom_worksheets (
  id text primary key,
  def jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table custom_worksheets enable row level security;
alter table programs enable row level security;
alter table items enable row level security;
alter table clients enable row level security;
alter table client_programs enable row level security;
alter table progress enable row level security;

-- Private bucket for workbooks, PDFs and audio uploaded by Thomas.
insert into storage.buckets (id, name, public) values ('members-files', 'members-files', false)
on conflict (id) do nothing;

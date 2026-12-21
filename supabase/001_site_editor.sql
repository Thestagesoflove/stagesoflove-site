-- Site editor: content, versions, auth, and image storage.
-- Run once in the Supabase SQL editor of the dedicated editor project.
-- One project can serve many client sites; every row is scoped by site_id.
--
-- Security model: RLS is enabled on every table with NO policies, so the
-- public anon key can read and write nothing. Only the server (service role
-- key, held in Vercel env vars) touches these tables.

create table if not exists editor_sites (
  id               text primary key,
  name             text not null,
  access_code_hash text,
  editing_enabled  boolean not null default true,
  session_epoch    integer not null default 1,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- One working draft per page. Last save wins; version history is the safety net.
create table if not exists editor_drafts (
  site_id    text not null references editor_sites(id) on delete cascade,
  page       text not null,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (site_id, page)
);

-- Immutable published snapshots. The newest version_no is the live content.
-- Capped to the newest 20 per page by editor_publish().
create table if not exists editor_versions (
  id         bigint generated always as identity primary key,
  site_id    text not null references editor_sites(id) on delete cascade,
  page       text not null,
  version_no integer not null,
  data       jsonb not null,
  note       text,
  created_by text,
  created_at timestamptz not null default now(),
  unique (site_id, page, version_no)
);

create index if not exists editor_versions_lookup
  on editor_versions (site_id, page, version_no desc);

-- Login attempts, used for rate limiting. IPs are stored hashed.
create table if not exists editor_login_attempts (
  id         bigint generated always as identity primary key,
  site_id    text not null,
  ip_hash    text not null,
  succeeded  boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists editor_login_attempts_ip
  on editor_login_attempts (site_id, ip_hash, created_at desc);
create index if not exists editor_login_attempts_site
  on editor_login_attempts (site_id, created_at desc);

alter table editor_sites          enable row level security;
alter table editor_drafts         enable row level security;
alter table editor_versions       enable row level security;
alter table editor_login_attempts enable row level security;

-- Atomic publish: next version number, keep newest p_keep, sync the draft.
create or replace function editor_publish(
  p_site text,
  p_page text,
  p_data jsonb,
  p_note text default null,
  p_by   text default null,
  p_keep integer default 20
) returns integer
language plpgsql
as $$
declare
  next_no integer;
begin
  perform pg_advisory_xact_lock(hashtext(p_site || ':' || p_page));

  select coalesce(max(version_no), 0) + 1
    into next_no
    from editor_versions
   where site_id = p_site and page = p_page;

  insert into editor_versions (site_id, page, version_no, data, note, created_by)
  values (p_site, p_page, next_no, p_data, p_note, p_by);

  delete from editor_versions
   where site_id = p_site
     and page = p_page
     and version_no <= next_no - p_keep;

  insert into editor_drafts (site_id, page, data, updated_at)
  values (p_site, p_page, p_data, now())
  on conflict (site_id, page)
  do update set data = excluded.data, updated_at = now();

  return next_no;
end;
$$;

-- Restore = publish a copy of an older version as a new version (history stays linear).
create or replace function editor_restore(
  p_site text,
  p_page text,
  p_version_no integer,
  p_by text default null,
  p_keep integer default 20
) returns integer
language plpgsql
as $$
declare
  old_data jsonb;
begin
  select data into old_data
    from editor_versions
   where site_id = p_site and page = p_page and version_no = p_version_no;

  if old_data is null then
    raise exception 'version % not found', p_version_no;
  end if;

  return editor_publish(p_site, p_page, old_data, 'Restored version ' || p_version_no, p_by, p_keep);
end;
$$;

revoke all on function editor_publish(text, text, jsonb, text, text, integer) from public, anon, authenticated;
revoke all on function editor_restore(text, text, integer, text, integer) from public, anon, authenticated;

-- Image bucket: public read, WebP only, 2 MB cap per file. Uploads go through
-- signed upload URLs that only the server can issue, so no insert policy exists.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 2097152, array['image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Only the server's service role may touch these tables and functions. Stated
-- explicitly so the migration works whether or not the project has
-- "Automatically expose new tables" switched on.
grant usage on schema public to service_role;
grant all on table editor_sites, editor_drafts, editor_versions, editor_login_attempts to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on function editor_publish(text, text, jsonb, text, text, integer) to service_role;
grant execute on function editor_restore(text, text, integer, text, integer) to service_role;

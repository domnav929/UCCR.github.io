-- =============================================================
--  UCCR website — database schema, security, and storage
--  Run this ONCE in the Supabase SQL editor of a new project.
--  Safe to re-run: everything is created "if not exists" or
--  replaced in place.
-- =============================================================

-- -------------------------------------------------------------
-- 1. WHO IS AN OFFICER
--    Only emails listed here can change anything on the site.
--    Add or remove officers by editing this table (Table editor
--    -> site_admins), or from the SQL editor:
--       insert into public.site_admins (email) values ('someone@mail.uc.edu');
-- -------------------------------------------------------------

create table if not exists public.site_admins (
  email       text primary key,
  note        text,
  created_at  timestamptz not null default now()
);

comment on table public.site_admins is
  'Allowlist of officer emails permitted to edit site content.';

-- Helper used by every write policy below.
create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.site_admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

grant execute on function public.is_site_admin() to anon, authenticated;

-- -------------------------------------------------------------
-- 2. CONTENT TABLES
--    Every table follows the same shape:
--      sort_order  -> controls the order shown on the site
--      is_published-> unchecked rows are drafts, hidden from the public
-- -------------------------------------------------------------

-- Homepage "Latest news"
create table if not exists public.news (
  id            uuid primary key default gen_random_uuid(),
  badge         text not null default 'Latest news',
  title         text not null,
  body          text not null default '',
  image_path    text,
  link_url      text,
  link_label    text,
  published_at  date not null default current_date,
  is_published  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- The Pit — one row per robot
create table if not exists public.bots (
  id            uuid primary key default gen_random_uuid(),
  slug          text unique not null,
  name          text not null,
  tag           text,
  summary       text not null default '',
  description   text not null default '',
  image_path    text,
  specs         jsonb not null default '[]'::jsonb,
  gallery       jsonb not null default '[]'::jsonb,
  is_published  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on column public.bots.specs is
  'Array of {"key": "Weight class", "value": "12 lb"} objects.';
comment on column public.bots.gallery is
  'Array of {"path": "bots/xyz.jpg", "alt": "..."} objects.';

-- The Pit — "Recent updates" timeline
create table if not exists public.timeline (
  id            uuid primary key default gen_random_uuid(),
  date_label    text not null,
  title         text not null,
  body          text not null default '',
  is_published  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Members-only resources
create table if not exists public.resources (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  description   text not null default '',
  icon          text not null default 'fa-solid fa-file-lines',
  url           text,
  file_path     text,
  is_published  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Sponsor logos
create table if not exists public.sponsors (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  logo_path     text,
  url           text,
  is_published  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Swappable photos around the site.
--   slot = 'hero'    -> the rotating homepage gallery
--   slot = 'pillar'  -> the three Teamwork / Education / Competition cards
--   slot = 'feature' -> one-off images (news photo, contact photo, ...)
create table if not exists public.gallery (
  id            uuid primary key default gen_random_uuid(),
  slot          text not null default 'hero',
  title         text,
  caption       text,
  image_path    text not null,
  alt           text not null default '',
  is_published  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists news_order_idx     on public.news (sort_order, published_at desc);
create index if not exists bots_order_idx     on public.bots (sort_order);
create index if not exists timeline_order_idx on public.timeline (sort_order);
create index if not exists resources_order_idx on public.resources (sort_order);
create index if not exists sponsors_order_idx on public.sponsors (sort_order);
create index if not exists gallery_slot_idx   on public.gallery (slot, sort_order);

-- Keep updated_at honest.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['news','bots','timeline','resources','sponsors','gallery']
  loop
    execute format('drop trigger if exists touch_%1$s on public.%1$s', t);
    execute format(
      'create trigger touch_%1$s before update on public.%1$s
       for each row execute function public.touch_updated_at()', t);
  end loop;
end;
$$;

-- -------------------------------------------------------------
-- 3. ROW LEVEL SECURITY
--    Anyone may READ published rows (that is the public website).
--    Only officers may INSERT / UPDATE / DELETE anything.
--    Resources are the exception: only signed-in members can read.
-- -------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['site_admins','news','bots','timeline','resources','sponsors','gallery']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- Public read of published content
drop policy if exists "public read published" on public.news;
create policy "public read published" on public.news
  for select using (is_published or public.is_site_admin());

drop policy if exists "public read published" on public.bots;
create policy "public read published" on public.bots
  for select using (is_published or public.is_site_admin());

drop policy if exists "public read published" on public.timeline;
create policy "public read published" on public.timeline
  for select using (is_published or public.is_site_admin());

drop policy if exists "public read published" on public.sponsors;
create policy "public read published" on public.sponsors
  for select using (is_published or public.is_site_admin());

drop policy if exists "public read published" on public.gallery;
create policy "public read published" on public.gallery
  for select using (is_published or public.is_site_admin());

-- Resources: signed-in members only
drop policy if exists "members read resources" on public.resources;
create policy "members read resources" on public.resources
  for select to authenticated using (is_published or public.is_site_admin());

-- Officers may read the admin list (so the editor can show it);
-- nobody else can see who the officers are.
drop policy if exists "admins read admins" on public.site_admins;
create policy "admins read admins" on public.site_admins
  for select to authenticated using (public.is_site_admin());

-- Officers may write everything
do $$
declare t text;
begin
  foreach t in array array['site_admins','news','bots','timeline','resources','sponsors','gallery']
  loop
    execute format('drop policy if exists "admins write" on public.%I', t);
    execute format(
      'create policy "admins write" on public.%I
       for all to authenticated
       using (public.is_site_admin())
       with check (public.is_site_admin())', t);
  end loop;
end;
$$;

-- -------------------------------------------------------------
-- 4. STORAGE
--    media          -> public images used across the site
--    resource-files -> member-only downloads
-- -------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

insert into storage.buckets (id, name, public)
values ('resource-files', 'resource-files', false)
on conflict (id) do nothing;

drop policy if exists "media public read" on storage.objects;
create policy "media public read" on storage.objects
  for select using (bucket_id = 'media');

drop policy if exists "media admin write" on storage.objects;
create policy "media admin write" on storage.objects
  for all to authenticated
  using (bucket_id = 'media' and public.is_site_admin())
  with check (bucket_id = 'media' and public.is_site_admin());

drop policy if exists "resource files member read" on storage.objects;
create policy "resource files member read" on storage.objects
  for select to authenticated
  using (bucket_id = 'resource-files');

drop policy if exists "resource files admin write" on storage.objects;
create policy "resource files admin write" on storage.objects
  for all to authenticated
  using (bucket_id = 'resource-files' and public.is_site_admin())
  with check (bucket_id = 'resource-files' and public.is_site_admin());

-- -------------------------------------------------------------
-- 5. FIRST OFFICER
--    Change the address below to your own UC email before running,
--    or run this line on its own afterwards.
-- -------------------------------------------------------------

insert into public.site_admins (email, note)
values ('CHANGE-ME@mail.uc.edu', 'first officer — edit this row')
on conflict (email) do nothing;

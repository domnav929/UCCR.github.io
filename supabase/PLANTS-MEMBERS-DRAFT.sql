-- DRAFT FOR REVIEW ONLY. Do not run against production.
-- Additive extension to the existing UCCR schema; no seed data or destructive changes.
-- Requires existing public.bots, public.is_site_admin(), public.touch_updated_at().
-- Verify against the actual project schema and test on a disposable database first.
begin;

alter table public.bots
  add column if not exists competition_class text,
  add column if not exists roster_status text not null default 'unconfirmed'
    check (roster_status in ('active','inactive','unconfirmed'));

-- Members' public profiles are separate from auth accounts and officer permissions.
create table public.uccr_members (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(btrim(name)) > 0),
  membership_status text not null default 'unconfirmed'
    check (membership_status in ('current','alumni','unconfirmed')),
  major text,
  graduation_year integer check (graduation_year between 1900 and 2200),
  bio text not null default '',
  image_path text,
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.uccr_member_bots (
  member_id uuid not null references public.uccr_members(id) on delete restrict,
  bot_id uuid not null references public.bots(id) on delete restrict,
  primary key (member_id, bot_id)
);
create index uccr_member_bots_bot_idx on public.uccr_member_bots(bot_id);

create table public.uccr_leadership_terms (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.uccr_members(id) on delete restrict,
  academic_start_year integer not null check (academic_start_year between 1900 and 2200),
  position text not null check (length(btrim(position)) > 0),
  is_published boolean not null default false,
  sort_order integer not null default 0,
  unique (member_id, academic_start_year, position)
);

-- Each event is one rating period, explicitly ordered even for approximate dates.
-- Month precision is stored as first of month plus precision, never shown as an exact day.
create table public.uccr_plant_events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (length(btrim(name)) > 0),
  rating_order integer not null unique check (rating_order > 0),
  event_date date,
  date_precision text not null default 'unknown' check (date_precision in ('day','month','unknown')),
  source text,
  external_event_id text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (date_precision = 'unknown' and event_date is null) or
    (date_precision = 'day' and event_date is not null) or
    (date_precision = 'month' and event_date is not null and extract(day from event_date) = 1)
  ),
  unique (source, external_event_id)
);

create table public.uccr_plant_matches (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.uccr_plant_events(id) on delete restrict,
  stage text not null check (length(btrim(stage)) > 0),
  stage_match_number text not null check (length(btrim(stage_match_number)) > 0),
  display_order integer not null check (display_order > 0),
  winner_bot_id uuid not null references public.bots(id) on delete restrict,
  loser_bot_id uuid not null references public.bots(id) on delete restrict,
  result_status text not null default 'unreviewed'
    check (result_status in ('unreviewed','rated','forfeit','void')),
  external_match_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (winner_bot_id <> loser_bot_id),
  unique (event_id, stage, stage_match_number),
  unique (event_id, display_order),
  unique (event_id, external_match_id)
);
create index uccr_plant_matches_winner_idx on public.uccr_plant_matches(winner_bot_id);
create index uccr_plant_matches_loser_idx on public.uccr_plant_matches(loser_bot_id);

-- Reuse the existing officer authorization function; no new login system.
do $$
declare t text;
begin
  foreach t in array array['uccr_members','uccr_member_bots','uccr_leadership_terms','uccr_plant_events','uccr_plant_matches']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "admins write" on public.%I for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin())', t);
  end loop;
  foreach t in array array['uccr_members','uccr_plant_events','uccr_plant_matches']
  loop
    execute format('create trigger touch_%1$s before update on public.%1$s for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

create policy "public read published" on public.uccr_members for select
  using (is_published);
create policy "public read published" on public.uccr_member_bots for select
  using (exists(select 1 from public.uccr_members m where m.id = member_id and m.is_published)
     and exists(select 1 from public.bots b where b.id = bot_id and b.is_published));
create policy "public read published" on public.uccr_leadership_terms for select
  using (is_published and exists(select 1 from public.uccr_members m where m.id = member_id and m.is_published));
create policy "public read published" on public.uccr_plant_events for select
  using (is_published);
create policy "public read published" on public.uccr_plant_matches for select
  using (result_status = 'rated'
    and exists(select 1 from public.uccr_plant_events e where e.id = event_id and e.is_published)
    and exists(select 1 from public.bots b where b.id = winner_bot_id and b.is_published and b.competition_class = 'plants')
    and exists(select 1 from public.bots b where b.id = loser_bot_id and b.is_published and b.competition_class = 'plants'));

commit;

-- Retain historical robot names as officer-only import aliases.
begin;
create table public.uccr_bot_aliases(
 id uuid primary key default gen_random_uuid(),
 bot_id uuid not null references public.bots(id) on delete restrict,
 alias text not null check(length(btrim(alias)) between 1 and 200),
 created_at timestamptz not null default now()
);
create unique index uccr_bot_aliases_identity on public.uccr_bot_aliases(bot_id,lower(btrim(alias)));
alter table public.uccr_bot_aliases enable row level security;
revoke all on public.uccr_bot_aliases from public,anon,authenticated;
grant select,insert,update,delete on public.uccr_bot_aliases to authenticated;
create policy "officers manage aliases" on public.uccr_bot_aliases for all to authenticated
 using(public.is_site_admin()) with check(public.is_site_admin());

create function uccr_internal.remember_robot_name()
returns trigger language plpgsql security invoker set search_path=pg_catalog
as $$
begin
 if lower(btrim(old.name)) is distinct from lower(btrim(new.name)) and nullif(btrim(old.name),'') is not null then
  insert into public.uccr_bot_aliases(bot_id,alias) values(old.id,btrim(old.name)) on conflict do nothing;
 end if;
 return new;
end $$;
revoke all on function uccr_internal.remember_robot_name() from public,anon,authenticated;
create trigger uccr_remember_robot_name after update of name on public.bots
 for each row execute function uccr_internal.remember_robot_name();
-- Alias from reviewed prototype normalization, no fuzzy guessing.
insert into public.uccr_bot_aliases(bot_id,alias)
 select id,'Lil Riot' from public.bots where slug='plants-mini-riot' and competition_class='plants'
 on conflict do nothing;
commit;
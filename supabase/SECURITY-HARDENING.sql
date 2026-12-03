-- Staging-tested security hardening; run after publication and snapshot migrations.
begin;
create schema uccr_internal;
revoke all on schema uccr_internal from public, anon, authenticated;
grant usage on schema uccr_internal to anon, authenticated;
alter function public.touch_updated_at() set search_path=pg_catalog;

-- Keep public API signatures stable. Privileged implementations are not exposed
-- via the Data API; public wrappers are SECURITY INVOKER and use explicit grants.
alter function public.is_site_admin() set schema uccr_internal;
create or replace function uccr_internal.is_site_admin()
returns boolean language sql stable security definer set search_path=pg_catalog
as $$
 select auth.uid() is not null and exists (
 select 1 from public.site_admins a
 where lower(a.email)=lower(coalesce(auth.jwt()->>'email','')));
$$;
alter function public.uccr_guard_ranked_bot() set schema uccr_internal;
alter function public.uccr_public_plants_snapshot() set schema uccr_internal;
alter function public.uccr_save_plant_event(uuid,integer,text,jsonb,jsonb,text) set schema uccr_internal;
revoke all on function uccr_internal.is_site_admin() from public,anon,authenticated;
grant execute on function uccr_internal.is_site_admin() to anon,authenticated;
revoke all on function uccr_internal.uccr_guard_ranked_bot() from public,anon,authenticated;
revoke all on function uccr_internal.uccr_public_plants_snapshot() from public,anon,authenticated;
grant execute on function uccr_internal.uccr_public_plants_snapshot() to anon,authenticated;
revoke all on function uccr_internal.uccr_save_plant_event(uuid,integer,text,jsonb,jsonb,text) from public,anon,authenticated;
grant execute on function uccr_internal.uccr_save_plant_event(uuid,integer,text,jsonb,jsonb,text) to authenticated;

create function public.is_site_admin()
returns boolean language sql stable security invoker set search_path=pg_catalog
as $$ select uccr_internal.is_site_admin(); $$;
create function public.uccr_public_plants_snapshot()
returns jsonb language sql stable security invoker set search_path=pg_catalog
as $$ select uccr_internal.uccr_public_plants_snapshot(); $$;
create function public.uccr_save_plant_event(
 p_event_id uuid,p_expected_revision integer,p_action text,p_event jsonb,p_matches jsonb,p_reason text
) returns jsonb language sql security invoker set search_path=pg_catalog
as $$ select uccr_internal.uccr_save_plant_event(p_event_id,p_expected_revision,p_action,p_event,p_matches,p_reason); $$;
revoke all on function public.is_site_admin() from public,anon,authenticated;
grant execute on function public.is_site_admin() to anon,authenticated;
revoke all on function public.uccr_public_plants_snapshot() from public,anon,authenticated;
grant execute on function public.uccr_public_plants_snapshot() to anon,authenticated;
revoke all on function public.uccr_save_plant_event(uuid,integer,text,jsonb,jsonb,text) from public,anon,authenticated;
grant execute on function public.uccr_save_plant_event(uuid,integer,text,jsonb,jsonb,text) to authenticated;
commit;

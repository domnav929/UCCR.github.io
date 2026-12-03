-- DRAFT FOR DISPOSABLE DATABASE TESTING ONLY. DO NOT RUN IN PRODUCTION.
-- Requires PLANTS-MEMBERS-DRAFT.sql. Deploy only after event publication controls.
-- A single coherent snapshot of public competition history, independent of roster activity.
-- This intentionally returns historical competitor identity (not hidden profile contents).
-- Published events and their rated participants must be reviewed as public history before cutover.
begin;

create function public.uccr_public_plants_snapshot()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
declare payload jsonb;
begin
  -- A partially reviewed event is an error, not a partial leaderboard.
  if exists (
    select 1 from public.uccr_plant_matches m
    join public.uccr_plant_events e on e.id = m.event_id
    where e.is_published and m.result_status = 'unreviewed'
  ) then
    raise exception 'Published Plants event contains unreviewed results';
  end if;

  if exists (
    select 1 from public.uccr_plant_matches m
    join public.uccr_plant_events e on e.id = m.event_id
    join public.bots w on w.id = m.winner_bot_id
    join public.bots l on l.id = m.loser_bot_id
    where e.is_published and m.result_status = 'rated'
      and (w.competition_class is distinct from 'plants'
        or l.competition_class is distinct from 'plants')
  ) then
    raise exception 'Published Plants event contains invalid competitor class';
  end if;

  with ev as (
    select id, name, rating_order, event_date, date_precision, is_published
    from public.uccr_plant_events where is_published
  ), rated as (
    select m.id,m.event_id,m.stage,m.stage_match_number,m.display_order,
           m.winner_bot_id,m.loser_bot_id,m.result_status
    from public.uccr_plant_matches m join ev on ev.id=m.event_id
    where m.result_status='rated'
  ), participants as (
    select winner_bot_id as id from rated union select loser_bot_id from rated
  ), identities as (
    -- Public historical identity only, not the unpublished profile, images, members,
    -- contact information, storage details or administrator data.
    select b.id,b.name,b.slug,b.competition_class
    from public.bots b join participants p on p.id=b.id
  )
  select jsonb_build_object(
    'schema_version',1,
    'counts',jsonb_build_object('bots',(select count(*) from identities),
      'events',(select count(*) from ev),'matches',(select count(*) from rated)),
    'bots',coalesce((select jsonb_agg(to_jsonb(i) order by i.id) from identities i),'[]'::jsonb),
    'events',coalesce((select jsonb_agg(to_jsonb(e) order by e.rating_order) from ev e),'[]'::jsonb),
    'matches',coalesce((select jsonb_agg(to_jsonb(m) order by e.rating_order,m.display_order)
      from rated m join ev e on e.id=m.event_id),'[]'::jsonb)
  ) into payload;
  return payload;
end;
$$;

revoke all on function public.uccr_public_plants_snapshot() from public, anon, authenticated;
grant execute on function public.uccr_public_plants_snapshot() to anon, authenticated;
commit;

-- Security-definer owner, grants, RLS behavior and intended public historical
-- identity disclosure MUST be verified in staging before deployment.
-- No write operations, publication workflow or correction guards are included here.

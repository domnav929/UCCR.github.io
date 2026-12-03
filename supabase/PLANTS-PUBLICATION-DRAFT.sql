-- DRAFT ONLY: install after PLANTS-MEMBERS-DRAFT.sql and before snapshot SQL.
-- Test in a disposable project. No production execution.
begin;

alter table public.uccr_plant_events add column revision integer not null default 0 check (revision >= 0);
alter table public.uccr_plant_events add constraint uccr_event_external_source
  check (external_event_id is null or nullif(btrim(source),'') is not null);

-- Audit is deliberately not exposed to anonymous visitors or regular members.
create table public.uccr_plant_event_audit (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.uccr_plant_events(id) on delete restrict,
  revision integer not null,
  action text not null check (action in ('save_draft','publish','correct')),
  reason text not null,
  actor_id uuid,
  changed_at timestamptz not null default now(),
  before_state jsonb,
  after_state jsonb not null,
  unique(event_id,revision)
);
alter table public.uccr_plant_event_audit enable row level security;
revoke all on public.uccr_plant_event_audit from public,anon,authenticated;
grant select on public.uccr_plant_event_audit to authenticated;
create policy "officers read audit" on public.uccr_plant_event_audit for select
  to authenticated using (public.is_site_admin());

-- No direct browser edits to competition tables. All writes use the RPC.
revoke insert,update,delete,truncate,references,trigger on
  public.uccr_plant_events,public.uccr_plant_matches from public,anon,authenticated;

-- Prevent regular profile editing from detaching referenced competition identities.
-- Inactivity and profile visibility remain independent of competition history.
create function public.uccr_guard_ranked_bot()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  if old.id is distinct from new.id then
    raise exception 'Robot UUID is immutable';
  end if;
  if old.slug is distinct from new.slug then
    raise exception 'Existing robot profile URL is immutable; change display name instead';
  end if;
  if old.competition_class is distinct from new.competition_class and
    exists(select 1 from public.uccr_plant_matches m
      where m.winner_bot_id=old.id or m.loser_bot_id=old.id) then
    raise exception 'Cannot change class of a robot with historical Plants matches';
  end if;
  return new;
end $$;
revoke all on function public.uccr_guard_ranked_bot() from public,anon,authenticated;
create trigger uccr_guard_ranked_bot before update of id,slug,competition_class on public.bots
  for each row execute function public.uccr_guard_ranked_bot();

-- A complete event payload is submitted in one transaction.
-- For existing events, every existing match ID must appear exactly once.
-- Mark removed or incorrect results void, rather than deleting their history.
-- New match rows must omit id. Existing IDs stay stable through corrections.
-- Changes to published data require action=correct and a nonempty reason.
create function public.uccr_save_plant_event(
 p_event_id uuid,
 p_expected_revision integer,
 p_action text,
 p_event jsonb,
 p_matches jsonb,
 p_reason text
) returns jsonb
language plpgsql security definer set search_path=pg_catalog
as $$
declare
 v_id uuid;
 v_revision integer;
 v_published boolean;
 v_before jsonb;
 v_after jsonb;
 v_match jsonb;
 v_match_id uuid;
 v_seen uuid[] := array[]::uuid[];
 v_winner uuid;
 v_loser uuid;
 v_status text;
 v_row public.uccr_plant_events%rowtype;
 v_bot public.bots%rowtype;
 v_rated integer;
begin
 if not coalesce(public.is_site_admin(),false) then
   raise exception 'Officer access required' using errcode='42501';
 end if;
 if p_action is null or p_action not in ('save_draft','publish','correct')
    or jsonb_typeof(p_event) is distinct from 'object'
    or jsonb_typeof(p_matches) is distinct from 'array'
    or jsonb_array_length(p_matches)>5000 then
   raise exception 'Invalid event submission';
 end if;
 if p_action in ('publish','correct') and nullif(btrim(p_reason),'') is null then
   raise exception 'Publication or correction reason required';
 end if;
 -- Serialize event edits, imports and publication. Transaction rollback on failure.
 perform pg_advisory_xact_lock(847216,1);
 if p_event_id is null then
   if p_expected_revision is distinct from 0 or p_action='correct' then
     raise exception 'Invalid new event revision or action';
   end if;
   insert into public.uccr_plant_events
      (slug,name,rating_order,event_date,date_precision,source,external_event_id,is_published)
   values (p_event->>'slug',p_event->>'name',(p_event->>'rating_order')::integer,
      nullif(p_event->>'event_date','')::date,p_event->>'date_precision',
      nullif(btrim(p_event->>'source'),''),nullif(btrim(p_event->>'external_event_id'),''),
      false)
   returning id,revision,is_published into v_id,v_revision,v_published;
 else
   select * into v_row from public.uccr_plant_events where id=p_event_id for update;
   if not found then raise exception 'Event not found'; end if;
   v_id:=v_row.id; v_revision:=v_row.revision; v_published:=v_row.is_published;
   if p_expected_revision is distinct from v_revision then
     raise exception 'Event changed; reload before saving' using errcode='40001';
   end if;
   if (v_published and p_action<>'correct') or (not v_published and p_action='correct') then
     raise exception 'Use the explicit correction action for published events';
   end if;
   if p_event->>'slug' is distinct from v_row.slug then
     raise exception 'Event slug is immutable';
   end if;
   select jsonb_build_object('event',to_jsonb(v_row),'matches',
      coalesce(jsonb_agg(to_jsonb(m) order by m.display_order),'[]'::jsonb))
      into v_before from public.uccr_plant_matches m where m.event_id=v_id;
   update public.uccr_plant_events set name=p_event->>'name',
      rating_order=(p_event->>'rating_order')::integer,
      event_date=nullif(p_event->>'event_date','')::date,
      date_precision=p_event->>'date_precision',
      source=nullif(btrim(p_event->>'source'),''),
      external_event_id=nullif(btrim(p_event->>'external_event_id'),'')
      where id=v_id;
 end if;
 -- Hold participant row locks during validation, so ordinary class edits cannot race publication.
 for v_bot in
    select b.* from public.bots b
    where b.id in (
      select (x->>'winner_bot_id')::uuid from jsonb_array_elements(p_matches) x
      union select (x->>'loser_bot_id')::uuid from jsonb_array_elements(p_matches) x)
    order by b.id for update
 loop
   if v_bot.competition_class is distinct from 'plants' then
     raise exception 'Participant is not a Plants robot: %',v_bot.id;
   end if;
 end loop;
 for v_match in select value from jsonb_array_elements(p_matches)
 loop
   if jsonb_typeof(v_match) is distinct from 'object' then raise exception 'Invalid match object'; end if;
   v_match_id:=nullif(v_match->>'id','')::uuid;
   v_winner:=(v_match->>'winner_bot_id')::uuid;
   v_loser:=(v_match->>'loser_bot_id')::uuid;
   v_status:=v_match->>'result_status';
   if v_winner is null or v_loser is null or v_winner=v_loser
      or not exists(select 1 from public.bots where id=v_winner and competition_class='plants')
      or not exists(select 1 from public.bots where id=v_loser and competition_class='plants') then
     raise exception 'Invalid Plants participants';
   end if;
   if v_match_id is null then
     insert into public.uccr_plant_matches
       (event_id,stage,stage_match_number,display_order,winner_bot_id,loser_bot_id,result_status,external_match_id)
     values (v_id,v_match->>'stage',v_match->>'stage_match_number',(v_match->>'display_order')::integer,
       v_winner,v_loser,v_status,nullif(btrim(v_match->>'external_match_id'),''))
     returning id into v_match_id;
   else
     if v_match_id=any(v_seen) then raise exception 'Duplicate match UUID in payload'; end if;
     update public.uccr_plant_matches
       set stage=v_match->>'stage',stage_match_number=v_match->>'stage_match_number',
       display_order=(v_match->>'display_order')::integer,winner_bot_id=v_winner,
       loser_bot_id=v_loser,result_status=v_status,external_match_id=nullif(btrim(v_match->>'external_match_id'),'')
       where id=v_match_id and event_id=v_id;
     if not found then raise exception 'Match does not belong to this event'; end if;
   end if;
   v_seen:=array_append(v_seen,v_match_id);
 end loop;
 if exists(select 1 from public.uccr_plant_matches m where m.event_id=v_id and not(m.id=any(v_seen))) then
   raise exception 'Payload omitted existing matches; retain them and mark void if necessary';
 end if;
 if p_action in ('publish','correct') then
   if exists(select 1 from public.uccr_plant_matches m where m.event_id=v_id and m.result_status='unreviewed') then
     raise exception 'Review every match before publishing';
   end if;
   select count(*) into v_rated from public.uccr_plant_matches m where m.event_id=v_id and m.result_status='rated';
   if v_rated=0 then raise exception 'A published ranking event must have at least one rated match'; end if;
 end if;
 update public.uccr_plant_events set revision=v_revision+1,
    is_published=(p_action in ('publish','correct'))
    where id=v_id returning * into v_row;
 select jsonb_build_object('event',to_jsonb(v_row),'matches',
    coalesce(jsonb_agg(to_jsonb(m) order by m.display_order),'[]'::jsonb))
    into v_after from public.uccr_plant_matches m where m.event_id=v_id;
 insert into public.uccr_plant_event_audit(event_id,revision,action,reason,actor_id,before_state,after_state)
    values(v_id,v_row.revision,p_action,coalesce(p_reason,''),auth.uid(),v_before,v_after);
 return v_after;
end $$;
revoke all on function public.uccr_save_plant_event(uuid,integer,text,jsonb,jsonb,text) from public,anon,authenticated;
grant execute on function public.uccr_save_plant_event(uuid,integer,text,jsonb,jsonb,text) to authenticated;

commit;

-- SQL owner/service-role maintenance bypass is not prevented by browser grants.
-- Immediate unique constraints intentionally reject swaps of occupied stage/order keys;
-- a future explicit reorder operation may be needed. Test all behavior in staging.

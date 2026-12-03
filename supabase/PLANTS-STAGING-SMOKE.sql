-- DISPOSABLE DATABASE ONLY. Run after original schema + members + publication +
-- snapshot + historical staging. All smoke-test changes are rolled back.
-- Simulates PostgREST JWT roles inside SQL; real HTTP/browser auth still needs QA.
begin;
do $$
begin
 if (select count(*) from public.uccr_plant_matches)<>116
 or (select count(*) from public.uccr_plant_events)<>4
 or (select count(*) from public.bots where competition_class='plants')<>48
 or exists(select 1 from public.uccr_plant_events where is_published)
 then raise exception 'Expected isolated staging dataset; stop'; end if;
end $$;

-- Disposable fixture email only; no actual auth users or private records created.
insert into public.site_admins(email,note)
 values ('uccr-staging-fixture@example.invalid','Rolled-back SQL test fixture');
insert into public.bots(id,slug,name,competition_class,is_published)
 values ('a0000000-0000-4000-8000-000000000001','stage-test-a','Stage Test A','plants',true),
        ('a0000000-0000-4000-8000-000000000002','stage-test-b','Stage Test B','plants',true);

set local role anon;
do $$
declare s jsonb;
begin
 s:=public.uccr_public_plants_snapshot();
 if (s->'counts'->>'matches')::integer<>0 then raise exception 'Draft leaked'; end if;
 if has_function_privilege(current_user,'public.uccr_save_plant_event(uuid,integer,text,jsonb,jsonb,text)','EXECUTE') then
   raise exception 'Anonymous publication grant';
 end if;
 if has_table_privilege(current_user,'public.uccr_plant_matches','INSERT') then raise exception 'Anonymous insert grant'; end if;
 if has_table_privilege(current_user,'public.uccr_plant_event_audit','SELECT') then raise exception 'Audit is public'; end if;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims','{"email":"uccr-not-an-officer@example.invalid","role":"authenticated","sub":"c0000000-0000-4000-8000-000000000001"}',true);
do $$
begin
 if public.is_site_admin() then raise exception 'Non-officer accepted'; end if;
 begin
   perform public.uccr_save_plant_event(null,0,'save_draft','{}','[]','');
   raise exception 'Non-officer RPC unexpectedly succeeded';
 exception when insufficient_privilege then null;
 end;
 if has_table_privilege(current_user,'public.uccr_plant_matches','UPDATE') then raise exception 'Direct match edit grant'; end if;
 if exists(select 1 from public.uccr_plant_event_audit) then raise exception 'Audit visible to non-officer'; end if;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims','{"email":"uccr-staging-fixture@example.invalid","role":"authenticated","sub":"c0000000-0000-4000-8000-000000000002"}',true);
do $$
declare
 e jsonb := '{"slug":"stage-test-event","name":"Stage Test Event","rating_order":5,"event_date":"2026-12-03","date_precision":"day"}';
 m jsonb := '[{"stage":"Group","stage_match_number":"1","display_order":1,"winner_bot_id":"a0000000-0000-4000-8000-000000000001","loser_bot_id":"a0000000-0000-4000-8000-000000000002","result_status":"unreviewed"}]';
 r jsonb; saved_id uuid; match_id uuid; s jsonb;
begin
 if not public.is_site_admin() then raise exception 'Officer fixture rejected'; end if;
 r:=public.uccr_save_plant_event(null,0,'save_draft',e,m,'');
 saved_id:=(r->'event'->>'id')::uuid;
 match_id:=(r->'matches'->0->>'id')::uuid;
 if (r->'event'->>'revision')::integer<>1 then raise exception 'Draft revision mismatch'; end if;
 m:=jsonb_set(m,'{0,id}',to_jsonb(match_id));
 begin
   perform public.uccr_save_plant_event(saved_id,1,'publish',e,m,'Review');
   raise exception 'Expected unpublished match rejection' using errcode='ZX001';
 exception when raise_exception then null;
 end;
 if (select revision from public.uccr_plant_events where id=saved_id)<>1 then raise exception 'Failed publication changed draft'; end if;
 m:=jsonb_set(m,'{0,result_status}','"rated"');
 r:=public.uccr_save_plant_event(saved_id,1,'publish',e,m,'Fixture reviewed');
 if (r->'event'->>'revision')::integer<>2 or not (r->'event'->>'is_published')::boolean then raise exception 'Publication failed'; end if;
 begin
   perform public.uccr_save_plant_event(saved_id,1,'correct',e,m,'Stale edit');
   raise exception 'Expected stale revision rejection';
 exception when serialization_failure then null;
 end;
 begin
   perform public.uccr_save_plant_event(saved_id,2,'correct',e,'[]','Omit old match');
   raise exception 'Expected missing match rejection' using errcode='ZX002';
 exception when raise_exception then null;
 end;
 m:=jsonb_set(m,'{0,winner_bot_id}','"a0000000-0000-4000-8000-000000000002"');
 m:=jsonb_set(m,'{0,loser_bot_id}','"a0000000-0000-4000-8000-000000000001"');
 r:=public.uccr_save_plant_event(saved_id,2,'correct',e,m,'Correct fixture winner');
 if (r->'event'->>'revision')::integer<>3 or (r->'matches'->0->>'id')::uuid<>match_id then raise exception 'Correction lost identity'; end if;
 if (select count(*) from public.uccr_plant_event_audit where event_id=saved_id)<>3 then raise exception 'Audit count mismatch'; end if;
 update public.bots set name='Stage Test Renamed',is_published=false,roster_status='inactive'
    where id='a0000000-0000-4000-8000-000000000002';
 s:=public.uccr_public_plants_snapshot();
 if (s->'counts'->>'matches')::integer<>1 or not exists(
   select 1 from jsonb_array_elements(s->'bots') v where v->>'name'='Stage Test Renamed'
 ) then raise exception 'Profile change truncated historical results'; end if;
 begin
   update public.bots set competition_class='other' where id='a0000000-0000-4000-8000-000000000002';
   raise exception 'Expected class guard rejection' using errcode='ZX003';
 exception when raise_exception then null;
 end;
end $$;
reset role;

set local role anon;
do $$
declare s jsonb;
begin
 s:=public.uccr_public_plants_snapshot();
 if (s->'counts'->>'matches')::integer<>1 then raise exception 'Anonymous history incomplete'; end if;
 if exists(select 1 from jsonb_array_elements(s->'bots') v where v ? 'description' or v ? 'image_path') then raise exception 'Private profile fields leaked'; end if;
end $$;
reset role;
rollback;
select 'Staging SQL smoke checks passed; fixture changes rolled back.' as result;

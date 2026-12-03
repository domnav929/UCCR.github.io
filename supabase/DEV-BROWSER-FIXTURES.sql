-- DEV PROJECT ONLY: synthetic browser-testing data. Never run on production.
begin;
do $$ begin
 if (select count(*) from public.uccr_plant_matches)<>116
 or (select count(*) from public.uccr_plant_events)<>4
 or exists(select 1 from public.uccr_plant_events where is_published)
 or exists(select 1 from public.uccr_members)
 then raise exception 'Expected fresh draft-only staging project'; end if;
end $$;
insert into public.bots(slug,name,tag,summary,description,image_path,competition_class,roster_status,is_published,specs)
 values
 ('qa-fixture-alpha','QA Alpha','1 lb Plants','Synthetic staging robot','Synthetic test profile; not a club robot.','images/robocat-800.jpg','plants','active',true,'[]'),
 ('qa-fixture-beta','QA Beta','1 lb Plants','Synthetic staging robot','Synthetic test profile; not a club robot.','images/secator-800.jpg','plants','active',true,'[]'),
 ('qa-fixture-unranked','QA Unranked','1 lb Plants','Synthetic unranked robot','Synthetic test profile without fights.',null,'plants','unconfirmed',true,'[]'),
 ('qa-fixture-legacy','QA Legacy','3 lb','Synthetic non-Plants robot','Synthetic test profile with stored record.','images/robocat-800.jpg','3lb','active',true,'[{"key":"Record","value":"7–3"}]');
insert into public.uccr_members(slug,name,membership_status,bio,is_published)
 values ('qa-fixture-builder','QA Builder','current','Synthetic browser-test member.',true),
 ('qa-fixture-alumni','QA Alumni','alumni','Synthetic browser-test alumnus.',true),
 ('qa-fixture-draft','QA Draft Member','unconfirmed','Synthetic unpublished test member.',false);
insert into public.uccr_member_bots(member_id,bot_id)
 select m.id,b.id from public.uccr_members m cross join public.bots b where
 (m.slug='qa-fixture-builder' and b.slug in ('qa-fixture-alpha','qa-fixture-legacy','qa-fixture-unranked'))
 or (m.slug='qa-fixture-alumni' and b.slug='qa-fixture-alpha')
 or (m.slug='qa-fixture-draft' and b.slug='qa-fixture-beta');
insert into public.uccr_leadership_terms(member_id,academic_start_year,position,is_published)
 select id,2027,'President (QA)',true from public.uccr_members where slug='qa-fixture-builder';
insert into public.uccr_plant_events(slug,name,rating_order,event_date,date_precision,source,is_published)
 values ('qa-fixture-event','QA Synthetic Tournament',5,date '2026-12-03','day','synthetic-test-only',true);
insert into public.uccr_plant_matches(event_id,stage,stage_match_number,display_order,winner_bot_id,loser_bot_id,result_status)
 select e.id,'QA Group', '1',1,w.id,l.id,'rated'
 from public.uccr_plant_events e,public.bots w,public.bots l
 where e.slug='qa-fixture-event' and w.slug='qa-fixture-alpha' and l.slug='qa-fixture-beta';
commit;
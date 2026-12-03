begin;
insert into public.uccr_members(id,slug,name,is_published) values
 ('b3000000-0000-4000-8000-000000000001','snapshot-fixture-a','Visible fixture',true),
 ('b3000000-0000-4000-8000-000000000002','snapshot-fixture-b','Hidden fixture',false);
insert into public.bots(id,slug,name,is_published) values
 ('a3000000-0000-4000-8000-000000000001','snapshot-fixture-bot','Visible bot',true),
 ('a3000000-0000-4000-8000-000000000002','snapshot-fixture-hidden','Hidden bot',false);
insert into public.uccr_member_bots(member_id,bot_id) values
 ('b3000000-0000-4000-8000-000000000001','a3000000-0000-4000-8000-000000000001'),
 ('b3000000-0000-4000-8000-000000000001','a3000000-0000-4000-8000-000000000002'),
 ('b3000000-0000-4000-8000-000000000002','a3000000-0000-4000-8000-000000000001');
insert into public.uccr_leadership_terms(member_id,academic_start_year,position,is_published) values
 ('b3000000-0000-4000-8000-000000000001',2027,'President',true),
 ('b3000000-0000-4000-8000-000000000002',2027,'Treasurer',true);
set local role anon;
select public.uccr_public_site_snapshot() as fixture;
reset role;
rollback;
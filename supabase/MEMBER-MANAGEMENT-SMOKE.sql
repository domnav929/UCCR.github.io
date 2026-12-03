begin;
insert into public.site_admins(email) values('member-test@example.invalid');
insert into public.uccr_members(id,slug,name,is_published) values
 ('b1000000-0000-4000-8000-000000000001','member-test-a','Fixture A',true),
 ('b1000000-0000-4000-8000-000000000002','member-test-b','Fixture B',false);
insert into public.bots(id,slug,name,is_published) values
 ('a1000000-0000-4000-8000-000000000001','member-test-bot','Fixture bot',true);
set local role authenticated;
select set_config('request.jwt.claims','{"email":"member-test@example.invalid","role":"authenticated","sub":"c1000000-0000-4000-8000-000000000001"}',true);
do $$
declare a uuid:='b1000000-0000-4000-8000-000000000001'; b uuid:='b1000000-0000-4000-8000-000000000002'; bot uuid:='a1000000-0000-4000-8000-000000000001';
begin
 perform public.uccr_replace_member_bots(a,array[]::uuid[],array[bot]);
 perform public.uccr_replace_member_bots(b,array[]::uuid[],array[bot]);
 if (select count(*) from public.uccr_member_bots where bot_id=bot)<>2 then raise exception 'Shared builder failed'; end if;
 begin
   perform public.uccr_replace_member_bots(a,array[]::uuid[],array[]::uuid[]);
   raise exception 'Stale write accepted' using errcode='ZX001';
 exception when serialization_failure then null; end;
 update public.uccr_members set name='Renamed fixture' where id=a;
 insert into public.uccr_leadership_terms(member_id,academic_start_year,position,is_published) values(a,2027,'President',true);
 begin
   update public.uccr_members set slug='changed' where id=a;
   raise exception 'Slug change accepted' using errcode='ZX002';
 exception when raise_exception then null; end;
 if not exists(select 1 from public.uccr_member_bots where member_id=a and bot_id=bot) then raise exception 'Rename lost relation'; end if;
end $$;
reset role;
set local role anon;
do $$
begin
 if (select count(*) from public.uccr_members where slug like 'member-test-%')<>1 then raise exception 'Member privacy failed'; end if;
 if (select count(*) from public.uccr_member_bots where bot_id='a1000000-0000-4000-8000-000000000001')<>1 then raise exception 'Builder privacy failed'; end if;
 if (select count(*) from public.uccr_leadership_terms where academic_start_year=2027)<>1 then raise exception 'Leadership visibility failed'; end if;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"email":"ordinary@example.invalid","role":"authenticated","sub":"c1000000-0000-4000-8000-000000000002"}',true);
do $$
begin
 begin
  perform public.uccr_replace_member_bots('b1000000-0000-4000-8000-000000000001',array[]::uuid[],array[]::uuid[]);
  raise exception 'Nonofficer write accepted';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
select 'Member management smoke tests passed; fixture changes rolled back.' as result;
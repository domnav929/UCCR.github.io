begin;
insert into public.site_admins(email) values('alias-fixture@example.invalid');
insert into public.bots(id,slug,name,competition_class) values
 ('a2000000-0000-4000-8000-000000000001','alias-fixture-one','Old Name','plants'),
 ('a2000000-0000-4000-8000-000000000002','alias-fixture-two','Other Name','plants');
set local role authenticated;
select set_config('request.jwt.claims','{"email":"alias-fixture@example.invalid","sub":"c2000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
update public.bots set name='New Name' where id='a2000000-0000-4000-8000-000000000001';
do $$
begin
 if not exists(select 1 from public.uccr_bot_aliases where bot_id='a2000000-0000-4000-8000-000000000001' and alias='Old Name') then raise exception 'Alias missing';end if;
end $$;
-- Identical aliases may exist on distinct IDs; client must resolve ambiguity.
insert into public.uccr_bot_aliases(bot_id,alias) values('a2000000-0000-4000-8000-000000000002','Old Name');
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"email":"not-officer@example.invalid","sub":"c2000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin if exists(select 1 from public.uccr_bot_aliases) then raise exception 'Alias privacy failed';end if;end $$;
reset role;
rollback;
select 'Alias smoke test passed; fixture changes rolled back.' as result;
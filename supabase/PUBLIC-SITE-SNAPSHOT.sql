-- Public directory and rankings in one coherent read-only snapshot. Staging tested.
begin;
CREATE OR REPLACE FUNCTION public.uccr_public_site_snapshot()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog'
AS $function$
 with bots as (
  select id,slug,name,tag,summary,description,image_path,specs,gallery,competition_class,roster_status,sort_order
  from public.bots where is_published
 ), members as (
  select id,slug,name,membership_status,major,graduation_year,bio,image_path,sort_order
  from public.uccr_members where is_published
 ), links as (
  select l.member_id,l.bot_id from public.uccr_member_bots l
  join bots b on b.id=l.bot_id join members m on m.id=l.member_id
 ), terms as (
  select t.id,t.member_id,t.academic_start_year,t.position,t.sort_order from public.uccr_leadership_terms t
  join members m on m.id=t.member_id where t.is_published
 )
 select jsonb_build_object(
  'schema_version',1,
  'counts',jsonb_build_object('bots',(select count(*) from bots),'members',(select count(*) from members),
    'links',(select count(*) from links),'terms',(select count(*) from terms)),
  'bots',coalesce((select jsonb_agg(to_jsonb(b) order by b.sort_order,b.id) from bots b),'[]'::jsonb),
  'members',coalesce((select jsonb_agg(to_jsonb(m) order by m.sort_order,m.id) from members m),'[]'::jsonb),
  'links',coalesce((select jsonb_agg(to_jsonb(l) order by l.member_id,l.bot_id) from links l),'[]'::jsonb),
  'terms',coalesce((select jsonb_agg(to_jsonb(t) order by t.academic_start_year,t.sort_order,t.id) from terms t),'[]'::jsonb),
  'plants',public.uccr_public_plants_snapshot()
 );
$function$;
revoke all on function public.uccr_public_site_snapshot() from public,anon,authenticated;
grant execute on function public.uccr_public_site_snapshot() to anon,authenticated;
commit;

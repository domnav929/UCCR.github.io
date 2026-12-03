-- Member management extension. Uses existing officer authorization and RLS.
begin;
create function uccr_internal.guard_member_identity()
returns trigger language plpgsql security invoker set search_path=pg_catalog
as $$
begin
 if old.id is distinct from new.id or old.slug is distinct from new.slug then
   raise exception 'Member ID and existing profile URL are immutable';
 end if;
 return new;
end $$;
revoke all on function uccr_internal.guard_member_identity() from public,anon,authenticated;
create trigger uccr_guard_member_identity before update of id,slug on public.uccr_members
 for each row execute function uccr_internal.guard_member_identity();

-- Atomic builder assignment replacement with optimistic compare-and-swap.
-- An empty array explicitly clears associations; null is invalid.
create function public.uccr_replace_member_bots(p_member_id uuid,p_expected uuid[],p_bot_ids uuid[])
returns uuid[] language plpgsql security invoker set search_path=pg_catalog
as $$
declare v_current uuid[]; v_expected uuid[]; v_next uuid[];
begin
 if not public.is_site_admin() then raise exception 'Officer access required' using errcode='42501'; end if;
 if p_expected is null or p_bot_ids is null or array_position(p_expected,null) is not null
    or array_position(p_bot_ids,null) is not null then raise exception 'Invalid builder assignments'; end if;
 perform 1 from public.uccr_members where id=p_member_id for update;
 if not found then raise exception 'Member not found'; end if;
 select coalesce(array_agg(bot_id order by bot_id),array[]::uuid[]) into v_current
 from public.uccr_member_bots where member_id=p_member_id;
 select coalesce(array_agg(x order by x),array[]::uuid[]) into v_expected from (select distinct unnest(p_expected) as x) q;
 select coalesce(array_agg(x order by x),array[]::uuid[]) into v_next from (select distinct unnest(p_bot_ids) as x) q;
 if v_current is distinct from v_expected then raise exception 'Builder assignments changed; reload first' using errcode='40001'; end if;
 if cardinality(v_next)<>cardinality(p_bot_ids) then raise exception 'Duplicate robot assignment'; end if;
 if exists(select 1 from unnest(v_next) x where not exists(select 1 from public.bots b where b.id=x)) then
   raise exception 'Unknown robot ID';
 end if;
 delete from public.uccr_member_bots where member_id=p_member_id and not(bot_id=any(v_next));
 insert into public.uccr_member_bots(member_id,bot_id)
 select p_member_id,x from unnest(v_next) x on conflict do nothing;
 return v_next;
end $$;
revoke all on function public.uccr_replace_member_bots(uuid,uuid[],uuid[]) from public,anon,authenticated;
grant execute on function public.uccr_replace_member_bots(uuid,uuid[],uuid[]) to authenticated;
commit;

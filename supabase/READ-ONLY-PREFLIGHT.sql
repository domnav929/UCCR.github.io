-- READ-ONLY metadata audit for the existing UCCR Supabase project.
-- Does not read auth users, secrets, storage object contents, or private data.
-- Export each SELECT separately if the SQL editor only displays the final result.

-- 1. Constraints (including foreign keys and uniqueness).
select n.nspname as schema_name,c.relname as table_name,k.conname as constraint_name,
       k.contype as constraint_type,pg_get_constraintdef(k.oid) as definition
from pg_constraint k join pg_class c on c.oid=k.conrelid
join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' order by c.relname,k.conname;

-- 2. RLS state and table permissions.
select schemaname,tablename,rowsecurity from pg_tables
where schemaname='public' order by tablename;
select table_schema,table_name,grantee,privilege_type
from information_schema.table_privileges
where table_schema='public' and grantee in ('anon','authenticated','PUBLIC')
order by table_name,grantee,privilege_type;

-- 3. Relevant existing functions and triggers.
select p.proname,pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef as security_definer,pg_get_functiondef(p.oid) as definition
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname in ('is_site_admin','touch_updated_at');
select event_object_table,trigger_name,event_manipulation,action_timing,action_statement
from information_schema.triggers where trigger_schema='public'
order by event_object_table,trigger_name,event_manipulation;

-- 4. Storage policies and public/private bucket metadata.
select schemaname,tablename,policyname,roles,cmd,qual,with_check
from pg_policies where schemaname='storage' order by tablename,policyname;
select id,name,public from storage.buckets order by id;

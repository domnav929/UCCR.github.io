-- Safe on production: read-only metadata, no user rows, keys or passwords.
-- Returns one row; export as CSV, or copy its JSON value.
select jsonb_build_object(
 'constraints',coalesce((select jsonb_agg(to_jsonb(x)) from (
   select c.relname as table_name,k.conname as constraint_name,
          k.contype as constraint_type,pg_get_constraintdef(k.oid) as definition
   from pg_constraint k join pg_class c on c.oid=k.conrelid
   join pg_namespace n on n.oid=c.relnamespace where n.nspname='public'
   order by c.relname,k.conname
 ) x),'[]'::jsonb),
 'rls',coalesce((select jsonb_agg(to_jsonb(x)) from (
   select tablename,rowsecurity from pg_tables where schemaname='public' order by tablename
 ) x),'[]'::jsonb),
 'grants',coalesce((select jsonb_agg(to_jsonb(x)) from (
   select table_name,grantee,privilege_type from information_schema.table_privileges
   where table_schema='public' and grantee in ('anon','authenticated','PUBLIC')
   order by table_name,grantee,privilege_type
 ) x),'[]'::jsonb),
 'functions',coalesce((select jsonb_agg(to_jsonb(x)) from (
   select p.proname,pg_get_function_identity_arguments(p.oid) as arguments,p.prosecdef as security_definer,
          pg_get_functiondef(p.oid) as definition
   from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname in ('is_site_admin','touch_updated_at')
   order by p.proname
 ) x),'[]'::jsonb),
 'triggers',coalesce((select jsonb_agg(to_jsonb(x)) from (
   select event_object_table,trigger_name,event_manipulation,action_timing,action_statement
   from information_schema.triggers where trigger_schema='public'
   order by event_object_table,trigger_name,event_manipulation
 ) x),'[]'::jsonb),
 'storage_policies',coalesce((select jsonb_agg(to_jsonb(x)) from (
   select tablename,policyname,roles,cmd,qual,with_check from pg_policies
   where schemaname='storage' order by tablename,policyname
 ) x),'[]'::jsonb),
 'buckets',coalesce((select jsonb_agg(to_jsonb(x)) from (
   select id,name,public from storage.buckets order by id
 ) x),'[]'::jsonb)
) as uccr_preflight;

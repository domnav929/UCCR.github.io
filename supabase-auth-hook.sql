create or replace function public.hook_restrict_mail_uc(event jsonb)
returns jsonb
language plpgsql
as $$
declare
  email text;
  domain text;
begin
  email := lower(event->'user'->>'email');
  domain := split_part(email, '@', 2);

  if domain <> 'mail.uc.edu' then
    return jsonb_build_object(
      'error',
      jsonb_build_object(
        'message',
        'Only @mail.uc.edu emails are allowed.',
        'http_code',
        403
      )
    );
  end if;

  return '{}'::jsonb;
end;
$$;

grant execute on function public.hook_restrict_mail_uc to supabase_auth_admin;
grant usage on schema public to supabase_auth_admin;
revoke execute on function public.hook_restrict_mail_uc from authenticated, anon, public;

-- Only accounts provisioned with server-controlled app_metadata can be added.
-- Public signUp requests cannot set raw_app_meta_data, so registration stays closed.
create or replace function public.reject_unprovisioned_auth_users()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if coalesce(new.raw_app_meta_data ->> 'role', '') not in ('admin', 'super_admin') then
    raise exception using
      errcode = '42501',
      message = 'Public user registration is disabled. Ask a super admin for an account.';
  end if;

  return new;
end;
$function$;

revoke all on function public.reject_unprovisioned_auth_users() from public, anon, authenticated;

drop trigger if exists prevent_public_auth_signup on auth.users;
create trigger prevent_public_auth_signup
  before insert on auth.users
  for each row execute function public.reject_unprovisioned_auth_users();

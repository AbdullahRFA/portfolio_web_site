-- Admin API user creation inserts app_metadata after the auth.users insert trigger.
-- Use a one-time server-created token in user_metadata to distinguish authorized invites.
create table if not exists public.admin_user_invites (
  email text primary key,
  invite_token text not null unique,
  created_at timestamptz not null default now()
);

alter table public.admin_user_invites enable row level security;
revoke all on table public.admin_user_invites from public, anon, authenticated;
grant all on table public.admin_user_invites to service_role;

create or replace function public.reject_unprovisioned_auth_users()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  matched_email text;
begin
  delete from public.admin_user_invites as invite
    where invite.email = lower(new.email)
      and invite.invite_token = new.raw_user_meta_data ->> '_admin_invite_token'
    returning invite.email into matched_email;

  if matched_email is null then
    raise exception using
      errcode = '42501',
      message = 'Public user registration is disabled. Ask a super admin for an account.';
  end if;

  new.raw_user_meta_data := coalesce(new.raw_user_meta_data, '{}'::jsonb) - '_admin_invite_token';
  return new;
end;
$function$;

revoke all on function public.reject_unprovisioned_auth_users() from public, anon, authenticated;

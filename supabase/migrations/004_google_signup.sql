-- Open self-service Google registration. Run after 003 on a dedicated project.
-- Existing Auth IDs, study profiles, revisions and reminder settings stay put.
begin;

-- Keep previously revoked profiles private, including their reminder schedules.
-- New users do not need a membership record or an invitation.
create table hallofox_private.suspended_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade
);
revoke all on hallofox_private.suspended_profiles
  from public, anon, authenticated, service_role, supabase_auth_admin;
insert into hallofox_private.suspended_profiles (user_id)
select p.user_id from public.progress p
where not exists (select from hallofox_private.owner o where o.user_id = p.user_id);

-- Supabase Auth already creates a user on the first successful Google login.
-- Remove the old sign-up gate and keep existing hook installations compatible.
drop trigger hallofox_accept_invitation on auth.users;
drop function hallofox_private.accept_invitation();
create or replace function hallofox_private.before_user_created(event jsonb)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select case when event#>>'{user,app_metadata,provider}' = 'google'
    and coalesce(event#>>'{user,is_anonymous}', 'false') = 'false'
    then '{}'::jsonb
    else '{"error":{"http_code":403,"message":"Continue with Google to register."}}'::jsonb
  end;
$$;

-- The existing RLS helper and scheduler share this private view. UUIDs own
-- progress. The verified email is used only for opted-in email delivery.
create or replace view hallofox_private.owner as
  select u.id as user_id, lower(u.email) as email
  from auth.users u
  where u.raw_app_meta_data->>'provider' = 'google'
    and u.email_confirmed_at is not null and nullif(trim(u.email), '') is not null
    and not u.is_anonymous and u.deleted_at is null
    and (u.banned_until is null or u.banned_until <= now())
    and not exists (
      select from hallofox_private.suspended_profiles s where s.user_id = u.id
    );

-- Archive the old ten-spot list for rollback only. It no longer controls access.
revoke select(email,user_id) on hallofox_private.members from supabase_auth_admin;
alter table hallofox_private.members rename to members_v3;
commit;

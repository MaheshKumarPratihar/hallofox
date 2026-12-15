-- Apply once after 001 and 002 on a dedicated Hallofox project.
-- Existing progress, revisions, reminder schedules and Auth IDs stay in place.
begin;

-- A numbered spot is reserved as soon as the administrator approves an email.
-- Concurrent registrations cannot exceed the limit or share a spot.
create table hallofox_private.members (
  spot integer primary key constraint members_spot_range check (spot between 1 and 10),
  email text not null unique check (
    email = lower(trim(email)) and email ~ '^[^@[:space:]]+@[^@[:space:]]+$'
  ),
  user_id uuid unique references auth.users(id) on delete cascade
);
revoke all on hallofox_private.members from public, anon, authenticated, service_role, supabase_auth_admin;
grant select(email,user_id) on hallofox_private.members to supabase_auth_admin;

-- Preserve the previous owner and any pending invitation. Keep the originals
-- for recovery, inaccessible to clients and retired from live authorization.
alter table hallofox_private.owner rename to owner_v1;
alter table hallofox_private.enrollment rename to enrollment_v1;
revoke all on hallofox_private.owner_v1 from service_role;
revoke all on hallofox_private.enrollment_v1 from supabase_auth_admin;
insert into hallofox_private.members (spot,email,user_id)
select 1, lower(u.email), u.id
from hallofox_private.owner_v1 o join auth.users u on u.id = o.user_id;
insert into hallofox_private.members (spot,email,user_id)
select 1 + (select count(*) from hallofox_private.members), e.email, u.id
from hallofox_private.enrollment_v1 e left join auth.users u
  on lower(u.email) = e.email and u.raw_app_meta_data->>'provider' = 'google'
    and u.email_confirmed_at is not null and not u.is_anonymous
where not exists (select from hallofox_private.members m where m.email = e.email);

-- Reuse the hook from 001. Supabase Auth supplies the provider in app_metadata.
create or replace function hallofox_private.before_user_created(event jsonb)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select case when event#>>'{user,app_metadata,provider}' = 'google'
    and exists (
      select 1 from hallofox_private.members
      where email = lower(event#>>'{user,email}') and user_id is null
    )
    then '{}'::jsonb
    else '{"error":{"http_code":403,"message":"Use an invited Google account."}}'::jsonb
  end;
$$;

-- Bind exactly one invitation in the Auth transaction. The hook can run before
-- another request claims the same spot, so the UPDATE must also check user_id.
create function hallofox_private.accept_invitation()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update hallofox_private.members set user_id = new.id
    where email = lower(new.email) and user_id is null
      and new.raw_app_meta_data->>'provider' = 'google' and not new.is_anonymous;
  if not found then
    raise exception 'Use an invited Google account.' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function hallofox_private.accept_invitation()
  from public, anon, authenticated, service_role, supabase_auth_admin;
create trigger hallofox_accept_invitation after insert on auth.users
  for each row execute function hallofox_private.accept_invitation();

-- Keep the private name used by the existing progress policies and daily
-- reminder claim. Ownership always means the caller's own profile. The view
-- runs as its creator so these callers need no direct access to auth.users.
create view hallofox_private.owner as
  select m.user_id, m.email
  from hallofox_private.members m join auth.users u on u.id = m.user_id
  where u.email_confirmed_at is not null and lower(u.email) = m.email
    and u.raw_app_meta_data->>'provider' = 'google' and not u.is_anonymous;
revoke all on hallofox_private.owner from public, anon, authenticated, service_role, supabase_auth_admin;
grant select(user_id) on hallofox_private.owner to service_role;

-- A browser push subscription belongs to a single profile at a time.
create unique index reminders_one_profile_per_device
  on public.reminders (md5(subscription->>'endpoint')) where channel = 'push';

-- The private scheduler obtains the verified recipient, never a browser value.
-- claim_reminder rechecks eligibility and applies the daily limit per UUID.
create function public.reminder_members(p_channel text)
returns table (user_id uuid, email text)
language sql stable security definer set search_path = '' as $$
  select m.user_id, case when p_channel = 'email' then m.email end
  from hallofox_private.owner m join public.reminders r on r.user_id = m.user_id
  where r.channel = p_channel and not r.paused;
$$;
revoke all on function public.reminder_members(text) from public, anon, authenticated, supabase_auth_admin;
grant execute on function public.reminder_members(text) to service_role;
commit;

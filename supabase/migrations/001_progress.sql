-- Optional personal cloud sync. No account is authorized by this migration.
begin;
create schema hallofox_private;
revoke all on schema hallofox_private from public, anon, authenticated;
grant usage on schema hallofox_private to supabase_auth_admin, service_role;

-- An administrator sets one permitted address before the first sign-in, then
-- pins the verified Supabase UUID. No client can register itself as the owner.
create table hallofox_private.enrollment (
  singleton boolean primary key default true check (singleton),
  email text not null check (email = lower(trim(email)) and email <> '')
);
create table hallofox_private.owner (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null unique references auth.users(id) on delete cascade
);
revoke all on hallofox_private.enrollment, hallofox_private.owner
  from public, anon, authenticated, service_role, supabase_auth_admin;
grant select on hallofox_private.enrollment to supabase_auth_admin;
grant select on hallofox_private.owner to service_role;

-- Register as the Supabase Before User Created Postgres hook. Missing or
-- removed enrollment information always prevents new registrations.
create function hallofox_private.before_user_created(event jsonb)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select case when event#>>'{user,app_metadata,provider}' = 'google'
    and exists (
      select 1 from hallofox_private.enrollment
      where email = lower(event#>>'{user,email}')
    )
    then '{}'::jsonb
    else '{"error":{"http_code":403,"message":"Registration is restricted."}}'::jsonb
  end;
$$;
revoke all on function hallofox_private.before_user_created(jsonb) from public, anon, authenticated, service_role;
grant execute on function hallofox_private.before_user_created(jsonb) to supabase_auth_admin;

-- This helper exposes only the caller's eligibility. Provider is read from
-- server-controlled app_metadata, never the editable user_metadata fields.
create function public.is_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from hallofox_private.owner
    where user_id = auth.uid()
      and auth.jwt()#>>'{app_metadata,provider}' = 'google'
      and coalesce(auth.jwt()->>'is_anonymous', 'false') = 'false'
  );
$$;
revoke all on function public.is_owner() from public, anon, authenticated, service_role;
grant execute on function public.is_owner() to authenticated;

create table public.progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null check (
    jsonb_typeof(data) = 'object'
    and octet_length(data::text) <= 2097152
    and data ?& array['name','level','goal','xp','done','saved','review','resume']
    and data - array['name','level','goal','xp','done','saved','review','resume','lastLesson','awards'] = '{}'::jsonb
    and jsonb_typeof(data->'name') = 'string'
    and char_length(data->>'name') between 1 and 24
    and jsonb_typeof(data->'level') = 'string'
    and data->>'level' in ('A1','A2','B1','B2','C1','C2')
    and data->'goal' in ('10'::jsonb,'20'::jsonb,'30'::jsonb,'50'::jsonb)
    and jsonb_typeof(data->'xp') = 'object'
    and jsonb_typeof(data->'done') = 'array'
    and jsonb_typeof(data->'saved') = 'array'
    and jsonb_typeof(data->'review') = 'array'
    and jsonb_typeof(data->'resume') = 'object'
  ),
  revision integer not null check (revision >= 1)
);
alter table public.progress enable row level security;
revoke all on public.progress from public, anon, authenticated, service_role;
grant select,insert on public.progress to authenticated;
grant update(data,revision) on public.progress to authenticated;
grant select on public.progress to service_role;

create policy read_progress on public.progress for select to authenticated
using (user_id = (select auth.uid()) and (select public.is_owner()));
create policy start_progress on public.progress for insert to authenticated
with check (revision = 1 and user_id = (select auth.uid()) and (select public.is_owner()));
create policy advance_progress on public.progress for update to authenticated
using (user_id = (select auth.uid()) and (select public.is_owner()))
with check (user_id = (select auth.uid()) and (select public.is_owner()));

-- Clients must match their last read revision in WHERE. A concurrent change
-- produces zero rows and must be reconciled before the next write.
create function hallofox_private.check_revision()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.revision is distinct from old.revision + 1 or new.user_id <> old.user_id then
    raise exception 'Invalid progress revision' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function hallofox_private.check_revision() from public, anon, authenticated, service_role;
create trigger check_revision before update on public.progress
for each row execute function hallofox_private.check_revision();
commit;

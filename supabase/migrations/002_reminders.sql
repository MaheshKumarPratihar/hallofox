-- Optional after 001. No row means off. Installing this creates no scheduled jobs.
begin;

create table public.reminders (
  user_id uuid primary key references public.progress(user_id) on delete cascade,
  preference_id uuid not null default gen_random_uuid(),
  channel text not null check (channel in ('email','push')),
  paused boolean not null default false,
  weekdays smallint[] not null check (
    cardinality(weekdays) between 1 and 7 and weekdays <@ array[1,2,3,4,5,6,7]::smallint[]
  ),
  minute_of_day smallint not null check (minute_of_day between 0 and 1439),
  time_zone text not null check (length(time_zone) between 1 and 64),
  subscription jsonb,
  check (
    (channel = 'email' and subscription is null) or
    (channel = 'push' and subscription is not null and length(subscription::text) < 8192
      and coalesce(subscription->>'endpoint', '') like 'https://%'
      and coalesce(subscription#>>'{keys,p256dh}', '') <> ''
      and coalesce(subscription#>>'{keys,auth}', '') <> '')
  )
);
alter table public.reminders enable row level security;
revoke all on public.reminders from public, anon, authenticated, service_role;
grant select,insert,update,delete on public.reminders to authenticated;
grant select,update,delete on public.reminders to service_role;
create policy manage_own_reminders on public.reminders for all to authenticated
using (user_id = (select auth.uid()) and (select public.is_owner()))
with check (
  user_id = (select auth.uid()) and (select public.is_owner())
  and exists (select 1 from pg_catalog.pg_timezone_names z where z.name = time_zone)
);

-- Keep a claim even if the owner turns reminders off and back on the same day.
create table public.reminder_claims (
  user_id uuid not null references public.progress(user_id) on delete cascade,
  study_day date not null,
  primary key(user_id,study_day)
);
alter table public.reminder_claims enable row level security;
revoke all on public.reminder_claims from public, anon, authenticated, service_role;
grant select,insert on public.reminder_claims to service_role;

-- Called exclusively from the authenticated scheduler endpoint. Claims before
-- external delivery guarantee at most one attempt, even if a response is lost.
create function public.claim_reminder(p_owner uuid, p_channel text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  pref public.reminders;
  instant timestamptz := statement_timestamp();
  local_time timestamp;
  delta integer;
  state jsonb;
  points text;
  expires timestamptz;
begin
  if not exists (select 1 from hallofox_private.owner where user_id = p_owner) then return null; end if;
  select * into pref from public.reminders
    where user_id = p_owner and channel = p_channel and not paused for update;
  if not found then return null; end if;
  local_time := instant at time zone pref.time_zone;
  delta := extract(hour from local_time)::int * 60 + extract(minute from local_time)::int - pref.minute_of_day;
  if delta < 0 or delta >= 30 or not (extract(isodow from local_time)::int = any(pref.weekdays)) then
    return null;
  end if;

  select data into state from public.progress where user_id = pref.user_id;
  if jsonb_typeof(state->'xp') is distinct from 'object' then return null; end if;
  points := state->'xp'->>to_char(local_time,'YYYY-FMMM-FMDD');
  if points is not null and points <> '0' then return null; end if;

  insert into public.reminder_claims(user_id,study_day)
    values(pref.user_id,local_time::date) on conflict do nothing;
  if not found then return null; end if;

  expires := least(instant + interval '30 minutes', (local_time::date + 1)::timestamp at time zone pref.time_zone);
  return jsonb_build_object(
    'preference', pref.preference_id, 'subscription', pref.subscription,
    'expires', floor(extract(epoch from expires) * 1000),
    'level', state->'level', 'done', state->'done', 'resume', state->'resume', 'lastLesson', state->'lastLesson'
  );
end;
$$;
revoke all on function public.claim_reminder(uuid,text) from public, anon, authenticated;
grant execute on function public.claim_reminder(uuid,text) to service_role;
commit;

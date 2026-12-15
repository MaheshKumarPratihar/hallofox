-- Disposable, empty PostgreSQL only. Run psql -X -f supabase/tests/local.sql
-- as the local cluster administrator. No network calls, real users or jobs.
\set ON_ERROR_STOP on
do $$ begin
  if to_regnamespace('auth') is not null or exists (
    select from pg_roles where rolname in ('anon','authenticated','service_role','supabase_auth_admin')
  ) then raise exception 'Requires a fresh local PostgreSQL test cluster'; end if;
end $$;

create role anon;
create role authenticated;
create role service_role bypassrls;
create role supabase_auth_admin;
create schema auth;
grant usage on schema auth to authenticated;
create table auth.users (id uuid primary key);
create function auth.jwt() returns jsonb language sql stable as $$
  select nullif(current_setting('request.jwt.claims',true),'')::jsonb
$$;
create function auth.uid() returns uuid language sql stable as $$
  select (auth.jwt()->>'sub')::uuid
$$;
\ir ../migrations/001_progress.sql
\ir ../migrations/002_reminders.sql

begin;
set local plpgsql.check_asserts = on;
insert into auth.users values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
insert into hallofox_private.enrollment(email) values ('owner@example.invalid');
set local role supabase_auth_admin;
do $$ begin
  assert hallofox_private.before_user_created('{"user":{"email":"Owner@example.invalid","app_metadata":{"provider":"google"}}}') = '{}'::jsonb;
  assert hallofox_private.before_user_created('{"user":{"email":"other@example.invalid","app_metadata":{"provider":"google"}}}') ? 'error';
  assert hallofox_private.before_user_created('{"user":{"email":"owner@example.invalid","app_metadata":{"provider":"email"}}}') ? 'error';
  assert hallofox_private.before_user_created('{}') ? 'error';
end $$;
reset role;
delete from hallofox_private.enrollment;
insert into hallofox_private.owner(user_id) values ('00000000-0000-4000-8000-000000000001');
set local role anon;
do $$ begin
  assert not has_table_privilege('public.progress','select');
  assert not has_table_privilege('public.progress','insert');
  assert not has_table_privilege('public.reminders','select');
  assert not has_function_privilege('public.is_owner()','execute');
  assert not has_function_privilege('public.claim_reminder(uuid,text)','execute');
end $$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","app_metadata":{"provider":"google"}}';
do $$
declare
  sample jsonb := '{"name":"Test","level":"A1","goal":30,"xp":{},"done":[],"saved":["w1"],"review":[],"resume":{}}';
  result public.progress;
  local_minute int := (extract(hour from statement_timestamp() at time zone 'UTC')::int*60 +
                       extract(minute from statement_timestamp() at time zone 'UTC')::int);
begin
  assert public.is_owner();
  assert not has_schema_privilege('hallofox_private','usage');
  assert not has_table_privilege('public.progress','delete');
  assert not has_function_privilege('public.claim_reminder(uuid,text)','execute');
  assert not has_table_privilege('public.reminder_claims','insert');
  begin
    insert into public.progress values (auth.uid(),sample,2);
    raise exception 'Rejected initial revision was accepted';
  exception when insufficient_privilege then null;
  end;
  insert into public.progress values (auth.uid(),sample,1) returning * into result;
  assert result.revision = 1 and result.data = sample;
  update public.progress set data = data || '{"level":"B1"}', revision=2
    where user_id=auth.uid() and revision=1 returning * into result;
  assert result.revision = 2 and result.data->>'level' = 'B1';
  update public.progress set data=sample,revision=2 where user_id=auth.uid() and revision=1;
  assert not found, 'A stale device overwrote the new version';
  begin
    update public.progress set revision=4;
    raise exception 'Jumped two revisions';
  exception when check_violation then null;
  end;
  begin
    insert into public.progress values ('00000000-0000-4000-8000-000000000002',sample,1);
    raise exception 'Wrote progress for another account';
  exception when insufficient_privilege then null;
  end;
  insert into public.reminders(user_id,channel,weekdays,minute_of_day,time_zone)
    values (auth.uid(),'email',array[1,2,3,4,5,6,7]::smallint[],local_minute,'UTC');
end $$;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","app_metadata":{"provider":"email"},"user_metadata":{"provider":"google"}}';
do $$ begin
  assert not public.is_owner();
  assert not exists(select from public.progress);
  assert not exists(select from public.reminders);
end $$;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000002","app_metadata":{"provider":"google"}}';
do $$ begin
  assert not public.is_owner();
  assert not exists(select from public.progress);
  assert not exists(select from public.reminders);
  update public.progress set revision=3;
  assert not found;
  delete from public.reminders;
  assert not found;
  begin
    insert into public.progress values (auth.uid(),'{"name":"Other","level":"A1","goal":30,"xp":{},"done":[],"saved":[],"review":[],"resume":{}}',1);
    raise exception 'Second Google identity created a record';
  exception when insufficient_privilege then null;
  end;
end $$;

set local role service_role;
do $$
declare
  owner_id uuid := '00000000-0000-4000-8000-000000000001';
  due int;
begin
  select minute_of_day into strict due from public.reminders;
  update public.reminders set paused=true;
  assert public.claim_reminder(owner_id,'email') is null;
  update public.reminders set paused=false, minute_of_day=(due+720)%1440;
  assert public.claim_reminder(owner_id,'email') is null;
  update public.reminders set minute_of_day=due;
  assert public.claim_reminder(owner_id,'push') is null;
  assert public.claim_reminder(owner_id,'email')->>'level' = 'B1';
  assert public.claim_reminder(owner_id,'email') is null;
  update public.reminders set channel='push',
    subscription='{"endpoint":"https://example.invalid","keys":{"auth":"test","p256dh":"test"}}';
  assert public.claim_reminder(owner_id,'push') is null;
  assert (select count(*)=1 from public.reminder_claims);
end $$;
reset role;
-- Simulate a fresh day with a completed lesson, then revoke the owner.
delete from public.reminder_claims;
update public.progress set data=jsonb_set(data,'{xp}',jsonb_build_object(
  to_char(statement_timestamp() at time zone 'UTC','YYYY-FMMM-FMDD'),10)),revision=3;
set local role service_role;
do $$ begin
  assert public.claim_reminder('00000000-0000-4000-8000-000000000001','push') is null;
  assert not exists (select from public.reminder_claims);
end $$;
reset role;
update public.progress set data=jsonb_set(data,'{xp}','{}'), revision=4;
delete from hallofox_private.owner;
set local role service_role;
do $$ begin
  assert public.claim_reminder('00000000-0000-4000-8000-000000000001','push') is null;
end $$;
rollback;
\echo 'Passed owner enrollment, RLS, stale-write and daily reminder checks'

-- Upgrade an existing project. Keep the fixture and all test data local.
alter table auth.users
  add column email text,
  add column raw_app_meta_data jsonb,
  add column email_confirmed_at timestamptz,
  add column is_anonymous boolean not null default false;
insert into auth.users(id,email,raw_app_meta_data,email_confirmed_at)
  values ('00000000-0000-4000-8000-000000000001','First@example.invalid','{"provider":"google"}',now());
insert into hallofox_private.owner(user_id) select id from auth.users;
insert into hallofox_private.enrollment(email) values ('friend@example.invalid');
insert into public.progress select id,
  '{"name":"First","level":"A1","goal":30,"xp":{},"done":[],"saved":["w1"],"review":[],"resume":{}}',7
  from auth.users;
\ir ../migrations/003_members.sql
\ir members.sql

-- Simulate one cloud account whose sync had been revoked before the upgrade.
alter table auth.users add column banned_until timestamptz, add column deleted_at timestamptz;
insert into auth.users(id,email,raw_app_meta_data,email_confirmed_at)
  values ('00000000-0000-4000-8000-000000000002','friend@example.invalid','{"provider":"google"}',now());
insert into public.progress select '00000000-0000-4000-8000-000000000002',data,1 from public.progress;
delete from hallofox_private.members where spot=2;
\ir ../migrations/004_google_signup.sql
\ir google_signup.sql

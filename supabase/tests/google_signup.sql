-- Included by local.sql in a disposable cluster after migration 004.
begin;
set local plpgsql.check_asserts = on;

set local role supabase_auth_admin;
do $$ begin
  assert hallofox_private.before_user_created('{"user":{"email":"new@example.invalid","app_metadata":{"provider":"google"}}}') = '{}'::jsonb;
  assert hallofox_private.before_user_created('{"user":{"app_metadata":{"provider":"email"},"user_metadata":{"provider":"google"}}}') ? 'error';
  assert hallofox_private.before_user_created('{"user":{"app_metadata":{"provider":"google"},"is_anonymous":true}}') ? 'error';
  assert hallofox_private.before_user_created('{}') ? 'error';
end $$;
reset role;

-- Simulate Auth with and without a configured hook. No admin enrollment writes.
insert into auth.users(id,email,raw_app_meta_data,email_confirmed_at)
  select gen_random_uuid(), 'learner' || n || '@example.invalid', '{"provider":"google"}', now()
  from generate_series(1,25) n;
insert into auth.users(id,email,raw_app_meta_data,email_confirmed_at) values
  ('00000000-0000-4000-8000-000000000003','New@example.invalid','{"provider":"google"}',now()),
  (gen_random_uuid(),'pending@example.invalid','{"provider":"google"}',null),
  (gen_random_uuid(),'other@example.invalid','{"provider":"email"}',now());
do $$ begin
  assert (select count(*)=27 from hallofox_private.owner);
  assert not exists (select from hallofox_private.owner where email in
    ('pending@example.invalid','other@example.invalid','friend@example.invalid'));
end $$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000002","app_metadata":{"provider":"google"}}';
do $$ begin
  assert not public.is_owner(), 'The migration restored a previously revoked profile';
  assert not exists (select from public.progress);
end $$;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000003","app_metadata":{"provider":"google"}}';
do $$ begin
  assert public.is_owner(), 'A new learner cannot sync';
  assert not has_schema_privilege('hallofox_private','usage');
  assert not has_function_privilege('public.reminder_members(text)','execute');
  assert not exists (select from public.progress);
  update public.progress set revision=8;
  assert not found;
  insert into public.progress values (auth.uid(),
    '{"name":"New","level":"A2","goal":30,"xp":{},"done":[],"saved":[],"review":[],"resume":{}}',1);
  insert into public.reminders(user_id,channel,weekdays,minute_of_day,time_zone)
    values (auth.uid(),'email',array[1,2,3,4,5,6,7]::smallint[],0,'UTC');
end $$;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","app_metadata":{"provider":"google"}}';
do $$ begin
  assert (select count(*)=1 and min(revision)=7 from public.progress);
  assert not exists (select from public.reminders);
  delete from public.reminders;
  assert not found;
end $$;

set local role service_role;
do $$ begin
  assert (select email='new@example.invalid' from public.reminder_members('email'));
end $$;
reset role;
update auth.users set banned_until=now()+interval '1 hour' where email='New@example.invalid';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000003","app_metadata":{"provider":"google"}}';
do $$ begin
  assert not public.is_owner();
  assert not exists (select from public.progress);
  assert not exists (select from public.reminders);
end $$;
set local role service_role;
do $$ begin
  assert not exists (select from public.reminder_members('email'));
end $$;
reset role;
update auth.users set banned_until=null, deleted_at=now() where email='New@example.invalid';
do $$ begin
  assert not exists (select from hallofox_private.owner where email='new@example.invalid');
end $$;
rollback;
\echo 'Passed self-service Google registration beyond ten users, profile privacy and revocation'

-- Included by local.sql in a fresh disposable cluster only.
begin;
set local plpgsql.check_asserts = on;
do $$ begin
  assert (select count(*)=2 from hallofox_private.members);
  assert (select user_id is not null from hallofox_private.members where spot=1);
  assert (select user_id is null from hallofox_private.members where spot=2);
  insert into hallofox_private.members(spot,email)
    select n, 'friend' || n || '@example.invalid' from generate_series(3,10) n;
  begin
    insert into hallofox_private.members(spot,email) values (11,'extra@example.invalid');
    raise exception 'An eleventh spot was reserved';
  exception when check_violation then null;
  end;
  begin
    insert into hallofox_private.members(spot,email) values (10,'extra@example.invalid');
    raise exception 'A spot was reused';
  exception when unique_violation then null;
  end;
end $$;

set local role supabase_auth_admin;
do $$ begin
  assert hallofox_private.before_user_created('{"user":{"email":"Friend@example.invalid","app_metadata":{"provider":"google"}}}') = '{}'::jsonb;
  assert hallofox_private.before_user_created('{"user":{"email":"first@example.invalid","app_metadata":{"provider":"google"}}}') ? 'error';
  assert hallofox_private.before_user_created('{"user":{"email":"other@example.invalid","app_metadata":{"provider":"google"}}}') ? 'error';
  assert hallofox_private.before_user_created('{"user":{"email":"friend@example.invalid","app_metadata":{"provider":"email"}}}') ? 'error';
  assert hallofox_private.before_user_created('{}') ? 'error';
end $$;
reset role;
-- Even if Auth ran the hook earlier, only one matching Google identity can bind.
do $$ begin
  begin
    insert into auth.users(id,email,raw_app_meta_data)
      values (gen_random_uuid(),'friend@example.invalid','{"provider":"email"}');
    raise exception 'Wrong provider occupied an invitation';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into auth.users(id,email,raw_app_meta_data)
      values (gen_random_uuid(),'stranger@example.invalid','{"provider":"google"}');
    raise exception 'Uninvited identity registered';
  exception when insufficient_privilege then null;
  end;
  insert into auth.users(id,email,raw_app_meta_data)
    values ('00000000-0000-4000-8000-000000000002','Friend@example.invalid','{"provider":"google"}');
  begin
    insert into auth.users(id,email,raw_app_meta_data)
      values (gen_random_uuid(),'friend@example.invalid','{"provider":"google"}');
    raise exception 'An invitation was claimed twice';
  exception when insufficient_privilege then null;
  end;
  insert into auth.users(id,email,raw_app_meta_data,email_confirmed_at)
    select gen_random_uuid(),email,'{"provider":"google"}',now() from hallofox_private.members where spot>=3;
  assert (select count(user_id)=10 from hallofox_private.members);
  assert (select count(*)=9 from hallofox_private.owner), 'Unconfirmed address has access';
end $$;

set local role anon;
do $$ begin
  assert not has_function_privilege('public.reminder_members(text)','execute');
  assert not has_schema_privilege('hallofox_private','usage');
end $$;
reset role;
update auth.users set email_confirmed_at=now() where email_confirmed_at is null;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","app_metadata":{"provider":"google"}}';
do $$ begin
  assert public.is_owner();
  assert (select count(*)=1 and min(revision)=7 from public.progress);
  assert not has_function_privilege('public.reminder_members(text)','execute');
  assert not has_schema_privilege('hallofox_private','usage');
  insert into public.reminders(user_id,channel,weekdays,minute_of_day,time_zone)
    values (auth.uid(),'email',array[1,2,3,4,5,6,7]::smallint[],0,'UTC');
end $$;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000002","app_metadata":{"provider":"google"}}';
do $$ begin
  assert public.is_owner();
  assert not exists (select from public.progress);
  assert not exists (select from public.reminders);
  update public.progress set revision=8;
  assert not found;
  delete from public.reminders;
  assert not found;
  insert into public.progress values (auth.uid(),
    '{"name":"Friend","level":"C1","goal":20,"xp":{},"done":[],"saved":[],"review":[],"resume":{}}',1);
  update public.progress set revision=2 where revision=1;
  assert found;
  update public.progress set revision=2 where revision=1;
  assert not found;
  insert into public.reminders(user_id,channel,weekdays,minute_of_day,time_zone)
    values (auth.uid(),'email',array[1,2,3,4,5,6,7]::smallint[],0,'UTC');
  assert (select count(*)=1 from public.reminders);
end $$;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000002","app_metadata":{"provider":"google"},"is_anonymous":true}';
do $$ begin
  assert not public.is_owner();
  assert not exists (select from public.progress);
end $$;
set local role service_role;
do $$
declare
  first_id uuid := '00000000-0000-4000-8000-000000000001';
  friend_id uuid := '00000000-0000-4000-8000-000000000002';
begin
  update public.reminders set minute_of_day = extract(hour from statement_timestamp() at time zone 'UTC')::int*60
    + extract(minute from statement_timestamp() at time zone 'UTC')::int;
  assert (select count(*)=2 from public.reminder_members('email'));
  assert (select email='friend@example.invalid' from public.reminder_members('email') where user_id=friend_id);
  assert public.claim_reminder(friend_id,'email')->>'level'='C1';
  assert public.claim_reminder(first_id,'email')->>'level'='A1';
  assert public.claim_reminder(friend_id,'email') is null;
  assert (select count(*)=2 from public.reminder_claims);
  update public.reminders set channel='push',
    subscription='{"endpoint":"https://example.invalid","keys":{"auth":"test","p256dh":"test"}}'
    where user_id=first_id;
  assert (select email is null from public.reminder_members('push'));
  begin
    update public.reminders set channel='push',
      subscription='{"endpoint":"https://example.invalid","keys":{"auth":"test","p256dh":"test"}}'
      where user_id=friend_id;
    raise exception 'Two accounts claimed the same push endpoint';
  exception when unique_violation then null;
  end;
end $$;
reset role;
delete from public.reminder_claims;
update auth.users set email='changed@example.invalid' where email='Friend@example.invalid';
do $$ begin
  assert not exists (select from public.reminder_members('email'));
end $$;
update auth.users set email='Friend@example.invalid' where email='changed@example.invalid';
delete from hallofox_private.members where spot=2;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000002","app_metadata":{"provider":"google"}}';
do $$ begin
  assert not public.is_owner();
  assert not exists (select from public.progress);
  assert not exists (select from public.reminders);
end $$;
set local role service_role;
do $$ begin
  assert public.claim_reminder('00000000-0000-4000-8000-000000000002','email') is null;
  assert not exists (select from public.reminder_members('email'));
  assert (select count(*)=2 from public.progress), 'Revoking access lost progress';
end $$;
rollback;
\echo 'Passed upgrade, ten registrations, access isolation, per-user reminders and revocation'

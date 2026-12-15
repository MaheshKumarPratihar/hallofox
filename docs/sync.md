# Optional owner-only sync

Hallofox works without a Supabase project. Leave the two Supabase build variables blank for device-only study. The website itself remains accessible to anyone who can reach its URL. The rules below protect the learner’s records. They do not make a public course private.

Use a separate test project for verification. Applying migrations, connecting identity providers, publishing the web build and enabling reminders are separate actions. Export the current profile before changing environments.

## 1. Prepare a private backend

1. Create a Supabase project on the free plan. In Auth, disable new registrations, anonymous sign-ins and all providers except Google. Keep registrations disabled while preparing the enrollment check.
2. Run [001_progress.sql](../supabase/migrations/001_progress.sql) once as the database administrator. Keep `hallofox_private` out of the Data API’s exposed schemas. The app reads and updates its own record through `public.progress`. The table starts empty and the owner list is empty.
3. In the private project SQL editor, replace the example address with the single Google account you intend to use. Do not commit the real value.

```sql
insert into hallofox_private.enrollment (email)
values (lower('owner@example.invalid'));
```

4. In Auth Hooks, register `hallofox_private.before_user_created` as a Postgres [Before User Created hook](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook). Only Supabase Auth can execute that hook. It denies other addresses and providers. The app cannot change the approved address or approve itself.

## 2. Connect Google and the website

1. Follow [Supabase’s Google sign-in guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google). Configure the consent screen and a **Web application** OAuth client in Google Auth Platform. Restrict testing to the intended Google account.
2. Use the site’s HTTPS origin as an authorized JavaScript origin. Use the exact callback shown by Supabase under the Google provider as Google's authorized redirect URI. It typically ends in `/auth/v1/callback` on your Supabase hostname.
3. Store the Google client ID and secret in Supabase’s Google provider configuration. Under Supabase URL Configuration, set the website as Site URL and allow the precise URL the app returns to. Add a local development URL only in a test project. Avoid wildcard origins. See [return URL configuration](https://supabase.com/docs/guides/auth/redirect-urls).
4. Set `NEXT_PUBLIC_SUPABASE_URL` to the project URL and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to its [publishable key](https://supabase.com/docs/guides/getting-started/api-keys). Use the host’s build settings or a local ignored `web/.env.local` and rebuild. Both values are visible in the static site. Never put a database password, Google secret, service-role key, job token or push private key there.

## 3. Enroll the owner

Temporarily allow registrations **after** enabling the hook. Sign in once using the approved Google account. At this point Auth creates the identity, but the app still has no access to progress. A denied sync at this point is expected. Disable new registrations again immediately and verify the identity and address in Supabase Auth.

Run this enrollment transaction in the project SQL editor. It accepts exactly one matching, confirmed Google identity. If it raises an error, review the provider, enrollment address and user status before trying again.

```sql
do $$
declare
  approved_id uuid;
begin
  select u.id into strict approved_id
    from auth.users u
    join hallofox_private.enrollment e on e.email = lower(u.email)
    where u.raw_app_meta_data->>'provider' = 'google'
      and u.email_confirmed_at is not null;
  insert into hallofox_private.owner(user_id) values (approved_id);
  delete from hallofox_private.enrollment;
end;
$$;
```

Leave sign-ups disabled. The empty enrollment table also makes the hook reject new registrations. Sign in again and confirm that only the owner can sync. The private owner record pins the authenticated UUID. The [row-level policies](https://supabase.com/docs/guides/database/postgres/row-level-security) also require Google’s provider claim and reject anonymous sessions. A matching email in editable profile fields grants no access.

Optional [reminders](reminders.md) use migration 002 after 001. Create the first synced progress record before saving a reminder schedule.

## 4. Sync behavior and verification

The client sends a validated raw study profile, separate from exported backup metadata. Initial writes insert revision 1. Later writes match the owner UUID and the last read revision and advance it by exactly one. A stale write returns no rows. Fetch the latest record and reconcile before retrying. Do not clear the pending state on an error. A duplicate-key response on initial insert likewise requires a fresh read.

Run [the isolated SQL checks](../supabase/tests/local.sql) in a **fresh disposable PostgreSQL cluster only**, as its administrator. The fixture creates test roles, stand-ins for Supabase Auth and both schemas. It refuses to run when the Auth schema or standard Supabase roles already exist. The scripts must remain in their relative locations. Running this command in an existing production database is inappropriate.

```sh
psql -X -v ON_ERROR_STOP=1 -f supabase/tests/local.sql
```

The fixture exercises the enrollment hook, signed-out access, a second Google identity, a non-Google session, owner reads and writes, stale updates, repeat reminder attempts, synced XP and revocation. It does not contact Google, Supabase or a delivery provider.

In a test deployment verify these end-to-end cases before relying on cloud sync.

- Open the app signed out and as another Google account. Neither should see or change the owner's progress, reminders or device subscription.
- On two devices sync a single unfinished lesson and a bookmark. Finish the lesson offline on one device and change the bookmark on the other. Reconnect and verify one completion, one XP award and the intended bookmark. Repeat with conflicting changes to the same unfinished lesson and check the conflict choice.
- Disable the network during a save. Confirm that local progress survives restart, the interface reports pending changes and reconnecting does not duplicate XP. Sign out and ensure the guest profile stays separate.
- Keep a dated backup on another device. Test restoring it in a fresh browser without signing in.

## Recovery

If a host or account goes away, use the portable copy and your last verified export. To stop cloud writes, disable sign-ups, pause reminders, export progress, and remove the approved UUID from `hallofox_private.owner` as the database administrator. This revokes further access while preserving the original progress row. Do not delete the Auth user as a rollback step. Its deletion cascades to associated records. Rebuild without the public Supabase variables to return to device-only use. Restore the last compatible site release and re-enroll only a verified identity when resuming.

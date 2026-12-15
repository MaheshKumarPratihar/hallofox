# Google sign-in for a group of friends

You can reserve ten spots, including your own. Only approved Google addresses can register. Each learner can sync their own progress and choose their own reminders. You can add friends later. A spot reserves access without sending anyone an email.

The public site and the downloadable edition also support guest study. Anyone who can reach the site can see its lessons. Group membership controls cloud accounts and data. For private study on a shared computer, use separate browser profiles. Signing out switches to guest mode and leaves offline saves on disk.

## 1. Prepare Supabase

Use a dedicated Hallofox project. This setup restricts **all new Auth users in that project**. Before upgrading a working installation, export progress and pause existing reminder jobs.

1. Open **Authentication → Sign In / Providers**. Temporarily turn off **Allow new users to sign up**. Disable anonymous sign-ins and all providers except Google.
2. In **SQL Editor**, run the following files **once each in order**. Skip files you already applied. If the public schema shows only the three-column `progress` table from step 001, start with 002. Keep `hallofox_private` out of the Data API’s exposed schemas.

| File | Result |
| --- | --- |
| [001_progress.sql](../supabase/migrations/001_progress.sql) | Creates the original progress table and access policies. |
| [002_reminders.sql](../supabase/migrations/002_reminders.sql) | Adds the reminder tables used by 003. No messages or jobs start. |
| [003_members.sql](../supabase/migrations/003_members.sql) | Upgrades registration and sync to a group, preserving the original owner, a pending invitation and existing progress. |

3. Under **Authentication → Hooks**, enable the [Before User Created Postgres hook](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook). Choose schema `hallofox_private` and function `before_user_created`. If already enabled, the function was updated in place. The hook rejects other emails and providers. The database also checks the invitation when Auth creates the user.

## 2. Reserve your spots

In **SQL Editor**, check the current reservations. Keep this information private.

```sql
select spot, email, user_id is not null as registered
from hallofox_private.members order by spot;
```

If no spots are reserved, replace the example address with your Google email and run the following once. If your email is already listed, keep its existing spot.

```sql
insert into hallofox_private.members (spot, email)
values (1, lower(trim('you@example.invalid')));
```

Add your friends the same way, using a different free number from 1 to 10 for each. You can add one at a time or several together. Use the exact email Google returns for each account.

```sql
insert into hallofox_private.members (spot, email) values
  (2, lower(trim('friend-one@example.invalid'))),
  (3, lower(trim('friend-two@example.invalid')));
```

Each email and spot must be unique. Only add addresses in the private dashboard. Leave `user_id` blank for new accounts. For an account already in **Authentication → Users** before approval, see [restoring access](#restoring-access). The previous one-person enrollment procedure is retired.

## 3. Connect Google and the website

1. Open **Authentication → Sign In / Providers → Google**. Copy the callback URL. It normally looks like `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Follow [Supabase’s Google sign-in guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google). Configure a **Web application** OAuth client in [Google Auth Platform](https://console.cloud.google.com/auth/overview). For a testing app, add the invited accounts to your test audience. Keep the Supabase invitation check enabled independently of Google's audience settings.
3. For local testing, add `http://localhost:3000` as a JavaScript origin in Google. Paste the **Supabase callback URL** as the authorized redirect URI. Store the Google client ID and secret in the Supabase Google provider panel, then enable Google.
4. In Supabase **Authentication → URL Configuration**, set the Site URL and allow the precise return URL `http://localhost:3000/` during local testing. For hosting, set Site URL to the real HTTPS site and add the exact return URL with a trailing slash. Add the HTTPS origin in Google. Remove unused test URLs and avoid wildcards. See [return URL configuration](https://supabase.com/docs/guides/auth/redirect-urls).
5. In your host’s build settings or ignored `web/.env.local`, set the two public variables. Find them in the project’s **Connect** panel or **Settings → API Keys**. Use a [publishable key](https://supabase.com/docs/guides/getting-started/api-keys). Never enter a database password, Google client secret, service-role key, job token or push private key in a web build.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Restart `npm run dev` from `web` or rebuild the static site after changing the variables. The portable HTML always uses device-only study.

## 4. Register and check sync

1. Once your address is reserved and the hook is enabled, turn **Allow new users to sign up** back on. Leave it on while friends register. You may turn it off between invitations.
2. Open **Profile → Sign in with Google**. Use the approved account. The first sign-in binds the spot to the Auth user ID. A confirmed matching Google identity can sync immediately. **Synced** and one row in `public.progress` confirm the first save. In **Profile → Backups**, import device-only study only if it belongs to you.
3. Give friends the hosted website URL. Each uses **Sign in with Google** to register. They need no Supabase or GitHub dashboard access. Keep your local URL for testing on your own computer.
4. Verify a second approved account starts with a separate profile. Check that a bookmark and XP from the first account remain private. An unlisted Google account should fail to register. If sign-in fails, check the exact address, Google audience, return URLs, sign-up switch and active hook.

[Reminders](reminders.md) need additional configuration and consent. Leave them off until the optional jobs are ready.

## Managing access

To cancel an invitation or revoke one member’s sync and future reminder claims, verify the spot and email, then remove that reservation. This frees the spot and preserves progress. An existing Auth identity may still sign in but loses cloud access. Already downloaded data and messages already in transit cannot be recalled.

```sql
delete from hallofox_private.members
where spot = 2 and email = lower('friend-one@example.invalid')
returning spot;
```

To stop all new registrations, disable sign-ups in Supabase. An existing approved user can keep syncing. To increase the group size, change the `members_spot_range` constraint in a new migration and update the database tests and scheduler capacity checks.

### Restoring access

For an existing verified Google account, confirm the Auth user ID and email in **Authentication → Users** first. Use an unused spot and replace both placeholders in the private SQL editor. Check that one row was returned. Review any saved schedule before restoring access because reminder delivery can resume.

```sql
insert into hallofox_private.members (spot, email, user_id)
select 2, lower(email), id from auth.users
where id = '<verified-uuid>'::uuid
  and lower(email) = lower('friend-one@example.invalid')
  and email_confirmed_at is not null and not is_anonymous
  and raw_app_meta_data->>'provider' = 'google'
returning spot;
```

## Verification and recovery

The [row-level policies](https://supabase.com/docs/guides/database/postgres/row-level-security) check both active membership and the authenticated user ID for each progress record and schedule. A member can only manage their own data. Database administrators retain privileged access. Changing an editable profile field grants no access. Each write matches the last revision and advances by one. Stale writes trigger a new read and reconciliation.

Run [the isolated SQL checks](../supabase/tests/local.sql) in a **fresh disposable PostgreSQL cluster only**, as its administrator. The fixture creates test roles, stand-ins for Supabase Auth and test data. Never paste the tests into a Supabase project.

```sh
psql -X -v ON_ERROR_STOP=1 -f supabase/tests/local.sql
```

The fixture covers upgrades, all ten spots, a rejected eleventh, signup races, cross-account isolation, stale revisions, per-person reminders and revocation. Test real Google sign-in separately. On two devices using the same account, complete a lesson offline on one device and change a bookmark on the other. Reconnect and verify one completion, one XP award and the intended bookmark. Conflicting edits to unfinished steps should prompt a choice.

For recovery, pause reminder jobs, disable new registrations and rebuild without the Supabase variables to resume guest-only study. Revoke individual reservations to stop cloud access from older clients. Keep the last working site and separate private exports. Deleting Auth users cascades to associated records. Use the portable HTML and the last verified export if hosting is unavailable.

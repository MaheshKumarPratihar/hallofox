# Continue with Google

Anyone with a Google account can select **Sign in → Continue with Google**. The first successful sign-in creates an account. Returning learners get their own saved progress. Nobody needs an invitation, a reserved spot, or dashboard access to register. Hallofox has no user-count limit. [Supabase plan quotas](https://supabase.com/pricing) and provider limits still apply.

The site also supports guest study. Guest progress stays on that browser unless the learner chooses **Profile → Backups → Import device-only progress**. Signing out leaves offline saves on disk. Use separate browser profiles on shared computers.

## 1. Set up the database once

Use a dedicated Hallofox Supabase project. For an existing installation, back up your progress and pause any old reminder jobs. In **Authentication → Sign In / Providers**, keep new registrations off until setup is complete. Disable anonymous sign-ins and all providers except Google.

Open **SQL Editor → New query**. Run the entire `Hallofox-google-setup.sql` file. It handles a new project or an earlier Hallofox installation, including the friends-only version. The final result should say **Ready for Google sign-in**. This confirms the schema is ready. You still need to connect Google and configure the site.

To generate the same file locally from the repository root, use Node.js.

```sh
node supabase/setup.mjs > ../Hallofox-google-setup.sql
```

If you manage SQL migrations yourself, apply the missing files in order instead. Never rerun individual migrations.

| Migration | Purpose |
| --- | --- |
| [001](../supabase/migrations/001_progress.sql) | Creates progress records and row-level access policies. |
| [002](../supabase/migrations/002_reminders.sql) | Creates reminder settings and daily claims. No jobs start. |
| [003](../supabase/migrations/003_members.sql) | Reproduces the previous group schema for compatibility. |
| [004](../supabase/migrations/004_google_signup.sql) | Removes the invitation trigger, retires the ten-spot list and enables self-service Google accounts. |

Keep `hallofox_private` out of the Data API’s exposed schemas. There is no need to enter any email in SQL or install an Auth hook. If you already enabled the Hallofox **Before User Created** hook, the upgrade updates it in place to accept Google sign-ups. The earlier `members` list becomes a private archive.

## 2. Connect Google and Supabase

1. In Supabase, open **Authentication → Sign In / Providers → Google**. Copy the exact callback URL. It normally looks like `https://<project-ref>.supabase.co/auth/v1/callback`.
2. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), configure branding and an **External** audience. Request only the basic sign-in scopes for OpenID, email and profile. [Google’s audience guide](https://support.google.com/cloud/answer/15549945) explains the testing exception for these scopes and publishing for general use.
3. Create a **Web application** OAuth client. For local development with hosted Supabase, use `http://localhost:3000` as a JavaScript origin. Add the exact hosted HTTPS origin once you have one. Use the **Supabase callback URL** from step 1 as Google's authorized redirect URI.
4. Save the Google client ID and secret in the Supabase Google provider panel. Enable Google. See [Supabase’s Google sign-in guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).
5. In **Authentication → URL Configuration**, set the Site URL and allow the website’s exact return URL, including its trailing slash. Use `http://localhost:3000/` during local testing. For hosting, set Site URL to the real HTTPS website and allow its exact root URL. Remove unused test URLs and avoid wildcards. See [return URL configuration](https://supabase.com/docs/guides/auth/redirect-urls).
6. In **Authentication → Sign In / Providers**, enable **Allow new users to sign up**. Keep the email/password provider and anonymous sign-ins off. No test-user list is required by Hallofox.

## 3. Connect the website

Find the project URL and [publishable key](https://supabase.com/docs/guides/getting-started/api-keys) in Supabase **Connect** or **Settings → API Keys**. Set these public variables in your hosting build settings or ignored `web/.env.local`.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Never use a database password, Google client secret, service-role key, job token or push private key in a web build. Restart `npm run dev` from `web` or rebuild the static site after changing the variables. If **Sign in** is missing, check the two variables and the build. The portable HTML always uses device-only study.

## 4. Verify registration and sync

- In the configured website choose **Sign in → Continue with Google**. The account should appear under **Authentication → Users**. The first successful sync creates a row in `public.progress`. Check for **Synced** in Profile.
- Save a bookmark, sign out, then sign in again with the same account. Verify the bookmark returns. A different Google account should see a separate profile with its own progress and reminder settings.
- Try the same account on two devices. Finish a lesson offline on one device and change a bookmark on the other. Reconnect and verify one completion, one XP award and the intended bookmark. Conflicting edits to unfinished steps should prompt a choice.
- [Reminders](reminders.md) need additional configuration and consent. Leave them off until the optional jobs are ready.

## Access and recovery

Supabase Auth creates the identity. The [row-level policies](https://supabase.com/docs/guides/database/postgres/row-level-security) check the authenticated UUID on every progress record and schedule. The shared eligibility check requires a verified Google email and rejects anonymous, banned, suspended or deleted accounts. Changing a display name cannot change who owns a record. Database administrators retain privileged access.

The upgrade preserves existing verified profiles and keeps previously revoked progress records suspended in `hallofox_private.suspended_profiles`. Banning a user in Supabase blocks future cloud access and reminder claims. Already downloaded data and messages in transit cannot be recalled.

To pause new registrations, turn off **Allow new users to sign up**. Existing users can still sign in. To return to guest-only study, pause reminder jobs and rebuild without the Supabase variables. Keep the last working site and separate private exports. Deleting Auth users cascades to associated records. Use the portable HTML and the last verified export if hosting is unavailable.

Run [the isolated database checks](../supabase/tests/local.sql) in a **fresh disposable PostgreSQL cluster only**, as its administrator. The fixture creates test roles, stand-ins for Auth and test data. Never paste the tests into a Supabase project.

```sh
psql -X -v ON_ERROR_STOP=1 -f supabase/tests/local.sql
```

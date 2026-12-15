# Optional owner reminders

Reminders start off. You can study, export and restore without enabling them. Installing the migration schedules nothing. Email needs a separate permission in your Google account. Phone notifications need permission from the browser on the chosen phone. These optional jobs depend on external providers and their quotas.

## How delivery works

After an owner signs in and syncs, settings can select **Off**, **Phone notification** or **Email**. Choose weekdays, an approximate time and an IANA time zone such as `Europe/Vilnius`. **Pause** keeps the schedule. **Turn off reminders** deletes it once the server confirms the change. To replace a phone, enable notifications again from the new device.

A server check can claim the current day only in the first 30 minutes from the chosen time and before local midnight. It skips days with positive synced XP. An offline completion cannot suppress a message until it syncs. A unique claim covers both channels and survives a change of settings, retries and repeated daylight-saving hours. Delivery failures after the claim skip the day. There is no catch-up queue. A phone may receive a message already dispatched before a pause or sign-out. Turn reminders off before giving a device away.

## Common server setup

Use an isolated test project first. Publishing a function and scheduling a job are separate actions requiring the owner's approval.

1. Complete owner-only Google sign-in and progress sync. Apply `supabase/migrations/002_reminders.sql` after 001. The migration expects `public.is_owner()` and `public.progress`. Only the owner can manage one schedule. The server role needs read access to progress and exclusive access to the daily claim procedure.
2. In [Supabase function secrets](https://supabase.com/docs/guides/functions/secrets), set `REMINDER_OWNER_ID` to the owner's Supabase Auth UUID and `REMINDER_SITE_URL` to the HTTPS app address, including its path if applicable. Set only the channel secrets you use. Generate independent random 32-byte tokens, for example with `openssl rand -hex 32`. Never enter private keys or job tokens in the web build.
3. Deploy with `supabase functions deploy reminders --no-verify-jwt`. The two schedulers do not have user sessions. The function itself rejects requests unless they are POST requests with the correct channel and matching private token. Only this function uses the platform-supplied server key. The endpoint is `https://<project-ref>.supabase.co/functions/v1/reminders`.
4. Keep both channel jobs disabled until you are ready to receive real messages. After course title changes run `node --experimental-strip-types ../supabase/functions/reminders/generate-titles.mjs` from `web`, then update the function. Lesson links use `?lesson=A1-0`, and the settings link uses `?settings=reminders`.

## Email

Store one random token as `EMAIL_JOB_SECRET` in Supabase. In a private, owner-controlled Google Apps Script, set script properties `ENDPOINT`, `EMAIL_JOB_SECRET` and `OWNER_EMAIL`. Use the function URL and the matching token. The recipient stays in your script. Protect edit access because editors can access these properties. No email addresses are supplied by the website.

```js
function checkHallofox() {
  const values = PropertiesService.getScriptProperties().getProperties();
  if (!values.OWNER_EMAIL || !values.EMAIL_JOB_SECRET || !values.ENDPOINT) return;
  if (MailApp.getRemainingDailyQuota() < 1) return;
  const response = UrlFetchApp.fetch(values.ENDPOINT, {
    method: "post", followRedirects: false, muteHttpExceptions: true,
    headers: {
      "x-reminder-channel": "email",
      "x-reminder-token": values.EMAIL_JOB_SECRET
    }
  });
  if (response.getResponseCode() !== 200) return;
  const note = JSON.parse(response.getContentText());
  if (!note.url || !note.settings || !note.title || !(note.expires > Date.now())) return;
  MailApp.sendEmail(values.OWNER_EMAIL, "A little German today?",
    ["Your next Hallofox lesson", note.title, note.url, "",
     "Pause or turn off reminders", note.settings].join("\n"));
}
```

With the schedule still off, authorize the script under the owner's Google account. Then add an [installable time trigger](https://developers.google.com/apps-script/guides/triggers/installable) for `checkHallofox` every ten minutes. [MailApp](https://developers.google.com/apps-script/reference/mail/mail-app) can send email only after separate permission. Do not deploy the script as a web app.

## Phone notifications

1. Generate a VAPID key pair once on a trusted computer using the [Web Push CLI](https://github.com/web-push-libs/web-push). Store `VAPID_PRIVATE_KEY`, `VAPID_PUBLIC_KEY` and an independent `PUSH_JOB_SECRET` as function secrets. Put only the public key in `NEXT_PUBLIC_VAPID_PUBLIC_KEY` when building the website. Changing keys requires fresh device enrollment.
2. Enable Supabase Cron, Vault and pg_net. In Vault set `hallofox_push_url` to the function URL and `hallofox_push_token` to the matching push job token. Follow the [Supabase scheduling guide](https://supabase.com/docs/guides/functions/schedule-functions). Once approved, schedule the following job. It reads secrets at runtime.

```sql
select cron.schedule('hallofox-push', '*/10 * * * *', $job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'hallofox_push_url'),
    headers := jsonb_build_object(
      'x-reminder-channel', 'push',
      'x-reminder-token', (select decrypted_secret from vault.decrypted_secrets where name = 'hallofox_push_token')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
$job$);
```

3. Open the hosted site over HTTPS on the phone and allow notifications only when prompted after tapping **Enable reminders**. On [iOS or iPadOS 16.4 and later](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), first add the site to the Home Screen and launch it there. The function accepts Google FCM, Mozilla and Apple push endpoints. An expired endpoint reporting HTTP 404 or 410 removes its schedule. A denied permission never automatically switches to email.

## Verify and roll back

From `web`, run `node --experimental-strip-types --test test/reminders.test.mjs` to check lesson targeting, push destinations and notification handling. No messages are sent by this test.

In an isolated project, test signed-out and second-account access denial. Verify that only the owner can change a schedule and only the service role can call `claim_reminder`. Confirm that wrong tokens return 401 before a claim. Use a disposable synced profile and fake delivery for database checks. Set the current weekday and minute, then check one claim, a second job, a channel switch and a pause. Only the first claim should succeed. Repeat with a fresh test date and synced XP, a schedule more than 30 minutes late and an absent settings row. Each should skip. After separate approval, test real email and phone delivery with the app closed and confirm that the link resumes the right lesson.

To stop delivery immediately, disable the Apps Script trigger and run `select cron.unschedule('hallofox-push');` if scheduled. Remove the job secrets and turn off the saved preference. Revoke browser notification permission if needed. The additive tables can remain in place while rolling back the static app. No progress record needs deletion.

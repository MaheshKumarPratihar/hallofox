# Optional study reminders

Each learner starts with reminders off. You can study, export and restore without them. Installing the migrations schedules nothing. Email requires the site operator to authorize Google Apps Script. Phone notifications require permission on the chosen phone. These jobs depend on external providers and their quotas.

## How delivery works

After signing in and syncing, open **Profile → Reminders** and choose **Off**, **Phone notification** or **Email**. Select weekdays, an approximate time and an IANA time zone such as `Europe/Vilnius`. **Pause** keeps your schedule. **Turn off reminders** deletes it once the server confirms the change. To replace a phone, enable notifications again from the new device.

A server check can claim a reminder for each learner only in the first 30 minutes from the chosen time and before local midnight. It skips days with positive synced XP. An offline completion cannot suppress a message until it syncs. One claim per learner and local date covers both channels and survives schedule changes, retries and repeated daylight-saving hours. Delivery failures after the claim skip the day.

Signing out leaves the schedule active. A phone may also receive a message already dispatched before a pause. A browser profile supports one push subscription for this site. Use separate browser profiles on shared devices. Turn off phone reminders before switching users or giving a device away.

## Common server setup

Use an isolated test project first. Publishing a function and scheduling a job are separate actions requiring the owner's approval.

1. Follow the [sync guide](sync.md) to apply migrations 001 through 004 in order and configure Google sign-in. Skip migrations already applied. Each learner can manage their own schedule after the first sync. Only the server role can call `reminder_members` and `claim_reminder`.
2. In [Supabase function secrets](https://supabase.com/docs/guides/functions/secrets), set `REMINDER_SITE_URL` to the HTTPS app address, including its path if applicable. Set only the channel secrets you use. Generate independent random 32-byte tokens, for example with `openssl rand -hex 32`. Never enter private keys or job tokens in the web build.
3. Deploy with `supabase functions deploy reminders --no-verify-jwt`. The two schedulers do not have user sessions. The function itself rejects requests unless they are POST requests with the correct channel and matching private token. Only this function uses the platform-supplied server key. The endpoint is `https://<project-ref>.supabase.co/functions/v1/reminders`.
4. Keep both channel jobs disabled until you are ready to receive real messages. After course title changes run `node --experimental-strip-types ../supabase/functions/reminders/generate-titles.mjs` from `web`, then update the function. Lesson links use `?lesson=A1-0`, and the settings link uses `?settings=reminders`.

## Email

The site operator's Google account sends a separate message to each learner who opted in and is due. The operator can see each recipient's verified email address and suggested lesson title. The server gets the address from the verified account. The browser cannot supply an email recipient. Keep the script private. Editors can access its secrets.

If upgrading from single-account reminders, disable the old triggers before deploying the new function. Retire `REMINDER_OWNER_ID`, `OWNER_EMAIL` and `EMAIL_JOB_SECRET`. Generate a fresh `EMAIL_BATCH_SECRET` for the group and replace the old script. The old token cannot request group messages.

Store `EMAIL_BATCH_SECRET` in Supabase. Set the same token and `ENDPOINT` (the function URL) as script properties in a private Google Apps Script.

```js
function checkHallofox() {
  const values = PropertiesService.getScriptProperties().getProperties();
  if (!values.EMAIL_BATCH_SECRET || !values.ENDPOINT) return;
  let quota = MailApp.getRemainingDailyQuota();
  if (quota < 1) return;
  const response = UrlFetchApp.fetch(values.ENDPOINT, {
    method: "post", followRedirects: false, muteHttpExceptions: true,
    headers: {
      "x-reminder-channel": "email",
      "x-reminder-token": values.EMAIL_BATCH_SECRET
    }
  });
  if (response.getResponseCode() === 204) return;
  if (response.getResponseCode() !== 200) throw new Error("Check reminder setup");
  const batch = JSON.parse(response.getContentText());
  let failed = batch.failed;
  for (const note of batch.messages) {
    if (!(note.expires > Date.now())) continue;
    if (quota < 1 || !/^[^\s,;<>@]+@[^\s,;<>@]+$/.test(note.to)) {
      failed = true;
      continue;
    }
    try {
      quota--;
      MailApp.sendEmail(note.to, "A little German today?",
        ["Your next Hallofox lesson", note.title, note.url, "",
         "Pause or turn off reminders", note.settings].join("\n"));
    } catch {
      failed = true;
    }
  }
  if (failed) throw new Error("Some reminders could not be sent");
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

In an isolated project, verify that each member can change only their own schedule. Signed-out, unconfirmed and suspended accounts must have no access. Confirm that wrong tokens return 401 before a claim. Use two disposable synced profiles and fake delivery for database checks. Set both schedules to the current weekday and minute. Check each gets one claim and the correct personal link. A second job, a channel switch and a pause should produce no new claims. Repeat with a fresh test date and synced XP, a schedule more than 30 minutes late and an absent settings row. Each should skip. After separate approval, test real email and phone delivery with the app closed and confirm that the link resumes the right lesson.

To stop delivery immediately, disable the Apps Script trigger and run `select cron.unschedule('hallofox-push');` if scheduled. Remove the job secrets and turn off the saved preference. Revoke browser notification permission if needed. The additive tables can remain in place while rolling back the static app. No progress record needs deletion.

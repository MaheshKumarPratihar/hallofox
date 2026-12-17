# Reviewing visitor feedback

Sign in to Hallofox with Google. Open **Profile → Admin dashboard** or bookmark the [admin page](https://hallofox.pages.dev/admin). The page checks your permissions each time you open it. The newest comments appear first, with timestamps in your local time. Each page shows up to 20 messages. Use the filters to find work by status and change the dropdown on a message to save a new status. If someone else changed it first, refresh before deciding whether to update it.

1. Filter by `new` to see unread comments. Change the status to `reviewing` when you start investigating.
2. Group similar requests. Prioritize a problem that blocks a lesson and requests that recur across learners. Write a short summary of the need and a test for the improvement. Keep raw comments and any personal details out of public issues.
3. Use `planned` for accepted work, `done` after verifying a release, and `archived` for ideas you are setting aside. An archived row still contains its message. You can change its status later.
4. To permanently remove a message, select **Delete**, read the message in the confirmation dialog, then select **Delete feedback**. Cancel or press Escape to keep it. There is no undo in Hallofox. If another admin deleted it or changed the status, refresh and review the current list.

## Managing access

The owner can open **Admin access**, enter someone’s exact Google account email, select **Grant access** and confirm. The recipient can sign in or reopen their profile to activate the grant. No invitation is sent. Check the email carefully before granting access since all admins can read, update and permanently delete feedback.

Only the owner can view the admin list, grant or revoke access. **Revoke** removes both pending and active grants. The next server request checks the change. An already open dashboard refreshes every minute while visible. Revocation cannot recall copies already seen. The dashboard needs an internet connection and never saves feedback in a learner backup or offline cache.

The Pages Function uses the signed-in bearer token to [retrieve the user from Supabase Auth](https://supabase.com/docs/reference/javascript/auth-getuser) and checks the confirmed account email against its verified [Google identity](https://supabase.com/docs/guides/auth/identities). Grants live separately in `feedback_admins`. First use binds an email grant to the Supabase user ID. Recreating an account requires a fresh grant. Only an authorized database operator can recover the owner binding after independently verifying the owner. Never commit owner information to the repository.

Database operators still have direct access in Cloudflare. Limit those permissions. For recovery, this read-only query lists open suggestions in UTC.

```sql
SELECT created_at, category, message, status, id
FROM feedback
WHERE status IN ('new', 'reviewing', 'planned')
ORDER BY created_at DESC;
```

## What visitors see

Visitors can dismiss the Learn invitation for 30 days. Sending a message hides the invitation for 90 days. The footer remains available on all five pages. The browser stores only the next invitation time for this feature, separately from accounts and progress. Clearing site data can bring the invitation back.

The form sends a random submission ID, one category and up to 1,000 characters to the same site. The service adds a timestamp and review status. It never writes an account ID, email, IP address or lesson history to the table. People may still include personal details in their text. The hosting service handles ordinary request metadata.

The app waits for a successful receipt. If connectivity fails, visitors can retry a draft while the form stays open. It uses the same ID for an unchanged retry. Closing the form discards the draft. There is no background delivery, email notification or automatic publication. The standalone HTML omits the form.

## Set up another deployment

1. Create a dedicated D1 database. Run [feedback.sql](../web/scripts/feedback.sql) in its SQL console. This schema is separate from the Supabase progress database.
2. In the Pages production settings, add a [D1 binding](https://developers.cloudflare.com/pages/functions/bindings/#d1-databases) called `FEEDBACK_DB`. Set the public build variable `NEXT_PUBLIC_FEEDBACK_ENABLED` to `true`. Leave both unset for static hosting and previews, or use a separate test database.
3. Configure [Google sign-in](sync.md). The Pages runtime needs the same `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` as the frontend. In the new private database, initialize the sole owner with a parameterized query, `INSERT INTO feedback_admins(email,role) VALUES(lower(trim(?)), 'owner')`, passing the verified Google email privately. A unique index prevents adding another owner.
4. Redeploy the Git project from the `web` root. The [route file](../web/public/_routes.json) runs Pages Functions only for [visitor submissions](../web/functions/api/feedback.js) and [admin actions](../web/functions/api/admin.js). Serving only static files cannot collect or review feedback.
5. Test sending as a guest. Check the row in the dashboard and verify that guests and regular learners cannot access it. Use isolated accounts and test data for grant, edit, deletion and revocation checks. Automated endpoint tests use an in-memory SQLite fixture.

The endpoint limits bodies to 8 KiB and accepts 30 new messages per rolling minute across the site. This bounds writes during bursts without maintaining per-person identifiers. Origin checks and volume limits cannot eliminate automated spam. Monitor the [Pages Functions](https://developers.cloudflare.com/pages/functions/pricing/) and [D1](https://developers.cloudflare.com/d1/platform/pricing/) quotas.

To disable collection, remove the binding and the enable flag and redeploy. Keep the database for existing reviews. To roll back the web release, redeploy the previous compatible build and verify that lessons still work offline.

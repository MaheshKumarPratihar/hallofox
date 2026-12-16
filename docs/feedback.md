# Reviewing visitor feedback

In the [Cloudflare dashboard](https://dash.cloudflare.com/), open **Storage & databases → D1 SQL database → hallofox-feedback → Studio**. Select the **feedback** table and sort by `created_at` descending. Times use UTC. Everyone with database read access can see messages, so keep that access limited.

1. Filter by `new` to see unread comments. Change the status to `reviewing` when you start investigating.
2. Group similar requests. Prioritize a problem that blocks a lesson and requests that recur across learners. Write a short summary of the need and a test for the improvement. Keep raw comments and any personal details out of public issues.
3. Use `planned` for accepted work, `done` after verifying a release, and `archived` for ideas you are setting aside. An archived row still contains its message. Remove unneeded information through your normal data review.

The following read-only query shows the open suggestions.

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
3. Redeploy the Git project from the `web` root. Pages builds [the function](../web/functions/api/feedback.js) and reads [the route file](../web/public/_routes.json) from the export. Only `/api/feedback` invokes the function. Serving only the static files cannot collect submissions.
4. Test sending as a guest. Check the row in Studio, verify that a read attempt returns 405 and remove only the test entry. Confirm that a failed request keeps the draft open. Automated endpoint tests use an in-memory SQLite fixture.

The endpoint limits bodies to 8 KiB and accepts 30 new messages per rolling minute across the site. This bounds writes during bursts without maintaining per-person identifiers. Origin checks and volume limits cannot eliminate automated spam. Monitor the [Pages Functions](https://developers.cloudflare.com/pages/functions/pricing/) and [D1](https://developers.cloudflare.com/d1/platform/pricing/) quotas.

To disable collection, remove the binding and the enable flag and redeploy. Keep the database for existing reviews. To roll back the web release, redeploy the previous compatible build and verify that lessons still work offline.

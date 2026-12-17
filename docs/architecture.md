# Architecture decisions

## One application, two delivery formats

Next.js statically exports a React client. The hosted app and the portable HTML share the same component tree, German content and learning rules. The portable bundler inlines the compiled styles and assets, removes cloud configuration and sets a network-denying policy. The hosted worker precaches a versioned list of public assets and handles root navigation offline. It ignores remote calls, authorization headers and writes. The website can move to another static host without migrating a custom server.

## Responsibilities

| Boundary | Code | Contract |
|---|---|---|
| Content | course, catalog, stories | Preserve the level, zero-based lesson and phrase positions of existing entries. Derive questions from the bilingual source. |
| Study | study, LessonPlayer, StudyViews | Build the step sequence from the selected mode. Report answers, checkpoints and completion through callbacks. Award XP in one place. |
| Browser | Audio, storage, Settings | Keep recordings temporary. Validate backups on entry. Expose a readable recovery path when storage or audio is unavailable. |
| Sync | useProfile, merge | Save locally before attempting network I/O. Merge previously synced, current device and remote state with explicit conflict handling. |
| Cloud | Supabase migrations and functions | Enforce ownership independently of the UI. Reminders use a private scheduler token and one atomic claim per local day. |
| Feedback | Feedback, AdminDashboard, Pages Functions, D1 | Keep submissions separate from learner profiles. Check Supabase identity and D1 permissions on every admin request. The owner and delegated admins can manage feedback at `/admin`, including confirmed deletion. Only the owner can delegate access. |

The lesson sequence varies by mode. The same player handles ordinary study, focused practice and mistake review. Browser and Supabase adapters isolate external APIs. Small components and callbacks keep the scoring and reconciliation policies independent of rendering. Prefer these seams over a dependency container or a second API server.

## Data and recovery

- The small progress record uses synchronous browser storage. Browser storage can be evicted. The primary save has a previous-good snapshot and account records are separate from guest data. Sign-out switches the visible profile. Treat a shared browser profile as shared disk access.
- Old `hallofox-v1` data is read from the same origin. The backup decoder accepts the raw old profile and validated version 2 exports. Imported names are plain text. The imported profile contains no credentials.
- The first award for a lesson uses its stable ID. A replay or practice session has a new attempt ID. Merging unions award IDs and keeps the higher daily total for overlapping old records without IDs. The old format cannot distinguish two separate attempts from a retry.
- A cloud save checks the last fetched revision. Simultaneous updates retry from a new read. Independent additions merge. Removing a previously shared bookmark wins over an unchanged copy. Conflicting preferences and unfinished steps prompt a choice. A completed lesson supersedes a stale first attempt.
- Supabase Auth creates an identity on the first Google sign-in. Migration 004 removes the invitation trigger. The private `owner` view reads verified, active Google identities from Auth, excluding suspended profiles. Each row policy checks both `is_owner()` and the authenticated UUID. Email is only a delivery address. It never grants access to another profile.
- One bounded JSON record per account keeps sync simple. Revisit it if the progress file approaches the 2 MiB limit, if many writers require real-time updates or if aggregate reporting becomes necessary. Version data formats before altering stored identities.
- Keep course files and media under version control. Export private progress separately. Neither a static build nor a source archive includes student data.

## Change policy

For a feature, specify one observable learner outcome. Cover pure rules with Node tests and database ownership with the SQL fixture. Run a browser check for interactions. Prefer additive migrations and an explicit compatibility period for changed records. If a change affects offline access, exercise the recovery path before shipping. Keep generated output reproducible from the lockfile.

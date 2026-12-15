---
name: hallofox-release
description: Verify a Hallofox release or changes to offline study, backup formats and optional Supabase sync. Use for readiness checks and recovery, without implicit deployment.
---

From web, run npm ci with the committed lockfile, npm run check, npm test and npm run build. Verify the static export over localhost and the portable HTML directly from disk. Check a narrow viewport and a desktop browser. If a browser feature is missing, verify its fallback explicitly.

Before changing persisted data, export a test profile with a bookmark and an unfinished lesson. Confirm a malformed import leaves it intact. Restore a valid file in a clean browser and check that repeated import never doubles XP. For cache changes, reload offline after first installation and check a version upgrade with an unfinished lesson. For cloud changes, use isolated test accounts, prove access denial, concurrent edits and offline replay. Record untested external integrations.

Review the staged diff and release files for secrets and private records. Preserve the last working artifact. Roll back by redeploying that artifact with compatible data, restoring only a verified backup after confirmation. Report the exact commit, checks and what was actually published.

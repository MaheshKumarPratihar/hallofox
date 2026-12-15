# Release and recovery

## Local release checks

Use the clean install, formatting, type, test and build commands in the [README](../README.md). Run the database check from the workflow on a disposable container if Docker is available. The SQL fixture is exclusively for a new empty local cluster.

1. In a clean browser profile, open the static export at localhost. At a phone width of 390 pixels open A1 lesson 7, bookmark the first phrase, advance, close and reload. Resume at the train question. Get one listening answer wrong, order the next sentence correctly and finish. Expect two of three correct, 10 XP, one bookmark and one phrase in review.
2. Repeat a session with no speech voice, no microphone permission and reduced motion. Verify keyboard focus and the transcript fallback. Record a sample on a consenting device and check playback stops on exit. Pause and resume the animated previews. Open a story, toggle the captions, seek, replay and answer the quiz. Check that Escape returns focus to the story, that all three settings work without a German voice and that the library can play another level without changing the learner’s selection.
3. Wait for the offline indicator. Disconnect, reload and continue studying. Open the portable HTML from disk with no network. Check that the artwork and course are available. Launch the next build on the same origin, reload after worker activation and verify the saved lesson and backup.
4. Export progress. On another browser, try a broken file, then the valid one. Confirm a preview before restoring and import twice. Check XP, saved phrases, errors and unfinished steps. Test with an old profile as well. Avoid clearing the original profile before confirming recovery.
5. Test each enabled provider with isolated accounts. Follow [sync](sync.md) and [reminders](reminders.md) for stale writes, first-time Google registration, returning learners, isolation between two users, paused services and delivery controls. No notification should be sent by a build or unit test.

## Personal archive

Keep a dated copy of the source and lockfile, generated HTML, static export, original media and schema for each working release. Export your profile weekly after study and before upgrades. Keep private backups in two locations outside the project. Test a restore into a fresh browser quarterly. Never rely solely on browser storage, the hosted database or temporary CI artifacts.

To recover without a hosting account, open the archived HTML and import the latest good profile. For a site rollback, redeploy the last compatible static export and reload after worker activation. Keep database exports and media originals separately. Do not delete the cloud identity to roll back a release.

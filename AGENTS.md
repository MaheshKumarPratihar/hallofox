# Hallofox engineering guide

## Product context

Hallofox is an English-guided German study website. Anyone can register with Continue with Google. No email reservations, invitations or app-level account cap are required. Each learner controls their own progress and reminders. It must remain useful offline, with a portable copy and exportable progress even if every account disappears. Keep core study free of paid services. Treat the source repository and every static asset as public. Never embed personal data or secrets. Use the README for run commands and docs/architecture.md for boundaries and decisions.

## Making changes

- Start from the learner outcome and an observable acceptance check. Read nearby implementation and tests. For a bug, reproduce it, add a regression case and fix its cause.
- Prefer a focused change from domain through UI and tests. Keep interfaces small. Use plain data and pure functions for learning rules, React components for views, and narrow adapters for browser or remote I/O. Depend on behavior, keep implementations substitutable, and prefer composition to inheritance.
- Apply DRY to knowledge such as scoring, dates and identifiers. Keep independent rules separate even if their current implementations look alike. Use a strategy where behavior varies and an adapter where environments differ. Introduce a new layer only when it removes real duplication or isolates a volatile dependency.
- Keep TypeScript strict. Validate external data on entry. Preserve stable lesson IDs, backups and offline data across releases. Do not silently drop records or mark a failed sync as successful.
- Preserve the no-account learning path, microphone opt-in, transcripts, keyboard navigation and reduced motion. Do not claim a proficiency certificate or a pronunciation score.
- Do not commit generated output, credentials, personal backups or recordings. Avoid extra services or recurring costs. A code push does not authorize publishing a site or changing a live database.
- Before handoff, run the focused tests and the release checks for affected paths. Review the staged diff and record evidence, remaining risks and rollback steps. Never force-push shared history.

## Local skills

- Use .agents/skills/hallofox-course/SKILL.md for curriculum and exercise changes.
- Use .agents/skills/hallofox-release/SKILL.md for release, offline, storage or sync changes.

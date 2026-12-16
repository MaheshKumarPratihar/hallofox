# Hallofox

Practise German with short English-guided lessons, a speaking recorder and animated stories. The core site works without an account or paid API. Keep the standalone HTML and a separate progress backup to study independently of hosting.

## First study session

1. Choose a level from A1 through C2, then open a lesson. Each of the 72 practice lessons has three bilingual phrases, listening, word order, translation and optional speaking.
2. Save phrases to **Vocabulary**. **Practice** collects mistakes for another attempt. Open **Animated stories** on Learn to watch a short Berlin, café or train conversation at your current level. **All stories** offers 18 dialogues across A1–C2 without changing your lesson level. Each story has German captions, optional English, a clickable transcript and a quick check. Previews are silent and can be paused.
3. In **Profile → Backups**, save a private JSON file before changing devices, origins or browser profiles. The file contains your learning history. Keep it outside this repository.
4. Animated stories include [two German voices](docs/narration.md) even offline. Use the speed menu for 0.75×, 0.9× or 1× and select any transcript line to hear it again. Other exercises use an installed German system voice if available. Recording requires microphone permission and a supported secure context. Recordings stay in memory and disappear when you leave the exercise. Pronunciation is self-assessed.

This is practice material, not an accredited course. It has not been independently reviewed by a German educator.

## Run or build

Use Node.js 24 and npm. No environment file is required.

```sh
cd web
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). To verify and build a release, run these commands from `web/`.

```sh
npm run format:check
npm run check
npm test
npm run build
python3 -m http.server 4180 --bind 127.0.0.1 --directory out
```

- **Hosted edition** — Serve the contents of `web/out/` at a site's root. Open [the local release](http://127.0.0.1:4180) to test. The first successful download caches study assets. Wait for **Available offline** in the footer, turn off the network and reload. Hosting requires HTTPS for installation and service workers outside localhost.
- **Portable edition** — Open `web/dist/Hallofox.html` directly in a modern browser. It embeds the course, app, animation, illustrations, font and notices. This edition excludes network access and account configuration. File URL storage differs by browser. Keep a separate progress export.
- **Continuous integration** — The checks workflow validates formatting, types, unit tests, production packaging and a disposable Postgres database. It produces a short-lived portable artifact. Download and archive your own copy.

## Optional online setup

Use the Git repository as the source for [Cloudflare Pages](https://developers.cloudflare.com/pages/get-started/git-integration/). Set the root directory to `web`, the build command to `npm run build`, output directory to `out` and `NODE_VERSION` to `24`. Build at the origin root. Use a separate preview project for testing sign-in or use guest mode. Only publish after deciding whether to restrict access to the site. Anyone with a public site URL can view the built lessons.

- [Google sign-in and Supabase sync](docs/sync.md) covers one-time setup, private progress and recovery. Anyone can select **Sign in → Continue with Google** to register or return to an existing account.
- [Visitor feedback](docs/feedback.md) explains how to review private suggestions, track decisions and enable the feedback form on Cloudflare Pages.
- [Optional email and phone reminders](docs/reminders.md) explains consent, scheduling, Edge Function secrets and channel setup. Deployment never schedules reminders by itself.
- [Architecture and data ownership](docs/architecture.md) covers boundaries, compatibility, the sync model and design choices.
- [Release and recovery checks](docs/release.md) describes the manual browser tests and backup drill.

Hosted services can change limits or suspend inactive projects. The local editions work without those services. Web builds can contain the Supabase URL, a publishable key, a public VAPID key and the feedback enable flag. Never check in user records, tokens, private keys or a populated environment file.

## Maintaining the app

Start with [AGENTS.md](AGENTS.md). Web components and course content are under `web/app`, portable packaging and the worker template under `web/scripts`, and database migrations and reminder functions under `supabase`. The app uses locally bundled [Nunito and Lucide assets](web/public/assets/) and original [Berlin artwork](ARTWORK.md). The release script collects dependency notices.

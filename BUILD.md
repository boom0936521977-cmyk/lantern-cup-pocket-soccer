# BUILD — best-soccer-game-20261207-1600 entry (built locally, NOT submitted)

- **Game:** "Lantern Cup — Pocket Soccer" — original 5-a-side canvas soccer:
  Ember Foxes (player) vs Tide Otters (AI), 3-minute match.
- **Kit:** make.fun competition kit `best-soccer-game-20261207-1600-kit`
  (bundle_sha256 88e39380a631930ced9f822933d1ee0cb914170d1aeae7f05d75e216dbad8e7b,
  per kit/kit.json), downloaded 2026-12-08 from
  https://make.fun/c/best-soccer-game-20261207-1600/kit into `kit/` (excluded
  from git; it is the downloaded kit, not the entry).
- **Layout:** `main.ts` and `serve.ts` follow the kit starter;
  `vendor/makefun-game.ts` is the kit copy, byte-identical
  (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129,
  matches the kit manifest). `game/` is self-contained static files
  (index.html + src/*.js ES modules, no network requests, no external assets);
  all art is canvas-drawn and all sound is synthesized WebAudio.
- **Game includes:** striped pitch with lines/boxes/corner arcs, two netted
  goals, two 5-player teams with kits, ball with shadow, scoreboard + match
  clock HUD, start screen, goal celebration with confetti, full-time screen
  and restart; keyboard (WASD/arrows, Shift sprint, Space shoot, E pass,
  R restart, M mute) + mouse aim/click; AI teammates/opponents with
  formations, pressing, tackling, passing, shooting and goalkeepers.
- **How to run:** `node serve.ts` → http://localhost:8080 (play);
  hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
- **Check verdict:** `node main.ts` (with MAKEFUN_OUTPUT_DIR=out) exited 0 and
  wrote `out/dossier.json` (573,367 bytes) with no dossier refusals — the
  kit's own caps validation passes. Headless logic test: AI-vs-AI matches run
  to full time with balanced scores across seeds 1–6. Browser smoke test
  (headless Chromium): title → click to kick off → play proceeds, an AI goal
  was scored, zero page errors, and the only requests were the game's own
  local files.
- **Screenshots:** REAL renders, taken with Playwright + Chromium headless
  shell serving `game/` locally, via the game's own `?shot=` scenes
  (shots.json): `screenshots/1-start.jpg` (title), `2-play.jpg` (mid-match,
  1–1, 01:23 left), `3-goal.jpg` (GOAL banner, ball in the net, confetti),
  `4-end.jpg` (full-time, FOX 2–1 OTT). 1280×720 JPEGs, each < 256 KiB.
  (Playwright's own installer failed on this network; the identical Chromium
  headless-shell zip was fetched with resumable curl and unpacked into the
  Playwright cache — the screenshots are genuine browser renders either way.)
- **Not done (by design):** no make.fun submission, no account/wallet/API key,
  no GitHub repo, no transcript bundle. Awaiting the user's confirmation
  before any of that.

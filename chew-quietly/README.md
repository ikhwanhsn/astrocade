# Chew Quietly!

A cheeky one-thumb game in a classroom. You are a hungry kid with a snack on your desk. **Hold one thumb to chew; let go the instant the chalk stops and the teacher turns around.** Swallow the whole snack and the next one is bigger and sillier — from a cookie to a sandwich, a whole watermelon, a birthday cake, a vending machine and the whole dinner table — in a new classroom with a new teacher.

- Portrait 720 × 1280, touch first (hold anywhere on the desk area; Space on a keyboard).
- Plays in seconds: the first snack finishes in about 4 s, no tutorial text, no menu before playing.
- English by default; Indonesian when the device language starts with `id`.
- About 130 KB of code and markup in total (≈ 46 KB gzipped). Every picture is drawn in code and every sound is synthesized in WebAudio: no downloaded assets, no network calls.

## How to play

- **Hold** the screen to chew. The ring around the snack fills with each bite; a full ring is a gulp, and score pops out.
- The teacher writes on the board while facing away. **The chalk scratch means it is safe.** When the chalk stops, the teacher is turning — a yellow “!” bubble and a red frame warn you. **Let go before the eyes land.**
- Still chewing when the teacher faces the class and you are **caught**: one heart pops, the snack keeps the bites you already swallowed, and the teacher turns back to the board. Three hearts; the **DETENTION!** screen arrives when they are gone. Every second snack eaten puts one heart back (up to your maximum).
- Let go a hair before the eyes land and you get a **CLOSE CALL** bonus.
- Finish a snack and you **pick one of three upgrades**: Bigger Bites (chew 10% faster), Slow Chalk (teacher takes 8% longer), Quiet Socks (a little longer to stop), Hidden Snack (+1 heart), Second Helpings (+15% points).

## What changes as you go

- **24 snacks**, each drawn by hand in code, then a “MEGA” lap that adds four more bites to every snack and keeps going (snack 25+ is an endless lap counter).
- **8 classrooms** with their own wall, floor, props and teacher (three snacks per room): Class 1A with Mr. Grumpy, the Library with Mrs. Snooze, the Art Room with Ms. Palette, the Cafeteria with Coach Blast, the Exam Hall with Inspector Sharp, the Science Lab with Robo-Teacher (which has no back of the head — it blinks your way), the Music Room with Maestro Forte and the Principal's Office with Principal Stone.
- **Difficulty ramp**: writing windows shrink from about 4.6 s to 1.6 s, warning time from 1.0 s to 0.26 s, and from snack 4 the teacher sometimes **peeks** mid-writing (a short glance with a shorter warning).
- **Daily double**: one snack per day is golden and pays double (date-based; the day is computed in the player's local time). The pick screen shows the next snack and the HUD shows the *x2* badge.
- **Six looks** for the kid, unlocked by best snack reached: Chomper, Chef (4), Ninja (8), Astro (13), Snack King (18), Golden Chomper (24).
- **Top score**: the best run score is submitted to the leaderboard declared in `game_config.json`, and the best score, best snack, looks, runs and daily best are saved through `lib.saveUserGameState` / `lib.getUserGameState`.
- **Share**: the result screen’s SHARE button builds a 720 × 1080 picture (the kid with balloon cheeks, the snack, the caption “I ate a Whole Watermelon in class without getting caught!”) and passes it to `lib.share`.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page shell, styles, the embedded Titan One font, HUD and panel layout |
| `game.js` | Entry: `run(mode)`, `lib.showGameParameters` (chew speed, teacher patience), creates the app |
| `src/app.js` | State machine (title / play / pick / pause / over / board / looks), input, effects, share card |
| `src/sim.js` | Pure logic: teacher write → turn → watch cycle, peeks, chewing, hearts, score, upgrades |
| `src/data.js` | 24 snacks, 8 rooms and teachers, 6 looks, 5 upgrades, difficulty tables |
| `src/draw.js` | Classroom, teacher (turns around by squashing the head), kid (cheeks puff while chewing), desk |
| `src/snacks.js` | Code-drawn art for all 24 snacks and shared shape helpers |
| `src/sound.js` | WebAudio synthesis: chomps, gulp, the chalk scratch (safe sound), warnings, catch, jingles |
| `src/ui.js` | DOM overlays: title, HUD, upgrade cards, pause, result, leaderboard, looks |
| `src/words.js` | Every visible string in English and Indonesian |
| `src/editor.js` | Edit mode: switch rooms, cycle looks, drag the teacher, kid and snack; writes to `window.gameConfig.edit` |
| `game_config.json` | Tunables (`tuning.chew`, `tuning.pace`) and the leaderboard declaration |
| `asset_map.json` | Empty: the game ships with no external assets |

## Edit mode

`?mode=edit` disables play and shows a small bar: pick a room, cycle the kid's look, drag the teacher, the kid or the snack (their positions are saved in `window.gameConfig.edit` and used in play), or reset. Sliders in the platform’s settings panel change `tuning.chew` and `tuning.pace` in both modes.

## Running and testing

- `node test/host.mjs` serves the game on http://127.0.0.1:4173 with a stand-in for `window.lib` (saves through `localStorage`, a stub leaderboard, a capture of `lib.share`), `?mode=edit` for the editor.
- `node test/touch.mjs` — 35 end-to-end UI checks in Chromium at 720 × 1280 with real touch events: title, holding to chew, snack completion, upgrade pick, pause straight after a drag, sound toggle, caught/lost heart, detention, leaderboard submit, share picture, replay, reload persistence, Indonesian locale, edit mode, no console errors.
- `node test/session.mjs <skill> <seconds> [locale]` — a bot with late reactions plays in the real browser and logs a session timeline.
- `node test/simrun.mjs`-driven stats (`test/bots.mjs`) — skill simulations for fairness and pacing.
- `node test/shots.mjs <folder>` — report screenshots; `node test/record.mjs <folder> <seconds> [skill]` — gameplay video.
- `node test/perf.mjs` — gzipped size and frame rate.
- These test files use `playwright-core` and a local Chromium; set `PLAYWRIGHT` / `CHROME` to point at them.

## Assets and licences

- **Art**: every shape, character, snack and classroom is drawn procedurally in `src/draw.js` and `src/snacks.js`. No image files, no stock art.
- **Sound**: every effect is synthesized at runtime in `src/sound.js` with WebAudio (oscillators and a noise buffer). No audio files.
- **Font**: Titan One (Google Fonts, © The Titan One Project Authors), SIL Open Font License 1.1, embedded as a base64 WOFF2 `@font-face` in `index.html`. Licence: https://openfontlicense.org — free to use, including commercially; the OFL allows embedding.
- No other third-party assets, libraries, brands, characters or code. No network requests.

## Notes for publishing

- Confirm the Titan One OFL licence above. Everything else in the game was made for it.
- The leaderboard uses `sort_ascending: false` (highest score first).
- The draft is unpublished: `lib` calls used are `getUserGameState`, `saveUserGameState`, `addPlayerScoreToLeaderboard`, `getTopNEntriesFromLeaderboard`, `showGameParameters`, `share`, `haptics.play`. No device sensors, camera or microphone are used.

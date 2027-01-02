# Stop the Leak!

A one-thumb hold-on game. Water is bursting out of a watering can, a bathtub, a kitchen sink, a fish tank, a
whale and a dam. **Press and HOLD your thumb on a leak to plug it.** Every spraying leak pushes the pressure
pipe up; when the pipe fills, the vessel pops and a heart goes. Seal every leak and the next, bigger, sillier
vessel rolls in.

- Portrait 720 × 1280, touch first (hold anywhere on the leak; Space on a keyboard).
- Playing in seconds: the first drop sprays within a second, no menu first, no tutorial paragraph — one pulsing
  ring and a pointing glove on the very first leak, shown once.
- English by default; Indonesian when the device language starts with `id`.
- About 120 KB of code, markup and font (≈ 44 KB gzipped). Every picture is drawn in code and every sound is
  synthesised in WebAudio: no downloaded assets, no network calls.

## How to play

- **Hold** a thumb on a leak. The yellow ring fills while you hold; a full ring is a **PLUG!** and litres pop out.
  Lift your thumb too early and the half-made seal slides back (a "slip" blip).
- Water sprays faster the longer a leak is open, and the **pressure pipe** above the vessel rises. Full pipe =
  **BURST!**: a heart pops, the live leaks come back, and you carry on with the same vessel. Three hearts; every
  finished vessel puts one heart back.
- Some leaks take more than one hold: a **crack** needs three plugs, the boss **floodgate** needs three heavy
  ones. Each plug lights a pip above the leak.
- **Spitters** (fish tanks onward) spit out a hopping fish or crab every second. They keep the pressure climbing
  until you **tap** them away.
- Plug two leaks in quick succession and the combo climbs: every plug is worth 10% more per combo step.
- Finish a vessel → a bonus, then the next vessel arrives on its own. Run out of hearts → the result screen,
  best score saved, and **PLAY AGAIN** starts at once.

## What changes as you go

| # | Vessel | New in this vessel |
| --- | --- | --- |
| 1 | Watering Can | drips, then sprays |
| 2 | Bathtub | sprays two at a time |
| 3 | Kitchen Sink | the **geyser** (a long 1.1 s hold) |
| 4 | Pool Float | the **crawler** (a hole that slides along the vessel) |
| 5 | Tin Boat | the **crack** (three plugs) |
| 6 | Fish Tank | the **spitter** (tap the hopping fish and crabs) |
| 7 | Water Tower | geysers and cracks together |
| 8 | Submarine | crawlers, geysers and spitters at once |
| 9 | Mega Whale | three leaks at once |
| 10 | Giant Dam | the **floodgate** boss |
| 11 | Space Station | everything, fast |
| 12+ | MEGA lap | the same eleven vessels, faster and angrier, for as long as you last |

Each vessel has three waves, a face that goes calm → worried → screaming → dizzy as the pressure climbs, and its
own room (garden, tiled bathroom, kitchen, pool, lake, dark fish room, sunset town, deep sea, ocean, mountain
dam, space).

**Tools** unlock with the furthest vessel reached and are always on: Wide Thumb (vessel 3, +22% seal reach),
Sticky Plug (5, a half-made seal holds while you let go), Golden Spanner (7, combos wait 1.6 s longer),
Spare Bucket (9, a fourth heart), Quick Hands (11, seals 15% faster).

**Leak of the day** — one vessel per day (by the player's local date) pays double on every plug and on its
bonus; the title screen names it.

**Coming back** — the best score goes to the leaderboard declared in `game_config.json` (litres saved, highest
first). The furthest vessel, best score, tools, runs and the daily best are kept through
`lib.saveUserGameState` / `lib.getUserGameState`. A new run starts **one vessel before the furthest reached** so
every run shows something new. The result screen has a **SHARE** button that draws a 720 × 1080 water report
(vessel, litres) and passes it to `lib.share`.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page shell, styles, the embedded Titan One font, HUD and panel layout |
| `game.js` | Entry: `run(mode)`, `lib.showGameParameters` (water pressure), creates the app |
| `src/app.js` | State machine (title / play / pause / over), input, effects, drawing loop, share card, leaderboard |
| `src/sim.js` | Pure logic: leaks, holding, sealing, pressure, bursts, vessels, critters, score |
| `src/data.js` | 11 vessels with three waves each, 7 leak kinds, 5 tools, vessel labels |
| `src/art.js` | Every room, vessel, face, leak jet, plug and critter, drawn in code |
| `src/sound.js` | WebAudio synthesis: water hiss that follows the leaks, plugs, slip, burst, jingles |
| `src/ui.js` | DOM overlays: HUD, title, pause, result, leaderboard, toolbox |
| `src/words.js` | Every visible string in English and Indonesian |
| `src/editor.js` | Edit mode: pick the vessel shown on the title screen, drag it; writes `window.gameConfig.edit` |
| `game_config.json` | Tunables (`tuning.pressure`) and the leaderboard declaration |
| `asset_map.json` | Empty: the game ships with no external assets |

## Edit mode

`?mode=edit` turns play off and shows a small bar: ◀ ▶ changes the vessel shown behind the title screen, drag
the canvas to move it, ↺ resets. The choice is written to `window.gameConfig.edit` (`vessel`, `dx`, `dy`). The
platform's settings panel holds the water pressure slider (`tuning.pressure`, 0.6 to 1.5) in both modes.

## Running and testing

- `node test/host.mjs` serves the game on http://127.0.0.1:4173 with a stand-in for `window.lib` (saves through
  `localStorage`, a stub leaderboard, a capture of `lib.share`), `?mode=edit` for the editor.
- `node test/touch.cjs` — 31 end-to-end checks in Chromium at 720 × 1280 with real touch events: title, first
  leak, holding to seal, an early release slipping back, pause right after a drag, sound toggle, a burst costing
  a heart, vessel clear, the next vessel, skipping the name card, the result screen, leaderboard submit, instant
  replay, the share picture, the board and toolbox screens, a reload keeping progress, Indonesian copy, edit
  mode and no console errors.
- `node test/session.cjs <skill> <seconds> [startVessel]` — a bot with late hands plays by touch in the real
  browser and prints a timeline of the vessels, new leaks and score.
- `node test/bots.mjs` with `node test/simrun.mjs <skill> <seconds>` — headless skill simulations (fast) for
  fairness and pacing.
- `node test/gallery.cjs` — one screenshot per vessel; `node test/record.cjs <folder> <seconds> <skill>` —
  gameplay video; `node test/perf.mjs` — gzipped size and frame time.
- These test scripts use `playwright-core` and a local Chromium; set `PLAYWRIGHT` / `CHROME` to point at them.
- Measured: 13 files, 118.7 KB raw, 42.2 KB gzipped. In headless Chromium at 720 x 1280 on a cloud machine
  without a GPU (software canvas), three leaks on the Mega Whale: frame time 16.7 ms median and p90. No phone
  was measured.

## Assets and licences

- **Art**: every shape, vessel, face, jet and prop is drawn procedurally in `src/art.js`. No image files.
- **Sound**: every effect is synthesised at runtime in `src/sound.js` with WebAudio (oscillators and one noise
  buffer). No audio files.
- **Font**: Titan One (Google Fonts, © The Titan One Project Authors), SIL Open Font License 1.1, embedded as a
  base64 WOFF2 `@font-face` in `index.html`. Licence: https://openfontlicense.org — free to use, including
  commercially, and the OFL allows embedding.
- No other third-party assets, libraries, brands, characters or code. No network requests.

## Notes for publishing

- Confirm the Titan One OFL licence above. Everything else in the game was made for it.
- The leaderboard uses `sort_ascending: false` (highest score first).
- The draft is unpublished: `lib` calls used are `getUserGameState`, `saveUserGameState`,
  `addPlayerScoreToLeaderboard`, `getTopNEntriesFromLeaderboard`, `showGameParameters`, `share`,
  `haptics.play`. No device sensors, camera or microphone are used.

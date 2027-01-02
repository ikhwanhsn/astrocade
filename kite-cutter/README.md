# Kite Cutter! (Adu Layangan)

An original one-thumb arcade game set on a kampung rooftop at dusk. You hold the spool of a kite whose
string is coated in crushed glass. Swing your kite so the glowing end of your string sweeps across a
rival kite and its line snaps. Rival red kites and the dragon bosses dive at you. Everything is drawn
and sounded in code: no image, audio or font files are loaded.

## How to play

- **Drag anywhere** on the sky. The kite follows your finger with weight: it lags, overshoots and swings
  on its string. The last stretch of your string near the kite is a golden blade (your kite's reach).
- **Cut** a rival kite by putting it on that golden line: the enemy light flashes, its line snaps and it
  tumbles down the screen. Catch the falling kite with your own kite for extra points (**SEROBOT!**).
- **Do not let a red kite or a boss touch you with its blade.** Red kites pause, flash a red ring and
  “!” for 0.6 s, then dive at the spot where you were: move away sideways. A cut costs one heart;
  you respawn a moment later, blinking and safe for a while.
- Cuts in quick succession chain a **combo** up to x9, which multiplies the score.
- Clear every wave and the place's dragon boss, and the place card flips to the next of seven places.
  Clearing a place gives a heart back (up to six).
- Seven places: Kampung, Sawah, Pasar, Pelabuhan, Kota, Puncak, Malam. After Malam the sky starts
  again with a higher score multiplier.
- Rival kites you meet: Jangkrik (green, gentle), Gapangan (blue, wide loops), Merah (red, dives),
  Emas (gold star, fast and shy, worth 5x), Kembar (two lilac kites on one string, one cut takes both),
  Baja (grey, steel-plated: two cuts), and the Naga boss (dragon, 2 to 9 cuts depending on place).

## What brings you back

- **Coins** buy eight kite designs, each with its own speed and string reach: Jangkrik, Gapangan,
  Bulan, Merpati, Kupu-kupu, Naga, Garuda, Bintang (0 to 5,000 coins).
- **Score** is saved with your best run, your furthest place, and submitted to the leaderboard.
- A **daily order** (cut 20 kites today) pays 60 coins once a day (Jakarta date).
- The result screen always names the next kite and shows how far the coins go.
- **Share** makes a 720x1080 poster of your best run: your kite, your score, the kites you cut.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The 720x1280 canvas the host loads |
| `game.js` | `window.run(mode)`, pointer input, edit-mode settings, the frame loop |
| `src/sim.js` | The rules: flight, blades, kites, waves, hearts, score, places |
| `src/data.js` | Places, rival kites, your kite collection, wave scripts, daily order |
| `src/app.js` | Screens (play, pause, result, collection, edit), HUD, particles, sharing |
| `src/art.js` | Procedural art: seven backdrops, the rooftop, every kite shape, strings |
| `src/sound.js` | WebAudio synth: string swish, snap, dive warning, gamelan-flavoured loop |
| `src/progress.js` | Save through `lib.getUserGameState` / `lib.saveUserGameState` |
| `src/words.js` | English and Indonesian text, chosen by the device language |
| `game_config.json` | Live settings for edit mode, and the leaderboard declaration |
| `asset_map.json` | Empty: no assets |

`test/` holds the development harness (a stand-in host and browsers tests) and is not part of the
draft sent to Astrocade.

## Edit mode

In edit mode there are no rivals. Drag the kite to move its home position; the change is written to
`window.gameConfig.home`. The settings panel exposes Home X, Home Y and a place to preview.

## Languages

English by default; Indonesian when the device language is Indonesian, and switchable in the pause
menu. Indonesian text: “ADU LAYANGAN!”, “Geser untuk terbang”, “POTONG!”, “SEROBOT!”, “PUTUS!”,
“MAIN LAGI”, “LAYANGANKU”, “Hari ini: potong 20 layangan”.

## Saving and the leaderboard

`lib.saveUserGameState` stores `{ best, bestCuts, bestPlace, bestLap, cuts, coins, owned, equipped,
sound, lang, plays, tut, daily }`. The game never calls `alert`, never touches storage directly, and
runs without a host (a missing `lib` simply means nothing is saved).

## Assets and licences

| Asset | Source and licence |
| --- | --- |
| All art (backdrops, kites, rooftop, HUD) | Drawn by the game's own code. No third-party art. |
| All sound and music | Synthesised in `src/sound.js` with the WebAudio API. No sample files. |
| Text and fonts | System fonts only (`system-ui`, Arial), no font files. |
| Thumbnail | Generated with Astrocade's thumbnail designer (see the report). |

There are no third-party assets, so nothing outside this repository needs a licence.

## Testing

```
node test/host.mjs                 # local stand-in for the Astrocade host on :4173
node test/touch.mjs /tmp/shots 45  # plays by real touch input in Chrome at 720x1280
node test/session.mjs newcomer 600 # ten-minute simulated first visit, writes a timeline
node test/bots.mjs 12 600          # rules-only simulated players of four skill levels
```

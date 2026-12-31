# Don't Pop It!

Hold one thumb to blow a single cheeky bubble-gum bubble. It follows your thumb and swells from a pea to a
town-swallowing ball; whatever it touches gets swallowed and floats inside it with you. Let go and it shrinks
so sharp things cannot pop it. Swallow the place's quota and the whole place gets gulped: the camera pulls back,
the street shrinks into your bubble, and the next place starts one scale bigger. Blow past full and it bursts.

## How to play

- **Hold anywhere on the screen** to blow. The bubble swells and drifts toward your thumb (it sits a little above
  your thumb so the finger never hides it).
- **Let go** and it shrinks fast. A shrunk bubble is safe from spikes: a spike that touches it just bounces off.
- **Touch a thing** with the bubble to swallow it: points, a combo, and a little more air.
- **Avoid sharp things** while the bubble is blown up: one touch pops it and costs a heart. Three hearts.
- **Do not overblow**: hold at full size too long (the red ring pulses) and it bursts by itself.
- A **golden gum** floats in once per place: swallow it for **×2** on everything for the rest of the place.
- Clear the place's quota (the dots under the place name) and the place is **gulped**: new place, new things,
  new spikes, bigger numbers. Eight places, then lap two and beyond (faster, more spikes, wilder numbers).

The headline number is the bubble's diameter: cm in the garden, metres in the street, kilometres by the city,
planet sizes by the moon. Every place is about ten times bigger than the last.

## The eight places

| # | Place | Things to swallow | Sharp things |
| --- | --- | --- | --- |
| 1 | Garden | apple, chicken, flower, gnome | cactus, bramble |
| 2 | Street | scooter, dog, postbox, balloon | hedgehog, cactus |
| 3 | Market | watermelon, motorbike, stall, sack | durian, pineapple |
| 4 | Beach | boat, sandcastle, seal, ice cream | sea urchin, swordfish |
| 5 | City | car, bus, house, pigeon | antenna, spire |
| 6 | Fairground | ferris wheel, popcorn cart, tent, candy floss | firework, sparkler |
| 7 | Mountain | cabin, goat, pine, cable car | icicle, eagle |
| 8 | Space | cloud, plane, UFO, planet | asteroid, rocket |

## What brings players back

- **Gum flavours** unlock with places cleared in total (Mint at 2, Grape at 3, Strawberry at 5, Sour Lemon at 7,
  Blue Razz at 9, Mango at 11, Rainbow at 14). Each has a small perk: slower leaking, more points, faster blowing,
  longer grace at full size. Pick one from GUMS on the result panel; it is saved.
- **Best score and best bubble** are saved, and the best score goes to the leaderboard (TOP).
- The result panel names the next gum and how many places are left to earn it.
- **Share** makes a sticker-album picture: the bubble with its trophies, the diameter and the score, bottom kept
  clear for the PLAY button.
- Replay is one tap (ONE MORE!), from the result panel or after a reload.

## Code

- `game.js` — entry: `run(mode)` builds the app, declares the game parameters, sets `window.run`.
- `src/app.js` — the loop, the screens and every event's sound, particles and haptics.
- `src/sim.js` — the rules only: blowing, shrinking, overblow, steering spring, things, spikes, combos, golden gum,
  the place quota and the gulp. No drawing, no sound, no DOM.
- `src/places.js` — the eight places, all 30 things (art archetype, size, points, palette), the 8 gums, the
  diameter formatting and a seeded random.
- `src/art.js` — all drawing in code: bubble, things, spikes, backdrops, the kid.
- `src/stage.js` — draws the live game: backdrop, things, spikes, bubble with trophies, particles, the gulp moment.
- `src/ui.js` — the DOM HUD, flying points, banners, result, gums, leaderboard, pause.
- `src/words.js` — English and Indonesian (auto-selected from the device language).
- `src/sound.js` — every effect synthesized in WebAudio; the music loop comes from the asset map.
- `src/progress.js` — the save (best, best bubble, places cleared, gums, settings), mended on load.
- `src/input.js` — one thumb on the canvas (pointer events), plus keyboard for desktop.
- `src/editor.js` — edit mode.
- `test/` — local host stub, browser walkthrough, simulated players of four skills, art gallery, recorder.
  Not part of the published game.

## Edit mode

Pick a place at the top. The tray holds everything that belongs to that place: tap a sticker to add it to or
remove it from the place, drag a placed thing to set where it starts (pinned things stay put and bob). Undo
resets the place to its default. Everything is stored in `window.gameConfig.edit` and read by the sim.

## Tuning

`game_config.json` holds the sliders shown in the platform settings: blow speed, spike speed and music volume.
The leaderboard (best score, highest first) is declared there under `persistent_storage_config`.

## Assets and licences

- **Music** (`music_main` in `asset_map.json`): generated for this game with Astrocade's music generator
  (original composition, instrumental, 36 s loop). No third-party recording.
- **Font**: Titan One, © 2012 The Titan One Project Authors (Vernon Adams), SIL Open Font License 1.1, embedded
  as WOFF2 in `index.html`. Licence: https://scripts.sil.org/OFL
- **Everything else** (bubble, 30 things, 15 sharp things, 8 backdrops, the kid, HUD, UI, all sound effects) is
  drawn or synthesized in this game's own code. No third-party images, sprites, sounds or libraries.

# Sambal Smash!

An Indonesian street-food one-thumb game. Grind chillies, garlic, terasi and friends in a stone cobek with a wooden ulekan, stop when the texture needle is in the green zone, and serve the waiting warung customer before they lose patience. Six places, eleven sambal recipes, a giant "Juragan" order at the end of each place, and endless laps after the volcano.

Text is English by default and Indonesian when the device language is Indonesian; the ID/EN button in the corner switches it at any time.

## How to play

- Drag one thumb anywhere in the cobek: the ulekan follows it, chunks crack, shrink and smear into paste, and the texture meter climbs.
- The green band on the texture meter is the requested texture (CHUNKY / MEDIUM / FINE). Let go and tap **SERVE** while the needle is inside the band. Land it near the middle for **PERFECT!**, near the edge for **TASTY!**
- Too chunky or too mushy costs one of your three chillies (hearts) and the customer asks for a remake.
- Each customer has a patience bar; if it runs out, that also costs a heart.
- Five good serves open the place; the fifth is a bigger **Juragan (big order)** with more ingredients and a narrower band. Places: Roadside Tenda, Morning Market, Padang Resto, Night Market, Harbour, Volcano. After the volcano the game loops faster (lap 2, 3, ...).
- Extra ingredients sometimes drop into the cobek mid-grind (a surprise that lowers the meter again).
- Progress saved: best score, furthest place opened, recipes discovered, today's order (6 perfect serves for +150), sound and language.
- Share button on the result screen turns the run into a 720x1080 picture.

## Controls

Touch or mouse drag in the cobek; tap the serve button, the sound button or the ID/EN button. Everything is on one screen from the first frame (no menu).

## Files

- `index.html` — canvas 720x1280, loads `game.js`.
- `game.js` — `window.run(mode)`, input binding, game loop, settings panel.
- `src/data.js` — ingredients, recipes, places, order generation (seeded).
- `src/sim.js` — rules without drawing: grinding physics, texture meter, scoring, hearts, places.
- `src/art.js` — all vector art: backdrops, cobek, ulekan, ingredient characters, customers.
- `src/sound.js` — WebAudio synth (no audio files).
- `src/words.js` — English and Indonesian strings.
- `src/progress.js` — save/load through `lib.saveUserGameState` / `lib.getUserGameState`.
- `src/app.js` — rendering, HUD, input, share picture, edit mode.
- `game_config.json` — leaderboard declaration (descending) and editor positions.
- `test/` — host stub and browser / bot tests (not part of the published game).

## Edit mode

Drag the cobek or the customer to move them; positions are written to `window.gameConfig.editor`. The same values appear in the game settings panel.

## Assets and licences

No outside art, fonts, sounds or libraries are used. Every graphic is drawn with the canvas 2D API and every sound is synthesised with WebAudio in the game's own code. There are no third-party assets to confirm.

## Tests

- `node test/host.mjs` serves the game with a stand-in for the Astrocade host at http://127.0.0.1:4173.
- `node test/bots.mjs [runs] [seconds]` runs headless players of three skill levels against the rules.
- `node test/touch.mjs screens [outdir]` plays by touch in Chrome at 720x1280 and checks both languages, share, reload saves, restart and edit mode.
- `node test/touch.mjs session [skill] [seconds] [outdir]` plays a full first-time session by touch and prints a timeline.

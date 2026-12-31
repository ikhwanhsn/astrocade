# Squeeze Grandpa Through!

Round Grandpa is wedged in a toilet. Pull him down like elastic, let go, POP: he flies up and gets stuck in the next hole that is far too small for him. A doughnut, a tuba, an elephant, a knight, Saturn.

## How to play

- **Drag** anywhere to pull him down and aim. **Let go** to pop him out. The dots show the first part of his way.
- **Hit a hole dead in the middle** with some speed and he slips straight through: clean. Clean holes in a row are worth more and more.
- **Tap in the air** for a toot that pushes him up and towards the finger. He gets it back whenever he is stuck.
- **The last hole** of a place takes a proper squeeze: hold, and let go while the ring is in the gold.
- Bath foam rises from below. A rubber duck throws him back up, and one always helps in the first seconds of a place; without one it is bath time, and one tap starts the place again, a little easier. Every bath brings a new rubber duck, twelve in all.
- Food makes him rounder. When he is full he burps and shoots through everything above him.
- Presents hold a surprise: food rain, buttered holes, a balloon belly, the foam draining away, or a duck.
- On a keyboard: hold space to pull, left and right to aim, let go of space to pop.

Twelve places: bathroom, street, bakery, zoo, concert, clothes shop, funfair, castle, skyline, clouds, space and a black hole, which comes out in the toilet again. Then everything is faster, with a twist per place.

Some holes have a will of their own: toasters, tubas, trunks and cannons shoot him on, bins, pelicans and helmets open and shut, doughnuts are eaten, clouds fall apart.

Every place gives one of three upgrades and up to three stars. Stars open hats and swimsuits. The album collects everything he ever got stuck in. Once a day there is a set place with a twist and an upgrade as the prize. The leaderboard counts the points of one climb without a bath: the best climb shows under the score as the number to beat, and it flips to NEW BEST! the moment a climb passes it. Every place that opens shows the climb's points under its stars.

The game speaks English, or Indonesian when the device is set to it.

## Code

- `game.js` starts `src/app.js`, which runs the loop and connects everything.
- `src/sim.js` is the rules and draws nothing; `src/places.js` lists the places and holes and lays out a climb.
- `src/scene.js` draws a climb; `src/grandpa.js` is Grandpa, an outline of springs; `src/things.js` draws the holes, food and other things, `src/backs.js` the walls, `src/pics.js` the small pictures; `src/pen.js` holds the drawing helpers.
- `src/ui.js`, `src/words.js` (both languages), `src/icons.js`, `src/input.js`, `src/sound.js`, `src/progress.js` (the save) and `src/editor.js` (edit mode) do what their names say.
- `game_config.json` holds the tuning and `extra`, the holes a creator added to each place. Edit mode changes it: pick a place, add holes, drag them, bin them.

It uses no library. The picture shrinks by itself when a phone cannot keep up.

## Assets and licences

| Asset | Source | Licence |
| --- | --- | --- |
| `music_main` | Generated with Astrocade's music tool; prompted as an original composition | Astrocade generation |
| `sfx_burp`, `sfx_pop`, `sfx_squeeze`, `sfx_wash` | Generated with Astrocade's sound tool | Astrocade generation |
| `voice_whee`, `voice_woohoo`, `voice_oof` | Generated with Astrocade's speech tool | Astrocade generation |
| Thumbnail (not in the files) | Generated with Astrocade's thumbnail tool from pictures of this game | Astrocade generation |
| Every drawing, icon and other sound | Made by this game's own code | None needed |

The font embedded in `index.html` is Titan One by Rodrigo Fuenzalida, SIL Open Font License 1.1.

Grandpa, the places and the holes are this game's own designs.

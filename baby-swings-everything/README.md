# Baby Swings Everything!

A toddler who will not nap runs about with a toy on a rope. Whatever hangs on the rope wrecks the place: first a duck, then a toilet, a fridge, a car, a bus and in the end the Moon.

## How to play

- **Drag** anywhere to run. The toy trails behind and a ring round him fills up.
- **Let go** to swing. A full, golden ring is a much stronger and wider swing. A tap swings too.
- On a keyboard: arrow keys or WASD to run, let go (or press space) to swing.
- **Fill the bar** by smashing things. At one third and two thirds he grows. When it is full, the biggest thing in the place comes loose: bring it down to clear the place.
- **Stay awake.** The bar under his face runs down. Smashing, sweets and presents wake him up; asleep means one tap to try again, and each nap makes the next try a little easier.
- **Grown-ups** want him in bed. Some hug, some throw, some hum lullabies. The rope sends them flying; they always get up again.
- **Presents** drop a new toy, each with its own trick: the toilet splashes, the fridge spills snacks, fireworks explode, bubblegum grows, the magnet pulls things in, the whale lifts them.
- **The golden potty** runs away and is worth a jackpot. Enough mess starts a tantrum: every cry breaks things.

Ten places: living room, supermarket, birthday party, main street, funfair, museum, harbour, city, rocket base and space. After that they come round again, tougher, each with a twist: moon gravity, double toys, turbo baby, the whole family, giant baby.

Clearing a place gives one of three upgrades to pick. Three stars per place (cleared, fast, long chain) open six hats. Once a day there is a 60-second mess with a set place and toy, and an upgrade as the prize. The leaderboard counts everything a player ever smashed.

The game speaks English, or Indonesian when the device is set to it.

## Code

- `game.js` starts `src/app.js`, which runs the loop and connects everything.
- `src/sim.js` is the rules and draws nothing; `src/places.js` lays out the places and `src/kinds.js` lists what stands in them and what hangs on the rope.
- `src/stage.js` is the scene, `src/shade.js` the shaders; `src/kit.js` and `src/models.js` build every model.
- `src/ui.js`, `src/words.js` (both languages), `src/icons.js`, `src/input.js`, `src/sound.js`, `src/progress.js` (the save) and `src/editor.js` (edit mode) do what their names say.
- `game_config.json` holds the tuning and `extra`, the things a creator added to each place. Edit mode changes it: pick a place, add things, drag them, bin them.

The picture shrinks by itself when a phone cannot keep up.

## Assets and licences

| Asset | Source | Licence |
| --- | --- | --- |
| `music_main` | Generated with Astrocade's music tool; prompted as an original composition | Astrocade generation |
| `sfx_giggle`, `sfx_giggle2`, `sfx_wail`, `sfx_yawn`, `sfx_snore`, `sfx_crash`, `sfx_smash`, `sfx_yelp` | Generated with Astrocade's sound tool | Astrocade generation |
| `voice_nap` | Generated with Astrocade's speech tool | Astrocade generation |
| Thumbnail | Generated with Astrocade's thumbnail tool from pictures of this game | Astrocade generation |
| Every 3D model, shader, icon and other sound | Made by this game's own code | None needed |

The font embedded in `index.html` is Titan One by Rodrigo Fuenzalida, SIL Open Font License 1.1. The library in `vendor/` is Three.js 0.180, MIT, cut down to the parts used.

The baby, the people, the places and the toys are this game's own designs.

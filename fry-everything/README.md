# Fry Everything!

You run a street food stall with a giant wok. Stir raw things in the hot oil with one thumb: they puff up to twice their size, turn golden and fly to a hungry crowd. When the crowd is fed, something absurd drops in. Rub it until it swells, and it lands on the tower on top of your shop. Duck, toilet, sofa, castle, planet.

## How to play

- **Stir**: drag anywhere. The skimmer stays a little above the thumb. Arrow keys or WASD work too. Whatever raw thing it touches puffs up.
- **Serve**: push golden pieces over the edge. Pale ones bounce back, so nothing leaves too early. Serving many in a row pays more for each.
- **Do not leave them too long**: they turn brown, then burn. Burnt pieces pay nothing, and six at once set off the smoke alarm, which empties the wok. The goal already reached is kept.
- **Rub the giant** when it drops in. It lands on the tower and the shop opens: a bigger skimmer, more snacks at a time, or more coins for each piece.

There is no game over. Fifteen rounds in five places (night market, beach, city, jungle, space) each bring a new snack and a new giant, and most bring something new to poke: chilli, popcorn, golden cracker, ice, dough, firecracker, whisk, cheese, dinosaur egg, mirror, black hole. After the planet the menu starts again and every giant counts ten times taller.

What carries over: the tower, coins and upgrades. Coming back on another day finds tips from the crowd. The leaderboard ranks towers by height in metres. The tower can be shared as a picture.

The game speaks English, or Indonesian when the device is set to it.

## Code

- `game.js` starts `src/app.js`, which runs the loop and connects everything.
- `src/sim.js` is the rules and draws nothing. `src/menu.js` lists the snacks, giants and things to poke, and reads the rounds from `game_config.json`.
- `src/stage.js` is the scene; `src/shade.js` the shaders, including the puff that works on any model; `src/kit.js` and `src/models.js` build every model.
- `src/ui.js`, `src/words.js` (both languages), `src/icons.js`, `src/input.js`, `src/sound.js`, `src/progress.js` (the save) and `src/editor.js` (edit mode) do what their names say.
- `game_config.json` holds the tuning and `menu`, one entry a round. Edit mode changes it: step through the rounds and pick the snack, giant, thing to poke, place and goal. Tapping the wok or the giant changes them too.

The picture shrinks by itself when a phone cannot keep up.

## Assets and licences

| Asset | Source | Licence |
| --- | --- | --- |
| `music_main` | Generated with Astrocade's music tool; prompted as an original composition | Astrocade generation |
| `sfx_sizzle`, `sfx_crunch`, `sfx_cheer`, `sfx_puff` | Generated with Astrocade's sound tool | Astrocade generation |
| `voice_title`, `voice_crispy`, `voice_big`, `voice_more`, `voice_smoke`, `voice_toilet`, `voice_moon` | The cook's lines, generated with Astrocade's speech tool | Astrocade generation |
| Thumbnail | Generated with Astrocade's thumbnail tool from pictures of this game | Astrocade generation |
| Every 3D model, shader, icon and other sound | Made by this game's own code | None needed |

The font embedded in `index.html` is Titan One by Rodrigo Fuenzalida, SIL Open Font License 1.1. The library in `vendor/` is Three.js 0.180, MIT, cut down to the parts used.

The cook, the crowd and all things fried are this game's own designs.

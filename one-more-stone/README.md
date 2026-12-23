# One More Stone

A photoreal stone-balancing game. River stones wait on a plank; lift one, feel for the balance point, let go, and hope. A stone that slips off costs one of three chances. If the tower itself gives way, the run is over.

## How to play

- Drag a stone up from the plank and let go of it on the tower.
- Swipe a stone sideways on the plank to turn it, or tap it to turn it a little. A second finger turns a stone that is already in the air.
- Standing a stone upright gains more height and more risk.
- While a stone is held, a plumb line shows its centre of mass. It turns gold when it is over the centre of the stone below. Centred stones settle steadier, and centring several in a row raises the chime.
- Mouse: drag, wheel or Q / E to turn. Esc leaves and keeps the height.

## Coming back

- **Today**: nine stones, the same for every player, three tries, three medals. A stone that slips off is gone from the set. The set, the place and the day's mineral change at midnight UTC.
- **Streak**: consecutive days bring four minerals found nowhere else (days 3, 7, 14, 30).
- **Minerals**: 24 to collect. Twenty turn up in runs, four in each place; place one safely to keep it. They are slippery.
- **Places**: every centimetre stacked counts towards the next of five places.
- The leaderboard keeps the tallest tower in centimetres.

## Code

- `game.js` starts the app; `src/app.js` runs the loop and connects everything.
- `src/tower.js` is the physics and the rules, `src/deck.js` deals the stones, `src/shapes.js` makes their outlines. None of these draw, so `test/bots.mjs` can play them quickly.
- `src/round.js` turns touches into moves and tower events into sound, haptics and camera.
- `src/stage.js` is the 3D scene. `src/body.js` builds a stone's mesh, `src/bake.js` paints its rock on the GPU, `src/shading.js` adds contact shadows and wetness, `src/water.js` and `src/post.js` do what their names say.
- `src/progress.js` is the save, `src/screens.js` the menus, `src/editor.js` edit mode.
- `src/minerals.js` and `src/places.js` hold the looks. `game_config.json` holds the tuning, opening stones, and when each place opens.

The tower lives in one upright plane, so it never fails in a direction the player cannot see. When it falls, stones also tumble in depth.

Graphics have four levels. The game starts on the third and moves by measured frame time.

## Assets and licences

Everything under Poly Haven is CC0 (https://polyhaven.com/license), changed as noted.

| Asset ids | Source | Change |
| --- | --- | --- |
| `env_dawn`, `plate_dawn` | https://polyhaven.com/a/lakeside_sunrise | Cropped, resized, brightness re-encoded |
| `env_grotto`, `plate_grotto` | https://polyhaven.com/a/blue_grotto | Same |
| `env_cove`, `plate_cove` | https://polyhaven.com/a/secluded_beach | Same |
| `env_lake`, `plate_lake` | https://polyhaven.com/a/bell_park_pier | Same |
| `env_tide`, `plate_tide` | https://polyhaven.com/a/umhlanga_sunrise | Same |
| `plinth_*`, and `plinth` in `src/rocks.js` | https://polyhaven.com/a/namaqualand_boulder_03 | Mesh reduced to 9,000 triangles |
| `shelf_*`, and `shelf` in `src/rocks.js` | https://polyhaven.com/a/rock_07 | Mesh reduced to 3,000 triangles |
| `wood_*` | https://polyhaven.com/a/rough_wood | Resized |
| `tex_grain` | https://polyhaven.com/a/lichen_rock, https://polyhaven.com/a/gravel_concrete, https://polyhaven.com/a/rock_08 | Three greyscale maps packed in one picture |
| `music`, `amb_lake`, `sfx_*` | Generated with Astrocade's audio tools for this game | None |

Stone shapes, stone textures, icons and all other visuals are made by the game's own code.

Libraries, both MIT licensed and included in `vendor/`: Three.js 0.188 and Planck.js 1.5.1.

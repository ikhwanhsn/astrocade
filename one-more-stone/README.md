# One More Stone

A photoreal stone-balancing game. River stones wait on a plank; lift one, feel for the balance point, let go, and hope. A stone that slips off costs one of three chances. If the tower itself gives way, the run is over, unless an odd thing is holding the part below.

## How to play

- Drag a stone up from the plank and let go of it on the tower.
- Swipe a stone sideways on the plank to turn it, or tap it to turn it a little. A second finger turns a stone that is already in the air.
- Standing a stone upright gains more height and more risk.
- While a stone is held, a plumb line shows its centre of mass. It turns gold when it is over the centre of the stone below. Centred stones settle steadier, and centring several in a row raises the chime.
- Mouse: drag, wheel or Q / E to turn. Esc leaves and keeps the height.

## Odd things

Among the stones, one deal in three is something that washed up: an old TV, a rubber duck, a garden gnome, 14 in all. Set one down safely to collect it. It also anchors the tower, so it and everything below stop moving, and gives back one lost chance. When the tower above it collapses, the fall stops there: it costs one chance and the run goes on from what still stands. The result keeps the tallest height reached. Uncollected ones come first and in a fixed order, so the "Next find" on the result screen is the first thing to wash up in the next run.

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
- `src/things.js` holds the washed-up things, their weight and order. `src/things-data.js` holds their reduced meshes and the convex parts the physics uses, made from the models below. Their pictures load a few at a time while playing, and a thing is only dealt once its pictures are there.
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
| `thing_tv_*` | https://polyhaven.com/a/Television_01 | Mesh reduced to about 1,300 triangles; colour and normal pictures resized to 512 (the same for all below) |
| `thing_duck_*` | https://polyhaven.com/a/rubber_duck_toy | 1,500 triangles |
| `thing_chest_*` | https://polyhaven.com/a/treasure_chest | 2,600 triangles |
| `thing_cat_*` | https://polyhaven.com/a/concrete_cat_statue | 1,700 triangles |
| `thing_suitcase_*` | https://polyhaven.com/a/vintage_suitcase | First suitcase only, 2,000 triangles |
| `thing_gnome_*` | https://polyhaven.com/a/garden_gnome | 2,600 triangles |
| `thing_croissant_*` | https://polyhaven.com/a/croissant | 1,200 triangles |
| `thing_barrel_*` | https://polyhaven.com/a/wine_barrel_01 | 1,500 triangles |
| `thing_elephant_*` | https://polyhaven.com/a/carved_wooden_elephant | 2,000 triangles |
| `thing_cake_*` | https://polyhaven.com/a/strawberry_chocolate_cake | 2,600 triangles |
| `thing_bust_*` | https://polyhaven.com/a/marble_bust_01 | 2,200 triangles |
| `thing_tyre_*` | https://polyhaven.com/a/old_tyre | Laid flat, 1,400 triangles |
| `thing_bull_*` | https://polyhaven.com/a/bull_head | 2,200 triangles |
| `thing_horse_*` | https://polyhaven.com/a/horse_statue_01 | 2,800 triangles |
| `music`, `amb_lake`, `sfx_*` | Generated with Astrocade's audio tools for this game | None |

Stone shapes, stone textures, icons and all other visuals are made by the game's own code.

Libraries, both MIT licensed and included in `vendor/`: Three.js 0.188 and Planck.js 1.5.1.

# Selap Selip

A 3D motorbike game set in Indonesian traffic jams. The throttle looks after itself; the player slides a thumb to steer, holds the brake and taps the horn. The words are Indonesian on Indonesian phones and English on others, with a switch in the settings; signs, slogans and voices are Indonesian for everyone.

## How to play

- **Steer**: slide any finger left or right, anywhere on the screen, including a finger that is resting on a button.
- **Brake**: hold the red button. Letting go accelerates again.
- **Horn**: drivers ahead move over, doors close, stopped angkot pull away, and people on foot either hurry or wait. Each toot uses up a quarter of the street's patience, shown as the ring round the button; it refills slowly. Run it dry and the drivers close in while the horn stays dead for seven seconds. Tooting beside a school costs double. Big buses answer once, for a bonus.
- **Selip**: passing close scores, and passes in a row build a combo up to ×5. Every tenth in a row pays a bonus and refills the horn.
- **Coins**: rows of five lie in the gaps between the lanes, mostly switching sides, so they lead across the traffic. They pay garage money, never points, so the leaderboard is untouched. Every whole row makes the next coins worth more (100, 200, then 500: gold, red, purple); a fall starts again from gold. The purse on the left fills towards the next thing in the garage and turns green when it can be bought.
- **Three chances**: running into something costs one. Brushing a car's side ends the combo and sets the bike swaying; a second brush before it settles is a fall. Hitting a person costs two on an errand and ends an endless ride. Two failures in a row on the same errand bring a spare helmet, then two.
- Speed bumps want slowing for, potholes and floods cost speed, and at the level crossing the barrier has to be waited out.
- Keyboard: arrows or A and D steer, Down or Space brakes, H or Enter toots, C changes the camera, P pauses, R retries.

## Modes

- **Antaran**: 24 errands over four days, each day passing through all six areas. Each has three stars: arrive, arrive in time, and a goal of its own. Arriving rolls on to the next after a few seconds, and so does falling; any tap on the screen goes at once, and the ride waits if nobody touches the screen. The card after a delivered errand lists the three stars with the ones earned ticked, so the next stars to chase are clear before the ride rolls on. The end of a day stops to look back: its six errands with the stars each one holds, the day's total, and the day and errand that come next.
- **Surprises**: a convoy of buses that answer the horn, a flock of chickens, a sudden shower, the level crossing.
- **Bebas**: endless, one area flowing into the next every 700 m, faster and denser as it goes. The best score goes to the leaderboard. A chip under the score shows the record you are chasing and turns green the moment you pass it; the card afterwards says how far short you fell.
- **Garasi**: four bikes that ride differently, seven paints, six helmets and five batik shirts, bought with money earned riding.
- One errand a day pays extra, more on a streak. The pill on the home screen names it as the daily errand, shows the streak and, once it is done, says what it pays tomorrow; the card that pays it labels the bonus.

## Comfort

Four cameras (behind, over the handlebars, above, low behind the wheel), changed with one tap and remembered. Buttons on either side, five steering sensitivities, a relaxed mode (slower, one more chance), less camera movement, separate sound, music and vibration switches, graphics that adjust themselves, a pause when the game is left, and a countdown on return. The first two errands (`gentle` in `game_config.json`) have calmer drivers and forgive small knocks. The first teaches each control on the move and is staged in `tools/missions.mjs`. The closest pass of a ride is kept as a picture that can be shared.

## Code

The builders in `tools` and the checks in `test` live in the source repository, not in the published game.

- `game.js` starts the app; `src/app.js` runs the loop and connects everything.
- `src/sim.js` is the ride: bike, traffic, hazards, horn, score. It draws nothing. `src/areas.js` says who drives where and sets each area's light.
- `src/stage.js` is the scene, cameras and weather; `src/flock.js` draws many copies of a model in one call; `src/look.js` holds the shaders; `src/ground.js` paints the roads; `src/scenery.js` deals out the roadside; `src/rig.js` is the player's bike and rider.
- `src/atlas.js` paints everything printed: signs, stickers, plates, truck backs, batik.
- `src/words.js` holds the English for every Indonesian phrase and picks the language. In `game_config.json`, `order` is the riding order; an errand's number in the list never changes, because saves use it.
- `src/ui.js`, `src/input.js`, `src/sound.js`, `src/progress.js` (the save) and `src/editor.js` (edit mode) do what their names say.
- `src/models.js` is generated. `tools/models` builds it, with soft shading worked out in advance: `node tools/models/build.mjs` (needs `three`, `three-mesh-bvh` and `meshoptimizer`).
- `game_config.json` holds the tuning and every errand with its hazards. Edit mode changes the same data: drag a hazard along the road, add or bin one, change the area, length, goal, time and crowd.

Lanes hold still in the rules: the road's bends and dips are only drawn. Distant models use fewer triangles, reflections on wet roads are the same models drawn upside down, and dry-road shadows are the models flattened along the sunlight.

## Assets and licences

| Asset ids | Source | Licence |
| --- | --- | --- |
| `sky_*` (6) | Generated with Astrocade's image tool for this game, resized | Astrocade generation |
| `truk` | Two paintings generated with Astrocade's image tool, combined | Astrocade generation |
| `music_*` (3), `amb_*` (2), `sfx_*` (3) | Generated with Astrocade's audio tools for this game | Astrocade generation |
| `v_*` (6) | Voice lines generated with Astrocade's speech tool | Astrocade generation |
| Every 3D model (the coin is made in `src/flock.js`), road, sign, icon, the engine, horn, bus melody and chimes | Made by this game's own code | None needed |

Fonts embedded in `index.html`, all SIL Open Font License 1.1: Shrikhand (Jonny Pinhorn), Titan One (Rodrigo Fuenzalida), Baloo 2 (Ek Type).

Library in `vendor/`: Three.js 0.188, MIT.

Every business, place, number plate and bus destination is invented. Phrases on vehicles and signs are everyday ones.

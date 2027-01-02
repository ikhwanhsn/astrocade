# Keep Grandma on the Roof!

Grandma has twelve wishes and a very small car. She rides in her armchair on top of a swaying pile of passengers, and the driver's job is to keep the pile under her.

## How to play

- **Hold** anywhere to drive and **drag** to steer. Letting go slows down. On a keyboard: arrow keys or A and D, down to slow.
- When Grandma leans, **steer under her**. If she falls she hangs on to the washing line and skis behind the car on a tea tray; drive straight and she climbs back up: the closer your car is lined up under her, the faster she climbs, and once she is back on the roof she gets a couple of seconds to steady herself before she can slip again. Swing her about for too long, or miss a jump, and the ride is over. A hard bump while she hangs on takes a third of the grip she has left and knocks her climb back a little, but does not end the ride on its own. She opens a parachute and wants to go again.
- **Passengers** are picked at gates. Each one makes the pile taller and wobblier, and each one takes a bump that would otherwise reach Grandma. Most bring something: the hen lays golden eggs, the goat eats what you hit, the acrobat catches Grandma once. Cows that get in the way simply get a ride.
- **Grandma's whims.** On the road she shouts for something: that cow, a jump, a crash into the hay, a certain passenger, coins, a close shave, a look down the cliff. A yellow arrow points at it. Do it and a hat drops onto her head, on top of the ones she already wears, and turbo comes sooner. Ignoring her costs nothing. The tower of hats grows from trip to trip and is lost with the ride; the 24 kinds stay in her collection, and one can be chosen to start with.
- Close calls, jumps and rescues fill Grandma's joy. When it is full she goes **turbo** and nothing can stop the car.
- **Clean driving pays.** Every gate reached without a bump or a fall raises the coin multiplier, up to ×5. A bump takes one off, a fall takes it back to ×1. Later worlds are wobblier, and Grandma's grip on the line, shown in the bar while she skis, runs out sooner each time she falls. Each time she climbs back onto the roof she gets half of that grip back, so a saved fall does not make the next one hopeless.

Twelve wishes: the hills, a mountain pass, the jungle, a canyon, snow, a volcano, the city at night, a fun park, dinosaurs, the sea, the clouds and the Moon. After that they come round again, longer and faster. Each trip has three stars, and "never fell" is the hard one. The leaderboard keeps the longest ride without dropping her. Coins buy eight vehicles, and the trip of the day has one kind of passenger and pays 50 coins more for each day in a row that you come back for it, up to 350.

A trip ends as a postcard that can be shared as a picture. The game speaks English, or Indonesian when the device is set to it.

## Code

- `game.js` starts `src/app.js`, which runs the loop and connects everything.
- `src/sim.js` is the rules and draws nothing. `src/road.js` builds a trip from the beats listed in `src/worlds.js`; `src/riders.js` lists passengers and vehicles, `src/hats.js` the hats and which one comes next.
- `src/stage.js` is the scene and camera, `src/ground.js` the road and land, `src/look.js` the colours of each world, `src/shade.js` the shaders; `src/kit.js`, `src/cast.js` and `src/models.js` build every model.
- `src/ui.js`, `src/words.js` (both languages), `src/icons.js`, `src/input.js`, `src/sound.js`, `src/progress.js` (the save) and `src/editor.js` (edit mode) do what their names say.
- `game_config.json` holds the tuning and `extra`, the things a creator added to each world. Edit mode changes it: pick a world, add things, drag them, bin them.

The picture shrinks by itself when a phone cannot keep up.

## Tests

These live in the repository only, not in the game on Astrocade.

- `node test/bots.mjs 6` drives every trip with four simulated players of different judgement.
- `node test/host.mjs` serves the game with a stand-in for the Astrocade host; `node test/touch.mjs` then plays it with a finger (needs `playwright-core` and Chrome).

## Assets and licences

| Asset | Source | Licence |
| --- | --- | --- |
| `music_main` | Generated with Astrocade's music tool; prompted as an original composition | Astrocade generation |
| `sfx_crash`, `sfx_cheer` | Generated with Astrocade's sound tool | Astrocade generation |
| `voice_whee`, `voice_whoa`, `voice_back`, `voice_faster`, `voice_again`, `voice_made`, `voice_help` | Generated with Astrocade's speech tool | Astrocade generation |
| Thumbnail | Generated with Astrocade's thumbnail tool from pictures of this game | Astrocade generation |
| Every 3D model, shader, icon and other sound | Made by this game's own code | None needed |

The font embedded in `index.html` is Titan One by Rodrigo Fuenzalida, SIL Open Font License 1.1. The library in `vendor/` is Three.js 0.180, MIT, cut down to the parts used.

Grandma, the passengers, the vehicles and the places are this game's own designs.

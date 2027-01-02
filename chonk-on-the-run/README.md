# Chonk on the Run

You are Oyen, the fat orange cat who stole dinner. Run from Grandma, eat everything that fits in your mouth, and grow from the kitchen floor to the moon. Every time you outgrow a place, Grandma comes back with something bigger.

## How to play

- **Run**: hold anywhere and drag; the cat runs the way the thumb moves. Arrow keys or WASD work too.
- **Leap**: let go. A leap clears sandals, water and charging helpers, and the landing swallows things a little too big to eat on foot. Space on a keyboard.
- **Eat** what is smaller than you. Bigger things block the way until you have grown; they hop when they become food.
- **Grandma** throws sandals at the red circles and catches whatever she touches. Vehicles that hit something big at speed crash. Three hearts; a hit costs one, and each new place gives one back.
- **Bath time**: the first time the hearts run out in a run, Grandma holds the cat over a bath. Tap fast (or shake a held thumb, or hit the keys) to wriggle free: Grandma falls in, and the cat shoots off with the zoomies and one heart. Too slow, and the run is over. It happens once a run and never in space, where the heaviest weights are made.
- **Zoomies**: eating and close escapes fill the ring under the cat. When it is full, for five seconds you are fast, can eat anything and can knock Grandma flying.
- **Things cats cannot resist**: a cardboard box hides you, a cucumber sends you sky-high, catnip starts the zoomies, milk pulls food in, a heart gives a life back.

- **Powers**: in every new place, twice from the market to the islands, and at the start for anyone who has played before, three snacks turn up side by side and the cat can take one for the rest of the run: a kitten that eats along, laser eyes that shrink big things into food, wings, a pan hat that blocks a hit, beans that make every leap a fart that knocks Grandma out, a magnet, a big mouth, or chili for longer zoomies. The cat wears what it took, also on the poster. Each goes up to level 3, and space gets harder with every power so that weights stay comparable with runs without them.

Seven places: kitchen, garden, market, town, city, islands, space. Grandma: on foot, bicycle, scooter, fire engine, helicopter, robot, UFO. Eating the moon after the islands is the win; space then goes on, faster each time round, until she gets you. The result is a WANTED poster with the cat's weight and what it ate, which can be shared as a picture. The heaviest cat goes to the leaderboard, in kilograms.

What carries over: bites add up over all runs and open seven more cats; the heaviest weight reached is shown on the title, and while a run is played the weight to beat is shown until the run passes it, which is cheered; an order of the day is shown while it counts up and gives 120 extra bites when it is done, with a cheer the moment it completes; the first run each day keeps a streak of days in a row going: the title remembers yesterday's and asks for today's, and the poster pays 60 extra bites for each day in the row, up to five; from the third place on, a run can start one place before the furthest reached, up to the city, chosen on the poster and offered again on the title screen.

The game speaks English, or Indonesian when the device is set to it.

## Code

- `game.js` starts `src/app.js`, which runs the loop and connects everything.
- `src/sim.js` is the rules and draws nothing; `src/places.js` lists the places, the powers, what lies in them, their sizes, Grandma's vehicles and her helpers. Moving up divides every distance by 2.5, so play always happens at the same scale.
- `src/stage.js` is the scene; `src/shade.js` the shaders; `src/kit.js` and `src/models.js` build every model.
- `src/ui.js`, `src/words.js` (both languages), `src/icons.js`, `src/input.js`, `src/sound.js`, `src/progress.js` (the save and the order of the day) and `src/editor.js` (edit mode) do what their names say.
- `game_config.json` holds the tuning and `firstRoom`, the kitchen every run starts in. Edit mode changes it: drag, add or remove things, and drag the floor to look around. An empty `firstRoom` gives a kitchen laid out at random.

The picture shrinks by itself when a phone cannot keep up.

## Assets and licences

| Asset | Source | Licence |
| --- | --- | --- |
| `music_main` | Generated with Astrocade's music tool; prompted as an original composition | Astrocade generation |
| `sfx_burp`, `sfx_meow`, `sfx_yowl`, `sfx_heli` | Generated with Astrocade's sound tool | Astrocade generation |
| `voice_oyen`, `voice_fish`, `voice_back`, `voice_got`, `voice_ouch`, `voice_bath`, `voice_big` | Grandma's lines, generated with Astrocade's speech tool | Astrocade generation |
| Thumbnail | Generated with Astrocade's thumbnail tool from pictures of this game | Astrocade generation |
| Every 3D model, shader, icon and other sound | Made by this game's own code | None needed |

The font embedded in `index.html` is Titan One by Rodrigo Fuenzalida, SIL Open Font License 1.1. The library in `vendor/` is Three.js 0.180, MIT, cut down to the parts used.

Oyen (an Indonesian nickname for orange cats), Grandma, her helpers and all places are this game's own designs. The monument in the city and the vehicles are generic.

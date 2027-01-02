# Stop Petting Me!

Fluffy animals with short tempers sit down on a spring stool to be petted. Rub them with a thumb until they melt, and let go before they bonk your hand.

## How to play

- **Rub** the animal. The heart beside it fills; when it is full the animal melts, becomes a friend and joins the crowd at the back.
- **Look at the face.** When it glares, let go. Rub on and it bonks the hand, which costs a plaster. Letting go at the last moment pays extra. Some only yawn or bluff. In the first three places the glare lasts a third longer, to learn the faces.
- **Find the spot.** Every kind has a favourite place and one it cannot stand: head, cheek, belly or feet. A tip says so when a rub on the wrong place goes on. They are dealt anew each run, so what was learned on the first cat helps with the second.
- **Every kind has its own temper.** Bunnies want it fast, sloths slowly, sheep fill with static and puffers with air, owls keep staring after the glare, geese bluff, foxes smile when they are angry.
- **Not everyone is an animal.** Mops, cacti, wind-up toys and the player's boss in a wig sit down as well. Leave them alone or press NOPE to fire them off the stool.
- Three friends in a row raise the multiplier, up to ×5. A bonk ends the row, and so does leaving someone to wait too long.

Nine places, from the garden to the Moon, each with a big visitor at the end and one of ten helpers to pick before the next. After the Moon they come round again with a twist (always two, everyone huge, eyes shut, gold, bluffs) and shorter glares. A run is over when the plasters are gone.

Friends made add up over all runs and unlock eight hands, which change only the look. The album keeps the 33 kinds. A later run can start at any place already reached, and there is a challenge every day. A lost run ends as a photo that can be shared. The game speaks English, or Indonesian when the device is set to it.

On a keyboard: hold space to rub, arrows to choose where, N for NOPE, Escape to pause.

## Code

- `game.js` starts `src/app.js`, which runs the loop and connects everything.
- `src/sim.js` is the rules and draws nothing. `src/cast.js` lists the animals, their tempers and the places.
- `src/animal.js` builds and moves every visitor, `src/skin.js` their bodies, `src/shade.js` the fur and other shaders, `src/hand.js` the hands, `src/scenery.js` the places, `src/stage.js` the scene, camera and particles.
- `src/ui.js`, `src/words.js` (both languages), `src/icons.js`, `src/kit.js`, `src/input.js`, `src/sound.js`, `src/progress.js` (the save) and `src/editor.js` (edit mode) do what their names say.
- `game_config.json` holds the tuning and `looks`, what a creator changed about each animal. Edit mode changes it: pick an animal, then its colour, eyes and fluff.

The picture shrinks and the fur thins by itself when a phone cannot keep up.

## Tests

These live in the repository only, not in the game on Astrocade.

- `node test/bots.mjs 100` plays whole runs with four simulated players of different reactions and judgement.
- `node test/host.mjs` serves the game with a stand-in for the Astrocade host; `node test/touch.mjs` then plays it with a finger (needs `playwright-core` and Chrome).

## Assets and licences

| Asset | Source | Licence |
| --- | --- | --- |
| `music_main` | Generated with Astrocade's music tool; prompted as an original composition | Astrocade generation |
| `say_cat`, `say_dog`, `say_squeak`, `say_duck`, `say_goose`, `say_frog`, `say_sheep`, `say_pig`, `say_cow`, `say_low`, `say_owl`, `say_alien` | Generated with Astrocade's sound tool | Astrocade generation |
| `voice_stop`, `voice_told`, `voice_love`, `voice_nope`, `voice_big` | Generated with Astrocade's speech tool | Astrocade generation |
| Thumbnail | Generated with Astrocade's thumbnail tool from pictures of this game | Astrocade generation |
| Every 3D model, shader, icon and other sound | Made by this game's own code | None needed |

The font embedded in `index.html` is Titan One by Rodrigo Fuenzalida, SIL Open Font License 1.1. The library in `vendor/` is Three.js 0.180, MIT, cut down to the parts used.

The animals, the hands and the places are this game's own designs.

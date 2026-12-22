# Sweater Thief

A mouse steals thread from a sleeping giant's sweater and uses it to lasso cloud sheep.

The sweater is both the health bar and the ammunition. Thread in the air is sweater the giant is not wearing, so a bigger loop catches more sheep but leaves him colder. When the sweater is gone he wakes up, and the run ends.

## How to play

- Drag anywhere to pull thread. Cross your own thread, or lift your finger near an earlier part of it, to close a loop.
- Sheep inside a loop become wool that knits the sweater back. More sheep in one loop score much more (10 x n x n).
- Golden sheep give triple wool and 50 bonus points.
- Consecutive catches raise the score multiplier, up to x5. Losing the thread resets it.
- Moths bite any thread they touch. Loop a moth to remove it for 40 points.
- Never close a loop around a hedgehog: it snaps the thread. Hedgehogs appear from the third sweater.
- Filling the sweater starts the next of eight designs, with a bonus and more danger. Designs you reach can be worn from the wardrobe.

Space or Enter starts and restarts a run; drawing works with touch or a mouse.

## Edit mode

Drag the giant or any opening sheep. The buttons add a sheep, switch the selected one between plain and golden, or delete it. Speeds, counts and yarn values are in the settings panel. Everything is written to `window.gameConfig`.

## Code

| File | Role |
| --- | --- |
| `game.js` | Defines `run(mode)` |
| `src/app.js` | Loading, screens, input, saves, leaderboard, main loop |
| `src/world.js` | The rules, with no drawing or sound; reports events through `emit` |
| `src/play.js` | One run: draws the world and turns its events into sound, haptics and particles |
| `src/sweaters.js` | The eight designs and the stitch layout that unravels |
| `src/screens.js` | Title, game over, wardrobe, leaderboard |
| `src/editor.js` | Edit mode |
| `src/draw.js`, `src/effects.js`, `src/geometry.js`, `src/audio.js` | Drawing helpers, particles, loop maths, sound |
| `src/config.js` | Constants, config defaults, settings panel |
| `game_config.json` | Tunable values and the leaderboard declaration |
| `asset_map.json` | Art, music and sound effects, all generated for this game |

The game needs the Astrocade host, which supplies `window.lib`, `window.gameConfig` and `window.mode`.

# Wrap It Up, Santa!

Drive Santa's sleigh with one thumb. A ribbon streams out behind it: close a loop and everything inside is wrapped, lit and scored. Light every house and free the lost reindeer in each town before the sun comes up.

## How to play

- **Steer**: hold anywhere and move the thumb; the sleigh heads the way the thumb moves. Drawing a circle with the thumb drives a circle. Arrow keys or WASD work too.
- **Loop**: drive back to your own ribbon to close a loop round dark houses, trees, frozen reindeer, fallen stars and grumps. Everything in one loop is multiplied by how many things it holds, up to x10.
- **The night is the clock**: the bar runs down and the sky turns to dawn. Every wrap wins time back. When the sun is up the run ends.
- **Grumps** carry scissors and cut the ribbon behind you; touching one costs 4 seconds. Snowball grumps show a red line, then charge along it. Big grumps take two loops. Looping a grump turns it into a present.
- **Reindeer**: each town has one frozen reindeer that joins the team. All eight saves the night (the win), and the run carries on for score.
- After each town, pick one of three gifts for the rest of the run.

## Why runs differ, and what carries over

Every town after the first is laid out afresh. Which gifts are offered changes the plan. The number of things wrapped adds up over all runs and opens six more gifts, seven ribbons and five sleighs. The best score goes to the leaderboard. A player's first two runs start in the town set in `game_config.json`; the clock waits for the first loop in the very first run.

The game reads as a winter game all year. "Merry Christmas!" replaces "Night saved!" on the win only from 1 December to 6 January, by the player's clock.

## Code

- `game.js` starts `src/app.js`, which runs the loop and connects everything.
- `src/sim.js` is the rules and draws nothing; `src/town.js` lays towns out; `src/perks.js` lists gifts, ribbons, sleighs and when they open.
- `src/stage.js` is the scene; `src/shade.js` the shaders (the world curves away so the sky stays in view); `src/kit.js` and `src/models.js` build every model.
- `src/ui.js`, `src/icons.js`, `src/input.js`, `src/sound.js`, `src/progress.js` (the save) and `src/editor.js` (edit mode) do what their names say.
- `game_config.json` holds the tuning and the first town. Edit mode changes the same data: drag, add or remove houses and trees, and drag the snow to look around.

The picture shrinks by itself when a phone cannot keep up.

## Assets and licences

| Asset | Source | Licence |
| --- | --- | --- |
| `music_main` | Generated with Astrocade's music tool for this game; prompted as an original composition, not an existing song | Astrocade generation |
| `sfx_cheer`, `sfx_sleigh` | Generated with Astrocade's sound tool for this game | Astrocade generation |
| `voice_ho` | "Ho, ho, ho!", generated with Astrocade's speech tool | Astrocade generation |
| Thumbnail | Generated with Astrocade's thumbnail tool from a screenshot of this game | Astrocade generation |
| Every 3D model, shader, icon, bell and effect | Made by this game's own code | None needed |

The font embedded in `index.html` is Titan One by Rodrigo Fuenzalida, SIL Open Font License 1.1. The library in `vendor/` is Three.js 0.180, MIT, cut down to the parts used.

Santa, his sleigh, the reindeer and the grumps are this game's own designs.

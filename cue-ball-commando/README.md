# Cue Ball Commando

A top-down shooter on a pool table. You are the cue ball, the bots are the numbered balls.

**The twist:** shots bounce off the cushions and hit harder after each bounce (x2, then x3). Bots learn to sidestep straight shots but never see a bounced one coming, and striped bots can only be hurt by bounced shots.

## How to play

- Left thumb moves. Right thumb aims: a short drag shows the shot's path, a longer drag past the dashed ring fires.
- Middle buttons: dash (dodges through shots) and gadget (charges with bounced hits).
- Mouse and keyboard: WASD or arrows, mouse to aim and fire, Space to dash, E for the gadget, Esc to pause.

## Progression

- 30 missions on 6 tables: clear, hold, survive, take out the captain, and a boss every fifth mission. Three stars each.
- Coins buy weapon levels, gadgets, hearts and a faster dash. New weapons and gadgets open as missions are cleared.
- Most multi-wave missions offer one of three perks between waves.
- Endless opens after 10 cleared missions. The leaderboard score is the sum of the best score per mission plus the best endless score.

## How bots get harder

`botBrain(level)` in `src/bots.js` turns one number, the mission's place in the campaign, into every skill: warning time, aim error, aiming ahead, dodging, cover, flanking, how many fire at once, burst length, speed and health. Every attack still shows its line first.

| Ball | Bot | Habit |
| --- | --- | --- |
| 1 | Rookie | One shot at a time |
| 2 | Leader | Aims where you are heading |
| 3 | Rusher | Runs in, fires wide |
| 4 | Sniper | Hides, then fires very fast |
| 5 | Dodger | Sidesteps straight shots |
| 6 | Banker | Shoots off the cushions |
| 7 | Captain | Calls volleys, makes the squad flank |
| 9-15 | Striped | The same bots, immune to straight shots |

## Code

- `game.js` starts everything; `src/app.js` runs the loop and connects the parts.
- `src/world.js` is the whole fight with no drawing or sound; `src/bots.js` and `src/bosses.js` are the opponents; `src/geometry.js` has bounces, collisions and pathfinding.
- `src/missions.js` reads missions, builds endless waves, and scores. `src/arsenal.js` lists weapons, gadgets, perks and prices. `src/progress.js` is the save.
- `src/painter.js`, `src/effects.js`, `src/icons.js`, `src/screens.js`, `src/audio.js`, `src/pad.js` are what the player sees, hears and touches.
- `src/editor.js` is edit mode: drag cushions and the start spot, add or remove them, and tap a wave's bots to change them.
- `game_config.json` holds the tuning values, table layouts and missions.

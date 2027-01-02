These files and `tools/` are not part of the published game.

- `node test/host.mjs` serves the game at http://127.0.0.1:4173 with a stand-in for the Astrocade host. Add `?mode=edit` for the editor or `?quality=0` (to 3) to fix the graphics level.
- `node test/bots.mjs endless [runs] [skill]` rides the endless road with three simulated riders (`pemula`, `biasa`, `jago`); `missions [runs] [day]` rides the errands; `walls [runs]` checks that the traffic always leaves a way through; `coins [runs]` compares riders who chase the coins with riders who ignore them.
- `node tools/missions.mjs` lays the errands out again and overwrites those in `game_config.json`.

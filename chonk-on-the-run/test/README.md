These files are not part of the published game.

- `node test/host.mjs` serves the game at http://127.0.0.1:4173 with a stand-in for the Astrocade host. Add `?mode=edit` for the editor or `?quality=0.6` (to 1) to fix the picture size.
- `node test/bots.mjs [runs] [skill]` plays whole runs with six simulated players; `test/brain.mjs` is how they think. `LAG=0.3` in front makes their hands 0.3 seconds late.
- `node test/touch.mjs <folder>` goes through every screen by touch in Chrome and saves pictures. Needs `playwright-core`; set `PLAYWRIGHT` to its path and `CHROME` to a browser.

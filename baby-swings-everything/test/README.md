These files are not part of the published game.

- `node test/host.mjs` serves the game at http://127.0.0.1:4173 with a stand-in for the Astrocade host. Add `?mode=edit` for the editor or `?quality=0.6` (to 1) to fix the picture size.
- `node test/bots.mjs [runs] [seconds]` plays whole visits with four simulated players; `test/brain.mjs` is how they think. Their hands are 0.3 seconds late unless `LAG` says otherwise. `HARD`, `WAKE` and `NAP` try other balances.
- `node test/touch.mjs <folder> [seconds]` goes through every screen by touch in Chrome, then plays a ten-minute first visit, and saves pictures. Needs `playwright-core`; set `PLAYWRIGHT` to its path and `CHROME` to a browser.

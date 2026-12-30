These files are not part of the published game.

- `node test/host.mjs` serves the game at http://127.0.0.1:4173 with a stand-in for the Astrocade host. Add `?mode=edit` for the editor or `?quality=0.6` (to 1) to fix the picture size.
- `node test/bots.mjs [runs] [rooms]` plays every place with four simulated players; `test/brain.mjs` is how they think. Their hands are 0.3 seconds late unless `LAG` says otherwise. `KIT=draft` gives them random symptoms, as a player would collect them; `ENCORE=1` lets them stay for more once a place is cleared.
- `node test/touch.mjs <folder>` goes through every screen by touch in Chrome, then plays a six-minute first visit, and saves pictures. Needs `playwright-core`; set `PLAYWRIGHT` to its path and `CHROME` to a browser.

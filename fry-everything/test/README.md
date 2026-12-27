These files are not part of the published game.

- `node test/host.mjs` serves the game at http://127.0.0.1:4173 with a stand-in for the Astrocade host. Add `?mode=edit` for the editor or `?quality=0.6` (to 1) to fix the picture size.
- `node test/bots.mjs [seconds] [sessions]` plays the rules without a picture with five simulated players; `test/brain.mjs` is how they think. `LAG=0.3` is how many seconds late their hands are.
- `node test/touch.mjs <folder> screens` goes through every screen by touch in Chrome and saves pictures. `node test/touch.mjs <folder> session newcomer 330` plays a first-time session by touch and writes down when each new thing appeared. Both need `playwright-core`; set `PLAYWRIGHT` to its path and `CHROME` to a browser.

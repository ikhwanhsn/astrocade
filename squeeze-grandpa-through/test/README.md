These files are not part of the published game.

- `node test/host.mjs` serves the game at http://127.0.0.1:4173 with a stand-in for the Astrocade host. Add `?mode=edit` for the editor or `?quality=0.6` (to 1) to fix the picture size.
- `node test/bots.mjs [runs] [seconds]` plays whole visits with four simulated players; `test/brain.mjs` is how they think. They differ in hand, timing and judgement, and are 0.3 seconds late unless `LAG` says otherwise.
- `node test/touch.mjs <folder> [seconds] [skill]` goes through every screen by touch in Chrome, then plays a long first visit through pointer events and lists when each new thing appears.
- `node test/record.mjs <folder> [seconds] [skill] [place]` saves the frames of a simulated visit.

The browser scripts need `playwright-core`; set `PLAYWRIGHT` to its path and `CHROME` to a browser.

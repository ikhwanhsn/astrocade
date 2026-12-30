# Runaway Trolley!

A googly-eyed supermarket trolley has slipped its rail. Hold and drag one thumb to steer it around a store, fill the
shopping list and roll into the checkout. The cart is rear-heavy and tippy: it drifts on polished floors, slides on
puddles and oil, squeaks through corners and flies into a turbo when you slide enough. Hard knocks fill the wobble
gauge; fill it up and the trolley flips over.

## How to play

- **Hold anywhere and drag left or right** to steer. Dragging **up** goes faster, dragging **down** slows down.
- **Drive over the grocery stickers** on the floor. Each one flies into the basket; quick chains make a combo.
- When the shopping list is done, the **checkout light turns gold**. Roll into it to cash out.
- **Sliding** (drifting round corners or across puddles) charges the **turbo bar**; when it is full the trolley
  takes off on its own for a moment.
- Bumping into shelves and walls adds **wobble**. If the wobble bar fills, the trolley tips over and the store ends.
- Clearing a store offers **one of three upgrades** (steering, grip, speed, wobble, magnet, combo, turbo). Each
  stacks up to three times.
- **Stars** (1 for clearing, +1 for a mostly clean run, +1 for beating the store's par time) unlock **8 collectable
  trolleys**, each with different handling.
- The **Daily Dash** seeds a fresh twist on one store every day.
- Twelve stores: Corner Store, Fish Market, Bakery, Big Supermarket, Toy Store, Hardware Store, Pharmacy,
  Electronics, Flower Shop, Warehouse Club, Night Market (dark, with lantern light) and Mega Mart. The last four
  stores are tippier, and clearing the twelfth starts Overtime: faster and tippier each lap.
- **Leaderboard**: your best streak score (the points banked over consecutive stores without tipping).
- The game speaks English, or Indonesian when the device is set to it. Keyboard: arrows / WASD.

## Code

- `game.js` starts `src/app.js`, which owns the loop, the state machine and every screen change.
- `src/sim.js` is the driving model, the wobble, pickups, turbo, combo and checkout; it draws nothing.
- `src/places.js` holds the twelve stores and generates shelves, hazards, shopping list and checkout.
- `src/render.js` draws the store, labels and the target chevrons; `src/trolleys.js` holds the eight vehicles and
  their top-down drawings; `src/items.js` draws the 29 groceries; `src/icons.js` draws upgrade icons.
- `src/ui.js` builds the HUD and the DOM panels; `src/words.js` holds both languages and the upgrade list.
- `src/input.js` reads one thumb (or keys), `src/sound.js` synthesizes every effect in WebAudio and plays the music
  asset, `src/progress.js` is the save, `src/editor.js` is edit mode.
- `test/` holds the local host stub, the simulated drivers and the browser tests (not part of the published game).

## Edit mode

Pick a store in the top bar, add any of eight groceries with the buttons, drag a glowing item to move it, and
"Remove last" to take it back. Extra items are extra shopping-list targets. They are stored in
`window.gameConfig.extra` under the store number.

## Tuning

`game_config.json` holds the sliders shown in the platform's settings panel: top speed, steering, grip and wobble
damping, plus music volume. The leaderboard is declared there under `persistent_storage_config`.

## Assets and licences

| Asset | Source | Licence |
| --- | --- | --- |
| `music_main` | Generated with Astrocade's music tool; prompted as an original composition | Astrocade generation |
| Everything else: trolleys, groceries, shelves, icons, effects | Made by this game's own code | None needed |
| Titan One font (embedded in `index.html`) | Rodrigo Fuenzalida | SIL Open Font License 1.1 |

No other outside assets are used. The trolley, stores, groceries and all names are this game's own designs.

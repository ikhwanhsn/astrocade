# Dye the Yeti!

A fluffy yeti wants a new colour for every occasion. Squeeze paint tubes into his vat, stir with one thumb until the paint is smooth and close to the wish, then press **SPLASH!** — the yeti cannonballs in, pops out dyed the colour you mixed, and strikes a pose. Closer match, more stars and points.

## How to play

- The wish card at the top shows the colour the yeti wants, its name, and a ring that fills as your mix gets closer.
- **Tap or hold** a paint tube to squeeze blobs into the vat. Each tube shows how much paint is left.
- **Drag your thumb inside the vat** to stir. Paint blends like real poster paint: yellow + blue makes green, red + yellow makes orange, white makes pastels, black makes deep shades. Beige murk and brown happen too, so keep to the recipe.
- The ring and percentage count **both** right colour and how evenly it is blended: unstirred blobs score low, so stir until the paint is smooth.
- Press **SPLASH!**. The yeti dives in and comes out dyed your mix. ★★★ at 94.5% or closer, ★★ at 87%, ★ at 74%. A ★★ ceiling applies if you open the hint (💡), which shows the recipe.
- A miss keeps the same wish and lets you go again at once; any star moves to the next wish. **↺** dumps the vat and refills the paint.
- The yeti is a foodie: the closer the colour, the bigger his grin. He never gets hurt and never says anything mean.

### What changes as you play

Ten stages, three wishes each, then endless *YetiStar* laps that keep the score climbing:

| Stage | Place | What is new |
| --- | --- | --- |
| 1 Morning Stretch | sunrise cave | gentle 2-colour wishes, plenty of paint |
| 2 Snowball Day | snowy yard | **limited paint** per tube |
| 3 Tea with Granny | granny's parlour | **white and black** tubes: pastels and dark shades |
| 4 Disco Cave | disco | **sparkle wishes**: add a tap of glitter |
| 5 Rush Hour | city at dusk | **timer**: beat the clock |
| 6 Surf's Up | beach | deeper 3-pigment mixes, shorter timer |
| 7 Space Yeti | the Moon | **blind wishes**: no live match meter, trust your eyes |
| 8 Date Night | bistro | timed, special colours |
| 9 Superstar | red carpet | deep recipes under the clock |
| 10 Yeti's Birthday | party | sparkle, deep colours and a timer together |
| Endless | any place | random wishes, faster timers, score chase |

Every finished wish becomes a postcard in the yeti's **scrapbook** (twelve kept). A **daily wish** pays ×3 and a +500 bonus once a day. The **top players** board ranks total points. Any finished pose can be **shared** as a picture.

## Code

- `game.js` — entry point; the host calls `window.run(mode)`.
- `src/app.js` — the loop, input, screens, reveal, sharing, edit mode.
- `src/paint.js` — RYB paint maths (Gossett & Chen), the 64 × 64 vat with its velocity field and agitation-based blending, wish generation and colour names.
- `src/progress.js` — stages, wishes, scoring, save shape.
- `src/places.js` — the ten backdrops, drawn with canvas paths.
- `src/yeti.js` — the yeti: body, face and eleven poses/props.
- `src/sound.js` — Web Audio sound effects and the music loop.
- `src/words.js` — English and Indonesian text.
- `game_config.json` — tuning, layout for edit mode, and the leaderboard declaration.
- `test/` — `host.mjs` (stub host), `touch.mjs` (finger tests), `long.mjs` (ten-minute first visit), `bots.mjs` (simulated players). Not part of the uploaded game.

In **edit mode** you can drag the yeti and the vat and pick any of the ten backdrops; the layout is written to `window.gameConfig.layout`. Sliders in the game settings change stirring strength and the time limit.

## Assets and licences

| Asset | Source | Licence |
| --- | --- | --- |
| `music_main` | Generated with Astrocade's music tool, prompted as an original loop | Astrocade generation |
| Thumbnails | Generated with Astrocade's thumbnail tool from this game | Astrocade generation |
| All paint, yeti, prop, backdrop, particle and icon drawing | Made in this game's own code (canvas paths) | None needed |
| All sound effects (bloops, squelches, splash, cheer, fizzle) | Synthesised at runtime with Web Audio | None needed |

The font embedded in `index.html` is **Titan One** by Rodrigo Fuenzalida, SIL Open Font License 1.1. No other third-party code is used. Every colour name, recipe, stage and character is this game's own.

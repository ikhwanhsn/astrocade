# Bigger Than Me!

Your phone's camera reads the colours in front of it and turns **you** into a cheeky cartoon angler who stars in the game. Hold and pull back to cast, tap when the bobber plunges to set the hook, then hold to reel and let go when the fish runs, before the line snaps. Land nine silly fishing spots, fill the trophy album, and catch something **bigger than you** (you weigh 12 kg).

The game is fully playable by touch with no camera at all: without it you get a classic angler, and the **New look** button in the menu gives you a random one instead.

Everything the camera sees stays on the phone. When the camera opens the game shows the line **“Camera stays on your phone. Nothing is saved.”** (*“Kamera tetap di HP kamu. Tidak ada yang disimpan.”* in Indonesian). A few small frames are drawn on a tiny in-memory canvas only to pick the angler's outfit, hat and look from average brightness and the dominant colour; no frame, pixel or image is recorded, drawn into the share picture, saved with the player's progress, sent to any server or model, or kept between sessions. As soon as the look is chosen the game calls `lib.camera.stop()` and drops the frames; nothing of the camera is kept on screen. No face is recognised; look names and rules use colour words only.

## How to play

- **Cast**: hold anywhere and pull down, then let go. The further you pull, the further the bobber lands, and the better the chances of a rarer, heavier fish. A quick tap casts at a medium distance.
- **Bite**: wait for the nibbles, then **tap** when the bobber plunges and the ring closes. Tapping in the golden middle is a PERFECT HOOK (+18% weight).
- **Fight**: hold to reel, let go to ease the tension. Watch the gauge at the top. When the fish telegraphs a run (a big “!” over it and a rising cue), **let go** or the line snaps.
- **Catch**: the fish jumps out of the water and its card shows its name, weight and how many “you” it is. Catching a spot's **Big One** unlocks the next spot.

### What changes as you play

| # | Spot | Fish | Runs to learn |
| --- | --- | --- | --- |
| 1 | Puddle | Old Boot, Sardine, Goldfish, **Puddle King** | first casts are gentle; the Big One dashes |
| 2 | Bathtub | Soap Bar, Bubble Guppy, Rubber Duck, **Bubble Bass** (bigger than you!) | quick wiggles; long dashes |
| 3 | Koi Garden | Lily Pad, Koi, Fan-Tail Koi, **Dragon Koi** | jumps |
| 4 | Fountain Plaza | Wishing Coin, Brass Minnow, Golden Trout, **Fountain Giant** | plunges |
| 5 | Midnight Pier | Slippery Eel, Moonfish, Lantern Angler, **Tidal Tuna** | jumps and wiggles |
| 6 | Coral Reef | Starfish, Clownfish, Puffer, **Reef Kraken** | two-phase runs |
| 7 | Lava Lake | Cinder Crab, Ember Eel, Magma Koi, **Inferno Whale** | long fights, faster runs |
| 8 | Cloud Nine | Cloudfish, Raindrop, Kite Fish, **Sky Whale** | jumps into deep water |
| 9 | Space Pond | Moon Boot, Comet Carp, Star Snack, **Cosmic Colossus** | everything, faster |

Each spot needs a few catches before its Big One appears (2, 2, 2, 3, 3, 3, 4, 4, 4), so a new place keeps arriving roughly every 30 to 90 seconds while new fish keep turning up in between.

### What brings players back

- **Tackle shop**: Sturdy rod (faster reeling), Strong line (slower tension), Sharp hook (longer bite window), Lucky bait (faster bites, rarer fish). Coins come from every catch, doubled when the fish is bigger than you.
- **Trophy album**: 36 fish across 9 spots, each with a count and best weight.
- **Daily goal**: land three fish bigger than you for 250 coins. Resets each day.
- **Records**: the biggest catch is the leaderboard score (in kg) and the album keeps each fish's best.
- **Share**: any catch card can be shared as a picture with your angler and the fish.
- **One tap to cast again** after every card, with a new place just ahead.

## Code

- `game.js` — entry; defines `window.run(mode)` and registers the game parameters.
- `src/sim.js` — all the rules with no drawing (cast, bite window, tension fight, runs, weights, coins, upgrades, album, daily goal, unlocks). Simulated players drive this file directly.
- `src/fish.js` — all 36 fish: stats, names in both languages, and their canvas drawings.
- `src/scenes.js` — the nine backdrops (sky, far shapes, water, foreground), all canvas paths.
- `src/avatar.js` — the angler look, camera palette reading (brightness + dominant colour), theme rules, and the angler drawing.
- `src/sound.js` — Web Audio effects (cast, plop, bite, hook, ratchet, run cue, splash, snap, fanfare) and the music loop.
- `src/words.js` — English and Indonesian text.
- `src/app.js` — the loop, touch input, camera look, cards, menus (album, shop, leaderboard, daily, how to play), sharing and edit mode.
- `game_config.json` — tuning (bite window, reel strength, music), edit-mode layout, and the leaderboard declaration.
- `test/` — `host.mjs` (stub host with a stand-in camera), `touch.mjs` (finger tests), `long.mjs` (ten-minute first visit by touch), `bots.mjs` (simulated anglers). Not part of the uploaded game.

In **edit mode** you can drag the angler and flip through the nine spots; the layout is written to `window.gameConfig.layout`. The game settings expose the bite window and reel strength.

## Assets and licences

| Asset | Source | Licence |
| --- | --- | --- |
| `music_main` | Generated with Astrocade's music tool (original loop) | Astrocade generation |
| Thumbnails | Generated with Astrocade's thumbnail tool from this game | Astrocade generation |
| Angler, fish, backdrops, particles, icons | Drawn in this game's own code (canvas paths) | None needed |
| All sound effects | Synthesised at runtime with Web Audio | None needed |
| Titan One font (inside `index.html`) | Rodrigo Fuenzalida | SIL Open Font License 1.1 |

No other third-party code, art, names or brands are used. The camera picture is only drawn to a small off-screen canvas in memory to read its colours and is never stored.

# Don't Sneeze!

A man with a monster cold keeps ending up next to exactly the wrong things. Hold it in, then don't: the sneeze flattens whatever is in front of him and throws him backwards into the rest.

## How to play

- **Hold** anywhere to breathe in. He swells up and says "aaaah".
- **Drag** while holding to aim. Without a drag he faces the nearest thing still standing.
- **Let go** to sneeze. In the golden moment it is a perfect sneeze and counts double; too long and it goes off wildly.
- On a keyboard: space to breathe in, arrow keys or WASD to aim.
- **Fill the bar** by wrecking the place. Things that fall knock over other things, and long chains are what the bill is made of.
- **People with tissues** come after him. A sneeze bowls them over; being wiped costs a heart. With no hearts left he is wrapped up like a mummy, and one tap starts again.
- **Encore**: from the second place on, a full bar does not end the place. The place is cleared and saved, and more things keep falling in from above, soon from other places too. Every round pays more (×2, ×3, ×4…) and brings more and quicker chasers. The button under the bar takes the extra money and leaves; losing the last heart loses the extra, never the place.
- **Pickups**: pepper makes one huge sneeze, chili breathes fire, ice freezes, bubblegum blows bubbles that carry things away.

- **Symptoms**: after every place, won or lost, he catches one of three. A double sneeze, a toot that blasts behind him, rubber bones, giant lungs, super germs, hot soup, hiccups, a runny nose chasers slip on, fever, snot bubbles or shivers. He carries three: a fourth pushes out the oldest, and catching one again makes it worse, up to three times. From the sixth place on, the sicker he is, the more nurses come after him.

Twelve places: house of cards, china shop, domino record, wedding, library, night market, museum, concert, office, tissue factory, rocket base and the Moon, where a sneeze carries him a long way. After that they come round again mirrored, with catching colds, then low gravity, then both.

Every place ends on the front page of The Daily Sniffle, with a photo of the sneeze that did most. It can be shared as a picture. The best bill in every place adds up to the leaderboard score. Clearing places opens eight noses, and one place a day pays double.

The game speaks English, or Indonesian when the device is set to it.

## Code

- `game.js` starts `src/app.js`, which runs the loop and connects everything.
- `src/sim.js` is the rules and draws nothing; `src/rooms.js` lays out the places and what falls in during an encore, and `src/kinds.js` lists what stands in them: size, weight, price.
- `src/symptoms.js` says which symptoms there are, when each can turn up and which three are offered; what they do is in `src/sim.js`.
- `src/stage.js` is the scene, `src/decor.js` the walls and floors, `src/shade.js` the shaders; `src/kit.js` and `src/models.js` build every model.
- `src/ui.js`, `src/words.js` (both languages), `src/icons.js`, `src/input.js`, `src/sound.js`, `src/progress.js` (the save) and `src/editor.js` (edit mode) do what their names say.
- `game_config.json` holds the tuning and `extra`, the things a creator added to each place. Edit mode changes it: pick a place, add things, drag them, bin them.

The picture shrinks by itself when a phone cannot keep up.

## Assets and licences

| Asset | Source | Licence |
| --- | --- | --- |
| `music_main` | Generated with Astrocade's music tool; prompted as an original composition | Astrocade generation |
| `sfx_inhale`, `sfx_choo`, `sfx_choo2`, `sfx_china`, `sfx_crowd` | Generated with Astrocade's sound tool | Astrocade generation |
| `voice_choo` | Generated with Astrocade's speech tool | Astrocade generation |
| Thumbnail | Generated with Astrocade's thumbnail tool from pictures of this game | Astrocade generation |
| Every 3D model, shader, icon and other sound | Made by this game's own code | None needed |

The font embedded in `index.html` is Titan One by Rodrigo Fuenzalida, SIL Open Font License 1.1. The library in `vendor/` is Three.js 0.180, MIT, cut down to the parts used.

The man, the people, the places and the newspaper are this game's own designs.

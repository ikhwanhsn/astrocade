# Checkmare

Chess on half a board, 4 files wide and 8 ranks deep, against five armies that get more frightening the further you go. Beat a level and the next army rises straight away.

## Rules

- Each side starts with the king's half of a normal chess setup: king, bishop, knight and rook, with four pawns in front. The player moves first.
- Pieces move as in chess, including the pawn's double step, en passant and castling (king two squares towards the rook). A pawn that reaches the far end becomes a queen.
- You win by checkmate, by leaving the enemy with no legal move, or by leaving its king alone. The same goes for the enemy.
- **Dawn**: after 15 turns each without a capture or a pawn move the match ends. The enemy wins if its army is worth more (pawn 1, knight 3, bishop 3, rook 5, queen 9), otherwise the player wins. A counter appears for the last 8 turns.
- The same position three times is a draw. The level is played again.

The dawn and lone-king rules exist because plain chess rules left most even matches on this board drawn.

## Levels

- 15 levels in five realms: Obsidian Court, Iron Vigil, The Ossuary, The Drowned, The Nightmare. Each realm has its own army, board, light and music. After level 15 the Nightmare returns in other colours without end.
- Stars: three for a win, one less for using a take-back or hint, one less for more than 40 moves. The leaderboard adds up stars times level times 10.
- Every defeat in a row adds one take-back and one hint to the next try, up to three.
- Each realm cleared unlocks another stone for the player's own court.

## Controls

Tap a piece, then a marked square, or drag it there. Keys: U takes back, H hints, Enter plays, Esc goes back.

## Code

- `game.js` starts the app; `src/app.js` runs the loop, the menus and the road between levels.
- `src/engine.js` holds the rules and the computer player and draws nothing. `src/ai.js` runs it in a worker.
- `src/match.js` is one match: touches, turns, take-backs, hints. `src/moves.js` is how each piece travels and strikes.
- `src/stage.js` is the scene and camera, `src/army.js` loads and shades the pieces, `src/fx.js` the particles, rings and lightning, `src/env.js` the reflections, `src/post.js` the glow.
- `src/realms.js` holds each realm's look. `src/ui.js`, `src/icons.js`, `src/sound.js`, `src/progress.js` and `src/editor.js` do what their names say.
- `game_config.json` lists the levels and how well each plays: `depth` in half-moves, `noise` in hundredths of a pawn, `slip` the chance of a careless move, `ms` the longest think.

Edit mode: drag pieces to change how a level opens, tap the realm to change it, and set the enemy's skill.

Graphics have four levels. The game starts on the third and steps down when frames come late.

## Assets and licences

| Asset ids | Source |
| --- | --- |
| `army_*` (36 pieces and five boards) | Modelled and painted for this game by its own code (`tools/sculpt` in the source repository). No outside models or textures |
| `back_*` | Generated with Astrocade's image tool for this game |
| `music_*`, `sfx_*` | Generated with Astrocade's audio tools for this game |

Icons, effects and interface are drawn by the game's own code. Library: Three.js 0.188, MIT licence, in `vendor/`.

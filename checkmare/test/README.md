These files and `tools/` are not part of the published game.

- `node test/rules.mjs` compares the rules with python-chess: move counts from the opening and thousands of random positions (`PYTHON=` a Python with the `chess` package).
- `node test/matches.mjs balance [games]` plays equal opponents against each other; `levels [games]` plays four kinds of player against every level.
- `node test/host.mjs` serves the game at http://127.0.0.1:4173 with a stand-in for the Astrocade host. Add `?mode=edit` for the editor or `?quality=0` (to 3) to fix the graphics level.

`tools/sculpt` makes the armies. It needs Python with numpy, scipy, numba, scikit-image, fast-simplification, xatlas and pillow:

    python make.py dawn,obsidian,iron,bone,deep,mare 640
    python board.py obsidian iron bone deep mare
    python squeeze.py out/iron.glb iron.glb 76 74 66

"""python make.py <army> [texture size per piece] [piece,piece] -> out/<army>.glb"""
import importlib, os, sys, time
from concurrent.futures import ProcessPoolExecutor

HOME = {"dawn": "court", "obsidian": "court", "iron": "iron", "bone": "bone", "deep": "deep", "mare": "mare"}
OUT = os.environ.get("OUT", "out")


def one(job):
    name, piece, tex = job
    import fire
    pieces, skin = importlib.import_module(HOME[name]).army(name)
    shape, tall, faces = pieces[piece]
    t = time.time()
    r = fire.fire(shape, skin, tall, faces, tex, h=.0075 if tex > 300 else .011)
    print(name, piece, len(r["f"]), "faces", len(r["v"]), "vertices", round(time.time() - t), "s", flush=True)
    return piece, r


if __name__ == "__main__":
    import fire
    tex = int(sys.argv[2]) if len(sys.argv) > 2 else 640
    order = ["pawn", "knight", "bishop", "rook", "queen", "king"]
    os.makedirs(OUT, exist_ok=True)
    want = sys.argv[3].split(",") if len(sys.argv) > 3 else order
    with ProcessPoolExecutor(4) as pool:
        for name in sys.argv[1].split(","):
            done = dict(pool.map(one, [(name, p, tex) for p in want]))
            fire.pack({p: done[p] for p in want}, f"{OUT}/{name}.glb", tex)
            print(name, os.path.getsize(f"{OUT}/{name}.glb"), "bytes")

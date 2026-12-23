"""Second opinion on the rules, from python-chess: the 4x8 board is the king's half (files e to h) of a normal board,
so its legal moves are the normal ones that stay on those files, with promotion to a queen only."""
import json, random, sys
import chess

def fen(cells, turn, rights, passing):
    rows = []
    for r in range(7, -1, -1):
        row = ""
        gap = 4
        for f in range(4):
            p = cells[r * 4 + f]
            if not p:
                gap += 1
                continue
            row += str(gap) if gap else ""
            gap = 0
            c = " pnbrqk"[abs(p)]
            row += c.upper() if p > 0 else c
        rows.append(row + (str(gap) if gap else ""))
    castle = ("K" if rights & 1 else "") + ("k" if rights & 2 else "")
    ep = "-" if passing < 0 else "efgh"[passing % 4] + str(passing // 4 + 1)
    return f"{'/'.join(rows)} {'w' if turn > 0 else 'b'} {castle or '-'} {ep} 0 1"

def moves(b):
    return [m for m in b.legal_moves if chess.square_file(m.to_square) > 3 and m.promotion in (None, chess.QUEEN)]

def perft(b, d):
    if d == 0:
        return 1
    ms = moves(b)
    if d == 1:
        return len(ms)
    n = 0
    for m in ms:
        b.push(m)
        n += perft(b, d - 1)
        b.pop()
    return n

out = []
for case in json.load(sys.stdin):
    b = chess.Board(fen(case["board"], case["turn"], case["rights"], case["passing"]))
    ms = moves(b)
    out.append({"counts": [perft(b, d) for d in range(1, case["depth"] + 1)], "check": b.is_check(), "over": None if ms else ("mate" if b.is_check() else "stalemate"),
                "moves": sorted((chess.square_rank(m.from_square) * 4 + chess.square_file(m.from_square) - 4) * 32 + chess.square_rank(m.to_square) * 4 + chess.square_file(m.to_square) - 4 for m in ms)})
json.dump(out, sys.stdout)

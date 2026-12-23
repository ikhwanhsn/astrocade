// Rules and computer player for chess on a board 4 files wide and 8 ranks deep.
// createEngine must not use anything outside itself: ai.js also runs its source inside a worker.
//
// Squares are rank * 4 + file. Pieces are 1..6 (pawn, knight, bishop, rook, queen, king), positive for the
// player and negative for the enemy. Moves are from | to << 5 | flag << 10, where flag is
// 0 plain, 1 double step, 2 en passant, 3 castling, 4 promotion to a queen.
export function createEngine() {
  const FILES = 4;
  const RANKS = 8;
  const SIZE = 32;
  const MATE = 30000;
  const START = [6, 3, 2, 4, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, -1, -1, -1, -6, -3, -2, -4];
  const VALUE = [0, 100, 290, 300, 500, 900, 0];

  const steps = (list) =>
    Array.from({ length: SIZE }, (_, s) =>
      list.map(([df, dr]) => [(s % FILES) + df, (s >> 2) + dr]).filter(([f, r]) => f >= 0 && f < FILES && r >= 0 && r < RANKS).map(([f, r]) => r * FILES + f));
  const rays = (list) =>
    Array.from({ length: SIZE }, (_, s) =>
      list.map(([df, dr]) => {
        const out = [];
        for (let f = (s % FILES) + df, r = (s >> 2) + dr; f >= 0 && f < FILES && r >= 0 && r < RANKS; f += df, r += dr) out.push(r * FILES + f);
        return out;
      }).filter((ray) => ray.length));
  const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const KNIGHT = steps([[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]);
  const KING = steps([...DIAGONAL, ...STRAIGHT]);
  const BISHOP = rays(DIAGONAL);
  const ROOK = rays(STRAIGHT);
  const SLIDE = BISHOP.map((b, s) => [...b, ...ROOK[s]]);
  const PAWN = { 1: steps([[-1, 1], [1, 1]]), '-1': steps([[-1, -1], [1, -1]]) };

  let seed = 20261223;
  const word = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) | 0;
  };
  const KEYS_A = Int32Array.from({ length: 13 * SIZE }, word);
  const KEYS_B = Int32Array.from({ length: 13 * SIZE }, word);
  const SIDE = [word(), word()];
  const RIGHTS = Int32Array.from({ length: 8 }, word);
  const PASSING = Int32Array.from({ length: SIZE + 1 }, word);

  const board = new Int8Array(SIZE);
  const kings = { 1: 0, '-1': 28 };
  const count = { 1: 0, '-1': 0 };
  let turn = 1;
  let rights = 3; // bit 0: player may castle, bit 1: enemy may castle
  let passing = -1;
  let quiet = 0;
  let a = 0;
  let b = 0;
  let past = []; // one entry per move played, enough to take it back

  const toggle = (piece, s) => {
    const i = (piece + 6) * SIZE + s;
    a ^= KEYS_A[i];
    b ^= KEYS_B[i];
  };
  const put = (s, piece) => {
    const old = board[s];
    if (old) {
      toggle(old, s);
      count[old > 0 ? 1 : -1]--;
    }
    board[s] = piece;
    if (piece) {
      toggle(piece, s);
      count[piece > 0 ? 1 : -1]++;
      if (piece === 6) kings[1] = s;
      else if (piece === -6) kings[-1] = s;
    }
  };
  const rekey = () => {
    a = b = 0;
    for (let s = 0; s < SIZE; s++) if (board[s]) toggle(board[s], s);
    a ^= RIGHTS[rights] ^ PASSING[passing + 1];
    b ^= RIGHTS[rights + 4] ^ PASSING[passing + 1];
    if (turn < 0) { a ^= SIDE[0]; b ^= SIDE[1]; }
  };

  function load(state) {
    const from = state || { board: START, turn: 1, rights: 3, passing: -1, quiet: 0, seen: [] };
    count[1] = count[-1] = 0;
    for (let s = 0; s < SIZE; s++) {
      board[s] = from.board[s];
      if (board[s]) count[Math.sign(board[s])]++;
      if (Math.abs(board[s]) === 6) kings[Math.sign(board[s])] = s;
    }
    turn = from.turn;
    rights = from.rights;
    passing = from.passing;
    quiet = from.quiet;
    rekey();
    past = (from.seen || []).map(([x, y]) => ({ a: x, b: y }));
  }
  const save = () => ({ board: Array.from(board), turn, rights, passing, quiet, seen: past.slice(-quiet || past.length).map((p) => [p.a, p.b]) });

  function attacked(s, by) {
    for (const t of PAWN[-by][s]) if (board[t] === by) return true;
    for (const t of KNIGHT[s]) if (board[t] === 2 * by) return true;
    for (const t of KING[s]) if (board[t] === 6 * by) return true;
    for (const ray of BISHOP[s]) for (const t of ray) {
      const p = board[t];
      if (p) { if (p === 3 * by || p === 5 * by) return true; break; }
    }
    for (const ray of ROOK[s]) for (const t of ray) {
      const p = board[t];
      if (p) { if (p === 4 * by || p === 5 * by) return true; break; }
    }
    return false;
  }
  const inCheck = (side = turn) => attacked(kings[side], -side);

  // Moves that follow how pieces travel; play() refuses the ones that leave the king attacked.
  function pseudo(loud) {
    const out = [];
    const last = turn > 0 ? 7 : 0;
    for (let s = 0; s < SIZE; s++) {
      const piece = board[s] * turn;
      if (piece <= 0) continue;
      if (piece === 1) {
        const up = s + FILES * turn;
        const crown = up >> 2 === last ? 4 << 10 : 0;
        if (!board[up]) {
          if (!loud || crown) out.push(s | (up << 5) | crown);
          if (!loud && s >> 2 === (turn > 0 ? 1 : 6) && !board[up + FILES * turn]) out.push(s | ((up + FILES * turn) << 5) | (1 << 10));
        }
        for (const t of PAWN[turn][s]) {
          if (board[t] * turn < 0) out.push(s | (t << 5) | crown);
          else if (t === passing) out.push(s | (t << 5) | (2 << 10));
        }
      } else if (piece === 2 || piece === 6) {
        for (const t of (piece === 2 ? KNIGHT : KING)[s]) {
          const at = board[t] * turn;
          if (at < 0 || (!at && !loud)) out.push(s | (t << 5));
        }
        if (piece === 6 && !loud && rights & (turn > 0 ? 1 : 2) && !board[s + 1] && !board[s + 2] && !attacked(s, -turn) && !attacked(s + 1, -turn)) out.push(s | ((s + 2) << 5) | (3 << 10));
      } else {
        for (const ray of (piece === 3 ? BISHOP : piece === 4 ? ROOK : SLIDE)[s]) for (const t of ray) {
          const at = board[t] * turn;
          if (at > 0) break;
          if (at < 0) { out.push(s | (t << 5)); break; }
          if (!loud) out.push(s | (t << 5));
        }
      }
    }
    return out;
  }

  function play(move) {
    const from = move & 31;
    const to = (move >> 5) & 31;
    const flag = move >> 10;
    const piece = board[from];
    const eats = flag === 2 ? to - FILES * turn : to;
    const taken = flag === 3 ? 0 : board[eats];
    past.push({ move, taken, eats, piece, rights, passing, quiet, a, b });
    a ^= RIGHTS[rights] ^ PASSING[passing + 1] ^ SIDE[0];
    b ^= RIGHTS[rights + 4] ^ PASSING[passing + 1] ^ SIDE[1];
    if (taken) put(eats, 0);
    put(from, 0);
    put(to, flag === 4 ? 5 * turn : piece);
    if (flag === 3) { put(to + 1, 0); put(to - 1, 4 * turn); }
    if (rights) {
      if (from === 0 || from === 3 || to === 3) rights &= 2;
      if (from === 28 || from === 31 || to === 31) rights &= 1;
    }
    passing = flag === 1 ? from + FILES * turn : -1;
    quiet = taken || Math.abs(piece) === 1 ? 0 : quiet + 1;
    a ^= RIGHTS[rights] ^ PASSING[passing + 1];
    b ^= RIGHTS[rights + 4] ^ PASSING[passing + 1];
    turn = -turn;
    if (attacked(kings[-turn], turn)) { undo(); return false; }
    return true;
  }
  function undo() {
    const p = past.pop();
    turn = -turn;
    const from = p.move & 31;
    const to = (p.move >> 5) & 31;
    if (p.move >> 10 === 3) { put(to - 1, 0); put(to + 1, 4 * turn); }
    put(to, 0);
    put(from, p.piece);
    if (p.taken) put(p.eats, p.taken);
    ({ rights, passing, quiet, a, b } = p);
  }

  const legal = () => pseudo(false).filter((m) => play(m) && (undo(), true));

  const repeats = () => {
    let n = 0;
    for (let i = past.length - 2, k = 2; i >= 0 && k <= quiet; i -= 1, k += 1) if (past[i].a === a && past[i].b === b) n++;
    return n;
  };
  const QUIET_LIMIT = 30; // fifteen moves each without a capture or a pawn move
  const POINTS = [0, 1, 3, 3, 5, 9, 0];
  const lead = () => { let n = 0; for (const p of board) n += p > 0 ? POINTS[p] : -POINTS[-p]; return n; };
  // The side to move has lost if it is mated, has no legal move, or has nothing left but its king.
  // After fifteen quiet moves each, dawn breaks: the enemy wins if its army is worth more, otherwise the player does.
  function result() {
    if (!legal().length) return inCheck() ? 'mate' : 'trapped';
    if (count[turn] < 2) return 'alone';
    if (repeats() >= 2) return 'repeat';
    if (quiet >= QUIET_LIMIT) return 'dawn';
    return null;
  }

  // ---- computer player ----

  const CENTRE = Array.from({ length: SIZE }, (_, s) => (s % 4 === 1 || s % 4 === 2 ? 6 : 0) + Math.min(s >> 2, 7 - (s >> 2)) * 3);
  const PASSED = [0, 8, 14, 26, 48, 85, 140, 0];
  function evaluate() {
    let score = 0;
    let heavy = 0;
    for (let s = 0; s < SIZE; s++) {
      const p = board[s];
      if (!p) continue;
      const side = p > 0 ? 1 : -1;
      const kind = p * side;
      const file = s & 3;
      const rank = side > 0 ? s >> 2 : 7 - (s >> 2);
      let v = VALUE[kind];
      if (kind === 1) {
        let free = true;
        for (let t = s + FILES * side; t >= 0 && t < SIZE && free; t += FILES * side) {
          if (board[t] === -side || (file > 0 && board[t - 1] === -side) || (file < 3 && board[t + 1] === -side)) free = false;
        }
        v += rank * 3 + (free ? PASSED[rank] : 0);
        const back = s - FILES * side;
        if ((file > 0 && board[back - 1] === side) || (file < 3 && board[back + 1] === side)) v += 9;
        if (board[s + FILES * side] === side) v -= 14;
      } else if (kind === 2) {
        v += CENTRE[s] * 2;
      } else if (kind === 6) {
        // set below, once it is known how much force is left
      } else {
        const list = kind === 3 ? BISHOP[s] : kind === 4 ? ROOK[s] : SLIDE[s];
        for (const ray of list) for (const t of ray) {
          v += kind === 5 ? 1 : 3;
          if (board[t]) break;
        }
      }
      if (kind > 1 && kind < 6) {
        heavy += VALUE[kind];
        const k = kings[-side];
        v += (4 - Math.max(Math.abs((k & 3) - file), Math.abs((k >> 2) - (s >> 2)))) * 3;
      }
      score += v * side;
    }
    for (let side = 1; side >= -1; side -= 2) {
      const k = kings[side];
      const rank = side > 0 ? k >> 2 : 7 - (k >> 2);
      if (heavy > 1500) {
        let v = -rank * 16;
        for (let f = Math.max(0, (k & 3) - 1); f <= Math.min(3, (k & 3) + 1); f++) {
          const t = ((k >> 2) + side) * FILES + f;
          if (t >= 0 && t < SIZE && board[t] === side) v += 13;
        }
        score += v * side;
      } else {
        score += CENTRE[k] * 2 * side;
      }
    }
    // With a clear lead, push the losing king to the edge and walk the other king towards it.
    if (heavy <= 1500 && Math.abs(score) > 250) {
      const side = Math.sign(score);
      const k = kings[-side];
      const w = kings[side];
      score += side * (40 - CENTRE[k] * 3 + (7 - Math.abs((k >> 2) - (w >> 2)) - Math.abs((k & 3) - (w & 3))) * 5);
    }
    return score * turn + 8;
  }

  const SLOTS = 1 << 18;
  const tableA = new Int32Array(SLOTS);
  const tableB = new Int32Array(SLOTS);
  const tableMove = new Int32Array(SLOTS);
  const tableInfo = new Int32Array(SLOTS); // score + 32768 | bound << 16 | depth + 1 << 18
  const history = new Int32Array(13 * SIZE);
  const killers = new Int32Array(256);
  let nodes = 0;
  let stopAt = 0;
  let nodeLimit = Infinity;
  const STOP = { stop: true };

  function order(list, first, ply) {
    const score = (m) => {
      if (m === first) return 1e9;
      const to = (m >> 5) & 31;
      const flag = m >> 10;
      const victim = flag === 2 ? 1 : flag === 3 ? 0 : Math.abs(board[to]);
      if (victim || flag === 4) return 1e8 + VALUE[victim] * 16 + (flag === 4 ? 9000 : 0) - Math.abs(board[m & 31]);
      if (m === killers[ply]) return 1e7;
      return history[(board[m & 31] + 6) * SIZE + to];
    };
    return list.map((m) => [score(m), m]).sort((x, y) => y[0] - x[0]).map((x) => x[1]);
  }
  function tick() {
    nodes++;
    if (nodes > nodeLimit || ((nodes & 1023) === 0 && Date.now() > stopAt)) throw STOP;
  }
  function calm(alpha, beta, ply) {
    tick();
    let best = -MATE + ply;
    if (count[turn] < 2) return best;
    const check = inCheck();
    if (!check) {
      best = evaluate();
      if (best >= beta) return best;
      if (best > alpha) alpha = best;
    }
    let any = false;
    for (const m of order(pseudo(!check), 0, 0)) {
      if (!check) {
        const victim = Math.abs(board[(m >> 5) & 31]);
        if (m >> 10 === 0 && best + VALUE[victim] + 120 < alpha) continue;
      }
      if (!play(m)) continue;
      any = true;
      const v = ply > 60 ? evaluate() : -calm(-beta, -alpha, ply + 1);
      undo();
      if (v > best) {
        best = v;
        if (v > alpha) alpha = v;
        if (v >= beta) break;
      }
    }
    return check && !any ? -MATE + ply : best;
  }
  function search(depth, alpha, beta, ply, skip) {
    if (count[turn] < 2) return -MATE + ply;
    if (repeats()) return 0;
    if (quiet >= QUIET_LIMIT) { return (lead() < 0 ? -turn : turn) * (MATE - 1000); }
    const check = inCheck();
    if (check) depth++;
    if (depth <= 0) return calm(alpha, beta, ply);
    tick();
    const slot = a & (SLOTS - 1);
    let first = 0;
    if (tableA[slot] === a && tableB[slot] === b) {
      first = tableMove[slot];
      const info = tableInfo[slot];
      if ((info >>> 18) - 1 >= depth) {
        let v = (info & 65535) - 32768;
        if (v > MATE - 200) v -= ply;
        else if (v < -MATE + 200) v += ply;
        const bound = (info >>> 16) & 3;
        if (bound === 1 || (bound === 2 && v >= beta) || (bound === 3 && v <= alpha)) return v;
      }
    }
    if (skip && !check && depth >= 3 && beta < MATE - 200 && evaluate() >= beta) {
      let force = 0;
      for (let s = 0; s < SIZE; s++) { const p = board[s] * turn; if (p > 1 && p < 6) force += p > 3 ? 2 : 1; }
      if (force > 1) {
        const before = { rights, passing, quiet, a, b };
        past.push({ a, b });
        a ^= SIDE[0] ^ PASSING[passing + 1] ^ PASSING[0];
        b ^= SIDE[1] ^ PASSING[passing + 1] ^ PASSING[0];
        passing = -1;
        quiet = 0;
        turn = -turn;
        let v = 0;
        try { v = -search(depth - 3, -beta, -beta + 1, ply + 1, false); } finally {
          past.pop();
          turn = -turn;
          ({ rights, passing, quiet, a, b } = before);
        }
        if (v >= beta) return v > MATE - 200 ? beta : v;
      }
    }
    let best = -MATE * 2;
    let choice = 0;
    let bound = 3;
    let n = 0;
    for (const m of order(pseudo(false), first, ply)) {
      const loud = board[(m >> 5) & 31] || m >> 10 === 4;
      if (!play(m)) continue;
      n++;
      let v;
      try {
        if (n === 1) v = -search(depth - 1, -beta, -alpha, ply + 1, true);
        else {
          const less = n > 4 && depth > 2 && !loud && !check ? 2 : 1;
          v = -search(depth - less, -alpha - 1, -alpha, ply + 1, true);
          if (v > alpha && (less > 1 || v < beta)) v = -search(depth - 1, -beta, -alpha, ply + 1, true);
        }
      } finally { undo(); }
      if (v > best) {
        best = v;
        choice = m;
        if (v > alpha) { alpha = v; bound = 1; }
        if (v >= beta) {
          bound = 2;
          if (!loud) {
            killers[ply] = m;
            history[(board[m & 31] + 6) * SIZE + ((m >> 5) & 31)] += depth * depth;
          }
          break;
        }
      }
    }
    if (!n) return -MATE + ply;
    let kept = best;
    if (kept > MATE - 200) kept += ply;
    else if (kept < -MATE + 200) kept -= ply;
    tableA[slot] = a;
    tableB[slot] = b;
    tableMove[slot] = choice;
    tableInfo[slot] = (kept + 32768) | (bound << 16) | ((depth + 1) << 18);
    return best;
  }

  // brain: { depth, ms, noise, slip }. Noise (in hundredths of a pawn) blurs how moves compare; slip is the
  // chance of playing on instinct, looking only at what the move itself takes.
  function think(brain) {
    const random = brain.random || Math.random;
    const list = legal();
    if (list.length < 2) return { move: list[0] || 0, score: 0, depth: 0, nodes: 0 };
    const depth = random() < (brain.slip || 0) ? 1 : brain.depth;
    const noise = brain.noise || 0;
    const margin = noise * 3;
    nodes = 0;
    nodeLimit = brain.nodes || Infinity;
    const began = Date.now();
    stopAt = began + (brain.ms || 1000);
    history.fill(0);
    killers.fill(0);
    let ranked = list.map((m) => ({ m, v: 0 }));
    let reached = 0;
    const height = past.length;
    const root = save();
    const trail = past.slice();
    try {
      for (let d = 1; d <= depth; d++) {
        let top = -MATE * 2;
        const next = [];
        for (const { m } of ranked) {
          play(m);
          const floor = Math.max(-MATE * 2, top - margin - 1);
          let v = -search(d - 1, -MATE * 2, -floor, 1, true);
          undo();
          if (v > top) top = v;
          next.push({ m, v });
        }
        ranked = next.sort((x, y) => y.v - x.v);
        reached = d;
        if (top > MATE - 200 && MATE - top <= d) break;
        if (Date.now() - began > (brain.ms || 1000) * 0.55) break;
      }
    } catch (e) {
      if (e !== STOP) throw e;
      if (past.length !== height || turn !== root.turn) { load(root); past = trail; }
    }
    const top = ranked[0].v;
    let best = ranked[0];
    if (noise && Math.abs(top) < MATE - 200) {
      let high = -Infinity;
      for (const r of ranked) {
        if (r.v < top - margin) continue;
        const g = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(6.283185 * random());
        const v = r.v + Math.max(-1.5, Math.min(1.5, g)) * noise;
        if (v > high) { high = v; best = r; }
      }
    }
    return { move: best.m, score: best.v, depth: reached, nodes, ms: Date.now() - began };
  }
  const winner = (over) => (over === 'repeat' ? 0 : over === 'dawn' ? (lead() < 0 ? -1 : 1) : -turn);
  const forget = () => { tableA.fill(0); tableB.fill(0); tableInfo.fill(0); };

  load();
  return {
    START, load, save, legal, winner, lead, play, undo, inCheck, result, think, forget, attacked, evaluate,
    get board() { return board; },
    get turn() { return turn; },
    get quiet() { return quiet; },
    limit: QUIET_LIMIT,
    get past() { return past; },
    kingOf: (side) => kings[side],
  };
}

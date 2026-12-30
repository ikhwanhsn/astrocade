// A simulated player: plans a route around the shelves on a coarse grid, pulls the path straight, then follows
// it through a thumb with a reaction delay. Skills differ in reaction time, corner judgement and how hard they drive.

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function makeBrain(skill) {
  const S = {
    clumsy: { lag: 0.36, speed: 0.86, gain: 1.0, brakeAt: 1.2, cell: 60, repath: 0.8, early: 0.5, slip: 0.3 },
    newcomer: { lag: 0.3, speed: 0.93, gain: 1.0, brakeAt: 1.3, cell: 56, repath: 0.7, early: 0.4, slip: 0.4 },
    casual: { lag: 0.24, speed: 1.0, gain: 1.1, brakeAt: 1.5, cell: 52, repath: 0.55, early: 0.34, slip: 0.5 },
    good: { lag: 0.14, speed: 1.0, gain: 1.2, brakeAt: 1.8, cell: 48, repath: 0.45, early: 0.3, slip: 0.6 },
  }[skill] || { lag: 0.3, speed: 0.93, gain: 1.0, brakeAt: 1.3, cell: 56, repath: 0.7, early: 0.4, slip: 0.4 };
  let queue = []; let path = null; let pathT = -9; let pathKey = ''; let gridData = null; let unstick = 0, lastPos = null, stillT = 0, turnDir = 0, smThr = 0, smSteer = 0, lastMap = null, orbD = 1e9, orbT = 0, orbH = 0;

  const buildGrid = (m, pad) => {
    const cs = S.cell, W = Math.ceil(m.W / cs), H = Math.ceil(m.H / cs);
    const blocked = new Uint8Array(W * H);
    for (let gy = 0; gy < H; gy++) for (let gx = 0; gx < W; gx++) {
      const x = gx * cs + cs / 2, y = gy * cs + cs / 2;
      let b = x < 40 || y < 40 || x > m.W - 40 || y > m.H - 40;
      if (!b) for (const q of m.shelves) { if (x > q.x - pad && x < q.x + q.w + pad && y > q.y - pad && y < q.y + q.h + pad) { b = true; break; } }
      blocked[gy * W + gx] = b ? 1 : 0;
    }
    return { cs: S.cell, W, H, blocked, m, pad };
  };
  const cellAt = (g, x, y) => { return Math.min(g.H - 1, Math.max(0, Math.floor(y / g.cs))) * g.W + Math.min(g.W - 1, Math.max(0, Math.floor(x / g.cs))); };
  const clearLine = (m, a, b, pad) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 18);
    for (let i = 1; i <= n; i++) {
      const x = a.x + (b.x - a.x) * (i / n), y = a.y + (b.y - a.y) * (i / n);
      if (x < 36 + pad || y < 36 + pad || x > m.W - 36 - pad || y > m.H - 36 - pad) return false;
      for (const q of m.shelves) if (x > q.x - pad && x < q.x + q.w + pad && y > q.y - pad && y < q.y + q.h + pad) return false;
    }
    return true;
  };
  const plan = (sim, target, padTry) => {
    const m = sim.map;
    const pad = padTry || 42;
    if (!gridData || gridData.m !== m || gridData.pad !== pad) gridData = buildGrid(m, pad);
    const g = gridData, W = g.W, H = g.H, blocked = g.blocked;
    const start = cellAt(g, sim.T.x, sim.T.y), goal = cellAt(g, target.x, target.y);
    const prev = new Int32Array(W * H).fill(-1);
    const q = [start]; prev[start] = start; let head = 0;
    while (head < q.length) {
      const cur = q[head++];
      const cx = cur % W, cy = (cur / W) | 0;
      for (let d = 0; d < 4; d++) {
        const nx = cx + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = cy + (d === 2 ? 1 : d === 3 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const ni = ny * W + nx; if (prev[ni] !== -1 || blocked[ni]) continue;
        prev[ni] = cur; q.push(ni);
      }
    }
    let end = goal;
    if (prev[goal] === -1 && pad > 28) return plan(sim, target, pad - 7);
    if (prev[goal] === -1) {
      // the target sits in a pocket the grid calls blocked: head for the closest reachable point instead
      let bestD = 1e12;
      for (const cur of q) {
        const px = (cur % W) * g.cs + g.cs / 2, py = ((cur / W) | 0) * g.cs + g.cs / 2;
        const d = (px - target.x) * (px - target.x) + (py - target.y) * (py - target.y);
        if (d < bestD) { bestD = d; end = cur; }
      }
    }
    const pts = []; let cur = end;
    while (cur !== start) { pts.push({ x: (cur % W) * g.cs + g.cs / 2, y: ((cur / W) | 0) * g.cs + g.cs / 2 }); cur = prev[cur]; }
    pts.reverse();
    pts.push({ x: target.x, y: target.y });
    // pull the string: keep only the furthest point in clear view
    const out = []; let at = { x: sim.T.x, y: sim.T.y }; let i = 0;
    const pullPad = 58;
    while (i < pts.length) {
      let far = i;
      for (let j = pts.length - 1; j > i; j--) if (clearLine(m, at, pts[j], pullPad)) { far = j; break; }
      out.push(pts[far]); at = pts[far]; i = far + 1;
    }
    return out.length ? out : [{ x: target.x, y: target.y }];
  };

  const think = function think(sim, dt) {
    if (lastMap !== sim.map) { lastMap = sim.map; path = null; queue = []; lastPos = null; stillT = 0; unstick = 0; turnDir = 0; smThr = 0; smSteer = 0; gridData = null; pathT = -9; pathKey = ''; orbD = 1e9; orbT = 0; orbH = 0; }
    let target = null;
    if (sim.listDone) target = { x: sim.map.checkout.x + sim.map.checkout.w / 2, y: sim.map.checkout.y + sim.map.checkout.h / 2 };
    else {
      let best = 1e12;
      for (const it of sim.items) { if (it.got) continue; const d = Math.hypot(it.x - sim.T.x, it.y - sim.T.y); if (d < best) { best = d; target = it; } }
    }
    if (!target) return { steer: 0, thr: 0 };
    const key = Math.round(target.x) + ',' + Math.round(target.y);
    if (!path || key !== pathKey || sim.time - pathT > S.repath || !path.length) { path = plan(sim, target); pathKey = key; pathT = sim.time; }
    const T = sim.T;
    // carrot on the path: the first point at least a look-ahead distance away from the car
    const look = 64 + T.sp * 0.22;
    let ci = 0;
    while (ci < path.length - 1 && Math.hypot(path[ci].x - T.x, path[ci].y - T.y) < look) ci++;
    const wp = path[ci];
    let want = Math.atan2(wp.y - T.y, wp.x - T.x);
    let diff = want - T.ang; while (diff > Math.PI) diff -= 6.2832; while (diff < -Math.PI) diff += 6.2832;
    const slip = Math.atan2(T.vl, Math.max(140, Math.abs(T.sp)));
    diff -= slip * S.slip;
    let steer = clamp(diff * S.gain * (1.7 - T.sp / 900), -1, 1);
    // a target straight behind is ambiguous: keep turning the same way until it is in front
    if (Math.abs(diff) > 2.35) { if (!turnDir) turnDir = diff >= 0 ? 1 : -1; steer = turnDir; }
    else if (Math.abs(diff) < 1.1) turnDir = 0;
    // speed controller: slow down for big heading errors and for sharp corners ahead
    const err = Math.abs(diff);
    let wantSp = 520 * S.speed * (1 - 0.82 * clamp((err - 0.35) / (S.brakeAt - 0.35), 0, 1));
    const dist = Math.hypot(wp.x - T.x, wp.y - T.y);
    if (path.length > 1 && ci + 1 < path.length) {
      const nx = path[ci + 1];
      let turnAhead = Math.atan2(nx.y - wp.y, nx.x - wp.x) - Math.atan2(wp.y - T.y, wp.x - T.x);
      while (turnAhead > Math.PI) turnAhead -= 6.2832; while (turnAhead < -Math.PI) turnAhead += 6.2832;
      if (Math.abs(turnAhead) > 0.75 && dist < 40 + T.sp * S.early) wantSp = Math.min(wantSp, 150);
    }
    const dTarget = Math.hypot(target.x - T.x, target.y - T.y);
    if (dTarget < 190) wantSp = Math.min(wantSp, err > 0.28 ? 85 : 230);
    // orbit breaker: if the distance to the target stops shrinking, crawl and turn in
    if (orbH > 0) { orbH -= dt; wantSp = 55; steer = clamp(diff * 3.5, -1, 1); }
    else if (dTarget < orbD - 12) { orbD = dTarget; orbT = 0; }
    else if (dTarget > 260) { orbD = 1e9; orbT = 0; }
    else { orbT += dt; if (orbT > 1.3) { orbH = 0.55; orbT = 0; orbD = 1e9; } }
    if (Math.abs(diff) > 1.5) wantSp = Math.min(wantSp, 60);
    const thrRaw = clamp((wantSp - T.sp) / 170, -1, 1) * S.speed;
    smThr += (thrRaw - smThr) * Math.min(1, dt * 9);
    smSteer += (steer - smSteer) * Math.min(1, dt * 14);
    let thr = smThr; steer = smSteer;
    const now = sim.time;
    // if it has barely moved for a while, back out and try again
    if (!lastPos || now - lastPos.t > 0.8) {
      if (lastPos && Math.hypot(T.x - lastPos.x, T.y - lastPos.y) < 42 && !unstick) stillT++; else if (lastPos) stillT = 0;
      lastPos = { x: T.x, y: T.y, t: now };
      if (stillT >= 1) { unstick = 0.85; stillT = 0; }
    }
    if (unstick > 0) { unstick -= dt; thr = -0.7; steer = diff > 0 ? -1 : 1; }
    queue.push({ cmd: { steer, thr }, at: now + S.lag });
    while (queue.length > 1 && queue[1].at <= now) queue.shift();
    return queue[0].at <= now ? queue[0].cmd : { steer: 0, thr: 0 };
  };
  think.dbg = function () { return { path, key: pathKey, q: queue.length, unstick }; };
  return think;
}

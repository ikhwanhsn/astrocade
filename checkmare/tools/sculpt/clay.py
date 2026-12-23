"""Signed distance modelling. A shape is a function p (N,3) -> (distance (N,), material (N,8) or None).
Material columns: red, green, blue (linear), roughness, metal, glow, and two free columns the skins use for surface detail.
x is mirrored left and right, y is up, z is where the piece faces. One board square is 1 wide."""
import numba
import numpy as np

F = np.float32
fast = numba.njit(cache=True, fastmath=True)
WANT = [True]  # turned off while only distances are needed


def mat(rgb, rough=0.5, metal=0.0, glow=0.0, a=0.0, b=0.0):
    if isinstance(rgb, str):
        c = [int(rgb[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        rgb = [((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c]
    return np.array([*rgb, rough, metal, glow, a, b], F)


def paint(d, m):
    return d, (np.broadcast_to(m, (len(d), 8)) if WANT[0] else None)


def length(v):
    return np.sqrt(np.einsum("ij,ij->i", v, v))


def vec(*v):
    return np.array(v, F)


@fast
def _span(p):
    lo, hi = p[0].copy(), p[0].copy()
    for i in range(1, len(p)):
        for a in range(3):
            lo[a] = min(lo[a], p[i, a])
            hi[a] = max(hi[a], p[i, a])
    return lo, hi


# ---- shapes ----

def ball(c, r, m):
    c = vec(*c)
    return lambda p: paint(length(p - c) - r, m)


def egg(c, r, m, turn=None):
    c, r = vec(*c), vec(*r)

    def f(p):
        q = p - c
        if turn is not None:
            q = q @ turn
        a = length(q / r)
        b = length(q / (r * r))
        return paint(a * (a - 1) / np.maximum(b, 1e-6), m)
    return f


def bone(a, b, ra, rb, m):
    """A rounded cone between two points."""
    a, b = vec(*a), vec(*b)
    ab = b - a
    n = float(ab @ ab)

    def f(p):
        t = np.clip(((p - a) @ ab) / n, 0, 1)
        return paint(length(p - a - t[:, None] * ab) - (ra + (rb - ra) * t), m)
    return f


def curve(points, radii, m, steps=10, squash=None):
    """A tube through points (Catmull-Rom) whose radius follows radii. squash flattens it along one axis."""
    pts = np.array(points, F)
    k = np.linspace(0, 1, len(pts))
    n = (len(pts) - 1) * steps + 1
    t = np.linspace(0, 1, n)
    e = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    out = []
    for v in t:
        x = min(v * (len(pts) - 1), len(pts) - 1 - 1e-6)
        i = int(x)
        u = x - i
        a, b, c, d = e[i], e[i + 1], e[i + 2], e[i + 3]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    path = np.array(out, F)
    rad = np.interp(t, k, radii).astype(F)
    s = None if squash is None else vec(*squash)
    if s is not None:
        path = path / s

    def f(p):
        if s is not None:
            p = p / s
        best = _tube(p, path, rad)
        return paint(best * (1 if s is None else float(s.min())), m)
    return f


def box(c, half, r, m, turn=None):
    c, half = vec(*c), vec(*half)

    def f(p):
        q = p - c
        if turn is not None:
            q = q @ turn
        q = np.abs(q) - half + r
        return paint(length(np.maximum(q, 0)) + np.minimum(q.max(1), 0) - r, m)
    return f


def ring(c, big, small, m, turn=None, tall=1.0):
    c = vec(*c)

    def f(p):
        q = p - c
        if turn is not None:
            q = q @ turn
        a = np.hypot(q[:, 0], q[:, 2]) - big
        return paint((np.hypot(a, q[:, 1] / tall) - small) * min(1, tall), m)
    return f


@fast
def _tube(p, path, rad):
    out = np.empty(len(p), np.float32)
    n = len(path) - 1
    ab = path[1:] - path[:-1]
    inv = np.empty(n, np.float32)
    for i in range(n):
        inv[i] = 1 / max(ab[i, 0] ** 2 + ab[i, 1] ** 2 + ab[i, 2] ** 2, 1e-12)
    for j in range(len(p)):
        best = np.float32(1e9)
        for i in range(n):
            x, y, z = p[j, 0] - path[i, 0], p[j, 1] - path[i, 1], p[j, 2] - path[i, 2]
            h = min(max((x * ab[i, 0] + y * ab[i, 1] + z * ab[i, 2]) * inv[i], np.float32(0)), np.float32(1))
            x, y, z = x - h * ab[i, 0], y - h * ab[i, 1], z - h * ab[i, 2]
            d = np.sqrt(x * x + y * y + z * z) - (rad[i] + (rad[i + 1] - rad[i]) * h)
            if d < best:
                best = d
        out[j] = best
    return out


def polygon(q, pts):
    return _polygon(np.ascontiguousarray(q, F), np.array(pts, F))


@fast
def _polygon(q, pts):
    out = np.empty(len(q), np.float32)
    for k in range(len(q)):
        x, y = q[k, 0], q[k, 1]
        best = np.float32(1e18)
        inside = False
        j = len(pts) - 1
        for i in range(len(pts)):
            ax, ay = pts[i, 0], pts[i, 1]
            ex, ey = pts[j, 0] - ax, pts[j, 1] - ay
            wx, wy = x - ax, y - ay
            t = min(max((wx * ex + wy * ey) / max(ex * ex + ey * ey, np.float32(1e-12)), np.float32(0)), np.float32(1))
            dx, dy = wx - t * ex, wy - t * ey
            best = min(best, dx * dx + dy * dy)
            if (ay > y) != (pts[j, 1] > y) and x < ex * wy / ey + ax:
                inside = not inside
            j = i
        out[k] = -np.sqrt(best) if inside else np.sqrt(best)
    return out


def lathe(pts, m, r=0.006, c=(0, 0, 0)):
    """Spins an outline of (radius, height) points around y."""
    pts = [(0, pts[0][1]), *pts, (0, pts[-1][1])]
    c = vec(*c)

    def f(p):
        q = p - c
        return paint(polygon(np.stack([np.hypot(q[:, 0], q[:, 2]), q[:, 1]], 1), pts) - r, m)
    return f


def plate(pts, thick, m, r=0.004, c=(0, 0, 0), turn=None):
    """A flat cut-out in the x-y plane."""
    c = vec(*c)

    def f(p):
        q = p - c
        if turn is not None:
            q = q @ turn
        a = polygon(q[:, :2], pts)
        b = np.abs(q[:, 2]) - thick
        return paint(np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a, 0), np.maximum(b, 0)) - r, m)
    return f


# ---- combining ----

def join(*shapes, k=0.0):
    """Union; k is how far apart surfaces start to melt together."""
    def f(p):
        use = shapes
        if len(shapes) > 1 and len(p) > 48:
            # For points that lie close together, leave out shapes that cannot matter to any of them.
            lo, hi = _span(np.ascontiguousarray(p, F))
            r = float(np.linalg.norm(hi - lo)) / 2
            if r < .22:
                old, WANT[0] = WANT[0], False
                c = ((lo + hi) / 2)[None].astype(F)
                far = [float(s(c)[0][0]) for s in shapes]
                WANT[0] = old
                use = [s for s, v in zip(shapes, far) if v < min(far) + 2.6 * r + 2 * k + .012]
        d, m = use[0](p)
        for s in use[1:]:
            e, n = s(p)
            if k > 0:
                h = np.clip(0.5 + 0.5 * (d - e) / k, 0, 1)
                d = d + (e - d) * h - k * h * (1 - h)
            else:
                h = (e < d).astype(F)
                d = np.minimum(d, e)
            if m is not None:
                g = h[:, None]
                m = m * (1 - g) + n * g
        return d, m
    return f


def cut(a, *others, k=0.0, m=None):
    """Takes shapes away from a; the new surface keeps a's material, or m."""
    def f(p):
        d, w = a(p)
        for s in others:
            e = -s(p)[0]
            h = np.clip(0.5 - 0.5 * (d - e) / k, 0, 1) if k > 0 else (e > d).astype(F)
            d = d + (e - d) * h + (k * h * (1 - h) if k > 0 else 0)
            if w is not None and m is not None:
                w = w * (1 - h[:, None]) + m * h[:, None]
        return d, w
    return f


def meet(a, b, k=0.0):
    def f(p):
        d, m = a(p)
        e, _ = b(p)
        if k > 0:
            h = np.clip(0.5 - 0.5 * (e - d) / k, 0, 1)
            return e + (d - e) * h + k * h * (1 - h), m
        return np.maximum(d, e), m
    return f


def sides(s):
    """Mirrors the right half to the left."""
    return lambda p: s(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1))


def around(s, n, off=0.0):
    """Repeats what is in front (+z) n times around y."""
    w = 2 * np.pi / n

    def f(p):
        a = np.arctan2(p[:, 0], p[:, 2]) - off
        a = a - w * np.round(a / w)
        r = np.hypot(p[:, 0], p[:, 2])
        return s(np.stack([r * np.sin(a), p[:, 1], r * np.cos(a)], 1).astype(F))
    return f


def rot(x=0.0, y=0.0, z=0.0):
    """Degrees. The result, used as p @ R, turns the shape by these angles (z, then x, then y)."""
    x, y, z = np.radians([x, y, z])
    X = np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]])
    Y = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    Z = np.array([[np.cos(z), -np.sin(z), 0], [np.sin(z), np.cos(z), 0], [0, 0, 1]])
    return (Y @ X @ Z).astype(F)


def move(s, by=(0, 0, 0), turn=None, scale=1.0):
    by = vec(*by)

    def f(p):
        q = p - by
        if turn is not None:
            q = q @ turn
        d, m = s(q / F(scale))
        return d * scale, m
    return f


def warp(s, fn, slow=1.0):
    """Bends space before measuring; slow keeps distances safe."""
    def f(p):
        d, m = s(fn(p).astype(F))
        return d * slow, m
    return f


def swell(s, fn):
    """Adds fn(p) to the distance: positive carves, negative bulges."""
    def f(p):
        d, m = s(p)
        return d + fn(p), m
    return f


def bound(s, c, r):
    """Skips a costly shape far from a ball that contains it."""
    c = vec(*c)

    def f(p):
        far = length(p - c) - r
        near = far < 0.06
        d = np.maximum(far, 0.05).astype(F)
        m = np.zeros((len(p), 8), F) if WANT[0] else None
        if near.any():
            e, n = s(p[near])
            d[near] = np.where(far[near] > 0, np.maximum(e, 0.0), e)
            if m is not None:
                m[near] = n
        return d, m
    return f


# ---- noise ----

@fast
def _hash(x, y, z, seed):
    n = np.uint32((x * 374761393 + y * 668265263 + z * 2147483647 + seed * 1274126177) & 0xFFFFFFFF)
    n = np.uint32(((n ^ (n >> 13)) * np.uint64(1274126177)) & 0xFFFFFFFF)
    return np.float32((n ^ (n >> 16)) & 0xFFFF) / np.float32(65535)


@fast
def _noise(p, k, seed):
    out = np.empty(len(p), np.float32)
    for j in range(len(p)):
        x, y, z = p[j, 0] * k, p[j, 1] * k, p[j, 2] * k
        a, b, c = int(np.floor(x)), int(np.floor(y)), int(np.floor(z))
        u, v, w = x - a, y - b, z - c
        u, v, w = u * u * (3 - 2 * u), v * v * (3 - 2 * v), w * w * (3 - 2 * w)
        t = 0.0
        for dx in range(2):
            for dy in range(2):
                for dz in range(2):
                    t += (u if dx else 1 - u) * (v if dy else 1 - v) * (w if dz else 1 - w) * _hash(a + dx, b + dy, c + dz, seed)
        out[j] = t * 2 - 1
    return out


def noise(p, scale, seed=0):
    """Smooth noise, -1 to 1."""
    return _noise(np.ascontiguousarray(p, F), F(scale), seed)


def cloud(p, scale, seed=0, n=4):
    out, a = 0, 0.5
    for i in range(n):
        out = out + a * noise(p, scale * 2 ** i, seed + i)
        a /= 2
    return out


@fast
def _cells(p, k, seed):
    one = np.empty(len(p), np.float32)
    two = np.empty(len(p), np.float32)
    for j in range(len(p)):
        x, y, z = p[j, 0] * k, p[j, 1] * k, p[j, 2] * k
        a, b, c = int(np.floor(x)), int(np.floor(y)), int(np.floor(z))
        m, n = 81.0, 81.0
        for i in range(a - 1, a + 2):
            for g in range(b - 1, b + 2):
                for h in range(c - 1, c + 2):
                    d = (x - i - _hash(i, g, h, seed)) ** 2 + (y - g - _hash(i, g, h, seed + 1)) ** 2 + (z - h - _hash(i, g, h, seed + 2)) ** 2
                    if d < m:
                        m, n = d, m
                    elif d < n:
                        n = d
        one[j], two[j] = np.sqrt(m), np.sqrt(n)
    return one, two


def cells(p, scale, seed=0):
    """Distance to the nearest and second nearest of scattered points."""
    return _cells(np.ascontiguousarray(p, F), F(scale), seed)


def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

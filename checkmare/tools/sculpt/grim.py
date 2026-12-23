"""Parts the darker armies share: skulls, spikes, fangs, tentacles, eyes and a rougher foot."""
import numpy as np
from clay import *


def foot(s, t, r=.36, h=.2, studs=None, wobble=0.0, seed=1):
    body = lathe([(r, 0), (r, .05), (r * .93, .075), (r * .95, .105), (r * .82, .14), (r * .66, h)], s, .008)
    out = join(body, ring((0, .055, 0), r * .985, .012, t), ring((0, h * .95, 0), r * .68, .015, t))
    if studs:
        out = join(out, around(studs, 12))
    if wobble:
        out = swell(out, lambda p: wobble * cloud(p, 9, seed, 2))
    return out


def spike(a, b, r, m):
    return bone(a, b, r, .002, m)


def skull(r, m, dark, eye=None, jaw=.18, teeth=None):
    """A skull around the origin, r half as wide as the brow; jaw is how far the mouth hangs open."""
    teeth = m if teeth is None else teeth
    dome = join(egg((0, .3 * r, -.2 * r), (r, 1.0 * r, 1.15 * r), m), egg((0, .32 * r, .3 * r), (.82 * r, .7 * r, .72 * r), m), k=.25 * r)
    brow = sides(curve([(.07 * r, .1 * r, 1.04 * r), (.42 * r, .33 * r, 1.0 * r), (.86 * r, .34 * r, .6 * r)], [.13 * r, .15 * r, .1 * r], m, 5))
    cheek = sides(curve([(.8 * r, -.08 * r, .52 * r), (.62 * r, -.28 * r, .8 * r), (.32 * r, -.34 * r, .86 * r)], [.1 * r, .15 * r, .1 * r], m, 5))
    temple = sides(egg((1.0 * r, .0, .3 * r), (.14 * r, .34 * r, .3 * r), m))
    upper = egg((0, -.42 * r, .56 * r), (.44 * r, .32 * r, .46 * r), m)
    head = join(dome, brow, cheek, upper, k=.1 * r)
    head = cut(head, temple, k=.2 * r)
    holes = sides(egg((.41 * r, -.04 * r, .92 * r), (.33 * r, .27 * r, .5 * r), dark, rot(z=20)))
    nose = join(sides(bone((.055 * r, -.36 * r, 1.05 * r), (.02 * r, -.14 * r, 1.1 * r), .075 * r, .03 * r, dark)))
    head = cut(head, holes, nose, k=.05 * r, m=dark)

    def row(y, z, w, tall, n=8):
        out = []
        for i in range(n):
            a = (i - (n - 1) / 2) / n * 2.5
            out.append(egg((np.sin(a) * w, y, z + np.cos(a) * w * .8), (.055 * r, tall, .06 * r), teeth))
        return join(*out)
    parts = [head, row(-.7 * r, .55 * r, .4 * r, .13 * r)]
    drop = jaw * r
    chin = join(sides(curve([(.78 * r, -.3 * r, .1 * r), (.72 * r, -.75 * r - drop * .7, .2 * r), (.42 * r, -1.0 * r - drop, .66 * r), (0, -1.05 * r - drop, .86 * r)], [.09 * r, .14 * r, .14 * r, .17 * r], m, 6)), row(-.88 * r - drop, .5 * r, .37 * r, .11 * r), k=.03 * r)
    parts.append(chin)
    if eye is not None:
        parts.append(sides(ball((.39 * r, -.05 * r, .68 * r), .125 * r, eye)))
    return join(*parts, k=.02 * r)


def fangs(n, w, y, z, tall, r, m, span=2.4, deep=.7, lean=0.0, seed=3):
    """A curved row of fangs; tall below zero points down."""
    rng = np.random.default_rng(seed)
    out = []
    for i in range(n):
        a = (i - (n - 1) / 2) / max(n - 1, 1) * span
        h = tall * (.65 + .55 * rng.random()) * (1.25 if i in (1, n - 2) else 1)
        x, q = np.sin(a) * w, z + np.cos(a) * w * deep
        out.append(curve([(x, y, q), (x * 1.03, y + h * .55, q + .25 * r), (x * .97, y + h, q - lean)], [r, r * .72, r * .06], m, 3))
    return join(*out)


def eye(c, r, white, iris, look=(0, 0, 1), slit=True):
    """A wet eyeball with a glowing iris and a slit of darkness."""
    d = vec(*look) / np.linalg.norm(look)
    c = vec(*c)
    dark = mat("#050505", .1)

    def f(p):
        q = p - c
        n = length(q)
        d0 = n - r
        if not WANT[0]:
            return d0, None
        u = q / np.maximum(n, 1e-6)[:, None]
        a = np.arccos(np.clip(u @ d, -1, 1))
        side = np.cross(d, vec(0, 1, 0))
        s = np.abs(u @ (side / max(np.linalg.norm(side), 1e-6)).astype(F))
        w = ramp(a, .78, .66)[:, None]
        m = white * (1 - w) + iris * w
        hole = (ramp(s, .16, .1) * ramp(a, .55, .48) if slit else ramp(a, .34, .28))[:, None]
        return d0, (m * (1 - hole) + dark * hole).astype(F)
    return f


def lids(c, r, m, open_=.5, turn=None):
    shell = cut(ball((0, 0, 0), r * 1.2, m), egg((0, 0, r), (r * 1.15, r * open_, r * 1.4), m), k=r * .15)
    return move(shell, c, turn)


def tentacle(points, r, m, sucker, steps=12, cups=True, tip=.006):
    """Tapers along points, with pale cups on its underside (towards +z of the path's start)."""
    n = len(points)
    body = curve(points, [r * (1 - i / (n - 1)) ** .8 + tip for i in range(n)], m, steps)
    if not cups:
        return body
    pts = np.array(points, F)
    dots = []
    for u in np.linspace(.08, .85, 9):
        x = u * (n - 1)
        i = int(x)
        q = pts[i] + (pts[min(i + 1, n - 1)] - pts[i]) * (x - i)
        k = r * (1 - u) ** .8 + tip
        out = vec(q[0], 0, q[2])
        out = out / max(np.linalg.norm(out), 1e-4)
        dots.append(ball(q + out * k * .85, k * .42, sucker))
    return join(body, *dots, k=.004)


def rags(m, r0, r1, y0, y1, n=9, deep=.02, tear=.07, seed=5):
    """A torn robe with an uneven hem."""
    s = lathe([(r0, y0), (r0 * .9, y0 + .05), (r0 * .66 + r1 * .16, y0 + (y1 - y0) * .5), (r1, y1)], m, .008)

    def fold(p):
        a = np.arctan2(p[:, 0], p[:, 2])
        k = ramp(p[:, 1], y1, y0)
        return deep * k * (np.cos(a * n + 2 * np.sin(a * 2 + seed)) + .5 * np.cos(a * (2 * n + 1) + seed)) * ramp(np.hypot(p[:, 0], p[:, 2]), .02, .08)
    s = swell(s, fold)

    def hem(p):
        d, w = s(p)
        a = np.arctan2(p[:, 0], p[:, 2])
        line = y0 + tear * (.5 + .5 * np.sin(a * n * 1.5 + seed)) * (.6 + .4 * np.sin(a * 5 + seed * 2))
        return np.maximum(d, (line - p[:, 1]) * .6), w
    return hem

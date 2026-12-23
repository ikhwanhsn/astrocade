"""The Ossuary: a court built out of its own dead, lit from inside by a green soul-light."""
from grim import *

BONE = mat("#e3d3ab", .55, 0, a=1)
OLD = mat("#a88a5c", .65, 0, a=1)
DARK = mat("#120c08", .9)
RAG = mat("#2e2436", .9, 0, a=2)
SOUL = mat("#16e63c", .4, 0, 1)
RUST = mat("#8a6a34", .4, 1, a=3)


def base(r=.36, h=.2, skulls=True):
    s = foot(OLD, BONE, r, h, None, .006, 4)
    if not skulls:
        return s
    small = skull(.047, BONE, DARK, None, 0)
    return join(s, around(move(small, (0, .1, r * .93), rot(x=12)), 9, .35), k=.006)


def femur(a, b, r, m=BONE):
    a, b = vec(*a), vec(*b)
    d = (b - a) / np.linalg.norm(b - a)
    s = np.cross(d, vec(0, 0, 1) if abs(d[2]) < .8 else vec(1, 0, 0))
    s = (s / np.linalg.norm(s) * r * .8).astype(F)
    return join(bone(a, b, r * .72, r * .72, m), *[ball(q + s * e, r * 1.05, m) for q in (a, b) for e in (-1, 1)], k=r * .7)


def ribs(y, n, w, tall, m=BONE, z=0.0, r=.013):
    out = [curve([(0, y - tall - .03, -w * .6 + z), (0, y - tall / 2, -w * .72 + z), (0, y + .06, -w * .5 + z)], [.028, .03, .028], m, 6), bone((0, y + .01, w * .74 + z), (0, y - tall * .6, w * .8 + z), .018, .01, m)]
    for i in range(n):
        u = i / (n - 1)
        q = w * (.78 + .34 * np.sin(np.pi * (.25 + .6 * u)))
        top = y - tall * u
        end = .02 if u < .65 else .05
        out.append(sides(curve([(0, top + .02, -w * .62 + z), (q * .85, top + .015, -w * .4 + z), (q, top - .025, w * .2 + z), (q * .55, top - .055, w * .78 + z), (end, top - .045, w * .8 + z)], [r, r * 1.05, r, r * .95, r * .8], m, 5)))
    return join(*out, k=.01)


def spine(points, m, r=.04):
    pts = np.array(points, F)
    out = [curve(points, [r * .6] * len(points), m, 6)]
    n = 9
    for i in range(n):
        x = i / (n - 1) * (len(pts) - 1)
        j = min(int(x), len(pts) - 2)
        q = pts[j] + (pts[j + 1] - pts[j]) * (x - j)
        out += [egg(q, (r * 1.15, r * .55, r * 1.05), m), sides(spike(q + vec(r * .5, 0, 0), q + vec(r * 2.0, r * .3, -r * .3), r * .4, m)), spike(q - vec(0, 0, r * .4), q + vec(0, r * .9, -r * 2.4), r * .42, m)]
    return join(*out, k=.01)


def hand(c, r, m, turn=None):
    out = [egg((0, 0, 0), (r * .5, r * .25, r * .45), m)]
    for i in range(4):
        x = (i - 1.5) * r * .27
        out.append(curve([(x * .8, 0, r * .3), (x * 1.3, r * .25, r * .8), (x * 1.4, -r * .1, r * 1.15), (x * 1.2, -r * .5, r * 1.15)], [r * .12, r * .13, r * .1, r * .04], m, 4))
    return move(join(*out, k=r * .06), c, turn)


def pawn(_=0):
    head = move(skull(.135, BONE, DARK, SOUL, .12), (0, .72, .02), rot(x=8))
    cowl = cut(egg((0, .73, -.035), (.19, .215, .185), RAG), egg((0, .7, .16), (.142, .2, .19), RAG), k=.02)
    cowl = join(cowl, curve([(0, .9, -.06), (0, .99, -.09), (.01, 1.02, -.17)], [.08, .045, .01], RAG, 5), k=.05)
    cowl = swell(cowl, lambda p: .007 * np.sin(p[:, 1] * 60 + 3 * np.abs(p[:, 0]) * 30))
    heart = ball((0, .43, .02), .06, SOUL)
    return join(base(.3, .17, False), rags(RAG, .22, .115, .15, .36, 9, .016, .06), ribs(.52, 4, .125, .15), heart, cowl, head, join(femur((-.09, .2, .235), (.1, .27, .24), .017), femur((.09, .2, .245), (-.1, .27, .24), .017)), sides(egg((.15, .53, 0), (.05, .04, .045), BONE)), bone((0, .5, -.03), (0, .64, -.02), .04, .035, OLD))


def knight(_=0):
    # A bare horse skull on a column of vertebrae.
    top = join(curve([(0, 1.0, -.02), (0, .97, .1), (0, .84, .25), (0, .72, .36)], [.095, .098, .056, .045], BONE, 7, (.85, 1, 1)), sides(curve([(.075, .98, .06), (.092, .91, .14), (.055, .8, .23), (.03, .72, .32)], [.03, .034, .026, .018], BONE, 6)), k=.03)
    beak = curve([(0, .8, .3), (0, .72, .385), (0, .665, .4)], [.034, .032, .014], BONE, 5)
    top = join(top, beak, k=.02)
    socket = sides(egg((.085, .925, .085), (.045, .046, .052), DARK, rot(x=25)))
    hollow = sides(curve([(.075, .8, .24), (.05, .73, .33)], [.028, .014], DARK, 5))
    nose = sides(egg((.03, .765, .365), (.014, .04, .02), DARK, rot(x=40)))
    top = cut(top, socket, hollow, nose, k=.012, m=DARK)
    jaw = join(sides(curve([(.08, .9, -.0), (.082, .76, .035), (.055, .66, .15), (.026, .61, .28)], [.03, .042, .028, .022], BONE, 7)), curve([(0, .61, .28), (0, .6, .33)], [.03, .022], BONE, 3), k=.02)
    teeth = join(*[sides(join(egg((.036 + .003 * i, .745 + .02 * i, .3 - .035 * i), (.01, .022, .014), OLD), egg((.034 + .005 * i, .655 + .012 * i, .285 - .035 * i), (.01, .02, .014), OLD))) for i in range(5)], *[sides(bone((x, .67, .4), (x * 1.1, .625, .41), .011, .007, OLD)) for x in (.01, .028)], *[sides(bone((x, .62, .33), (x * 1.1, .655, .345), .01, .006, OLD)) for x in (.01, .026)])
    eyes = sides(ball((.062, .925, .085), .028, SOUL))
    neck = spine([(0, .18, .02), (0, .36, -.1), (0, .6, -.15), (0, .82, -.11), (0, .95, -.04)], BONE, .062)
    mane = []
    for i in range(8):
        u = i / 7
        y, z = 1.03 - .62 * u, -.09 - .13 * np.sin(np.pi * min(1, u * .85 + .1))
        e = .07 * (-1) ** i
        mane.append(curve([(0, y, z + .03), (e * .5, y + .02, z - .07), (e, y - .08, z - .14), (e * .6, y - .19, z - .16)], [.022, .026, .017, .003], RAG, 5))
    throat = curve([(0, .3, .03), (0, .5, -.03), (0, .72, .0)], [.075, .05, .03], SOUL, 6)
    cage = ribs(.42, 5, .15, .16, BONE, -.0, .016)
    ears = sides(curve([(.055, 1.05, -.03), (.075, 1.13, -.05), (.07, 1.21, -.03)], [.022, .018, .003], BONE, 5))
    bridle = join(ring((0, .78, .27), .075, .009, RUST, rot(x=50)), sides(ball((.07, .8, .27), .015, RUST)))
    return join(base(), rags(RAG, .26, .16, .16, .3, 9, .016, .05), throat, neck, cage, *mane, top, jaw, teeth, eyes, ears, bridle)


def bishop(_=0):
    y = .9
    head = move(skull(.115, BONE, DARK, SOUL, .24), (0, y, .04), rot(x=4))
    cowl = cut(egg((0, y - .02, -.02), (.172, .215, .175), RAG), egg((0, y - .05, .16), (.122, .2, .18), RAG), k=.02)
    cowl = swell(cowl, lambda p: .006 * np.sin(p[:, 1] * 70 + np.abs(p[:, 0]) * 60))
    # The mitre is two hands of bone closing over a light.
    fingers = []
    for s in (1, -1):
        for i in range(5):
            x = (i - 2) * .062
            h = .4 - .03 * abs(i - 2) ** 1.6 - (.12 if s > 0 and i == 3 else 0)
            z = .1 * s
            fingers.append(curve([(x * .9, y + .1, z * .95 + .02), (x * 1.45, y + .1 + h * .38, z * 1.35 + .02), (x * 1.15, y + .1 + h * .75, z * .95 + .02), (x * .25, y + .1 + h, z * .15 + .02)], [.024, .027, .02, .006], BONE, 7))
            fingers += [ball((x * 1.45, y + .1 + h * .38, z * 1.35 + .02), .031, BONE), ball((x * 1.15, y + .1 + h * .75, z * .95 + .02), .025, BONE)]
    light = egg((0, y + .28, .02), (.095, .16, .065), SOUL)
    band = join(swell(ring((0, y + .115, .01), .132, .026, RUST, None, 1.2), lambda p: -.004 * np.cos(np.arctan2(p[:, 0], p[:, 2]) * 16)), move(skull(.036, BONE, DARK, None, 0), (0, y + .125, .15)))
    robe_ = rags(RAG, .28, .12, .16, .72, 10, .02, .08)
    stole = sides(curve([(.075, .7, .12), (.1, .55, .165), (.115, .38, .215), (.12, .24, .25)], [.022, .024, .024, .02], RUST, 6, (1.3, 1, .6)))
    beads = join(*[ball((.1 * np.sin(a), .58 - .11 * np.cos(a), .185 + .03 * np.cos(a)), .017, BONE) for a in np.linspace(-1.7, 1.7, 13)], move(skull(.036, BONE, DARK, SOUL, .1), (0, .43, .23)))
    arms = sides(join(curve([(.13, .66, 0), (.19, .56, .09), (.08, .58, .2)], [.055, .05, .045], RAG, 6), hand((.05, .6, .22), .062, BONE, rot(x=-50, y=-30))))
    candle = join(bone((0, .56, .27), (0, .66, .27), .017, .015, BONE), egg((0, .7, .27), (.014, .035, .014), SOUL))
    return join(base(), robe_, stole, cowl, light, *fingers, band, head, beads, arms, candle, sides(egg((.14, .665, 0), (.065, .05, .06), BONE)))


def rook(_=0):
    core = lathe([(.24, .17), (.2, .3), (.185, .68), (.23, .78), (.25, .84), (.2, .84), (0, .8)], OLD, .008)
    heads = []
    rng = np.random.default_rng(8)
    one = skull(.082, BONE, DARK, SOUL, 0)
    dull = skull(.082, BONE, DARK, None, .05)
    for row, (y, n, off) in enumerate(((.33, 7, 0), (.485, 6, .5), (.635, 6, 0))):
        s = move(one if row == 1 else dull, (0, y, .2 - row * .008), rot(x=10, z=6 * (-1) ** row))
        if row < 2:
            heads.append(meet(around(s, n, off), box((0, y, -1.02), (2, 2, 1.13), 0, BONE)) if False else around(s, n, off))
        else:
            heads.append(around(s, n, off))
    gate = move(skull(.15, BONE, DARK, SOUL, .42), (0, .47, .19), rot(x=-4))
    core = join(core, *[around(femur((-.07, y, .215), (.07, y, .215), .019), 9, o) for y, o in ((.77, 0), (.245, .2))], k=.006)
    top = around(join(femur((-.05, .82, .255), (-.05, .985, .262), .024), femur((.0, .82, .265), (.0, 1.0, .272), .024), femur((.05, .82, .255), (.05, .98, .262), .024)), 7)
    rim = join(ring((0, .815, 0), .268, .02, RUST), ring((0, .88, 0), .29, .012, RUST), rags(RAG, .235, .2, .66, .78, 12, .01, .06))
    fire = join(egg((0, .84, 0), (.17, .07, .17), SOUL), *[curve([(np.cos(a) * .07, .85, np.sin(a) * .07), (np.cos(a + .6) * .08, .97, np.sin(a + .6) * .08), (np.cos(a + 1.6) * .03, 1.1 - .03 * (i % 2), np.sin(a + 1.6) * .03)], [.05, .035, .004], SOUL, 5) for i, a in enumerate(np.arange(5) * 1.257)], k=.03)
    return join(base(), core, *heads, top, rim, fire, gate)


def queen(_=0):
    y = 1.08
    head = move(skull(.112, BONE, DARK, SOUL, .1), (0, y, .03), rot(x=3))
    hair = join(egg((0, y + .05, -.05), (.12, .125, .11), RAG), *[curve([(np.sin(a) * .1, y + .08, -.05 - .06 * np.cos(a)), (np.sin(a) * .16, y - .1, -.06 - .07 * np.cos(a)), (np.sin(a * 1.1) * .15, y - .28, -.06 - .1 * np.cos(a)), (np.sin(a) * .21, y - .46, -.07 - .12 * np.cos(a))], [.045, .04, .032, .004], RAG, 6) for a in np.linspace(-1.75, 1.75, 7)], k=.02)
    # A halo of ribs and hands.
    halo = []
    for i in range(9):
        a = (i - 4) * .37
        h = .36 - .012 * abs(i - 4) ** 1.7
        d = vec(np.sin(a), np.cos(a), 0)
        side = vec(np.cos(a), -np.sin(a), 0)
        q = vec(0, y + .05, -.1)
        lean = side * (.05 * np.sign(a) if i != 4 else 0)
        halo.append(curve([q + d * .06, q + d * h * .45 + lean * .4 + vec(0, 0, -.045), q + d * h * .8 + lean + vec(0, 0, -.02), q + d * h * 1.12 + lean * .4 + vec(0, 0, .03)], [.024, .021, .017, .003], BONE, 7))
        halo.append(ball(q + d * h * .45 + lean * .4 + vec(0, 0, -.045), .028, BONE))
        if i % 2 == 0:
            halo.append(ball(q + d * h * .8 + lean + vec(0, 0, .0), .021, SOUL))
    circlet = join(ring((0, y + .1, .01), .112, .015, RUST, rot(x=-6)), move(skull(.032, BONE, DARK, None, 0), (0, y + .115, .125)), around(spike((0, y + .11, .118), (0, y + .19, .13), .013, BONE), 11))
    skirt = rags(RAG, .29, .085, .16, .62, 12, .024, .1)
    hoops = join(*[ring((0, h, 0), r, .014, BONE) for h, r in ((.3, .238), (.4, .195), (.5, .152))], around(curve([(0, .62, .09), (0, .5, .15), (0, .3, .24), (0, .2, .285)], [.014, .015, .015, .008], BONE, 6), 8, .39))
    chest = ribs(.84, 5, .12, .17, BONE, 0, .012)
    heart = egg((0, .76, .01), (.06, .075, .055), SOUL)
    pelvis = sides(egg((.055, .625, .02), (.06, .035, .06), BONE, rot(z=25)))
    arms = sides(join(femur((.15, .85, 0), (.215, .7, .04), .02), curve([(.215, .7, .04), (.17, .62, .14), (.1, .64, .2)], [.018, .015, .015], BONE, 5), curve([(.215, .7, .06), (.185, .6, .15), (.1, .62, .205)], [.013, .012, .012], BONE, 5), hand((.07, .645, .215), .07, BONE, rot(x=-60, y=-60)), egg((.145, .86, 0), (.055, .04, .05), BONE)))
    rose = join(ball((0, .7, .235), .042, SOUL), ring((0, .7, .235), .044, .008, RUST))
    neck_ = spine([(0, .84, -.02), (0, .9, -.03), (0, .98, -.02)], BONE, .032)
    return join(base(), skirt, hoops, pelvis, chest, heart, arms, rose, neck_, hair, *halo, head, circlet)


def king(_=0):
    y = 1.1
    head = move(skull(.15, BONE, DARK, SOUL, .3), (0, y, .05), rot(x=5))
    antler = []
    for pts, r in (([(.09, y + .13, -.01), (.22, y + .2, -.04), (.33, y + .33, -.03), (.31, y + .5, .03)], .034), ([(.2, y + .19, -.03), (.25, y + .3, .03), (.2, y + .39, .08)], .022), ([(.29, y + .27, -.04), (.4, y + .33, .0), (.42, y + .43, .05)], .021)):
        antler.append(curve(pts, [r, r * .85, r * .55, .003][:len(pts)] if len(pts) == 4 else [r, r * .7, .003], BONE, 7))
    antler = sides(join(*antler, k=.015))
    crown_ = join(ring((0, y + .12, .02), .142, .026, RUST, None, 1.3), around(join(femur((0, y + .13, .148), (0, y + .22, .158), .016), spike((0, y + .23, .16), (0, y + .33, .165), .017, BONE)), 9), around(ball((0, y + .12, .165), .014, SOUL), 9, .35))
    cross = join(femur((0, y + .24, .0), (0, y + .5, .0), .02), femur((-.075, y + .42, .0), (.075, y + .42, .0), .017), move(skull(.042, BONE, DARK, SOUL, .1), (0, y + .43, .03)))
    cape = rags(RAG, .31, .15, .16, .94, 11, .025, .12)
    cape = cut(cape, box((0, .6, .32), (.14, .52, .24), .05, RAG), k=.04)
    fur = around(egg((0, .93, .16), (.055, .05, .055), OLD, rot(x=20)), 13)
    fur = swell(fur, lambda p: .012 * noise(p, 38, 6))
    chest = ribs(.86, 6, .155, .24, BONE, .03, .016)
    heart = join(egg((0, .74, .05), (.075, .1, .065), SOUL))
    robe_ = rags(RAG, .25, .1, .16, .58, 9, .018, .05)
    beltt = join(ring((0, .58, .02), .125, .022, RUST), move(skull(.05, BONE, DARK, None, .1), (0, .57, .155)))
    arms = sides(join(femur((.2, .87, .02), (.29, .7, .08), .026), curve([(.29, .7, .08), (.27, .66, .2), (.215, .7, .28)], [.022, .019, .017], BONE, 5), hand((.2, .71, .285), .08, BONE, rot(x=-15, y=-20)), egg((.2, .9, .01), (.075, .055, .07), BONE), spike((.21, .92, 0), (.29, 1.03, -.02), .026, BONE), spike((.17, .94, 0), (.2, 1.05, -.02), .022, BONE)))
    scythe = move(join(bone((0, -.52, 0), (0, .34, 0), .015, .014, OLD), curve([(0, .33, 0), (.1, .4, .02), (.22, .36, .06), (.28, .24, .09)], [.03, .032, .024, .002], RUST, 7, (1, 1, .45)), ball((0, .34, 0), .026, SOUL)), (.2, .7, .33), rot(x=-2))
    orb = join(ball((-.2, .78, .32), .05, SOUL), ring((-.2, .78, .32), .053, .008, RUST))
    neck_ = spine([(0, .86, -.02), (0, .95, -.03), (0, 1.02, -.01)], BONE, .04)
    return join(base(), robe_, cape, chest, heart, beltt, fur, arms, scythe, orb, neck_, head, antler, crown_, cross)


class Skin:
    def detail(self, p, m):
        b = ramp(m[:, 6], .5, .9) * ramp(m[:, 6], 1.5, 1.1)
        one, two = cells(p + .02 * noise(p, 12, 2)[:, None], 13, 9)
        crack = 1 - ramp(two - one, .0, .05)
        return b * (.0022 * crack * ramp(cloud(p, 5, 77), -.1, .15) + .0012 * ramp(noise(p, 70, 7), .3, .8)) + ramp(m[:, 6], 1.5, 1.9) * .0012 * noise(p * vec(1, .25, 1), 150, 3)

    def __call__(self, p, n, ao, bend, m):
        b = ramp(m[:, 6], .5, .9) * ramp(m[:, 6], 1.5, 1.1) * (1 - ramp(m[:, 5], 0, .2))
        dirt = b * np.clip(ramp(ao, .85, .25) * .95 + .5 * ramp(cloud(p, 7, 13), .05, .4), 0, 1)
        rgb = m[:, :3] * (1 - dirt[:, None] * np.array([.62, .78, .9], F))
        one, two = cells(p + .02 * noise(p, 12, 2)[:, None], 13, 9)
        crack = b * (1 - ramp(two - one, .0, .045)) * ramp(cloud(p, 5, 77), -.1, .15)
        rgb = rgb * (1 - .8 * crack[:, None])
        rgb = rgb * (1 + (b * ramp(bend, .15, .8) * .3)[:, None])
        cloth = ramp(m[:, 6], 1.5, 1.9) * ramp(m[:, 6], 2.6, 2.2)
        rgb = rgb * (1 - cloth * (.55 * ramp(ao, .8, .2) - .6 * ramp(bend, .2, .9)))[:, None]
        metal = m[:, 4]
        rgb = rgb * (1 - metal * ramp(ao, .5, .1) * .6)[:, None]
        out = m.copy()
        out[:, :3] = rgb
        out[:, 3] = m[:, 3] + dirt * .25 + .07 * cloud(p, 20, 23)
        glow = m[:, 5] > .3
        out[glow, :3] = m[glow, :3] * (.6 + .7 * (.5 + .5 * cloud(p[glow], 16, 33)))[:, None]
        return out


PIECES = {"pawn": (pawn, 1.1, 3600), "knight": (knight, 1.3, 7000), "bishop": (bishop, 1.5, 7000), "rook": (rook, 1.22, 7500), "queen": (queen, 1.62, 8500), "king": (king, 1.76, 9000)}


def army(name):
    return {k: (f(), tall, faces) for k, (f, tall, faces) in PIECES.items()}, Skin()

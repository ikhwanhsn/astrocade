"""The Drowned Deep: things with too many eyes that wear the shape of a court."""
from grim import *

HIDE = mat("#1c4a4c", .24, 0, a=1)
PALE = mat("#7fa79a", .26, 0, a=1)
CUP = mat("#c9788a", .3, 0, a=2)
SHELL = mat("#4c3b4a", .55, 0, a=3)
CORAL = mat("#8a3f7d", .4, 0, a=3)
WHITE = mat("#d9d2a4", .08, 0, .12)
IRIS = mat("#ffb800", .1, 0, 1)
LAMP = mat("#18e0ff", .2, 0, 1)
TOOTH = mat("#e8dfc0", .3, 0, a=4)
MAW = mat("#2a0713", .3, 0, a=4)


def base(r=.36, h=.2, arms=7, seed=2):
    rng = np.random.default_rng(seed)
    s = foot(SHELL, HIDE, r, h, None, .014, seed)
    out = [s]
    for i in range(arms):
        a = i / arms * 2 * np.pi + .3
        pts = []
        turn = .5 + .5 * rng.random()
        for u in np.linspace(0, 1, 6):
            q = a + turn * u * 1.5
            rad = r * (.58 + .5 * np.sin(np.pi * min(1, u * 1.15) * .75)) - .03 * u
            pts.append((np.sin(q) * rad, .19 - .13 * np.sin(np.pi * u * .5) + (.05 * u ** 4), np.cos(q) * rad))
        out.append(tentacle(pts, .042, HIDE, CUP, 6, False))
    out += [around(ball((0, .12, r * .93), .017, LAMP), 5, .6)]
    return join(*out, k=.018)


def stalks(points, r=.05):
    out = []
    for c, look in points:
        out += [eye(c, r, WHITE, IRIS, look), lids(c, r, HIDE, .62, rot(y=np.degrees(np.arctan2(look[0], look[2])), x=-np.degrees(np.arctan2(look[1], np.hypot(look[0], look[2])))))]
    return join(*out)


def pawn(_=0):
    c = (0, .72, .01)
    ball_ = eye(c, .165, WHITE, IRIS, (0, .16, 1))
    lid = cut(ball(c, .19, HIDE), egg((0, .74, .2), (.17, .105, .22), HIDE, rot(x=-6)), k=.03)
    rim = curve([(-.165, .74, .1), (-.09, .83, .165), (0, .85, .18), (.09, .83, .165), (.165, .74, .1), (.09, .645, .168), (0, .625, .182), (-.09, .645, .168), (-.165, .74, .1)], [.018] * 9, PALE, 5)
    fin = around(plate([(-.02, 0), (-.05, .1), (0, .17), (.03, .1), (.03, 0)], .004, CORAL, .008, (0, .84, .05), rot(x=18)), 7)
    fin = cut(fin, box((0, .9, .2), (.09, .12, .12), 0, CORAL))
    stem = curve([(0, .15, 0), (0, .35, -.01), (0, .55, 0)], [.17, .1, .13], HIDE, 6)
    legs = [tentacle([(np.sin(a) * .07, .56, np.cos(a) * .07), (np.sin(a + .3) * .14, .44, np.cos(a + .3) * .14), (np.sin(a + .7) * .13, .3, np.cos(a + .7) * .13), (np.sin(a + .9) * .21, .19, np.cos(a + .9) * .21), (np.sin(a + 1.3) * .26, .2, np.cos(a + 1.3) * .26)], .042, HIDE, CUP, 6, i % 2 == 0) for i, a in enumerate(np.arange(7) / 7 * 6.283)]
    small = sides(join(eye((.1, .5, .11), .034, WHITE, IRIS, (.6, 0, 1))))
    return join(base(.3, .17, 5), join(stem, *legs, k=.02), join(lid, rim, k=.02), fin, ball_, small)


def knight(_=0):
    neck = curve([(0, .14, .0), (0, .36, -.11), (0, .64, -.12), (0, .9, .0)], [.19, .15, .125, .11], HIDE, 8, (.85, 1, 1))
    head = curve([(0, .92, -.01), (0, .88, .14), (0, .8, .27), (0, .77, .37)], [.122, .105, .06, .056], HIDE, 7, (.85, 1, 1))
    jaw = curve([(0, .84, .02), (0, .7, .13), (0, .62, .25), (0, .62, .34)], [.075, .055, .04, .03], HIDE, 7, (1.1, 1, 1))
    mouth = join(curve([(0, .78, .12), (0, .715, .25), (0, .7, .4)], [.034, .04, .034], MAW, 6, (1.3, 1, 1)))
    body = cut(join(neck, head, jaw, k=.035), mouth, k=.02, m=MAW)
    teeth = join(*[sides(curve([(.058 - .0025 * i, .785 - .012 * i + (.01 if i > 3 else 0), .16 + .036 * i), (.063 - .003 * i, .73 - .01 * i, .17 + .037 * i), (.055 - .003 * i, .69 - .008 * i, .165 + .037 * i)], [.013, .009, .001], TOOTH, 3)) for i in range(6)], *[sides(curve([(.05 - .003 * i, .665 - .006 * i, .17 + .03 * i), (.056 - .003 * i, .715 - .006 * i, .18 + .032 * i), (.052 - .003 * i, .755 - .008 * i, .175 + .033 * i)], [.012, .009, .001], TOOTH, 3)) for i in range(5)])
    eyes = join(sides(join(eye((.082, .93, .11), .046, WHITE, IRIS, (1, .1, .55)), lids((.082, .93, .11), .046, PALE, .7, rot(y=60)))), sides(eye((.085, .85, .035), .024, WHITE, IRIS, (1, 0, .3))), sides(eye((.065, 1.0, .06), .022, WHITE, IRIS, (1, .6, .5))))
    lure = join(curve([(0, 1.02, .05), (0, 1.2, .1), (0, 1.27, .25), (0, 1.2, .35)], [.022, .013, .009, .008], HIDE, 7), ball((0, 1.17, .365), .042, LAMP))
    fins = []
    for i in range(8):
        u = i / 7
        y, z = 1.04 - .74 * u, -.08 - .17 * np.sin(np.pi * min(1, u * .8 + .12))
        d = vec(0, .8 - .9 * u, -1 + .35 * u)
        d /= np.linalg.norm(d)
        q = vec(0, y, z + .06)
        fins.append(curve([q, q + d * .1, q + d * (.2 + .05 * np.sin(np.pi * u)) + vec(0, .03, 0)], [.02, .012, .002], PALE, 4))
        if i < 7:
            u2 = (i + 1) / 7
            y2, z2 = 1.04 - .74 * u2, -.08 - .17 * np.sin(np.pi * min(1, u2 * .8 + .12))
            fins.append(plate([(z + .05, y), (z + d[2] * .13 + .05, y + d[1] * .13), (z2 - .08, y2 + .02), (z2 + .05, y2)], .003, CORAL, .005, (0, 0, 0), np.array([[0, 0, 1], [0, 1, 0], [1, 0, 0]], F).T))
    gills = sides(join(*[curve([(.105 - .003 * i, .72 - .055 * i, -.06), (.122 - .003 * i, .69 - .055 * i, -.02), (.1 - .003 * i, .66 - .055 * i, .015)], [.004, .011, .004], LAMP, 4) for i in range(4)]))
    belly = join(*[egg((0, .3 + .07 * i, .075 - .032 * i + .005 * i * i), (.1 - .006 * i, .034, .05), PALE) for i in range(6)], k=.01)
    ears = sides(plate([(0, 0), (.09, .09), (.12, .2), (.05, .15), (.01, .17), (-.01, .06)], .003, CORAL, .007, (.06, .98, -.03), rot(y=25)))
    coil = [tentacle([(np.sin(a) * .1, .32, np.cos(a) * .1), (np.sin(a + .4) * .2, .25, np.cos(a + .4) * .2), (np.sin(a + 1) * .25, .2, np.cos(a + 1) * .25), (np.sin(a + 1.6) * .27, .24, np.cos(a + 1.6) * .27)], .05, HIDE, CUP, 6) for a in np.arange(6) / 6 * 6.283]
    return join(base(), join(body, belly, *coil, k=.02), teeth, eyes, lure, *fins, gills, ears)


def bishop(_=0):
    y = .86
    mantle = lathe([(.1, -.06), (.155, .06), (.165, .2), (.12, .38), (.05, .54), (.0, .62)], HIDE, .012, (0, y, -.01))
    mantle = warp(mantle, lambda p: np.stack([p[:, 0], p[:, 1], p[:, 2] + .16 * np.maximum(p[:, 1] - y - .15, 0) ** 1.5], 1), .85)
    notch = egg((.075, y + .4, .06), (.022, .15, .3), MAW, rot(z=-30))
    mantle = cut(mantle, notch, k=.02, m=MAW)
    wing = sides(plate([(0, -.02), (.1, .06), (.13, .2), (.06, .24), (.0, .22)], .004, CORAL, .009, (.075, y + .28, -.02), rot(y=-15)))
    head = join(egg((0, y - .02, .02), (.15, .15, .15), HIDE), sides(egg((.1, y + .02, .06), (.075, .07, .075), HIDE)), k=.04)
    eyes = join(sides(join(eye((.105, y + .02, .1), .06, WHITE, IRIS, (.45, .15, 1)), lids((.105, y + .02, .1), .06, PALE, .62, rot(y=24, x=-6)))), eye((0, y + .13, .148), .036, WHITE, IRIS, (0, .25, 1)), sides(eye((.055, y + .235, .15), .023, WHITE, IRIS, (.3, .3, 1))))
    lamps = join(*[sides(ball((.035 + .02 * i, y + .33 - .03 * i, .125 - .005 * i), .011, LAMP)) for i in range(4)])
    beard = []
    for i, a in enumerate(np.linspace(-1.35, 1.35, 8)):
        s = np.sign(a)
        n = .5 + .3 * (i % 2)
        beard.append(tentacle([(np.sin(a) * .1, y - .1, .02 + np.cos(a) * .1), (np.sin(a) * .17, y - .23, .03 + np.cos(a) * .15), (np.sin(a) * .15, y - .4, .03 + np.cos(a) * .15), (np.sin(a) * .23, y - .55 + .05 * (i % 2), .02 + np.cos(a) * .21), (np.sin(a + .3 * s) * .23, y - .6 + .1 * (i % 2), .02 + np.cos(a) * .25)], .038, HIDE, CUP, 6))
    robe_ = rags(SHELL, .265, .115, .16, .74, 9, .024, .06)
    staff = join(curve([(.2, .2, .2), (.215, .6, .2), (.2, .84, .2)], [.014, .014, .016], CORAL, 6), curve([(.2, .84, .2), (.14, .95, .22), (.2, 1.03, .22), (.26, .96, .21), (.22, .92, .21)], [.018, .018, .016, .013, .005], CORAL, 7), ball((.2, .955, .22), .026, LAMP))
    arm = curve([(.12, .66, .02), (.22, .55, .1), (.21, .58, .2)], [.05, .042, .03], HIDE, 6)
    return join(base(), robe_, join(mantle, head, k=.04), wing, eyes, lamps, *beard, arm, staff)


def rook(_=0):
    wall = lathe([(.27, .17), (.25, .24), (.205, .36), (.195, .62), (.22, .74), (.275, .84), (.27, .9), (.21, .9), (.17, .8), (0, .7)], SHELL, .012)
    one = lambda p: .016 * cloud(p, 8, 5, 3)
    wall = swell(wall, one)
    throat = lathe([(.18, .72), (.19, .87), (.17, .87), (.0, .74)], MAW, .01)
    glow = egg((0, .74, 0), (.13, .05, .13), LAMP)
    teeth = join(around(curve([(0, .88, .2), (0, .95, .165), (0, .985, .1)], [.022, .015, .001], TOOTH, 4), 13), around(curve([(0, .83, .17), (0, .87, .13), (0, .885, .075)], [.018, .012, .001], TOOTH, 4), 11, .2))
    crown_ = around(join(curve([(0, .84, .25), (.0, .96, .28), (.01, 1.06, .27)], [.055, .045, .03], CORAL, 5), curve([(0, .94, .28), (.045, 1.0, .29), (.055, 1.07, .28)], [.022, .02, .014], CORAL, 4), curve([(0, .92, .28), (-.04, .97, .3), (-.055, 1.03, .29)], [.02, .018, .012], CORAL, 4), k=.012), 7)
    crown_ = swell(crown_, lambda p: .006 * noise(p, 40, 6))
    window = stalks([((0, .5, .18), (0, .1, 1))], .078)
    more = stalks([((.15, .63, .12), (.8, .1, .6)), ((-.16, .37, .13), (-.8, 0, .7)), ((-.13, .66, .14), (-.6, .2, .8)), ((.17, .35, .11), (.9, .1, .5)), ((0, .48, -.19), (0, .1, -1))], .04)
    arms = []
    for i, a in enumerate((.4, 2.5, 4.4)):
        pts = []
        for u in np.linspace(0, 1, 9):
            q = a + u * 5.2
            rad = (.27 - .05 * np.sin(np.pi * u)) + (.03 * u ** 3)
            pts.append((np.sin(q) * rad, .2 + .72 * u, np.cos(q) * rad))
        arms.append(tentacle(pts, .055, HIDE, CUP, 6))
    arms = cut(join(*arms, k=.01), egg((0, .5, .26), (.12, .09, .1), HIDE), k=.03)
    shells = around(join(lathe([(.035, 0), (.02, .03), (.008, .03), (0, .01)], PALE, .004, (0, 0, 0))), 1)
    barn = [move(shells, (np.sin(a) * r, y, np.cos(a) * r), rot(x=80, y=np.degrees(a))) for a, y, r in ((.9, .3, .235), (1.3, .34, .23), (2.8, .5, .2), (3.7, .33, .23), (5.2, .55, .2), (5.6, .28, .24))]
    return join(base(), wall, throat, glow, teeth, crown_, arms, window, more, *barn)


def queen(_=0):
    y = 1.05
    r = .105
    face_ = join(egg((0, y + .02, .0), (r, r * 1.25, r * 1.05), PALE), egg((0, y - .08, .03), (r * .62, r * .8, r * .75), PALE), k=.05)
    face_ = cut(face_, sides(egg((.045, y + .01, .1), (.034, .028, .04), MAW, rot(z=16))), egg((0, y - .1, .11), (.045, .02, .05), MAW), k=.012, m=MAW)
    eyes = join(sides(eye((.043, y + .01, .072), .027, WHITE, IRIS, (.1, .1, 1), False)), eye((0, y + .085, .098), .024, WHITE, IRIS, (0, .2, 1)))
    teeth = fangs(6, .038, y - .088, .072, -.028, .006, TOOTH, 1.7, 1)
    # A jellyfish bell for a crown, with a frill of lamps.
    bell = cut(egg((0, y + .17, -.02), (.2, .16, .2), HIDE), egg((0, y + .1, -.01), (.175, .13, .175), HIDE), box((0, y + .0, 0), (.4, .1, .4), 0, HIDE), k=.015)
    bell = swell(bell, lambda p: .009 * np.cos(np.arctan2(p[:, 0], p[:, 2] + .02) * 14) * ramp(p[:, 1], y + .32, y + .15))
    points = around(join(curve([(0, y + .17, .19), (0, y + .25, .225), (0, y + .38, .21)], [.026, .018, .002], CORAL, 5), ball((0, y + .15, .2), .02, LAMP)), 9)
    points = move(points, (0, 0, -.02))
    crest = curve([(0, y + .3, -.02), (0, y + .4, -.02), (0, y + .5, .0)], [.05, .025, .003], CORAL, 6)
    hair = []
    for i, a in enumerate(np.linspace(-1.95, 1.95, 10)):
        z = -.02
        w = 1 + .25 * (i % 2)
        hair.append(tentacle([(np.sin(a) * .12, y + .12, z - np.cos(a) * .12), (np.sin(a) * .18 * w, y - .06, z - np.cos(a) * .15), (np.sin(a) * .16, y - .24, z - np.cos(a) * .15), (np.sin(a) * .25 * w, y - .42, z - np.cos(a) * .22), (np.sin(a + .25) * .29 * w, y - .5 + .06 * (i % 3), z - np.cos(a + .25) * .26)], .034, HIDE, CUP, 6, i % 2 == 0))
    waist = lathe([(.26, .17), (.22, .3), (.12, .5), (.082, .62), (.115, .74), (.12, .8), (.06, .92)], HIDE, .012)
    skirt = [tentacle([(np.sin(a) * .07, .62, np.cos(a) * .07), (np.sin(a + .15) * .15, .48, np.cos(a + .15) * .15), (np.sin(a + .35) * .2, .33, np.cos(a + .35) * .2), (np.sin(a + .5) * .29, .21, np.cos(a + .5) * .29), (np.sin(a + .95) * .33, .24, np.cos(a + .95) * .33)], .05, HIDE, CUP, 6) for a in np.arange(8) / 8 * 6.283]
    chest = join(egg((0, .77, .02), (.115, .095, .1), PALE), *[sides(curve([(0, .7 + .035 * i, .115), (.07, .715 + .035 * i, .1), (.115, .74 + .035 * i, .03)], [.006, .009, .005], HIDE, 4)) for i in range(4)], k=.008)
    arms = sides(join(curve([(.12, .82, 0), (.215, .71, .05), (.14, .58, .16), (.04, .62, .22)], [.042, .035, .03, .02], PALE, 7), plate([(0, 0), (.1, .05), (.13, -.06), (.06, -.15), (.01, -.1)], .003, CORAL, .006, (.19, .74, .03), rot(y=20))))
    pearl = join(ball((0, .66, .235), .048, LAMP), *[curve([(np.sin(a) * .055, .61, .235 + np.cos(a) * .05), (np.sin(a) * .062, .67, .235 + np.cos(a) * .058), (np.sin(a) * .03, .71, .235 + np.cos(a) * .03)], [.011, .009, .003], PALE, 4) for a in (-1.7, -.6, .6, 1.7)])
    return join(base(), join(waist, *skirt, k=.02), chest, arms, pearl, bone((0, .84, 0), (0, .98, 0), .05, .045, PALE), face_, eyes, teeth, bell, points, crest, *hair)


def king(_=0):
    y = 1.12
    dome = join(egg((0, y + .1, -.05), (.185, .2, .2), HIDE), egg((0, y - .02, .05), (.15, .14, .14), HIDE), sides(egg((.1, y + .02, .08), (.07, .065, .07), HIDE)), k=.06)
    dome = swell(dome, lambda p: .012 * np.abs(noise(p, 14, 4)) * ramp(p[:, 1], y, y + .15))
    ridge = curve([(0, y + .29, -.08), (0, y + .2, .1), (0, y + .06, .185)], [.03, .034, .022], PALE, 6)
    eyes = join(sides(join(eye((.092, y + .03, .125), .056, WHITE, IRIS, (.3, .12, 1)), lids((.092, y + .03, .125), .056, PALE, .5, rot(y=16, z=-14)))), *[sides(join(eye((x, q, z), s, WHITE, IRIS, (x * 4, .3, 1)))) for x, q, z, s in ((.055, y + .125, .135, .027), (.12, y + .13, .085, .025), (.155, y + .06, .055, .022))], join(eye((0, y + .18, .148), .034, WHITE, IRIS, (0, .4, 1)), lids((0, y + .18, .148), .034, PALE, .7, rot(x=-20))))
    beard = []
    for i, a in enumerate(np.linspace(-1.45, 1.45, 10)):
        s = np.sign(a)
        e = i % 2
        beard.append(tentacle([(np.sin(a) * .11, y - .06, .05 + np.cos(a) * .1), (np.sin(a) * .19, y - .2, .07 + np.cos(a) * .15), (np.sin(a) * .17, y - .38, .08 + np.cos(a) * .15), (np.sin(a) * (.22 + .06 * e), y - .54 + .08 * e, .07 + np.cos(a) * .18), (np.sin(a + .35 * s) * (.25 + .08 * e), y - .58 + .16 * e, .08 + np.cos(a) * .21)], .044, HIDE, CUP, 6))
    crown_ = join(swell(ring((0, y + .2, -.05), .18, .024, CORAL, rot(x=-10), 1.2), lambda p: .008 * noise(p, 35, 3)), around(join(curve([(0, .0, .175), (0, .1, .2), (.01, .24, .19)], [.03, .024, .004], CORAL, 5), curve([(0, .07, .195), (.05, .12, .205), (.06, .19, .2)], [.017, .014, .003], CORAL, 4), curve([(0, .06, .195), (-.045, .1, .21), (-.055, .155, .205)], [.016, .013, .003], CORAL, 4), ball((0, .0, .205), .02, LAMP), k=.01), 8))
    # around() turns about the y axis, so the spikes are built there and then lifted onto the head.
    band = ring((0, 0, 0), .178, .028, CORAL, None, 1.2)
    spikes_ = around(join(curve([(0, .0, .175), (0, .1, .2), (.01, .24, .19)], [.03, .024, .004], CORAL, 5), curve([(0, .07, .195), (.05, .12, .205), (.06, .19, .2)], [.017, .014, .003], CORAL, 4), curve([(0, .06, .195), (-.045, .1, .21), (-.055, .155, .205)], [.016, .013, .003], CORAL, 4), ball((0, .0, .205), .02, LAMP), k=.01), 8)
    crown_ = move(join(band, spikes_, k=.01), (0, y + .2, -.05), rot(x=-8))
    crown_ = swell(crown_, lambda p: .005 * noise(p, 42, 3))
    cross = join(curve([(0, y + .28, -.05), (0, y + .42, -.05), (0, y + .58, -.03)], [.03, .02, .004], TOOTH, 5), sides(curve([(0, y + .43, -.05), (.06, y + .45, -.05), (.1, y + .51, -.04)], [.018, .014, .003], TOOTH, 5)), ball((0, y + .43, -.02), .026, LAMP))
    trunk = lathe([(.27, .17), (.24, .3), (.18, .52), (.2, .76), (.18, .9), (.09, 1.0)], HIDE, .012)
    scales = lambda p: -.007 * np.abs(np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9 + np.floor(p[:, 1] / .06) * 1.57)) * ramp(np.hypot(p[:, 0], p[:, 2]), .1, .16)
    trunk = swell(trunk, scales)
    mouth = join(egg((0, .5, .17), (.062, .105, .06), MAW), k=0)
    trunk = cut(trunk, mouth, k=.03, m=MAW)
    bite = join(*[sides(curve([(.068, .5 + q, .19), (.045, .5 + q, .215), (.008, .5 + q * .9, .21)], [.013, .01, .001], TOOTH, 3)) for q in (-.075, -.04, 0, .04, .075)])
    belly = egg((0, .5, .125), (.04, .08, .03), LAMP)
    wings = sides(join(*[curve([(.13, .9, -.12), (.27 + .05 * i, 1.02 - .12 * i, -.2), (.36 + .02 * i - .05 * i * i, .82 - .2 * i, -.17)], [.026, .018, .003], HIDE, 5) for i in range(3)], plate([(.0, 0), (.16, .14), (.27, -.05), (.24, -.12), (.27, -.27), (.17, -.28), (.15, -.45), (.05, -.3)], .003, CORAL, .006, (.11, .87, -.165), rot(y=14)), k=.01))
    coils = [tentacle([(np.sin(a) * .15, .46, np.cos(a) * .15), (np.sin(a + .2) * .23, .34, np.cos(a + .2) * .23), (np.sin(a + .5) * .28, .22, np.cos(a + .5) * .28), (np.sin(a + .9) * .34, .2, np.cos(a + .9) * .34), (np.sin(a + 1.2) * .3, .29, np.cos(a + 1.2) * .3)], .058, HIDE, CUP, 6) for a in (.75, 1.7, 2.65, 3.6, 4.55, 5.5)]
    arms = sides(join(curve([(.18, .86, 0), (.29, .72, .06), (.26, .6, .2)], [.07, .055, .04], HIDE, 7), *[curve([(.255 + x, .6, .21), (.25 + x * 1.5, .59, .28), (.24 + x * 1.4, .54, .3)], [.018, .015, .003], HIDE, 4) for x in (-.03, 0, .03)], k=.015))
    pad = sides(join(*[around(ball((0, 0, .0), .001, PALE), 1)], swell(egg((.19, .89, 0), (.1, .07, .1), SHELL, rot(z=-25)), lambda p: .012 * noise(p, 26, 4)), curve([(.22, .93, 0), (.3, 1.0, -.01), (.34, 1.1, -.0)], [.03, .02, .002], CORAL, 4)))
    trident = join(bone((.26, .2, .27), (.26, .93, .27), .014, .014, CORAL), *[curve([(.26, .86, .27), (.26 + x, .92, .27), (.26 + x * 1.1, 1.08 + (.05 if x == 0 else 0), .27)], [.013, .014, .002], TOOTH, 4) for x in (-.05, 0, .05)], ball((.26, .87, .275), .022, LAMP))
    return join(base(), join(trunk, *coils, k=.025), belly, bite, wings, arms, pad, trident, dome, ridge, eyes, *beard, crown_, cross)


class Skin:
    def detail(self, p, m):
        hide = ramp(m[:, 6], .5, .9) * ramp(m[:, 6], 1.5, 1.1)
        shell = ramp(m[:, 6], 2.5, 2.9) * ramp(m[:, 6], 3.5, 3.1)
        one, two = cells(p, 34, 9)
        return hide * (-.0022 * ramp(two - one, .0, .35)) + shell * (.003 * ramp(one, .45, .1) + .002 * noise(p, 60, 4))

    def __call__(self, p, n, ao, bend, m):
        hide = ramp(m[:, 6], .5, .9) * ramp(m[:, 6], 1.5, 1.1) * (1 - ramp(m[:, 5], 0, .1))
        spots = ramp(noise(p, 17, 13) + .4 * noise(p, 40, 14), .25, .55)
        rgb = m[:, :3]
        rgb = rgb * (1 - hide * spots * .6)[:, None]
        up = ramp(n[:, 1], -.6, .7)
        rgb = rgb * (1 - hide[:, None] * (1 - up)[:, None] * np.array([-.9, -.35, -.2], F))
        rgb = rgb * (1 + (hide * ramp(bend, .15, .9) * .9)[:, None])
        rgb = rgb * (.3 + .7 * ramp(ao, .05, .7))[:, None]
        slime = hide * ramp(cloud(p, 5, 41), .12, .3)
        rgb = rgb * (1 - .35 * slime[:, None]) + slime[:, None] * np.array([.012, .05, .02], F)
        out = m.copy()
        glow = m[:, 5] > .5
        out[:, :3] = np.where(glow[:, None], m[:, :3], rgb)
        out[:, 3] = m[:, 3] - slime * .1 + .07 * cloud(p, 20, 23)
        return out


PIECES = {"pawn": (pawn, 1.06, 4200), "knight": (knight, 1.34, 7600), "bishop": (bishop, 1.52, 7600), "rook": (rook, 1.16, 8000), "queen": (queen, 1.6, 9000), "king": (king, 1.76, 9500)}


def army(name):
    return {k: (f(), tall, faces) for k, (f, tall, faces) in PIECES.items()}, Skin()

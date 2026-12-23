"""The Nightmare: the last court, burnt black, split open by the fire inside and grinning."""
from grim import *

ASH = mat("#2b1c1c", .62, 0, a=1)
MEAT = mat("#6d1214", .38, 0, a=2)
TOOTH = mat("#efdcb0", .28, 0, a=4)
HORN = mat("#1b1413", .3, .0, a=5)
HEAT = mat("#ff2a08", .4, 0, 1)
MAW = mat("#2b0405", .35, 0, a=4)
EYE = mat("#ffd21a", .2, 0, 1)
GOLD = mat("#b06a2a", .3, 1, a=6)


def base(r=.36, h=.2):
    s = foot(ASH, HORN, r, h, None, .02, 6)
    claws = around(curve([(0, .15, r * .75), (0, .17, r * .98), (0, .06, r * 1.13), (0, .0, r * 1.12)], [.03, .034, .022, .003], HORN, 5), 9)
    pool = ring((0, .185, 0), r * .66, .02, HEAT)
    return join(s, claws, pool, k=.012)


def horn(points, r, m=HORN, rings=9):
    n = len(points)
    s = curve(points, [r * (1 - (i / (n - 1)) ** 1.3) + .002 for i in range(n)], m, 9)
    pts = np.array(points, F)
    total = np.linalg.norm(np.diff(pts, axis=0), axis=1).sum()
    return swell(s, lambda p: .0035 * np.sin(length(p - pts[0]) / total * rings * 6.283))


def grin(w, h, y, z, r, up=.35, n=9):
    """A maw wider than the face: returns what to cut and the teeth that go back in."""
    path = [(-w, y + up * w, z - w * .55), (-w * .6, y + up * w * .25, z - w * .12), (0, y, z), (w * .6, y + up * w * .25, z - w * .12), (w, y + up * w, z - w * .55)]
    hole = curve(path, [h * .45, h * .95, h, h * .95, h * .45], MAW, 7)
    teeth = []
    for i in range(n):
        t = (i - (n - 1) / 2) / ((n - 1) / 2)
        x = t * w * .92
        yy = y + up * w * abs(t) ** 1.9
        zz = z - w * .55 * abs(t) ** 2.1 + .008
        k = h * (1.02 - .45 * abs(t)) * (1.2 if abs(t) in (.5, .25) else 1)
        teeth.append(curve([(x, yy + k * 1.05, zz - .004), (x, yy + k * .35, zz + r * .7), (x * .98, yy - k * .32, zz)], [r, r * .7, .001], TOOTH, 4))
        if i < n - 1:
            t2 = t + 1 / (n - 1)
            x = t2 * w * .88
            yy = y + up * w * abs(t2) ** 1.9
            zz = z - w * .55 * abs(t2) ** 2.1 + .004
            teeth.append(curve([(x, yy - k * 1.05, zz - .004), (x, yy - k * .4, zz + r * .6), (x, yy + k * .3, zz)], [r * .92, r * .65, .001], TOOTH, 4))
    return hole, join(*teeth)


def hot(c, r, look=None):
    return join(ball(c, r, EYE), k=0)


def pawn(_=0):
    # All head and all mouth.
    head = join(egg((0, .7, .0), (.175, .17, .165), ASH), egg((0, .62, .04), (.15, .1, .14), ASH), k=.05)
    hole, teeth = grin(.165, .062, .66, .155, .017, .42, 9)
    eyes = sides(egg((.066, .775, .132), (.036, .017, .03), EYE, rot(z=24)))
    brow = sides(curve([(.018, .775, .165), (.075, .82, .155), (.135, .85, .09)], [.022, .026, .016], ASH, 5))
    horns = sides(horn([(.085, .82, .02), (.16, .92, .02), (.17, 1.02, .07), (.13, 1.07, .12)], .042))
    head = join(cut(join(head, brow, k=.02), hole, k=.015, m=MAW), egg((0, .67, .05), (.1, .05, .06), HEAT), teeth, eyes, horns)
    body = join(lathe([(.21, .15), (.17, .26), (.11, .42), (.12, .55)], ASH, .012), *[sides(curve([(.0, .5 - .055 * i, -.1), (.11, .5 - .055 * i, 0), (.05, .47 - .055 * i, .125), (.01, .46 - .055 * i, .13)], [.012, .013, .013, .005], ASH, 5)) for i in range(4)], k=.02)
    core = egg((0, .4, .055), (.065, .1, .06), HEAT)
    arms = sides(join(curve([(.12, .52, 0), (.21, .44, .05), (.18, .33, .14)], [.045, .034, .026], ASH, 6), *[curve([(.18 + x, .33, .14), (.18 + 1.6 * x, .3, .2), (.17 + 1.3 * x, .24, .22)], [.014, .013, .001], HORN, 4) for x in (-.025, 0, .025)], k=.008))
    spikes_ = join(*[spike((0, .62 - .1 * i, -.13 + .01 * i), (0, .67 - .1 * i, -.23 - .01 * i), .028, HORN) for i in range(4)])
    return join(base(.3, .17), body, core, arms, spikes_, head)


def flame(points, r):
    n = len(points)
    return curve(points, [r * np.sin(np.pi * (.28 + .72 * i / (n - 1))) + .002 for i in range(n)], HEAT, 7)


def knight(_=0):
    neck = curve([(0, .14, .0), (0, .36, -.1), (0, .64, -.11), (0, .92, .0)], [.2, .145, .115, .1], ASH, 8, (.85, 1, 1))
    cords = sides(join(*[curve([(.09, .24, .1 - .1 * i), (.115, .46, .02 - .09 * i), (.095, .7, -.02 - .07 * i), (.07, .88, .03 - .04 * i)], [.02, .022, .018, .01], MEAT, 6) for i in range(3)]))
    head = join(curve([(0, .96, -.03), (0, .93, .12), (0, .82, .27), (0, .75, .38)], [.112, .1, .062, .054], ASH, 7, (.85, 1, 1)), sides(curve([(.075, .97, .05), (.09, .91, .14), (.05, .8, .28)], [.03, .034, .02], ASH, 6)), k=.03)
    jaw = curve([(0, .86, .0), (0, .7, .1), (0, .56, .2), (0, .52, .3)], [.075, .055, .044, .03], ASH, 7, (1.1, 1, 1))
    maw = curve([(0, .82, .08), (0, .7, .22), (0, .64, .38)], [.045, .062, .07], MAW, 6, (1.1, 1, 1))
    body = cut(join(neck, head, jaw, cords, k=.03), maw, k=.02, m=MAW)
    throat = curve([(0, .8, .05), (0, .7, .17), (0, .66, .22)], [.045, .04, .02], HEAT, 5)
    teeth = join(*[sides(curve([(.058 - .0035 * i, .81 - .022 * i, .15 + .038 * i), (.062 - .003 * i, .735 - .02 * i, .165 + .039 * i), (.054 - .003 * i, .685 - .017 * i, .15 + .039 * i)], [.016, .011, .001], TOOTH, 4)) for i in range(6)], *[sides(curve([(.054 - .003 * i, .645 - .026 * i, .13 + .033 * i), (.06 - .003 * i, .71 - .024 * i, .15 + .036 * i), (.054 - .003 * i, .755 - .024 * i, .145 + .037 * i)], [.014, .01, .001], TOOTH, 4)) for i in range(5)])
    eyes = sides(join(egg((.08, .945, .105), (.02, .024, .036), EYE, rot(x=28))))
    brow = sides(curve([(.05, 1.0, .19), (.092, .985, .11), (.085, 1.0, .0)], [.012, .026, .014], ASH, 5))
    horns = sides(horn([(.07, 1.02, .0), (.17, 1.13, -.06), (.27, 1.08, .03), (.27, .97, .13), (.21, .95, .2)], .05, HORN, 13))
    mid = horn([(0, .99, .14), (0, 1.1, .24), (0, 1.25, .27)], .034)
    nostril = sides(egg((.036, .79, .39), (.013, .018, .02), HEAT))
    mane = []
    rng = np.random.default_rng(4)
    for i in range(11):
        u = i / 10
        y, z = 1.06 - .8 * u, -.07 - .16 * np.sin(np.pi * min(1, u * .8 + .12))
        e = .05 * (-1) ** i
        t = .8 + .5 * rng.random()
        mane.append(flame([(e * .3, y, z + .06), (e, y + .05 * t, z - .05), (e * .6, y + .11 * t, z - .13 * t), (e * 1.4, y + .24 * t, z - .19 * t)], .046))
    legs = sides(join(curve([(.13, .34, .06), (.2, .44, .16), (.15, .35, .3), (.14, .27, .33)], [.06, .044, .034, .032], ASH, 6), cut(egg((.14, .25, .34), (.042, .035, .05), HORN), box((.14, .2, .34), (.1, .02, .1), 0, HORN)), k=.012))
    chest = egg((0, .38, .06), (.075, .12, .085), HEAT)
    ribs_ = sides(join(*[curve([(.12, .5 - .06 * i, -.05), (.12, .47 - .06 * i, .06), (.03, .44 - .06 * i, .145 - .008 * i)], [.018, .018, .005], ASH, 5) for i in range(4)]))
    return join(base(), body, throat, teeth, eyes, brow, horns, mid, nostril, join(*mane, k=.012), legs, chest, ribs_)


def bishop(_=0):
    y = .86
    # The mitre itself is the mouth: it splits from the brow to the tip.
    cap = join(egg((0, y + .02, .0), (.15, .17, .15), ASH), lathe([(.14, 0), (.17, .14), (.145, .3), (.075, .48), (.0, .62)], ASH, .014, (0, y + .03, -.0)), k=.04)
    slit = curve([(.0, y - .02, .16), (.015, y + .16, .19), (.0, y + .34, .16), (-.0, y + .55, .05), (0, y + .68, .0)], [.016, .052, .05, .034, .02], MAW, 8, (1, 1, 1.6))
    lips = sides(curve([(.012, y - .03, .15), (.065, y + .12, .16), (.066, y + .32, .125), (.03, y + .52, .06), (.02, y + .65, .0)], [.014, .02, .02, .016, .006], MEAT, 8))
    cap = join(cut(join(cap, lips, k=.012), slit, k=.012, m=MAW), egg((0, y + .24, .035), (.05, .25, .05), HEAT))
    teeth = join(*[sides(curve([(.052 - .0055 * abs(i - 2.6), y + .03 + .068 * i, .168 - .006 * max(0, i - 2) ** 2), (.03, y + .035 + .068 * i, .182 - .006 * max(0, i - 2) ** 2), (-.004, y + .02 + .068 * i, .172 - .006 * max(0, i - 2) ** 2)], [.014, .011, .001], TOOTH, 4)) for i in range(7)])
    eyes = join(*[sides(egg((x, q, z), (s, s * .55, s * .8), EYE, rot(z=26, y=30))) for x, q, z, s in ((.1, y + .06, .115, .03), (.135, y + .14, .1, .022), (.142, y + .215, .085, .016))])
    horns = sides(horn([(.12, y + .06, -.02), (.25, y + .1, -.05), (.3, y + .24, -.02), (.25, y + .36, .03)], .046))
    cowl = cut(lathe([(.1, -.02), (.21, .1), (.2, .11), (.08, .02)], MEAT, .01, (0, y - .22, -.02)), box((0, y - .1, .25), (.1, .2, .16), .03, MEAT), k=.02)
    robe_ = rags(MEAT, .285, .11, .16, .74, 9, .026, .1)
    under = lathe([(.2, .16), (.12, .6)], HEAT, 0)
    slash = join(*[curve([(-.1 + .02 * i, .56 - .11 * i, .1 + .03 * i), (0, .52 - .11 * i, .16 + .035 * i), (.09, .57 - .11 * i, .12 + .03 * i)], [.004, .02, .004], HEAT, 5) for i in range(3)])
    robe_ = cut(robe_, slash, k=.008, m=MAW)
    claws = sides(join(curve([(.12, .68, .02), (.23, .58, .09), (.11, .57, .2)], [.05, .04, .026], ASH, 6), *[curve([(.1 - .03 * i, .57, .21), (.08 - .032 * i, .61, .27), (.05 - .026 * i, .66, .265)], [.015, .013, .001], HORN, 4) for i in range(3)], k=.008))
    ember = ball((0, .64, .235), .042, HEAT)
    chains = join(*[ring((.12 * np.sin(a), .5 - .12 * np.cos(a), .19 + .03 * np.cos(a)), .019, .006, GOLD, rot(z=90 * (i % 2), y=30)) for i, a in enumerate(np.linspace(-1.6, 1.6, 13))])
    return join(base(), under, robe_, cowl, cap, teeth, eyes, horns, claws, ember, chains)


def rook(_=0):
    wall = swell(lathe([(.28, .17), (.27, .26), (.225, .4), (.215, .62), (.24, .74), (.285, .84), (.28, .92), (.2, .92), (.18, .8), (0, .74)], ASH, .012), lambda p: .014 * cloud(p, 9, 5, 3))
    cords = around(curve([(0, .18, .3), (.02, .4, .225), (-.015, .62, .215), (.0, .84, .28)], [.03, .026, .024, .02], MEAT, 7), 9, .2)
    hole, teeth = grin(.18, .095, .42, .25, .024, .42, 9)
    # The grin follows the round wall.
    eyes = join(sides(egg((.085, .64, .19), (.05, .024, .04), EYE, rot(z=24, y=18))), sides(egg((.145, .72, .165), (.026, .014, .03), EYE, rot(z=24, y=35))), sides(egg((.05, .745, .215), (.018, .011, .02), EYE, rot(z=24))))
    brow = sides(curve([(.012, .63, .235), (.09, .69, .22), (.18, .73, .13)], [.026, .032, .018], ASH, 6))
    body = join(cut(join(wall, cords, brow, k=.025), hole, k=.018, m=MAW), egg((0, .44, .1), (.12, .1, .09), HEAT), teeth, eyes)
    crown_ = around(curve([(0, .84, .26), (0, .96, .315), (0, 1.08, .295), (0, 1.17, .23)], [.052, .046, .03, .002], HORN, 7), 7)
    fire = join(egg((0, .85, 0), (.18, .07, .18), HEAT), *[flame([(np.cos(a) * .06, .84, np.sin(a) * .06), (np.cos(a + .5) * .1, .95, np.sin(a + .5) * .1), (np.cos(a + 1.2) * .05, 1.07, np.sin(a + 1.2) * .05), (np.cos(a + 1.5) * .08, 1.17 + .07 * (i % 2), np.sin(a + 1.5) * .08)], .06) for i, a in enumerate(np.arange(6) * 1.047)], k=.025)
    hooks = sides(horn([(.22, .5, .05), (.33, .53, .06), (.37, .64, .08), (.34, .73, .11)], .045))
    back = join(*[spike((0, .4 + .14 * i, -.2), (0, .46 + .14 * i, -.33), .035, HORN) for i in range(3)])
    band = join(ring((0, .885, 0), .295, .014, GOLD))
    return join(base(), body, crown_, fire, hooks, back, band)


def queen(_=0):
    y = 1.05
    r = .108
    head = join(egg((0, y + .03, -.01), (r, r * 1.25, r * 1.08), ASH), egg((0, y - .075, .035), (r * .6, r * .75, r * .72), ASH), k=.045)
    hole, teeth = grin(.085, .034, y - .07, .108, .0095, .5, 7)
    head = join(cut(head, hole, k=.01, m=MAW), egg((0, y - .06, .04), (.06, .03, .04), HEAT), teeth)
    eyes = join(*[sides(egg((x, q, z), (s, s * .62, s * .8), EYE, rot(z=22, y=20))) for x, q, z, s in ((.042, y + .02, .095, .024), (.078, y + .055, .07, .017), (.035, y + .07, .1, .015), (.06, y + .105, .075, .011))])
    # Spider legs fan out behind her as a crown.
    legs = []
    for i, a in enumerate((.32, .72, 1.12, 1.55)):
        h = .46 - .03 * i
        d = vec(np.sin(a), np.cos(a), 0)
        s = vec(np.cos(a), -np.sin(a), 0)
        q = vec(0, y + .02, -.09)
        legs.append(sides(join(curve([q + d * .04, q + d * h * .55 - s * .035 + vec(0, 0, -.08), q + d * h * .98 + s * .015 + vec(0, 0, .0), q + d * h * 1.12 + s * .05 + vec(0, 0, .1)], [.026, .022, .017, .001], HORN, 8), ball(q + d * h * .55 - s * .035 + vec(0, 0, -.08), .026, MEAT), ball(q + d * h * .98 + s * .015, .02, HEAT))))
    circlet = join(ring((0, y + .115, 0), .108, .014, GOLD, rot(x=-8)), around(spike((0, y + .12, .108), (0, y + .23 , .125), .017, GOLD), 9), ball((0, y + .125, .125), .02, HEAT))
    hair = join(*[curve([(np.sin(a) * .08, y + .1, -.05 - .05 * np.cos(a)), (np.sin(a) * .14, y - .1, -.05 - .08 * np.cos(a)), (np.sin(a * 1.1) * .13, y - .3, -.05 - .09 * np.cos(a)), (np.sin(a) * .19, y - .45, -.05 - .13 * np.cos(a))], [.045, .042, .032, .003], HORN, 6) for a in np.linspace(-1.7, 1.7, 7)], k=.015)
    waist = lathe([(.24, .17), (.2, .34), (.12, .5), (.078, .63), (.11, .75), (.12, .81), (.05, .93)], ASH, .012)
    chest = join(egg((0, .78, .02), (.12, .1, .1), ASH), *[sides(curve([(.0, .7 + .035 * i, .125), (.08, .72 + .035 * i, .1), (.12, .75 + .035 * i, .02)], [.006, .012, .006], MEAT, 5)) for i in range(4)], k=.01)
    crackk = egg((0, .69, .06), (.04, .1, .06), HEAT)
    skirt = []
    for i, a in enumerate(np.arange(8) / 8 * 6.283 + .39):
        d = vec(np.sin(a), 0, np.cos(a))
        skirt.append(join(curve([d * .07 + vec(0, .6, 0), d * .26 + vec(0, .56, 0), d * .33 + vec(0, .36, 0), d * .36 + vec(0, .1, 0)], [.034, .03, .023, .002], HORN, 8), ball(d * .26 + vec(0, .56, 0), .036, MEAT)))
    veil = rags(MEAT, .24, .08, .17, .6, 11, .024, .13)
    glow = lathe([(.17, .18), (.07, .55)], HEAT, 0)
    arms = sides(join(curve([(.12, .83, 0), (.215, .72, .05), (.15, .6, .16), (.05, .64, .22)], [.044, .036, .028, .02], ASH, 7), *[curve([(.06 - .02 * i, .64, .225), (.055 - .022 * i, .68, .27), (.03 - .016 * i, .73, .26)], [.011, .01, .001], HORN, 4) for i in range(3)], spike((.22, .72, .03), (.31, .77, -.05), .026, HORN), k=.006))
    heart = join(egg((0, .69, .235), (.036, .044, .034), HEAT))
    return join(base(), waist, veil, glow, *skirt, chest, crackk, arms, heart, bone((0, .85, 0), (0, .98, 0), .045, .04, ASH), hair, *legs, head, eyes, circlet)


def king(_=0):
    y = 1.1
    head = join(egg((0, y + .05, -.02), (.16, .17, .17), ASH), egg((0, y - .06, .06), (.13, .11, .13), ASH), k=.05)
    hole, teeth = grin(.155, .07, y - .07, .185, .0175, .45, 11)
    brow = sides(curve([(.012, y + .055, .18), (.08, y + .1, .175), (.15, y + .14, .09)], [.03, .034, .02], ASH, 6))
    chin = join(egg((0, y - .2, .11), (.1, .055, .075), ASH), *[spike((x, y - .21, .13), (x * 1.3, y - .32 + abs(x) * .5, .17), .024, HORN) for x in (-.07, 0, .07)], k=.012)
    head = join(cut(join(head, brow, chin, k=.03), hole, k=.016, m=MAW), egg((0, y - .07, .07), (.1, .06, .07), HEAT), teeth)
    eyes = join(sides(egg((.066, y + .045, .148), (.038, .018, .03), EYE, rot(z=26, y=14))), egg((0, y + .13, .152), (.015, .032, .02), EYE), sides(egg((.115, y + .075, .11), (.018, .01, .016), EYE, rot(z=30, y=35))))
    horns = join(sides(horn([(.1, y + .13, -.02), (.26, y + .2, -.08), (.4, y + .33, -.03), (.4, y + .5, .05), (.31, y + .6, .1)], .072, HORN, 14)), sides(horn([(.13, y + .02, .0), (.25, y - .02, .0), (.3, y - .13, .08), (.25, y - .19, .16)], .046, HORN, 10)))
    crown_ = move(join(ring((0, 0, 0), .15, .026, GOLD, None, 1.25), around(join(curve([(0, 0, .15), (0, .1, .175), (0, .24, .15)], [.028, .022, .001], GOLD, 5), ball((0, .0, .178), .015, HEAT)), 8)), (0, y + .17, -.02), rot(x=-7))
    fire = join(*[flame([(np.cos(a) * .05, y + .18, np.sin(a) * .05 - .02), (np.cos(a + .5) * .08, y + .28, np.sin(a + .5) * .08 - .02), (np.cos(a + 1.2) * .03, y + .39, np.sin(a + 1.2) * .03 - .02), (np.cos(a + 1.5) * .05, y + .47 + .06 * (i % 2), np.sin(a + 1.5) * .05 - .02)], .055) for i, a in enumerate(np.arange(5) * 1.257)], k=.02)
    cross = join(box((0, y + .56, -.02), (.017, .1, .013), .005, HORN), box((0, y + .52, -.02), (.055, .016, .013), .005, HORN), ball((0, y + .52, .0), .018, HEAT))
    torso = join(lathe([(.25, .17), (.2, .4), (.15, .56), (.2, .78), (.17, .92), (.08, 1.0)], ASH, .014), sides(egg((.09, .83, .09), (.105, .085, .08), ASH)), sides(egg((.045, .62, .125), (.04, .035, .035), ASH)), k=.03)
    cave = egg((0, .74, .17), (.06, .13, .08), MAW)
    torso = cut(torso, cave, k=.02, m=MAW)
    core = join(egg((0, .74, .07), (.075, .12, .07), HEAT), *[sides(curve([(.085, .83 - .055 * i, .165 - .01 * i), (.04, .815 - .055 * i, .2 - .01 * i), (.004, .8 - .055 * i, .195 - .01 * i)], [.014, .012, .002], TOOTH, 4)) for i in range(4)])
    loin = rags(MEAT, .29, .15, .16, .55, 10, .028, .14)
    under = lathe([(.21, .17), (.12, .5)], HEAT, 0)
    belt = join(ring((0, .545, 0), .17, .026, GOLD, None, 1.2), move(skull(.052, HORN, MAW, EYE, .15), (0, .545, .185)))
    arms = sides(join(curve([(.19, .88, 0), (.33, .74, .05), (.27, .6, .2)], [.085, .066, .048], ASH, 8), curve([(.21, .87, .06), (.33, .75, .1), (.28, .63, .22)], [.02, .024, .015], MEAT, 6), *[curve([(.27 + x, .59, .22), (.27 + x * 1.7, .57, .31), (.26 + x * 1.5, .49, .34)], [.023, .019, .001], HORN, 5) for x in (-.04, 0, .04)], k=.015))
    pads = sides(join(egg((.21, .93, -.0), (.11, .075, .11), HORN, rot(z=-25)), horn([(.2, .96, .02), (.27, 1.05, .02), (.28, 1.16, .05)], .036), horn([(.27, .92, .0), (.37, .98, -.0), (.42, 1.07, .03)], .036), horn([(.24, .95, -.06), (.31, 1.04, -.1), (.34, 1.14, -.1)], .03)))
    back = join(*[spike((0, .95 - .13 * i, -.15 - .01 * i), (0, 1.02 - .13 * i, -.31), .038, HORN) for i in range(5)])
    return join(base(), torso, core, under, loin, belt, arms, pads, back, head, eyes, horns, crown_, fire, cross)


class Skin:
    def cracks(self, p):
        q = p + .03 * np.stack([noise(p, 9, 1), noise(p, 9, 2), noise(p, 9, 3)], 1)
        one, two = cells(q, 8.5, 19)
        return (1 - ramp(two - one, .02, .075)) * ramp(cloud(p, 4.5, 55), -.12, .16)

    def detail(self, p, m):
        ash = ramp(m[:, 6], .5, .9) * ramp(m[:, 6], 1.5, 1.1)
        meat = ramp(m[:, 6], 1.5, 1.9) * ramp(m[:, 6], 2.5, 2.1)
        one, two = cells(p, 30, 9)
        return ash * (.004 * self.cracks(p) - .0022 * ramp(two - one, 0, .4)) + meat * .0024 * np.sin(p[:, 1] * 130 + 9 * noise(p, 9, 4)) * .6

    def __call__(self, p, n, ao, bend, m):
        ash = ramp(m[:, 6], .5, .9) * ramp(m[:, 6], 1.5, 1.1) * (1 - ramp(m[:, 5], 0, .1))
        bone_ = ramp(m[:, 6], 3.5, 3.9) * ramp(m[:, 6], 4.5, 4.1) * ramp(m[:, 0], .3, .6)
        crack = ash * self.cracks(p)
        rgb = m[:, :3] * (1 + (ash * ramp(bend, .15, .9) * 1.3)[:, None])
        rgb = rgb * (.3 + .7 * ramp(ao, .05, .7))[:, None]
        rgb = rgb * (1 - bone_ * ramp(ao, .7, .15) * .6)[:, None] * np.where(bone_[:, None] > .5, vec(1, .93, .85), 1)
        meat = ramp(m[:, 6], 1.5, 1.9) * ramp(m[:, 6], 2.5, 2.1)
        rgb = rgb * (1 + meat * (.5 * noise(p * vec(1, .4, 1), 60, 8)))[:, None]
        out = m.copy()
        lava = ramp(crack, .35, .75)
        out[:, :3] = np.where(lava[:, None] > .5, np.array([1, .06 + 0, .008], F) * (.35 + .65 * crack)[:, None], rgb)
        out[:, 1] = np.where(lava > .5, .05 + .22 * ramp(crack, .7, 1), out[:, 1])
        out[:, 5] = np.maximum(m[:, 5], np.where(lava > .5, .35 + .65 * crack, 0))
        out[:, 3] = m[:, 3] + .08 * cloud(p, 20, 23)
        heat = (m[:, 5] > .5) & (m[:, 1] < .3)
        flick = .5 + .5 * cloud(p[heat], 13, 33)
        out[heat, :3] = np.stack([np.ones_like(flick), .03 + .42 * flick ** 2.2, .004 + .05 * flick ** 4], 1)
        return out


PIECES = {"pawn": (pawn, 1.14, 5000), "knight": (knight, 1.42, 8500), "bishop": (bishop, 1.6, 8000), "rook": (rook, 1.32, 8500), "queen": (queen, 1.62, 9500), "king": (king, 1.8, 10000)}


def army(name):
    return {k: (f(), tall, faces) for k, (f, tall, faces) in PIECES.items()}, Skin()

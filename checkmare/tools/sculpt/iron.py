"""The Iron Vigil: empty suits of armour, rusted shut, with something burning inside."""
from grim import *
from court import horse

IRON = mat("#5b5f66", .42, 1, a=1)
DARK = mat("#24262b", .5, 1, a=1)
BRASS = mat("#a8793a", .36, 1, a=1)
CLOTH = mat("#5a0f12", .85, 0, a=2)
FIRE = mat("#ff5a12", .4, 0, 1)
VOID = mat("#070405", .9)


def rivets(y, r, n, size=.011, m=BRASS):
    return around(ball((0, y, r), size, m), n)


def base(r=.36, h=.2):
    return foot(DARK, IRON, r, h, spike((0, .095, r * .88), (0, .13, r * 1.12), .022, IRON))


def helm(r, y, z=.0, cross=True):
    """A pot helm: flat brow, a burning slit, breathing holes and a keel down the front."""
    body = cut(egg((0, .1 * r, 0), (1.05 * r, 1.25 * r, 1.12 * r), IRON), box((0, 1.75 * r, 0), (2 * r, .6 * r, 2 * r), .02, IRON), k=.05 * r)
    body = join(body, bone((0, -.4 * r, -.05 * r), (0, -1.0 * r, 0), .8 * r, .78 * r, IRON), k=.12 * r)
    keel = join(box((0, -.1 * r, 1.03 * r), (.09 * r, 1.05 * r, .11 * r), .01, BRASS), box((0, .32 * r, .98 * r), (.72 * r, .1 * r, .16 * r), .01, BRASS), k=.02)
    slit = sides(box((.44 * r, .12 * r, 1.0 * r), (.33 * r, .075 * r, .5 * r), .006, VOID, rot(z=9)))
    holes = join(*[sides(ball((x * r, q * r, .86 * r - x * .12 * r), .055 * r, VOID)) for x, q in ((.25, -.35), (.45, -.35), (.25, -.6), (.45, -.6), (.35, -.85))])
    out = cut(join(body, keel, k=.012), slit, holes, k=.008, m=VOID)
    glow = sides(box((.42 * r, .12 * r, .72 * r), (.35 * r, .1 * r, .05 * r), .01, FIRE, rot(z=9, y=18)))
    inner = egg((0, -.55 * r, .3 * r), (.6 * r, .5 * r, .5 * r), FIRE)
    band = join(ring((0, -.98 * r, 0), .86 * r, .08 * r, BRASS), rivets(-.72 * r, .84 * r, 14, .05 * r))
    return move(join(out, glow, inner, band), (0, y, z), rot(x=6))


def pauldron(x, y, r, spikes=3):
    out = [egg((x, y, 0), (r, r * .8, r * 1.05), IRON, rot(z=-28)), egg((x * 1.12, y - r * .42, 0), (r * .95, r * .6, r * .98), DARK, rot(z=-34)), ring((x * 1.03, y - r * .2, 0), r * .98, r * .1, BRASS, rot(z=-28))]
    for i in range(spikes):
        a = (i - (spikes - 1) / 2) * .75
        d = vec(np.sin(.75) * np.cos(a * .5), np.cos(.75), np.sin(a))
        q = vec(x, y, 0) + d * r * .7
        out.append(spike(q, q + d * r * 1.15, r * .27, IRON))
    return sides(join(*out))


def cuirass(y0, y1, r):
    mid = (y0 + y1) / 2
    body = join(egg((0, mid, .0), (r, (y1 - y0) * .62, r * .86), IRON), bone((0, mid + .05, r * .72), (0, y0 + .02, r * .7), .02, .03, IRON), k=.05)
    return join(body, *[ring((0, y0 - .03 * i, 0), r * (.86 + .1 * i), .02, DARK if i % 2 else IRON, tall=1.3) for i in range(3)], k=.008)


def pawn(_=0):
    return join(base(.3, .17), rags(CLOTH, .225, .12, .15, .44, 8, .014, .06), cuirass(.38, .58, .14), pauldron(.155, .53, .072, 1), helm(.128, .735, .01), spike((0, .84, 0), (0, .99, 0), .026, BRASS), ring((0, .855, 0), .034, .012, BRASS))


def chain(points, m, r=.017):
    pts = np.array(points, F)
    out = []
    for i, q in enumerate(pts):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
        yaw = np.degrees(np.arctan2(d[0], d[2]))
        pitch = -np.degrees(np.arctan2(d[1], np.hypot(d[0], d[2])))
        out.append(ring(q, r, r * .32, m, rot(x=pitch, y=yaw, z=90 * (i % 2))))
    return join(*out)


def knight(_=0):
    body, _e = horse(None, DARK, None, None, FIRE)
    eyes = sides(ball((.072, .9, .135), .03, FIRE))
    mask = join(curve([(0, 1.0, .1), (0, .9, .235), (0, .77, .345), (0, .71, .41)], [.075, .066, .056, .05], IRON, 7, (1.0, 1, 1)), k=.02)
    mask = cut(mask, sides(egg((.085, .9, .15), (.035, .038, .06), VOID, rot(x=30))), sides(box((.05, .74, .385), (.012, .035, .02), .004, VOID, rot(x=35))), k=.008, m=VOID)
    rim = sides(ring((.078, .9, .15), .04, .009, BRASS, rot(z=80, y=-18)))
    horn = join(curve([(0, .97, .19), (0, 1.12, .3), (0, 1.3, .36)], [.036, .022, .002], BRASS, 6), ring((0, .985, .2), .04, .012, IRON, rot(x=40)))
    neck = []
    for i in range(6):
        u = i / 5
        neck.append(ring((0, .36 + .55 * u, -.095 + .05 * u * u), .172 - .06 * u, .03, IRON if i % 2 else DARK, rot(x=8 + 14 * u), 1.7))
    crest = []
    for i in range(8):
        u = i / 7
        y, z = 1.04 - .68 * u, -.07 - .17 * np.sin(np.pi * min(1, u * .8 + .12))
        d = vec(0, .75 - .75 * u, -1 + .3 * u)
        d /= np.linalg.norm(d)
        crest.append(plate([(-.05, 0), (.05, 0), (.012, .17 + .05 * np.sin(np.pi * u)), (-.02, .11)], .008, IRON, .008, (0, y, z + .05), rot(x=-np.degrees(np.arctan2(-d[2], d[1]))) @ rot(y=90)))
        crest.append(ball((0, y, z + .03), .026, BRASS))
    reins = sides(chain([(.078 + .03 * np.sin(np.pi * t), .73 - .2 * np.sin(np.pi * t * .8) + .02 * t, .33 - .33 * t) for t in np.linspace(0, 1, 13)], BRASS, .016))
    skirt = rags(CLOTH, .27, .19, .16, .34, 10, .012, .05)
    chest = join(egg((0, .36, .06), (.15, .13, .14), IRON), spike((0, .37, .18), (0, .4, .34), .04, BRASS), k=.012)
    return join(base(), body, mask, rim, eyes, horn, *neck, *crest, reins, skirt, chest)


def bishop(_=0):
    y = .9
    r = .125
    # A tall split mitre of iron with the fire showing through the split.
    shell = cut(lathe([(.118, 0), (.158, .1), (.15, .22), (.09, .38), (.012, .5)], IRON, .01, (0, y + .02, 0)), lathe([(.09, -.1), (.13, .1), (.12, .22), (.06, .36), (0, .42)], IRON, 0, (0, y + .02, 0)))
    notch = box((.075, y + .37, 0), (.02, .19, .4), .004, VOID, rot(z=-30))
    shell = cut(shell, notch, k=.006)
    fire = egg((0, y + .2, 0), (.095, .2, .095), FIRE)
    ribs = around(curve([(0, y + .03, .13), (0, y + .13, .172), (0, y + .25, .16), (0, y + .41, .1), (0, y + .54, .012)], [.012, .014, .013, .011, .004], BRASS, 6), 6, np.pi / 6)
    ribs = cut(ribs, notch)
    mask = join(egg((0, y - .045, .02), (r * .95, r * 1.35, r * 1.05), DARK), egg((0, y - .06, .06), (r * .72, r * 1.3, r * .92), IRON), k=.012)
    grille = join(*[sides(box((x, y - .13, .15), (.008, .052 - x * .35, .06), .003, VOID)) for x in (.012, .037, .062)], sides(box((.052, y - .015, .15), (.036, .014, .08), .003, VOID, rot(z=-14))))
    mask = cut(mask, grille, k=.005, m=VOID)
    glow = egg((0, y - .07, .045), (r * .62, r * 1.05, r * .72), FIRE)
    band = join(ring((0, y + .045, 0), .14, .022, BRASS), rivets(y + .045, .162, 12, .012, IRON))
    collar = join(lathe([(.12, 0), (.2, .12), (.185, .125), (.1, .02)], DARK, .006, (0, .67, 0)), around(spike((0, .78, .19), (0, .86, .235), .016, IRON), 10))
    collar = cut(collar, box((0, .83, .25), (.09, .12, .16), .02, DARK))
    chainn = chain([(.13 * np.sin(a), .56 - .13 * np.cos(a * .9) + .05, .16 + .03 * np.cos(a)) for a in np.linspace(-1.5, 1.5, 13)], BRASS, .018)
    censer = join(ball((0, .42, .235), .045, IRON), around(ball((0, .42, .045), .014, FIRE), 6), ring((0, .42, .235), .046, .009, BRASS), spike((0, .39, .235), (0, .33, .235), .02, BRASS))
    tab = plate([(-.055, 0), (.055, 0), (.07, -.4), (.02, -.44), (-.02, -.38), (-.07, -.43)], .006, CLOTH, .008, (0, .66, .135), rot(x=-15))
    robe_ = join(lathe([(.265, .17), (.25, .22), (.17, .45), (.125, .7)], DARK, .01), *[ring((0, .24 + .09 * i, 0), .25 - .028 * i, .017, IRON, tall=1.6) for i in range(5)], k=.01)
    return join(base(), robe_, tab, chainn, censer, collar, pauldron(.15, .67, .066, 1), glow, mask, fire, shell, ribs, band)


def rook(_=0):
    wall = cut(lathe([(.28, .17), (.26, .24), (.215, .34), (.205, .66), (.225, .74), (.275, .8), (.285, .92), (.2, .92), (.2, .84), (0, .84)], IRON, .008), lathe([(.17, .24), (.17, .8)], IRON))
    gate = join(box((0, .4, .22), (.075, .13, .1), .02, VOID), ball((0, .53, .2), .076, VOID))
    slits = around(box((0, .6, .22), (.018, .07, .1), .006, VOID), 4, np.pi / 4)
    wall = cut(wall, gate, slits, k=.006)
    furnace = lathe([(.15, .24), (.15, .72), (.05, .84)], FIRE, 0)
    bars = join(*[bone((x, .27, .205), (x, .6, .205), .009, .009, DARK) for x in (-.05, 0, .05)], *[bone((-.075, q, .207), (.075, q, .207), .008, .008, DARK) for q in (.36, .45, .54)], *[spike((x, .3, .207), (x, .24, .212), .016, IRON) for x in (-.05, 0, .05)])
    arch = join(curve([(-.09, .26, .215), (-.092, .5, .205), (0, .635, .215), (.092, .5, .205), (.09, .26, .215)], [.02, .018, .02, .018, .02], BRASS, 8))
    plates = join(ring((0, .3, 0), .245, .018, DARK, tall=1.4), ring((0, .68, 0), .212, .02, DARK, tall=1.4), rivets(.68, .234, 16), rivets(.3, .264, 16))
    ribs = around(join(box((0, .5, .212), (.022, .22, .02), .006, DARK), spike((0, .5, .22), (0, .52, .33), .025, IRON), spike((0, .4, .23), (0, .41, .31), .02, IRON), spike((0, .61, .22), (0, .64, .31), .02, IRON)), 4, np.pi / 4)
    sidespike = sides(join(box((.212, .5, 0), (.02, .22, .022), .006, DARK), spike((.22, .5, 0), (.33, .52, 0), .025, IRON), spike((.22, .62, 0), (.31, .65, 0), .02, IRON), spike((.23, .39, 0), (.31, .4, 0), .02, IRON)))
    teeth = around(join(box((0, .965, .245), (.055, .065, .04), .01, IRON), spike((0, 1.02, .245), (0, 1.17, .262), .03, BRASS), ball((0, .95, .29), .014, BRASS)), 7)
    top = join(ring((0, .86, 0), .292, .015, BRASS), egg((0, .87, 0), (.17, .06, .17), FIRE), *[egg((.09 * np.cos(i * 2.4), .9, .09 * np.sin(i * 2.4)), (.05, .04, .045), VOID) for i in range(6)])
    hung = sides(chain([(.19 + .03 * np.sin(t * 3), .84 - t * .33, .235) for t in np.linspace(0, 1, 11)], BRASS, .018))
    return join(base(), furnace, wall, bars, arch, plates, ribs, sidespike, teeth, top, hung)


def queen(_=0):
    y = 1.1
    r = .112
    mask = join(egg((0, y + .02, 0), (r, r * 1.3, r * 1.08), IRON), egg((0, y - .08, .035), (r * .66, r * .9, r * .78), IRON), k=.05)
    eyes = sides(egg((.042, y + .012, .11), (.03, .012, .05), VOID, rot(z=14)))
    tears = sides(curve([(.045, y - .0, .11), (.052, y - .06, .105), (.042, y - .13, .1)], [.007, .005, .002], VOID, 5))
    mask = cut(mask, eyes, tears, k=.005, m=VOID)
    mask = join(mask, bone((0, y + .05, .118), (0, y - .035, .132), .008, .014, IRON), egg((0, y - .085, .108), (.024, .008, .012), BRASS), k=.012)
    glow = egg((0, y - .02, .0), (r * .82, r * 1.15, r * .9), FIRE)
    blades = []
    for i in range(9):
        a = (i - 4) * .36
        tall = .46 - .035 * abs(i - 4)
        blades.append(move(join(plate([(-.022, .04), (-.026, tall * .8), (0, tall), (.026, tall * .8), (.022, .04)], .003, IRON, .007), box((0, .05, 0), (.045, .012, .014), .006, BRASS), ball((0, .015, 0), .018, BRASS), box((0, tall * .45, .004), (.004, tall * .28, .008), .002, DARK)), (np.sin(a) * .07, y + .06 + np.cos(a) * .05, -.1), rot(x=-14) @ rot(z=-np.degrees(a))))
    circlet = join(ring((0, y + .1, 0), .118, .017, BRASS, rot(x=-8)), around(spike((0, y + .11, .118), (0, y + .2, .135), .018, BRASS), 9))
    veil = sides(curve([(.1, y + .08, -.03), (.135, y - .08, -.03), (.13, y - .24, -.02), (.18, y - .36, -.02)], [.035, .04, .04, .015], CLOTH, 7, (1, 1, 1)))
    waist = lathe([(.27, .17), (.25, .22), (.17, .44), (.088, .64), (.125, .76), (.13, .82), (.07, .92)], DARK, .01)
    lames = join(*[swell(ring((0, .24 + .085 * i, 0), .252 - .038 * i, .02, IRON, tall=1.9), lambda p: .008 * np.cos(np.arctan2(p[:, 0], p[:, 2]) * 10)) for i in range(5)])
    corset = join(egg((0, .76, .02), (.13, .1, .11), IRON), *[sides(bone((.02 + i * .02, .66, .09), (.045 + i * .035, .8, .115), .008, .01, BRASS)) for i in range(2)], k=.01)
    drape = sides(plate([(-.05, 0), (.05, 0), (.07, -.38), (.02, -.45), (-.02, -.38), (-.06, -.44)], .006, CLOTH, .008, (.13, .62, .07), rot(x=-24, y=55)))
    arms = sides(join(curve([(.14, .83, 0), (.225, .7, .05), (.15, .57, .15), (.03, .6, .205)], [.044, .04, .034, .026], IRON, 7), egg((.223, .7, .05), (.045, .045, .045), BRASS), spike((.24, .7, .03), (.32, .72, -.04), .022, IRON)))
    heart = join(egg((0, .625, .215), (.045, .055, .04), FIRE), *[curve([(np.sin(a) * .05, .57, .215 + np.cos(a) * .045), (np.sin(a) * .06, .63, .215 + np.cos(a) * .055), (0, .7, .215)], [.008, .009, .006], DARK, 4) for a in (-1.5, -.5, .5, 1.5)])
    collar = join(lathe([(.075, 0), (.16, .13), (.15, .135), (.06, .02)], IRON, .006, (0, .86, -.01)), around(spike((0, .985, .155), (0, 1.06, .18), .012, BRASS), 14))
    collar = cut(collar, box((0, 1.0, .25), (.11, .16, .2), .02, IRON))
    return join(base(), waist, lames, corset, drape, arms, heart, collar, pauldron(.14, .835, .052, 1), bone((0, .85, 0), (0, 1.02, 0), .05, .045, DARK), veil, glow, mask, *blades, circlet)


def king(_=0):
    y = 1.14
    head = helm(.15, y, .03)
    horns = sides(curve([(.12, y + .06, .0), (.24, y + .08, .0), (.31, y + .2, .03), (.27, y + .36, .06)], [.066, .058, .042, .003], DARK, 8))
    bands = sides(join(ring((.165, y + .067, .0), .052, .012, BRASS, rot(z=80)), ring((.255, y + .105, .008), .043, .01, BRASS, rot(z=45))))
    crown_ = join(ring((0, y + .13, .02), .148, .024, BRASS, tall=1.3), around(join(plate([(-.03, 0), (-.012, .1), (0, .2), (.012, .1), (.03, 0)], .006, BRASS, .009, (0, y + .13, .15), rot(x=9)), ball((0, y + .14, .172), .015, FIRE)), 8))
    crown_ = move(crown_, (0, 0, .0))
    cross = join(box((0, y + .35, .02), (.02, .14, .014), .006, IRON), box((0, y + .4, .02), (.07, .02, .014), .006, IRON), spike((0, y + .47, .02), (0, y + .56, .02), .022, IRON), ball((0, y + .4, .04), .02, FIRE))
    cape = rags(CLOTH, .3, .14, .17, .98, 11, .02, .1)
    cape = cut(cape, box((0, .55, .3), (.15, .55, .22), .05, CLOTH), k=.03)
    body = lathe([(.25, .17), (.19, .5), (.17, .8), (.1, .98)], DARK, .01)
    tassets = join(*[ring((0, .26 + .08 * i, .02), .235 - .016 * i, .022, IRON if i % 2 else DARK, tall=1.7) for i in range(4)])
    chest = cuirass(.58, .92, .19)
    hole = join(*[cut(egg((0, .78, .17), (.075, .085, .05), FIRE), box((0, .5, 0), (.001, .001, .001), 0, FIRE))], *[sides(bone((.0, .7 + .05 * i, .215), (.075, .72 + .05 * i, .19), .008, .01, IRON)) for i in range(4)])
    sword = join(plate([(-.028, .36), (.028, .36), (.03, .02), (0, -.06), (-.03, .02)], .003, IRON, .008, (0, .24, .3), rot(x=5)), box((0, .625, .268), (.11, .018, .02), .008, BRASS, rot(x=5)), sides(spike((.1, .625, .268), (.15, .665, .27), .02, BRASS)), bone((0, .63, .268), (0, .74, .258), .016, .016, CLOTH), ball((0, .765, .255), .03, FIRE), box((0, .42, .283), (.005, .15, .012), .002, FIRE, rot(x=5)))
    arms = sides(join(curve([(.2, .85, .0), (.27, .71, .07), (.15, .66, .21), (.02, .69, .265)], [.066, .056, .05, .038], DARK, 7), egg((.265, .71, .07), (.06, .06, .06), IRON), spike((.29, .7, .04), (.4, .7, -.05), .03, IRON), ring((.13, .665, .218), .05, .012, BRASS, rot(z=80, y=20))))
    return join(base(), cape, body, tassets, chest, hole, arms, sword, pauldron(.2, .9, .105, 3), head, horns, bands, crown_, cross)


class Skin:
    def detail(self, p, m):
        metal = ramp(m[:, 6], .5, .9) * ramp(m[:, 6], 1.5, 1.1)
        one, two = cells(p, 26, 9)
        pits = ramp(cloud(p, 18, 5), .1, .35)
        cloth = ramp(m[:, 6], 1.5, 1.9)
        return metal * (.0022 * one - .0011 + pits * .0022 * noise(p, 120, 7)) + cloth * .0007 * (np.sin(p[:, 0] * 420) + np.sin(p[:, 1] * 420))

    def __call__(self, p, n, ao, bend, m):
        metal = ramp(m[:, 6], .5, .9) * ramp(m[:, 6], 1.5, 1.1)
        rust = metal * ramp(cloud(p, 6, 13) + (1 - ao) * .55 - bend * .25, .12, .42)
        speck = .5 + .5 * noise(p, 45, 17)
        rgb = m[:, :3] * (1 + (metal * ramp(bend, .2, .8) * .9)[:, None])
        brown = np.array([.24, .075, .022], F) * (.45 + .9 * speck)[:, None]
        rgb = rgb * (1 - rust[:, None]) + brown * rust[:, None]
        rgb = rgb * (.35 + .65 * ramp(ao, .1, .7))[:, None]
        out = m.copy()
        out[:, :3] = rgb
        out[:, 4] = m[:, 4] * (1 - rust * .92)
        out[:, 3] = m[:, 3] + rust * .42 + metal * .1 * cloud(p, 22, 23)
        glow = m[:, 5] > .3
        out[glow, :3] = m[glow, :3] * (.55 + .75 * (.5 + .5 * cloud(p[glow], 14, 33)))[:, None]
        return out


PIECES = {"pawn": (pawn, 1.08, 3000), "knight": (knight, 1.42, 6000), "bishop": (bishop, 1.55, 5600), "rook": (rook, 1.28, 6000), "queen": (queen, 1.7, 6400), "king": (king, 1.8, 6800)}


def army(name):
    return {k: (f(), tall, faces) for k, (f, tall, faces) in PIECES.items()}, Skin()

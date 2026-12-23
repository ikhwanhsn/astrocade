"""The Dawn Court (the player, ivory and gold) and the Obsidian Court (the first enemy, black glass and rose gold)."""
import numpy as np
from clay import *

LOOKS = {
    "dawn": dict(stone=mat("#efe6d3", .34, a=1), trim=mat("#e2a93c", .24, 1), deep=mat("#1d4f9e", .16, .25, a=2), gem=mat("#1e8dff", .1, 0, .4), hair=mat("#e2a93c", .3, 1), eye=mat("#4db4ff", .2, 0, .5)),
    "obsidian": dict(stone=mat("#15131b", .13, .1, a=1), trim=mat("#d98d68", .22, 1), deep=mat("#4a0d1c", .16, .3, a=2), gem=mat("#ff1838", .1, 0, .5), hair=mat("#d98d68", .28, 1), eye=mat("#ff2038", .2, 0, .8)),
}


def plinth(L, r=.36, h=.2):
    """The round foot every piece shares, so the army reads as one set."""
    s, t = L["stone"], L["trim"]
    body = lathe([(r, 0), (r, .045), (r * .97, .06), (r * .9, .075), (r * .92, .1), (r * .84, .135), (r * .7, .155), (r * .62, h)], s, .008)
    beads = around(ball((0, .072, r * .925), .013, t), 28)
    return join(body, ring((0, .05, 0), r * .985, .011, t), beads, ring((0, h * .93, 0), r * .66, .014, t))


def robe(L, r0, r1, y0, y1, folds=11, deep=.012, m=None, seam=True):
    m = L["stone"] if m is None else m
    mid = y0 + (y1 - y0) * .45
    s = lathe([(r0, y0), (r0 * .93, y0 + .03), (r0 * .74 + r1 * .1, mid), (r1, y1)], m, .01)

    def fold(p):
        a = np.arctan2(p[:, 0], p[:, 2])
        k = ramp(p[:, 1], y1, y0)
        return deep * k * (np.cos(a * folds) + .35 * np.cos(a * folds * 2 + 1.3)) * ramp(np.hypot(p[:, 0], p[:, 2]), .02, .08)
    out = swell(s, fold)
    if seam:
        out = join(out, swell(ring((0, y0 + .02, 0), r0 * .97, .013, L["trim"]), fold))
    return out


def shoulders(L, y, w, r, m=None):
    m = L["trim"] if m is None else m
    pad = join(egg((w, y, 0), (r, r * .72, r * .95), m, rot(z=-24)), ring((w * 1.02, y - r * .3, 0), r * .88, r * .13, L["stone"], rot(z=-24)), k=.01)
    return sides(join(pad, ball((w * 1.04, y + r * .25, r * .55), r * .22, L["gem"])))


def face(L, r, m=None, eye=True):
    """A calm carved mask around the origin: brow, nose, cheeks, lips, chin. r is the half width."""
    m = L["stone"] if m is None else m
    skull = join(egg((0, .25 * r, -.12 * r), (1.0 * r, 1.12 * r, 1.08 * r), m), egg((0, -.55 * r, .16 * r), (.7 * r, .8 * r, .78 * r), m), k=.35 * r)
    sockets = sides(egg((.4 * r, .12 * r, .98 * r), (.27 * r, .17 * r, .3 * r), m, rot(z=8)))
    brow = sides(bone((.1 * r, .3 * r, .96 * r), (.72 * r, .4 * r, .66 * r), .1 * r, .07 * r, m))
    nose = join(bone((0, .28 * r, .95 * r), (0, -.2 * r, 1.14 * r), .07 * r, .115 * r, m), sides(ball((.1 * r, -.22 * r, 1.02 * r), .09 * r, m)), k=.08 * r)
    cheeks = sides(egg((.46 * r, -.18 * r, .72 * r), (.24 * r, .2 * r, .22 * r), m))
    lips = join(egg((0, -.5 * r, .92 * r), (.27 * r, .07 * r, .1 * r), m), egg((0, -.62 * r, .9 * r), (.2 * r, .075 * r, .1 * r), m), k=.012 * r)
    chin = egg((0, -.98 * r, .74 * r), (.22 * r, .18 * r, .2 * r), m)
    out = cut(join(skull, brow, cheeks, chin, k=.14 * r), sockets, k=.12 * r)
    out = join(out, nose, lips, k=.06 * r)
    if eye:
        out = join(out, sides(egg((.38 * r, .1 * r, .8 * r), (.2 * r, .085 * r, .1 * r), L["eye"], rot(z=8))), k=.01 * r)
    return out


def neck(L, y0, y1, r, m=None):
    return bone((0, y0, 0), (0, y1, .01), r * 1.15, r, L["stone"] if m is None else m)


def pawn(L):
    s, t = L["stone"], L["trim"]
    r = .135
    y = .74
    head = move(face(L, r), (0, y, .015))
    dome = cut(egg((0, y + .055, -.005), (r * 1.22, r * 1.28, r * 1.3), t), box((0, y - .1, .15), (.095, .165, .16), .03, t), k=.015)
    crest = plate([(-.17, .0), (-.13, .1), (-.03, .15), (.09, .12), (.15, .03), (.12, .0), (0, .07), (-.1, .03)], .02, L["deep"], .012, (0, y + .15, 0), rot(y=-90))
    guard = sides(plate([(-.03, .08), (.05, .06), (.045, -.09), (-.005, -.15), (-.035, -.04)], .008, t, .008, (r * 1.02, y - .06, .06), rot(y=62)))
    collar = join(ring((0, y - .19, 0), .115, .03, t), ring((0, y - .235, 0), .15, .022, s))
    chest = join(plate([(0, -.09), (.07, .0), (.055, .07), (-.055, .07), (-.07, 0)], .012, t, .01, (0, .42, .165), rot(x=-14)), egg((0, .425, .185), (.024, .036, .02), L["gem"]))
    return join(plinth(L, .3, .17), robe(L, .225, .115, .16, .56, 9), join(head, neck(L, .5, .66, .075), k=.02), dome, crest, guard, collar, chest, shoulders(L, .51, .14, .068))


def rook(L):
    s, t = L["stone"], L["trim"]
    body = lathe([(.27, .17), (.255, .22), (.215, .32), (.2, .62), (.215, .7), (.275, .76), (.285, .8), (.285, .86), (.2, .86), (.2, .82), (.0, .82)], s, .008)

    def bricks(p):
        a = np.arctan2(p[:, 0], p[:, 2]) / (2 * np.pi) * 14
        row = np.floor(p[:, 1] / .075)
        u = np.abs((a + .5 * (row % 2)) % 1 - .5)
        v = np.abs((p[:, 1] / .075) % 1 - .5)
        gap = np.maximum(ramp(u, .455, .49), ramp(v, .41, .47))
        return .008 * gap * ramp(p[:, 1], .24, .27) * ramp(p[:, 1], .72, .69) * ramp(np.hypot(p[:, 0], p[:, 2]), .12, .18)
    body = swell(body, bricks)
    teeth = around(box((0, .9, .245), (.052, .07, .043), .012, s), 8)
    caps = around(box((0, .968, .245), (.06, .013, .05), .01, t), 8)
    slit = around(join(box((0, .48, .21), (.022, .1, .05), .01, s), ball((0, .59, .21), .022, s)), 4)
    light = around(box((0, .5, .18), (.02, .1, .012), .004, L["gem"]), 4)
    frame = around(cut(join(box((0, .48, .205), (.043, .115, .016), .01, t), ball((0, .6, .205), .043, t)), join(box((0, .48, .21), (.022, .1, .05), .01, s), ball((0, .59, .21), .022, s))), 4)
    turret = around(join(lathe([(.045, .22), (.05, .3), (.045, .68), (.06, .72), (.06, .76), (.0, .9)], s, .006, (0, 0, .235)), ring((0, .73, .235), .058, .009, t), ball((0, .91, .235), .018, L["gem"])), 4, np.pi / 4)
    gate = join(ring((0, .24, 0), .262, .014, t), ring((0, .69, 0), .218, .012, t), ring((0, .845, 0), .288, .013, t))
    keep = join(lathe([(.13, .8), (.125, .92), (.15, .94), (.15, .97), (.0, 1.12)], L["deep"], .008), ring((0, .955, 0), .152, .012, t), bone((0, 1.1, 0), (0, 1.2, 0), .013, .006, t), ball((0, 1.2, 0), .024, L["gem"]))
    return join(plinth(L), cut(body, slit), light, frame, turret, gate, teeth, caps, keep)


def horse(L, m, trim, mane, eye):
    """Head and neck facing +z."""
    neck_ = curve([(0, .16, -.02), (0, .4, -.1), (0, .68, -.09), (0, .9, .03)], [.2, .165, .13, .1], m, 8, (.78, 1, 1))
    head = curve([(0, .92, .0), (0, .87, .16), (0, .74, .3), (0, .68, .36)], [.112, .1, .072, .066], m, 7, (.82, 1, 1))
    jaw = sides(egg((.05, .8, .07), (.045, .1, .1), m, rot(x=20)))
    under = bone((0, .74, .13), (0, .655, .315), .055, .04, m)
    ridge = bone((0, .985, .1), (0, .81, .325), .032, .026, m)
    out = join(neck_, head, jaw, under, ridge, k=.045)
    nostril = sides(egg((.045, .7, .405), (.014, .022, .022), m, rot(z=-25)))
    mouth = box((0, .668, .37), (.09, .006, .06), .004, m, rot(x=33))
    socket = sides(egg((.085, .9, .125), (.03, .03, .045), m))
    out = cut(out, nostril, mouth, socket, k=.014)
    lid = sides(bone((.07, .945, .09), (.078, .925, .175), .018, .012, m))
    out = join(out, lid, k=.02)
    ear = sides(cut(bone((.06, .98, -.01), (.085, 1.13, .0), .034, .008, m), bone((.062, 1.0, .03), (.086, 1.11, .025), .017, .004, m), k=.008))
    eyes = sides(ball((.066, .9, .13), .026, eye))
    return join(out, ear, k=.014), eyes


def mane_locks(m, n=9, size=1.0, spread=.0):
    out = []
    for i in range(n):
        u = i / (n - 1)
        y = 1.05 - .72 * u
        z = -.06 - .2 * np.sin(np.pi * min(1, u * .8 + .12))
        q = [(0, y, z + .06), (.035 * (-1) ** i + spread, y + .035 * size, z - .035 * size), (.05 * (-1) ** i, y - .05 * size, z - .1 * size), (.02 * (-1) ** i, y - .13 * size, z - .095 * size)]
        out.append(curve(q, [.05, .042, .03, .006], m, 5))
    return join(*out, k=.012)


def knight(L):
    s, t = L["stone"], L["trim"]
    body, eyes = horse(L, s, t, L["hair"], L["eye"])
    lock = curve([(0, 1.05, .0), (.01, 1.07, .08), (0, .98, .16), (.012, .93, .18)], [.03, .032, .022, .005], L["hair"], 6)
    strap = join(ring((0, .755, .27), .083, .011, t, rot(x=52)), ring((0, .93, .06), .118, .011, t, rot(x=14), 1.0), sides(ball((.077, .775, .26), .018, t)), sides(bone((.08, .77, .25), (.098, .9, .08), .009, .009, t)))
    plume = join(ball((0, 1.05, .055), .026, L["gem"]), sides(curve([(0, 1.05, .05), (.02, 1.15, .02), (.05, 1.2, -.06)], [.016, .018, .003], t, 6)), curve([(0, 1.05, .05), (0, 1.2, .01), (0, 1.27, -.08)], [.018, .022, .003], t, 6))
    chest = join(plate([(0, -.12), (.1, -.02), (.09, .08), (0, .11), (-.09, .08), (-.1, -.02)], .012, t, .012, (0, .36, .155), rot(x=-22)), egg((0, .37, .175), (.032, .045, .022), L["gem"]))
    skirt = robe(L, .27, .2, .17, .33, 12, .008, L["deep"])
    return join(plinth(L), body, eyes, mane_locks(L["hair"]), lock, strap, plume, chest, skirt, ring((0, .335, -.02), .2, .017, t))


def bishop(L):
    s, t = L["stone"], L["trim"]
    r = .118
    y = .92
    head = move(face(L, r), (0, y, .03))
    hood = cut(egg((0, y + .0, -.02), (.175, .215, .185), s), egg((0, y - .03, .15), (.115, .175, .15), s), k=.02)
    mitre = plate([(-.135, 0), (-.165, .13), (-.1, .27), (0, .38), (.1, .27), (.165, .13), (.135, 0)], .035, s, .03, (0, y + .1, .055), rot(x=-7))
    mitre = join(mitre, plate([(-.135, 0), (-.165, .13), (-.1, .27), (0, .36), (.1, .27), (.165, .13), (.135, 0)], .02, L["deep"], .03, (0, y + .1, -.075), rot(x=9)), k=.02)
    notch = box((.09, y + .36, .06), (.016, .12, .2), .006, s, rot(z=-38))
    mitre = cut(mitre, notch)
    band = join(box((0, y + .135, .075), (.15, .024, .05), .014, t, rot(x=-7)), box((0, y + .29, .088), (.019, .14, .026), .008, t, rot(x=-7)), egg((0, y + .27, .125), (.03, .045, .02), L["gem"]), sides(ball((.09, y + .14, .125), .014, L["gem"])))
    stole = sides(plate([(.03, .0), (.075, .0), (.12, -.4), (.05, -.4)], .01, L["deep"], .008, (0, .67, .125), rot(x=-15)))
    fringe = sides(plate([(.045, -.36), (.122, -.36), (.128, -.42), (.042, -.42)], .012, t, .009, (0, .67, .13), rot(x=-15)))
    collar = join(ring((0, .755, .0), .135, .03, t, rot(x=6)), shoulders(L, .66, .15, .07, s))
    hands = join(bone((0, .52, .17), (0, .6, .2), .04, .026, s), ring((0, .5, .165), .043, .012, t, rot(x=20)), ball((0, .655, .21), .03, L["gem"]), k=.008)
    return join(plinth(L), robe(L, .27, .12, .18, .72, 12, .013), head, hood, mitre, band, stole, fringe, collar, hands)


def crown(L, r, y, points, tall, flare=1.25, band=.03):
    t = L["trim"]
    base = cut(lathe([(r, 0), (r * 1.03, band * 2), (r * .8, band * 2), (r * .8, 0)], t, .006, (0, y, 0)), lathe([(r * .86, -.1), (r * .86, .3)], t, 0, (0, y + .02, 0)))
    w = np.pi * r / points
    spike = plate([(-w * .8, 0), (-w * .75, tall * .35), (-w * .25, tall * .5), (0, tall), (w * .25, tall * .5), (w * .75, tall * .35), (w * .8, 0)], .006, t, .007, (0, y + band, r * .97), rot(x=np.degrees(np.arctan((flare - 1) * r / tall))))
    tip = ball((0, y + band + tall * 1.0, r * (flare - .02)), .02, L["gem"])
    gems = ball((0, y + band, r * 1.05), .016, L["gem"])
    return join(base, around(join(spike, tip, gems), points), ring((0, y, 0), r * 1.02, .01, t), ring((0, y + band * 2, 0), r * 1.03, .009, t))


def queen(L):
    s, t = L["stone"], L["trim"]
    r = .118
    y = 1.12
    head = move(face(L, r), (0, y, .02))
    hair = join(egg((0, y + .05, -.05), (.145, .16, .135), L["deep"]), sides(curve([(.09, y + .12, .03), (.15, y, -.01), (.13, y - .16, .01), (.17, y - .3, .05), (.12, y - .4, .09)], [.045, .055, .045, .035, .008], L["deep"], 8)), curve([(0, y + .1, -.12), (0, y - .1, -.18), (0, y - .35, -.17), (0, y - .55, -.2)], [.1, .12, .1, .03], L["deep"], 8), k=.03)
    fan = around(join(plate([(-.045, 0), (-.05, .2), (0, .31), (.05, .2), (.045, 0)], .006, t, .008, (0, y - .19, -.15), rot(x=16)), ball((0, y + .115, -.235), .017, L["gem"])), 11)
    fan = meet(fan, box((0, y, -.5), (1, 1, .42), 0, t))
    waist = lathe([(.27, .18), (.25, .22), (.16, .45), (.095, .63), (.12, .74), (.14, .8), (.1, .88), (.06, .93)], s, .01)

    def fold(p):
        a = np.arctan2(p[:, 0], p[:, 2])
        return .014 * ramp(p[:, 1], .62, .25) * np.cos(a * 13)
    dress = swell(waist, fold)
    belt = join(ring((0, .635, 0), .112, .016, t), egg((0, .635, .115), (.03, .036, .02), L["gem"]), ring((0, .2, 0), .275, .015, t))
    drape = around(plate([(-.05, .0), (.05, .0), (.04, -.3), (0, -.36), (-.04, -.3)], .008, L["deep"], .008, (0, .61, .1), rot(x=-24)), 5)
    arms = sides(join(curve([(.13, .82, 0), (.2, .7, .05), (.13, .57, .15), (.03, .6, .2)], [.045, .036, .03, .024], s, 7), egg((.135, .835, 0), (.062, .045, .062), t)))
    orb = join(ball((0, .64, .215), .04, L["gem"]), ring((0, .64, .215), .043, .007, t))
    return join(plinth(L), dress, belt, drape, arms, orb, neck(L, .85, 1.02, .05), hair, head, fan, crown(L, .118, y + .14, 9, .12, 1.45, .02), ring((0, .9, 0), .09, .016, t))


def king(L):
    s, t = L["stone"], L["trim"]
    r = .14
    y = 1.15
    head = move(face(L, r), (0, y, .03))
    beard = join(*[curve([(x, y - .08 - abs(x) * .2, .12), (x * 1.15, y - .2, .175 - abs(x) * .3), (x * .8, y - .33 + abs(x) * .7, .16)], [.036, .04, .006], L["hair"], 6) for x in (-.105, -.06, -.02, .02, .06, .105)], sides(bone((.015, y - .058, .17), (.075, y - .085, .14), .02, .008, L["hair"])), k=.012)
    hair = join(egg((0, y + .03, -.045), (.17, .18, .15), L["hair"]), curve([(0, y, -.13), (0, y - .2, -.16)], [.12, .09], L["hair"], 4), k=.03)
    cape = swell(lathe([(.285, .18), (.27, .24), (.22, .55), (.2, .82), (.15, .93), (.08, .98)], L["deep"], .012), lambda p: .013 * ramp(p[:, 1], .9, .3) * np.cos(np.arctan2(p[:, 0], p[:, 2]) * 12))
    cape = cut(cape, box((0, .5, .3), (.12, .5, .2), .05, s), k=.03)
    tunic = lathe([(.24, .18), (.19, .5), (.165, .8), (.1, .95)], s, .01)
    edge = sides(curve([(.125, .2, .22), (.13, .5, .165), (.125, .78, .125), (.07, .93, .1)], [.017, .017, .018, .015], t, 6))
    belt = join(ring((0, .54, 0), .19, .02, t), plate([(-.04, -.045), (.04, -.045), (.05, .02), (0, .055), (-.05, .02)], .014, t, .01, (0, .54, .2)), ball((0, .54, .225), .02, L["gem"]))
    sword = join(plate([(-.021, .32), (.021, .32), (.021, -.02), (0, -.07), (-.021, -.02)], .003, t, .007, (0, .26, .275), rot(x=5)), box((0, .6, .247), (.085, .014, .016), .008, t, rot(x=5)), bone((0, .6, .247), (0, .7, .24), .015, .015, L["deep"]), ball((0, .725, .238), .027, L["gem"]))
    arms = sides(join(curve([(.185, .82, .0), (.235, .7, .07), (.13, .64, .2), (.02, .665, .245)], [.06, .05, .042, .033], s, 7), k=.01))
    top = y + .15
    arches = around(curve([(0, top + .06, .14), (0, top + .2, .13), (0, top + .235, .0)], [.013, .013, .011], t, 6), 4)
    cross = join(ball((0, top + .25, 0), .032, L["gem"]), box((0, top + .335, 0), (.017, .06, .012), .007, t), box((0, top + .345, 0), (.05, .017, .012), .007, t))
    return join(plinth(L), cape, tunic, edge, belt, arms, sword, shoulders(L, .87, .18, .09), hair, head, beard, crown(L, .15, top - .02, 8, .115, 1.22, .03), arches, cross, egg((0, top + .05, 0), (.12, .14, .12), L["deep"]))


class Skin:
    def __init__(self, name):
        self.name = name
        self.dark = name == "obsidian"

    def detail(self, p, m):
        # A guilloche on enamel, faint chisel marks on stone.
        q = p * 1
        enamel = ramp(m[:, 6], 1.5, 1.9)
        weave = np.sin((q[:, 0] + q[:, 1]) * 210) * np.sin((q[:, 1] - q[:, 0]) * 210)
        return enamel * .0011 * weave + (1 - enamel) * .0006 * noise(p, 90, 3) * (1 - m[:, 4])

    def __call__(self, p, n, ao, bend, m):
        stone = ramp(m[:, 6], .5, .9) * ramp(m[:, 6], 1.5, 1.1) * (1 - m[:, 4])
        w = p + .05 * np.stack([cloud(p, 5, 11), cloud(p, 5, 21), cloud(p, 5, 31)], 1)
        vein = np.abs(cloud(w, 3.2, 41))
        thin = (1 - ramp(vein, 0, .035)) * ramp(cloud(p, 3, 51), -.25, .25)
        rgb = m[:, :3]
        if self.dark:
            rgb = rgb + (stone * thin * .5)[:, None] * np.array([.55, .22, .14], F)
            rgb = rgb + (stone * ramp(bend, .1, .7) * .05)[:, None]
        else:
            rgb = rgb * (1 - (stone * thin * .42)[:, None] * np.array([.35, .5, .75], F))
            rgb = rgb * (1 - (stone * (1 - ao) * .75)[:, None] * np.array([.35, .6, .9], F))
        metal = m[:, 4]
        soot = metal * ramp(ao, .5, .12) * .6
        rgb = rgb * (1 - soot[:, None])
        rgb = rgb * (1 + (metal * ramp(bend, .15, .8) * .5)[:, None])
        out = m.copy()
        out[:, :3] = rgb
        out[:, 3] = m[:, 3] + soot * .4 + .05 * cloud(p, 14, 61) + stone * .06 * cloud(p, 30, 71)
        return out


PIECES = {"pawn": (pawn, 1.08, 2600), "knight": (knight, 1.36, 5200), "bishop": (bishop, 1.42, 4800), "rook": (rook, 1.3, 5200), "queen": (queen, 1.5, 5600), "king": (king, 1.72, 6000)}


def army(name):
    L = LOOKS[name]
    return {k: (f(L), tall, faces) for k, (f, tall, faces) in PIECES.items()}, Skin(name)

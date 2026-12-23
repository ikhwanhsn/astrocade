"""python board.py <army>... : carves each realm's board as a height map, bakes it and adds the pictures to out/<army>.glb.
x runs across the four files, z along the eight ranks; the picture covers the board and its frame."""
import io, json, os, struct, sys
import numpy as np
from PIL import Image
from scipy import ndimage
from clay import F, cells, cloud, noise, ramp

W, D = 4.9, 8.9
OUT = os.environ.get("OUT", "out")


def srgb(c):
    c = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return np.array([((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c], F)


class Slab:
    def __init__(s, px):
        s.px = px
        nx, nz = round(W * px), round(D * px)
        x = (np.arange(nx) + .5) / px - W / 2
        z = (np.arange(nz) + .5) / px - D / 2
        s.x, s.z = [a.astype(F) for a in np.meshgrid(x, z)]
        s.shape = s.x.shape
        s.p = np.stack([s.x.ravel(), np.zeros(s.x.size, F), s.z.ravel()], 1)
        s.i, s.j = np.floor(s.x + 2), np.floor(s.z + 4)
        s.u, s.v = s.x + 2 - s.i - .5, s.z + 4 - s.j - .5
        s.edge = .5 - np.maximum(np.abs(s.u), np.abs(s.v))
        s.tile = (np.abs(s.x) < 2) & (np.abs(s.z) < 4)
        s.light = (s.i + s.j) % 2 == 0  # a1 is dark: file 0, nearest rank
        s.rim = np.maximum(np.abs(s.x) - 2, np.abs(s.z) - 4)  # 0 to 0.45 across the frame
        s.along = np.where(np.abs(s.x) - 2 > np.abs(s.z) - 4, s.z, s.x)
        s.r = np.hypot(s.u, s.v)
        s.a = np.arctan2(s.u, s.v)

    def cloud(s, k, seed, n=4):
        return cloud(s.p, k, seed, n).reshape(s.shape)

    def noise(s, k, seed):
        return noise(s.p, k, seed).reshape(s.shape)

    def cells(s, k, seed, p=None):
        a, b = cells(s.p if p is None else p, k, seed)
        return a.reshape(s.shape), b.reshape(s.shape)


def mix(a, b, t):
    return a * (1 - t[..., None]) + b * t[..., None]


def start(s, colour):
    return np.broadcast_to(srgb(colour), (*s.shape, 3)).copy(), np.zeros(s.shape, F), np.full(s.shape, .5, F), np.zeros(s.shape, F), np.zeros(s.shape, F)


def obsidian(s):
    rgb, h, rough, metal, glow = start(s, "#0c0c12")
    w = s.cloud(1.6, 3)
    vein = np.abs(s.cloud(2.2, 9) + .35 * w)
    pale = mix(srgb("#a8937c"), srgb("#6f5d50"), ramp(s.cloud(1.5, 14), -.2, .35))
    pale = mix(pale, srgb("#e6d7c0"), (1 - ramp(vein, 0, .03)) * .65)
    rings = np.sin((s.cloud(1.3, 21, 3) * 5 + w * 3) * 14)
    deep = mix(srgb("#07251f"), srgb("#125a49"), ramp(rings, -.4, 1) * .8)
    deep = mix(deep, srgb("#04110f"), ramp(s.cloud(3, 25), .0, .4))
    t = np.where(s.light[..., None], pale, deep)
    rgb = np.where(s.tile[..., None], t, rgb)
    rough = np.where(s.tile, .17 + .1 * s.cloud(7, 5), .16)
    gold = np.zeros(s.shape, F)
    inlay = s.tile * (1 - ramp(np.abs(s.edge - .012), .006, .012))
    star = s.tile * (np.abs(np.abs(s.u) - .5) + np.abs(np.abs(s.v) - .5) < .085)
    line = s.tile * s.light * (1 - ramp(np.abs(s.edge - .085), .0035, .0075)) * .9
    lozenge = s.tile * ~s.light * (1 - ramp(np.abs(np.abs(s.u) + np.abs(s.v) - .3), .004, .009))
    gold = np.maximum.reduce([inlay, star, line, lozenge])
    f = ~s.tile
    wave = np.sin(s.along * 2 * np.pi * 2)
    scroll = np.minimum(np.abs(s.rim - .225 - .085 * wave), np.abs(s.rim - .225 + .085 * wave))
    beads = np.hypot((s.along * 2 + .25) % .5 - .25, (s.rim - .225) * 2) < .06
    gold = np.maximum(gold, f * np.maximum.reduce([1 - ramp(scroll, .008, .016), 1 - ramp(np.abs(s.rim - .035), .012, .02), 1 - ramp(np.abs(s.rim - .405), .014, .022), beads * 1.0]))
    rgb = mix(rgb, srgb("#dca047"), gold)
    metal = gold
    rough = rough * (1 - gold) + .27 * gold
    h = .016 * ndimage.gaussian_filter(gold, 2) - .02 * (s.tile * (1 - ramp(s.edge, 0, .012))) + .06 * ramp(s.rim, .0, .05) * f
    return rgb, h, rough, metal, glow


def rust_on(s, rgb, rough, metal, k, seed):
    m = ramp(s.cloud(3, seed) + .25 * s.noise(20, seed + 1), .05, .4) * k
    brown = mix(srgb("#5a2410"), srgb("#a04a1c"), .5 + .5 * s.noise(28, seed + 2))
    return mix(rgb, brown, m), rough * (1 - m) + .85 * m, metal * (1 - m * .95)


def iron(s):
    rgb, h, rough, metal, glow = start(s, "#3a3c42")
    metal += 1
    brushed = noise(s.p * np.array([4, 1, 160], F), 1, 5).reshape(s.shape)
    pale = mix(srgb("#666a72"), srgb("#878b92"), .5 + .5 * brushed)
    rgb = np.where((s.tile & s.light)[..., None], pale, rgb)
    rough = np.where(s.tile & s.light, .42, .5) + .05 * brushed
    plate = ramp(s.edge, .02, .045)
    h = s.tile * .03 * plate
    bolt = np.hypot(np.abs(s.u) - .4, np.abs(s.v) - .4)
    h += s.tile * s.light * .022 * np.sqrt(np.clip(1 - (bolt / .035) ** 2, 0, 1))
    cross = s.tile & s.light & (np.minimum(np.abs(s.u - s.v), np.abs(s.u + s.v)) < .02) & (s.r < .28)
    h -= .008 * ndimage.gaussian_filter(cross.astype(F), 1.5)
    # Dark squares are gratings over the furnace.
    bars = np.abs(((s.u + s.v) * 7) % 1 - .5) * 2
    inside = s.tile & ~s.light & (s.edge > .1)
    slot = inside * (1 - ramp(bars, .3, .45))
    h -= .05 * slot
    rgb = np.where((s.tile & ~s.light)[..., None], srgb("#24262b"), rgb)
    f = ~s.tile
    block = np.abs((s.along * 1.0) % 1 - .5)
    h += f * (.07 * ramp(s.rim, 0, .04) * ramp(.45 - s.rim, 0, .03) - .03 * (1 - ramp(np.abs(block - .5), .01, .025)))
    b2 = np.hypot((s.along * 4 % 1 - .5) / 4, s.rim - .1)
    b3 = np.hypot((s.along * 4 % 1 - .5) / 4, s.rim - .36)
    h += f * .025 * (np.sqrt(np.clip(1 - (b2 / .035) ** 2, 0, 1)) + np.sqrt(np.clip(1 - (b3 / .035) ** 2, 0, 1)))
    groove = f * (1 - ramp(np.abs(s.rim - .23), .02, .035))
    h -= .02 * groove
    h += .004 * s.cloud(9, 31) + .0015 * s.noise(60, 33)
    rgb, rough, metal = rust_on(s, rgb, rough, metal, .8 - .35 * (s.tile & s.light), 41)
    fire = slot * (.45 + .55 * ramp(s.cloud(2.2, 51), -.35, .3))
    hot = mix(srgb("#7a1002"), srgb("#ff7a14"), ramp(s.cloud(3, 53), -.3, .4))
    rgb = mix(rgb, hot, slot)
    metal *= 1 - slot
    glow = fire * .5 + groove * 0
    rgb[slot > .5] *= .8
    return rgb, h, rough, metal, glow


def bone(s):
    rgb, h, rough, metal, glow = start(s, "#2a2620")
    q = s.p * np.array([1, 1, 2.1], F)
    one, two = s.cells(6.5, 5, q)
    gap = ramp(two - one, .03, .2)
    dome = np.sqrt(np.clip(1 - one * .8, 0, 1))
    tint = .5 + .5 * s.noise(5, 9)
    pale = mix(srgb("#51452f"), srgb("#80704c"), tint * gap)
    light = s.tile & s.light
    h = light * (.035 * gap * dome)
    rgb = np.where(light[..., None], mix(srgb("#1d150d"), pale, gap), rgb)
    slate = mix(srgb("#25231f"), srgb("#38382f"), ramp(s.cloud(3, 15), -.3, .3))
    dark = s.tile & ~s.light
    rgb = np.where(dark[..., None], slate, rgb)
    # A sigil is cut into every dark square, and something green lies under it.
    ring = np.minimum(np.abs(s.r - .34), np.abs(s.r - .27))
    k = (s.i * 3 + s.j * 5) % 3 + 3
    star = np.abs(s.r * np.cos((s.a + s.j) % (2 * np.pi / k) - np.pi / k) - .27 * np.cos(np.pi / k))
    tick = np.where((s.r > .27) & (s.r < .34), np.abs((s.a * 12 / 6.2832) % 1 - .5) * .2, 9)
    cut = dark * (1 - ramp(np.minimum(np.minimum(ring, np.where(s.r < .275, star, 9)), tick), .006, .013))
    crack1, crack2 = s.cells(1.7, 25)
    crack = (1 - ramp(crack2 - crack1 + .04 * s.noise(18, 6), .0, .022)) * ramp(s.cloud(1.4, 71), -.05, .2)
    h -= .03 * cut + .03 * crack + .02 * s.tile * (1 - ramp(s.edge, .0, .03))
    h += .006 * s.cloud(8, 35)
    f = ~s.tile
    # The frame is a row of skulls, half buried.
    c = (s.along * 2.5) % 1 - .5
    cu, cv = c / 2.5, s.rim - .23
    skull = np.sqrt(np.clip(1 - (cu / .175) ** 2 - ((cv + .02) / .17) ** 2, 0, 1))
    eyes = np.hypot(np.abs(cu) - .062, cv - .03) < .04
    nose = np.hypot(cu * 1.5, cv - .1) < .022
    mouth = (np.abs(cv - .15) < .012) & (np.abs(cu) < .07)
    holes = ndimage.gaussian_filter((eyes | nose | mouth).astype(F), 1.5) * f
    h += f * (.11 * skull - .02) - .07 * holes
    rgb = np.where(f[..., None], mix(srgb("#241c12"), mix(srgb("#8d7850"), srgb("#d6c494"), .5 + .5 * s.noise(6, 19)), ramp(skull, .12, .35)), rgb)
    rgb = mix(rgb, srgb("#080604"), holes)
    moss = s.tile * ramp(s.cloud(2.2, 91), .12, .4) * .55
    rgb = mix(rgb, srgb("#1d2b14"), moss)
    rough = .62 + .12 * s.cloud(9, 77) + .1 * moss
    lit = np.clip(cut * (.4 + .6 * ramp(s.cloud(1.1, 95), -.2, .25)) + crack * s.tile * .5, 0, 1)
    rgb = mix(rgb, srgb("#17c83c"), ramp(lit, .2, .5))
    glow = np.where(lit > .3, lit * .7, 0)
    return rgb, h, rough, metal, glow


def deep(s):
    rgb, h, rough, metal, glow = start(s, "#10292c")
    light = s.tile & s.light
    dark = s.tile & ~s.light
    stone = mix(srgb("#5f7f78"), srgb("#8fa99a"), ramp(s.cloud(3.5, 5), -.3, .35))
    one, two = s.cells(9, 7)
    barn = ramp(s.cloud(1.8, 11), .02, .22)
    cup = ramp(one, .45, .3) * (1 - ramp(one, .16, .08)) * barn
    rgb = np.where(light[..., None], mix(stone, srgb("#c8c4a4"), cup * .8), rgb)
    h = light * (.02 * cup + .008 * s.cloud(7, 15))
    # Dark squares are laid with scales.
    row = np.floor(s.v * 9)
    su = (s.u * 9 + .5 * (row % 2)) % 1 - .5
    sv = s.v * 9 - row
    scale = np.sqrt(np.clip(1 - (su / .55) ** 2 - ((sv - .1) / 1.0) ** 2, 0, 1))
    rgb = np.where(dark[..., None], mix(srgb("#04181d"), srgb("#0f5560"), scale ** 1.4), rgb)
    h += dark * .02 * scale
    h -= .035 * s.tile * (1 - ramp(s.edge, .0, .035))
    f = ~s.tile
    # Two tentacles twist round each other for a frame.
    ph = s.along * 2 * np.pi * .75
    best = np.zeros(s.shape, F)
    shade = np.zeros((*s.shape, 3), F)
    for k in (0, np.pi):
        c = .225 + .1 * np.sin(ph + k)
        top = .5 + .5 * np.cos(ph + k)
        e = (s.rim - c) / .115
        t = np.sqrt(np.clip(1 - e ** 2, 0, 1)) * (.75 + .25 * top)
        cu = np.hypot(((s.along * 9) % 1 - .5) / 9, s.rim - c - .045)
        sucker = (cu < .032) & (t > .2)
        t2 = t + .12 * sucker - .22 * (cu < .014) * (t > .2)
        col = np.where(sucker[..., None], srgb("#b87a92"), mix(srgb("#0e3b3a"), srgb("#2b6f66"), .5 + .5 * s.noise(9, 21)))
        over = t2 > best
        shade = np.where(over[..., None], col, shade)
        best = np.maximum(best, t2)
    rgb = np.where(f[..., None], np.where((best > .05)[..., None], shade, srgb("#071416")), rgb)
    h += f * .13 * best
    pool = s.tile * ramp(s.cloud(1.1, 31), .02, .16)
    h = h * (1 - .75 * pool)
    rgb = rgb * (1 - .4 * pool[..., None])
    rough = .42 - .33 * pool - .2 * dark - f * .16
    seam = s.tile * (1 - ramp(s.edge, .004, .016)) * ramp(s.cloud(1.5, 41), -.12, .2)
    rgb = mix(rgb, srgb("#12b8dc"), seam)
    glow = np.where(seam > .4, seam * .55, 0)
    return rgb, h, rough, metal, glow


def mare(s):
    rgb, h, rough, metal, glow = start(s, "#3a0a0c")
    light = s.tile & s.light
    dark = s.tile & ~s.light
    ash = mix(srgb("#4c3a36"), srgb("#84695c"), ramp(s.cloud(3, 5) + .2 * s.noise(24, 6), -.3, .35))
    rgb = np.where(light[..., None], ash, rgb)
    rgb = np.where(dark[..., None], mix(srgb("#0b0708"), srgb("#1d1314"), ramp(s.cloud(4, 8), -.2, .3)), rgb)
    q = s.p + .12 * np.stack([s.noise(4, 1).ravel(), s.p[:, 1], s.noise(4, 2).ravel()], 1)
    one, two = s.cells(3.1, 25, q.astype(F))
    line = two - one
    crack = (1 - ramp(line, .015, .06)) * ramp(s.cloud(1.2, 71), -.2, .1) * (dark + .3 * light)
    h = s.tile * (.02 * ramp(line, .0, .16) + .012 * s.cloud(6, 35)) - .03 * s.tile * (1 - ramp(s.edge, .0, .03))
    # Claw marks across some pale squares.
    pick = light & (((s.i * 7 + s.j * 3) % 5) == 1)
    for k in (-.14, 0, .14):
        mark = pick * (1 - ramp(np.abs(s.u + k + .25 * s.v + .03 * np.sin(s.v * 9)), .006, .022)) * ramp(.36 - np.abs(s.v), 0, .1)
        h -= .035 * mark
        rgb = rgb * (1 - .75 * mark[..., None])
    f = ~s.tile
    # The frame is a gum line: fangs point in at the players.
    n = 3.6
    c = (s.along * n) % 1 - .5
    size = .8 + .2 * np.sin(np.floor(s.along * n) * 2.4)
    y = np.clip((s.rim - .02) / (.3 * size), 0, 1)
    wide = .42 * np.sqrt(np.clip(y, 0, 1))
    tooth = np.sqrt(np.clip(1 - (c / np.maximum(wide, .01)) ** 2, 0, 1)) * (s.rim < .33) * (s.rim > .02)
    gum = ramp(s.rim, .22, .34)
    flesh = mix(srgb("#3a070a"), srgb("#8a1a1a"), .5 + .5 * s.cloud(7, 41))
    rgb = np.where(f[..., None], mix(srgb("#140304"), flesh, np.maximum(gum, .15)), rgb)
    rgb = np.where((f & (tooth > .1) & (gum < .5))[..., None], mix(srgb("#7a4a2a"), srgb("#efdcb4"), ramp(1 - y, .0, .75) * .5 + tooth * .5), rgb)
    h += f * (.1 * tooth * (1 - gum * .6) + .1 * gum * (1 + .5 * s.cloud(6, 51)))
    rough = np.where(f, .3, .66) + .1 * s.cloud(8, 61)
    lava = ramp(crack, .25, .7)
    hot = mix(srgb("#c41602"), srgb("#ff8a1c"), ramp(crack, .6, 1) * ramp(s.cloud(2, 81), -.3, .3))
    rgb = mix(rgb, hot, lava)
    h -= .03 * crack
    glow = np.where(lava > .4, .3 + .6 * crack, 0)
    return rgb, h, rough, metal, glow


def bake(name, px=208):
    s = Slab(px)
    rgb, h, rough, metal, glow = globals()[name](s)
    h = ndimage.gaussian_filter(h.astype(F), .8)
    dz, dx = np.gradient(h * px)
    n = np.stack([-dx, np.ones_like(dx), -dz], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    ao = np.ones(s.shape, F)
    for r, w in ((3, 9), (9, 7), (24, 4)):
        ao -= w * np.clip(ndimage.gaussian_filter(h, r) - h, 0, None)
    ao = np.clip(ao, .15, 1)
    rgb = np.clip(rgb * (.45 + .55 * ao[..., None]), 0, 1)
    out = np.where(rgb < .0031308, rgb * 12.92, 1.055 * np.maximum(rgb, 1e-6) ** (1 / 2.4) - .055)
    blue = np.where(glow > .02, .5 + .5 * np.clip(glow, 0, 1), .5 * np.clip(metal, 0, 1))
    return [out, n * .5 + .5, np.stack([ao, np.clip(rough, .05, 1), blue], -1)]


def add(path, sheets, quality=(80, 82, 78)):
    data = open(path, "rb").read()
    size = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20 + size])
    old = [i for i in doc["images"] if i["name"].startswith("board")]
    blob = bytearray(data[28 + size:])
    if old:
        first = min(i["bufferView"] for i in old)
        blob = blob[:doc["bufferViews"][first]["byteOffset"]]
        doc["bufferViews"] = doc["bufferViews"][:first]
        doc["images"] = [i for i in doc["images"] if i not in old]
    for k, q, sheet in zip(("board-color", "board-normal", "board-surface"), quality, sheets):
        b = io.BytesIO()
        Image.fromarray(np.round(np.clip(sheet, 0, 1) * 255).astype(np.uint8)).save(b, "WEBP", quality=q, method=6)
        while len(blob) % 4:
            blob.append(0)
        doc["bufferViews"].append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(b.getvalue())})
        doc["images"].append({"name": k, "mimeType": "image/webp", "bufferView": len(doc["bufferViews"]) - 1})
        blob.extend(b.getvalue())
    while len(blob) % 4:
        blob.append(0)
    doc["buffers"][0]["byteLength"] = len(blob)
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    with open(path, "wb") as out:
        out.write(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(blob)) + struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(blob), b"BIN\0") + bytes(blob))


if __name__ == "__main__":
    for name in sys.argv[1:]:
        sheets = bake(name)
        if os.environ.get("PEEK"):
            Image.fromarray((np.clip(sheets[0], 0, 1) * 255).astype(np.uint8)).save(f"{OUT}/{name}-board.png")
        if os.path.exists(f"{OUT}/{name}.glb"):
            add(f"{OUT}/{name}.glb", sheets)
            print(name, os.path.getsize(f"{OUT}/{name}.glb"), "bytes")

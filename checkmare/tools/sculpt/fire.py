"""Turns a clay shape into a light mesh with baked textures, and packs a whole army into one .glb."""
import io, json, struct
import fast_simplification, numba, numpy as np, xatlas
from PIL import Image
from scipy import ndimage
from skimage import measure
import clay
from clay import F, WANT


def near_first(p, cell=.045):
    """An order that keeps neighbours together, so that clay.join can skip most of the model."""
    q = np.clip(np.floor((p + 1) / cell), 0, 1023).astype(np.int64)
    code = np.zeros(len(p), np.int64)
    for b in range(7):
        for a in range(3):
            code |= ((q[:, a] >> b) & 1) << (3 * b + a)
    return np.argsort(code, kind="stable")


def distance(shape, p, chunk=3000):
    WANT[0] = False
    try:
        return np.concatenate([shape(p[i:i + chunk])[0] for i in range(0, len(p), chunk)]).astype(F)
    finally:
        WANT[0] = True


def slope(shape, p, e):
    k = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], F)
    n = np.zeros_like(p)
    total = np.zeros(len(p), F)
    for v in k:
        d = distance(shape, p + v * e)
        n += v * d[:, None]
        total += d
    size = np.maximum(clay.length(n), 1e-9)
    return n / size[:, None], total / 4, size / (4 * e)


def carve(shape, lo, hi, h, block=6):
    """Samples space only near the surface."""
    size = np.ceil((np.array(hi) - lo) / (h * block)).astype(int) * block
    lo = np.array(lo, F)
    coarse = [np.arange(n // block) * block + block / 2 for n in size]
    g = np.stack(np.meshgrid(*coarse, indexing="ij"), -1).reshape(-1, 3).astype(F)
    d = distance(shape, lo + g * F(h), 40_000).reshape([n // block for n in size])
    vol = np.repeat(np.repeat(np.repeat(d, block, 0), block, 1), block, 2)
    near = np.argwhere(np.abs(d) < h * block * 1.5)
    o = np.stack(np.meshgrid(*[np.arange(block)] * 3, indexing="ij"), -1).reshape(-1, 3)
    idx = (near[:, None] * block + o[None]).reshape(-1, 3)
    idx = idx[near_first(lo + (idx * h).astype(F))]
    vol[idx[:, 0], idx[:, 1], idx[:, 2]] = distance(shape, lo + (idx * h).astype(F))
    vol = np.pad(vol, 1, constant_values=1)
    v, f, _, _ = measure.marching_cubes(vol, 0)
    return (lo + (v - 1) * h).astype(F), f.astype(np.int32)


def tidy(v, f, least=0.012):
    """Drops specks too small to see and faces under the piece."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, label = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(v), len(v))))
    count = np.bincount(label)
    keep = count[label] > max(60, len(v) * 0.0008)
    f = f[keep[f[:, 0]]]
    low = v[:, 1] < 0.004
    f = f[~low[f].all(1)]
    used = np.unique(f)
    to = np.full(len(v), -1)
    to[used] = np.arange(len(used))
    return v[used], to[f].astype(np.int32)


@numba.njit(cache=True)
def raster(uv, faces, size, tri, bary):
    for t in range(len(faces)):
        a, b, c = uv[faces[t, 0]], uv[faces[t, 1]], uv[faces[t, 2]]
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-12:
            continue
        for y in range(max(0, int(min(a[1], b[1], c[1])) - 1), min(size[1], int(max(a[1], b[1], c[1])) + 2)):
            for x in range(max(0, int(min(a[0], b[0], c[0])) - 1), min(size[0], int(max(a[0], b[0], c[0])) + 2)):
                px, py = x + 0.5, y + 0.5
                u = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / den
                v = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / den
                w = 1 - u - v
                if min(u, v, w) >= -0.001 or (tri[y, x] < 0 and min(u, v, w) > -0.35 * 1):
                    if min(u, v, w) >= -0.001 or tri[y, x] < 0:
                        tri[y, x] = t
                        bary[y, x, 0], bary[y, x, 1], bary[y, x, 2] = u, v, w


def fire(shape, skin, tall, faces, tex, h=0.0075, wide=0.62):
    """skin(p, n, ao, curve, m) -> m finishes the paint; skin.detail(p, m) adds fine relief that only the textures carry."""
    v, f = carve(shape, (-wide, -0.01, -wide), (wide, tall, wide), h)
    v, f = tidy(v, f)
    v, f = fast_simplification.simplify(v, f, target_count=faces, agg=5)
    v = v.astype(F)
    n, d, _ = slope(shape, v, 0.004)
    v = v - n * np.clip(d, -0.01, 0.01)[:, None]
    v[:, 1] = np.maximum(v[:, 1], 0)
    atlas = xatlas.Atlas()
    atlas.add_mesh(v, f.astype(np.uint32))
    pack = xatlas.PackOptions()
    pack.resolution = tex
    pack.padding = 3
    pack.bilinear = True
    pack.create_image = False
    chart = xatlas.ChartOptions()
    chart.max_iterations = 2
    atlas.generate(chart, pack)
    ref, idx, uv = atlas[0]
    fit = max(atlas.width, atlas.height)
    uv = uv * [atlas.width / fit, atlas.height / fit]
    v, idx = v[ref], idx.astype(np.int32)

    fine = shape
    if hasattr(skin, "detail"):
        def fine(p):
            WANT[0], old = True, WANT[0]
            d, m = shape(p)
            WANT[0] = old
            return d + skin.detail(p, m), (m if old else None)
    big = tex * 2
    tri = np.full((big, big), -1, np.int32)
    bary = np.zeros((big, big, 3), F)
    raster((uv * big).astype(np.float64), idx, np.array([big, big]), tri, bary)
    on = tri >= 0
    t = idx[tri[on]]
    b = np.clip(bary[on], 0, 1)
    b /= b.sum(1, keepdims=True)
    p = (v[t] * b[..., None]).sum(1).astype(F)
    order = near_first(p)
    p = p[order]
    for _ in range(3):
        n, d, g = slope(shape, p, 0.003)
        p = p - n * np.clip(d / np.maximum(g, 0.5), -0.012, 0.012)[:, None]
    n, _, _ = slope(fine, p, 0.0016)
    smooth, _, _ = slope(shape, p, 0.004)
    # Openness: how much free space there is outside the surface, near and far.
    ao = np.ones(len(p), F)
    for r, w in ((0.012, 0.22), (0.03, 0.26), (0.07, 0.3), (0.15, 0.3), (0.28, 0.2)):
        q = p + smooth * r
        ao -= w * np.clip(1 - distance(shape, q) / r, 0, 1)
    under = np.clip((p[:, 1] + smooth[:, 1] * 0.2) / 0.14, 0.45, 1)
    ao = np.clip(ao, 0.04, 1) * under
    _, mean, _ = slope(shape, p, 0.011)
    bend = np.clip(mean / 0.011 * 3, -1, 1)  # positive on edges, negative in creases
    m = np.concatenate([shape(p[i:i + 3000])[1] for i in range(0, len(p), 3000)]).copy()
    m = np.clip(skin(p, n, ao, bend, m), 0, 1)
    back = np.argsort(order)
    m, n, ao = m[back], n[back], ao[back]

    def sheet(x):
        out = np.zeros((big, big, 3), F)
        out[on] = x
        near = ndimage.distance_transform_edt(~on, return_distances=False, return_indices=True)
        out = out[near[0], near[1]]
        return out.reshape(tex, 2, tex, 2, 3).mean((1, 3))
    rgb = sheet(m[:, :3])
    rgb = np.where(rgb < 0.0031308, rgb * 12.92, 1.055 * np.maximum(rgb, 1e-6) ** (1 / 2.4) - 0.055)
    # Blue holds metal below one half and glow above it.
    blue = np.where(m[:, 5] > 0.02, 0.5 + 0.5 * m[:, 5], 0.5 * m[:, 4])
    nm = sheet(n)
    nm /= np.maximum(np.linalg.norm(nm, axis=-1, keepdims=True), 1e-6)
    return {"v": v, "uv": uv.astype(F), "f": idx, "color": rgb, "normal": nm * 0.5 + 0.5, "surface": sheet(np.stack([ao, m[:, 3], blue], 1))}


def pack(pieces, path, tex, quality=(82, 86, 80), notes=None):
    """pieces: name -> fired piece. Textures are laid out three across, two down."""
    names = list(pieces)
    cols, rows = 3, 2
    blob = bytearray()
    views, accessors, meshes, nodes = [], [], [], []

    def view(data, target=None):
        while len(blob) % 4:
            blob.append(0)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data), **({"target": target} if target else {})})
        blob.extend(data)
        return len(views) - 1
    sheets = {k: np.zeros((rows * tex, cols * tex, 3), F) for k in ("color", "normal", "surface")}
    for i, name in enumerate(names):
        q = pieces[name]
        x, y = i % cols, i // cols
        for k in sheets:
            sheets[k][y * tex:(y + 1) * tex, x * tex:(x + 1) * tex] = q[k]
        uv = (q["uv"] + [x, y]) / [cols, rows]
        # Order vertices as triangles meet them, so the file and the graphics card both read them in sequence.
        order = np.full(len(q["v"]), -1)
        seen = []
        for j in q["f"].ravel():
            if order[j] < 0:
                order[j] = len(seen)
                seen.append(j)
        v, uv, f = q["v"][seen], uv[seen], order[q["f"]].astype(np.uint16)
        span = float(np.abs(v).max())
        pos = np.zeros((len(v), 4), np.int16)
        pos[:, :3] = np.round(v / span * 32767)
        a = len(accessors)
        accessors += [
            {"bufferView": view(pos.tobytes(), 34962), "componentType": 5122, "normalized": True, "count": len(v), "type": "VEC3", "min": (pos[:, :3].min(0) / 32767).tolist(), "max": (pos[:, :3].max(0) / 32767).tolist()},
            {"bufferView": view(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16).tobytes(), 34962), "componentType": 5123, "normalized": True, "count": len(v), "type": "VEC2"},
            {"bufferView": view(f.tobytes(), 34963), "componentType": 5123, "count": f.size, "type": "SCALAR"}]
        views[accessors[a]["bufferView"]]["byteStride"] = 8
        meshes.append({"name": name, "primitives": [{"attributes": {"POSITION": a, "TEXCOORD_0": a + 1}, "indices": a + 2, "material": 0}]})
        nodes.append({"name": name, "mesh": i, "scale": [span] * 3})
    images = []
    for k, ql in zip(("color", "normal", "surface"), quality):
        im = Image.fromarray(np.round(np.clip(sheets[k], 0, 1) * 255).astype(np.uint8))
        b = io.BytesIO()
        im.save(b, "WEBP", quality=ql, method=6)
        images.append({"name": k, "mimeType": "image/webp", "bufferView": view(b.getvalue())})
    while len(blob) % 4:
        blob.append(0)
    doc = {"asset": {"version": "2.0", "generator": "Checkmare sculpt"}, "extensionsUsed": ["KHR_mesh_quantization"], "extensionsRequired": ["KHR_mesh_quantization"], "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}],
           "nodes": nodes, "meshes": meshes, "materials": [{"name": "army"}], "accessors": accessors, "bufferViews": views, "images": images, "buffers": [{"byteLength": len(blob)}]}
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    with open(path, "wb") as out:
        out.write(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(blob)) + struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(blob), b"BIN\0") + bytes(blob))

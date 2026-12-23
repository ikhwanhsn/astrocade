"""python squeeze.py in.glb out.glb color normal surface : re-encodes the pictures at lower WebP quality."""
import io, json, struct, sys
from PIL import Image

data = open(sys.argv[1], "rb").read()
q = [int(v) for v in sys.argv[3:6]]
size = struct.unpack_from("<I", data, 12)[0]
doc = json.loads(data[20:20 + size])
blob = data[28 + size:]
pics = {im["bufferView"]: q[i % 3] for i, im in enumerate(doc["images"])}
out = bytearray()
for i, v in enumerate(doc["bufferViews"]):
    b = blob[v["byteOffset"]:v["byteOffset"] + v["byteLength"]]
    if i in pics:
        f = io.BytesIO()
        Image.open(io.BytesIO(b)).save(f, "WEBP", quality=pics[i], method=6)
        print(i, len(b), "->", len(f.getvalue()))
        b = f.getvalue()
    while len(out) % 4:
        out.append(0)
    v["byteOffset"], v["byteLength"] = len(out), len(b)
    out += b
while len(out) % 4:
    out.append(0)
doc["buffers"][0]["byteLength"] = len(out)
text = json.dumps(doc, separators=(",", ":")).encode()
text += b" " * (-len(text) % 4)
with open(sys.argv[2], "wb") as f:
    f.write(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(out)) + struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(out), b"BIN\0") + bytes(out))

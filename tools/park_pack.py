#!/usr/bin/env python3
"""The things of the parks (bench, fountain, gazebo, sandbox, table, swing, pond, flower bed, bush): downloaded GLBs -> assets/models/ic-<name>.glb, each one mesh with
vertex colours (no texture), in metres, standing on y = 0, its middle at x = z = 0. A bench looks to +z.
The bush keeps its picture of leaves: src/js/25o-bush-leaves.js (written here, 128 px).
usage: python3 tools/park_pack.py <folder with bench fountain gazebo sandbox table swing pond flowerbed bush .glb>"""
import base64, io, json, os, struct, sys
import numpy as np
from PIL import Image

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "models")


def rot(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def flat(P):  # the normals of the faces
    T = P.reshape(-1, 3, 3); n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
    return np.repeat(n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12), 3, 0)


def hexc(h):
    return np.array([h >> 16, h >> 8 & 255, h & 255], float)


def load(n):
    d = open(os.path.join(SRC, n + ".glb"), "rb").read()
    L = struct.unpack("<I", d[12:16])[0]
    j, B = json.loads(d[20:20 + L]), d[28 + L:]

    def acc(i):
        a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]
        k = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        t = np.dtype({5126: "<f4", 5123: "<u2", 5125: "<u4", 5121: "u1"}[a["componentType"]])
        o, s = v.get("byteOffset", 0) + a.get("byteOffset", 0), v.get("byteStride") or t.itemsize * k
        return np.stack([np.frombuffer(B, t, k, o + s * q) for q in range(a["count"])])

    img = None
    if j.get("images"):
        v = j["bufferViews"][j["images"][0]["bufferView"]]; o = v.get("byteOffset", 0)
        img = np.asarray(Image.open(io.BytesIO(B[o:o + v["byteLength"]])).convert("RGB")).astype(float)
    P, N, C = [], [], []

    def walk(i, M, T):
        nd = j["nodes"][i]
        M2 = M @ (rot(nd.get("rotation", [0, 0, 0, 1])) * np.array(nd.get("scale", [1, 1, 1])))
        T2 = T + M @ np.array(nd.get("translation", [0, 0, 0]), float)
        for p in j["meshes"][nd["mesh"]]["primitives"] if "mesh" in nd else []:
            a = p["attributes"]; ix = acc(p["indices"]).ravel()
            P.append((acc(a["POSITION"]) @ M2.T + T2)[ix])
            N.append((acc(a["NORMAL"]) @ np.linalg.inv(M2))[ix] if "NORMAL" in a else flat(P[-1]))
            if img is None:  # the file's colours are linear, the game's are not
                c = np.array(j["materials"][p["material"]]["pbrMetallicRoughness"]["baseColorFactor"][:3]) ** (1 / 2.2) * 255
                C.append(np.tile(c, (len(ix), 1)))
            else:
                uv = acc(a["TEXCOORD_0"])[ix].reshape(-1, 3, 2); uv = (uv * 0.9 + uv.mean(1, keepdims=True) * 0.1).reshape(-1, 2)
                q = np.clip((uv % 1 * [img.shape[1], img.shape[0]]).astype(int), 0, [img.shape[1] - 1, img.shape[0] - 1])
                C.append(img[q[:, 1], q[:, 0]])
        for k in nd.get("children", []): walk(k, M2, T2)

    for r in j["scenes"][0]["nodes"]: walk(r, np.eye(3), np.zeros(3))
    return np.concatenate(P), np.concatenate(N), np.concatenate(C)


def save(n, P, N, C, sink=0, uv=None):
    c = (P.min(0) + P.max(0)) / 2
    P = P - [c[0], P[:, 1].min() + sink, c[2]]
    N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    R = np.concatenate([P.round(3), N.round(2), C.round()] + ([uv] if uv is not None else []), 1)
    U, inv = np.unique(R, axis=0, return_inverse=True)
    pos, nor = U[:, :3].astype("<f4"), U[:, 3:6].astype("<f4")
    col = np.concatenate([U[:, 6:9], np.full((len(U), 1), 255)], 1).astype("u1")
    parts = [pos.tobytes(), nor.tobytes(), col.tobytes(), inv.astype("<u2").tobytes()]
    if uv is not None: parts[2] = U[:, 9:11].astype("<f4").tobytes()
    bv, b = [], b""
    for x in parts:
        bv.append({"buffer": 0, "byteOffset": len(b), "byteLength": len(x)}); b += x + b"\0" * (-len(x) % 4)
    j = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}],
         "meshes": [{"primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1, "COLOR_0": 2}, "indices": 3, "material": 0}]}],
         "materials": [{"name": n, "pbrMetallicRoughness": {"metallicFactor": 0}}],
         "accessors": [{"bufferView": 0, "componentType": 5126, "count": len(U), "type": "VEC3", "min": pos.min(0).tolist(), "max": pos.max(0).tolist()},
                       {"bufferView": 1, "componentType": 5126, "count": len(U), "type": "VEC3"},
                       {"bufferView": 2, "componentType": 5121, "normalized": True, "count": len(U), "type": "VEC4"},
                       {"bufferView": 3, "componentType": 5123, "count": len(inv.ravel()), "type": "SCALAR"}],
         "bufferViews": bv, "buffers": [{"byteLength": len(b)}]}
    if uv is not None:  # the picture instead of the colours
        j["meshes"][0]["primitives"][0]["attributes"] = {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}
        j["accessors"][2] = {"bufferView": 2, "componentType": 5126, "count": len(U), "type": "VEC2"}
    t = json.dumps(j, separators=(",", ":")).encode(); t += b" " * (-len(t) % 4)
    open(os.path.join(OUT, "ic-%s.glb" % n), "wb").write(
        struct.pack("<4sII", b"glTF", 2, 28 + len(t) + len(b)) + struct.pack("<I4s", len(t), b"JSON") + t + struct.pack("<I4s", len(b), b"BIN\0") + b)
    print(n, "size", (pos.max(0) - pos.min(0)).round(2), "tris", len(inv.ravel()) // 3, "bytes", len(b))
    o = os.path.join(OUT, "order.json"); L = json.load(open(o))
    if "ic-" + n not in L: L.append("ic-" + n); json.dump(L, open(o, "w"))


P, N, C = load("bench")  # 2.5 m wide; its back stands at +x: turned to -z
Q = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float)
k = 2.5 / np.ptp(P[:, 2])
dark = C.mean(1) < 60
C[dark], C[~dark] = [0x3C, 0x3F, 0x4A], [0x9A, 0x6B, 0x44]
save("bench", P @ Q.T * k, N @ Q.T, C)
P, N, C = load("fountain"); save("fountain", P * 1.7, N, C)  # 6.8 m
P, N, C = load("sandbox"); save("sandbox", P * (4.4 / np.ptp(P[:, 0])), N, C)
P, N, C = load("gazebo")  # 7 m wide, sunk by 0.2: the step up to its floor is 0.12 m. Plain colours instead of the baked picture
k = 7 / np.ptp(P[:, 0])
F, M = C.reshape(-1, 3, 3).mean(1), (P.reshape(-1, 3, 3).mean(1)[:, 1] - P[:, 1].min()) / np.ptp(P[:, 1])
roof = (F[:, 0] - F[:, 2] > 50) & (M > 0.4)
floor = (M < 0.06) & (N.reshape(-1, 3, 3).mean(1)[:, 1] > 0.9)
K = np.tile([0xEC, 0xE8, 0xDE], (len(F), 1)).astype(float)
K[roof], K[floor] = [0xD8, 0x80, 0x3C], [0xC8, 0xB0, 0x8A]
save("gazebo", P * k, N, np.repeat(K, 3, 0), 0.2)

P, N, C = load("table")  # 3 m
save("table", P * (3 / np.ptp(P[:, 2])), N, np.tile(hexc(0xA87A50), (len(P), 1)))
P, N, C = load("swing")  # 4.8 m wide, along x
Q = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float)
save("swing", P @ Q.T * (4.8 / np.ptp(P[:, 2])), N @ Q.T, C)
P, N, C = load("pond")  # 8.4 m long. Plain colours: the picture has the light of another scene in it
k = 8.4 / np.ptp(P[:, 0])
T, F = P.reshape(-1, 3, 3).copy(), C.reshape(-1, 3, 3).mean(1)
FN = flat(P).reshape(-1, 3, 3)[:, 0]
low = (T[:, :, 1].max(1) < -0.085) & (abs(FN[:, 1]) > 0.9)  # the water and its rings lie at the bottom
turn = low & (FN[:, 1] < 0)
T[turn] = T[turn][:, ::-1]
green = (F[:, 1] > F[:, 0] * 1.04) & (F[:, 1] > F[:, 2] * 1.8)
lily = (T[:, :, 1].mean(1) < -0.06) & (np.hypot(T[:, :, 0].mean(1) + 0.3, T[:, :, 2].mean(1) + 0.1) < 0.1) & ~green & ~low
K = np.tile(hexc(0xA3A3AB), (len(F), 1)) * (0.94 + 0.12 * np.modf(abs(np.sin(T.mean(1) @ [12.9, 78.2, 37.7])) * 437.5)[0])[:, None]
K[green], K[lily] = hexc(0x6FA03A), hexc(0xF6F0F4)
K[lily & (F[:, 2] < 120)] = hexc(0xFFD84A)
K[low & turn], K[low & ~turn] = hexc(0x3F9FD0), hexc(0x8CCBE6)
Z = T.reshape(-1, 3) * k
save("pond", Z, flat(Z), np.repeat(K, 3, 0), -0.06)  # the water lies 6 cm above the ground
P, N, C = load("flowerbed")  # 2.8 m, with flowers of its own: the model has only earth in it
k = 2.8 / np.ptp(P[:, 0])
P = P * k; P[:, 1] -= P[:, 1].min()
earth = C[:, 0] < 60
C[earth], C[~earth] = hexc(0x6A4730), hexc(0xA39C8C)
y0 = P[earth][:, 1].max()
V, K = [], []
rnd = np.random.RandomState(4)
spots = [(0, 0)] + [(0.5 * np.cos(a), 0.5 * np.sin(a)) for a in np.arange(6) * np.pi / 3] + [(0.92 * np.cos(a), 0.92 * np.sin(a)) for a in np.arange(11) * 2 * np.pi / 11]
for n, (x, z) in enumerate(spots):
    x += rnd.uniform(-0.07, 0.07); z += rnd.uniform(-0.07, 0.07)
    h = y0 + rnd.uniform(0.3, 0.5) + 0.22 * (1 - np.hypot(x, z))
    t = rnd.uniform(0, 6)
    c = [hexc(0xE8466A), hexc(0xFFC93A), hexc(0xF7F3F8), hexc(0x9A62E0)][n % 4]
    ring = lambda r, y, m, o=0: [np.array([x + r * np.cos(t + o + i * 2 * np.pi / m), y, z + r * np.sin(t + o + i * 2 * np.pi / m)]) for i in range(m)]
    top, st, lf = np.array([x, h - 0.05, z]), ring(0.022, y0 - 0.02, 3), ring(0.24, y0 + 0.13, 3, 0.5)
    for i in range(3):  # the stem and three leaves
        V += [st[(i + 1) % 3], st[i], top]; K += [hexc(0x3F8A45)] * 3
        s2 = np.array([-np.sin(t + 0.5 + i * 2 * np.pi / 3), 0, np.cos(t + 0.5 + i * 2 * np.pi / 3)]) * 0.07
        V += [np.array([x, y0, z]), (lf[i] + np.array([x, y0, z])) / 2 + s2, lf[i], np.array([x, y0, z]), lf[i], (lf[i] + np.array([x, y0, z])) / 2 - s2]; K += [hexc(0x4FA352)] * 6
    R, I = ring(0.17, h + 0.03, 10), np.array([x, h - 0.04, z])
    R = [q if i % 2 == 0 else q * [1, 1, 1] * 0.55 + I * 0.45 for i, q in enumerate(R)]  # five petals
    for i in range(10): V += [R[(i + 1) % 10], R[i], I]; K += [c] * 3
    B = ring(0.055, h - 0.01, 4)
    for i in range(4): V += [B[(i + 1) % 4], B[i], np.array([x, h + 0.04, z])]; K += [hexc(0xFFD84A) if n % 4 != 1 else hexc(0xB5651D)] * 3
V = np.array(V)
fn = flat(V); fn[fn[:, 1] < 0] *= -1  # (drawn from both sides)
save("flowerbed", np.concatenate([P, V]), np.concatenate([N, fn]), np.concatenate([C, np.array(K)]))
# the bush: 2.2 m, with its picture of leaves (see-through round the leaves)
d = open(os.path.join(SRC, "bush.glb"), "rb").read(); L = struct.unpack("<I", d[12:16])[0]
j, B = json.loads(d[20:20 + L]), d[28 + L:]
v = j["bufferViews"][j["images"][0]["bufferView"]]; o = v.get("byteOffset", 0)
im = Image.open(io.BytesIO(B[o:o + v["byteLength"]])).convert("RGBA")
a = np.asarray(im).astype(float)  # the green goes on under the see-through part: no dark rims
a[a[:, :, 3] < 128, :3] = a[a[:, :, 3] > 200][:, :3].mean(0)
q = np.concatenate([np.asarray(Image.fromarray(a[:, :, :3].astype("u1")).resize((128, 128), Image.BOX)), np.asarray(im.resize((128, 128), Image.BOX))[:, :, 3:]], 2)
f = io.BytesIO(); Image.fromarray(q).quantize(32, method=Image.FASTOCTREE).save(f, "PNG", optimize=True)
open(os.path.join(OUT, "..", "..", "src", "js", "25o-bush-leaves.js"), "w").write(
    '// the picture of leaves on the bushes of the parks (written by tools/park_pack.py)\nconst BUSHTX =\n  "data:image/png;base64,%s";\n' % base64.b64encode(f.getvalue()).decode())
UVS = []
for p in j["meshes"][0]["primitives"]:
    x = j["accessors"][p["attributes"]["TEXCOORD_0"]]; w = j["bufferViews"][x["bufferView"]]
    uv = np.frombuffer(B, "<f4", x["count"] * 2, w.get("byteOffset", 0) + x.get("byteOffset", 0)).reshape(-1, 2)
    x = j["accessors"][p["indices"]]; w = j["bufferViews"][x["bufferView"]]
    UVS.append(uv[np.frombuffer(B, {5123: "<u2", 5125: "<u4"}[x["componentType"]], x["count"], w.get("byteOffset", 0) + x.get("byteOffset", 0))])
P, N, C = load("bush")
save("bush", P * (2.2 / np.ptp(P[:, 0])), N, C * 0 + 255, 0.06, np.concatenate(UVS))

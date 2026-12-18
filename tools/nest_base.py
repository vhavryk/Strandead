#!/usr/bin/env python3
"""The stand under the eye of a nest: the landing pad by Kay Lousberg -> assets/models/ic-eyebase.glb, 10.4 m wide, on
y = 0, two materials: metal, glow (the bars and the arrows). usage: python3 tools/nest_base.py pad.glb"""
import io, json, os, struct, sys
import numpy as np
from PIL import Image

d = open(sys.argv[1], "rb").read(); L = struct.unpack("<I", d[12:16])[0]; j, B = json.loads(d[20:20 + L]), d[28 + L:]


def acc(i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; k = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
    t = np.dtype({5126: "<f4", 5123: "<u2", 5125: "<u4"}[a["componentType"]]); o = v.get("byteOffset", 0) + a.get("byteOffset", 0); s = v.get("byteStride") or t.itemsize * k
    return np.stack([np.frombuffer(B, t, k, o + s * q) for q in range(a["count"])])


p = j["meshes"][0]["primitives"][0]; A = p["attributes"]; I = acc(p["indices"]).ravel()
P, N, U = acc(A["POSITION"])[I], acc(A["NORMAL"])[I], acc(A["TEXCOORD_0"])[I]
v = j["bufferViews"][j["images"][0]["bufferView"]]; o = v.get("byteOffset", 0)
im = np.asarray(Image.open(io.BytesIO(B[o:o + v["byteLength"]])).convert("RGB")).astype(float)
u = U.reshape(-1, 3, 2).mean(1) % 1
C = im[np.clip((u[:, 1] * im.shape[0]).astype(int), 0, im.shape[0] - 1), np.clip((u[:, 0] * im.shape[1]).astype(int), 0, im.shape[1] - 1)]
P = P * (10.4 / np.ptp(P[:, 0])); P[:, 1] -= P[:, 1].min()
F = np.cross(P[1::3] - P[::3], P[2::3] - P[::3]); top = P.reshape(-1, 3, 3)[:, :, 1].mean(1) > P[:, 1].max() * 0.97
glow = (C[:, 0] - C[:, 2] > 60) | (top & (C.mean(1) > 95))
print("faces", len(C), "glow", glow.sum(), "height", P[:, 1].max().round(2), sorted({tuple((c // 16 * 16).astype(int)) for c in C}))
b, bv, ac, pr = b"", [], [], []
for n, m in (("metal", ~glow), ("glow", glow)):
    q = np.repeat(m, 3); R = np.concatenate([P[q].round(3), N[q].round(2)], 1); V, ix = np.unique(R, axis=0, return_inverse=True)
    for a, t, ct in ((V[:, :3].astype("<f4"), "VEC3", 5126), (V[:, 3:].astype("<f4"), "VEC3", 5126), (ix.ravel().astype("<u2"), "SCALAR", 5123)):
        e = {"bufferView": len(bv), "componentType": ct, "count": len(a), "type": t}
        if t == "VEC3": e["min"], e["max"] = a.min(0).tolist(), a.max(0).tolist()
        ac.append(e); bv.append({"buffer": 0, "byteOffset": len(b), "byteLength": a.nbytes}); b += a.tobytes(); b += b"\0" * (-len(b) % 4)
    k = len(ac); pr.append({"attributes": {"POSITION": k - 3, "NORMAL": k - 2}, "indices": k - 1, "material": len(pr)})
J = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}], "meshes": [{"primitives": pr}],
     "materials": [{"name": n, "pbrMetallicRoughness": {"metallicFactor": 0}} for n in ("metal", "glow")], "accessors": ac, "bufferViews": bv, "buffers": [{"byteLength": len(b)}]}
t = json.dumps(J, separators=(",", ":")).encode(); t += b" " * (-len(t) % 4)
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "models")
open(os.path.join(D, "ic-eyebase.glb"), "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(t) + len(b)) + struct.pack("<I4s", len(t), b"JSON") + t + struct.pack("<I4s", len(b), b"BIN\0") + b)
f = os.path.join(D, "order.json"); O = json.load(open(f))
if "ic-eyebase" not in O: O.append("ic-eyebase"); json.dump(O, open(f, "w"))

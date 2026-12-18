#!/usr/bin/env python3
"""The bars of a police cell: the front of the jail by Poly by Google -> assets/models/ic-bars.glb. Every round bar (2700
triangles in all) becomes a six-sided one with the same place and thickness; a rail above and below is added, for the
model's walls are left out. 1 wide (x 0..1), 1 high. Materials: bar, frame. usage: python3 tools/jail_bars.py jail.glb"""
import json, os, struct, sys
import numpy as np

d = open(sys.argv[1], "rb").read(); L = struct.unpack("<I", d[12:16])[0]; j, B = json.loads(d[20:20 + L]), d[28 + L:]


def acc(i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; k = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
    t = np.dtype({5126: "<f4", 5123: "<u2", 5125: "<u4"}[a["componentType"]]); o = v.get("byteOffset", 0) + a.get("byteOffset", 0); s = v.get("byteStride") or t.itemsize * k
    return np.stack([np.frombuffer(B, t, k, o + s * q) for q in range(a["count"])])


p = j["meshes"][0]["primitives"][8]; P, I = acc(p["attributes"]["POSITION"]).astype(float), acc(p["indices"]).reshape(-1, 3)
key = {}; w = [key.setdefault(tuple(q.round(2)), len(key)) for q in P]; par = list(range(len(key)))


def f(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a


for t in I:
    a, b, c = (f(w[x]) for x in t); par[a] = b; par[f(b)] = f(c)
G = {}
for i, q in enumerate(P): G.setdefault(f(w[i]), []).append(q)
lo, hi = P.min(0), P.max(0); W, H = hi[0] - lo[0], hi[1] - lo[1]
V, N, M = [], [], []


def prism(c0, c1, ra, rb, m, n=6):  # from c0 to c1 (along x or y), radii ra (first cross axis), rb
    ax = 1 if abs(c1[1] - c0[1]) > abs(c1[0] - c0[0]) else 0
    u, v = (np.array([1., 0, 0]), np.array([0, 0, 1.])) if ax == 1 else (np.array([0, 1., 0]), np.array([0, 0, 1.]))
    for i in range(n):
        a, b = [2 * np.pi * (i + o) / n + (np.pi / 4 if n == 4 else 0) for o in (0, 1)]
        A, Bb = u * ra * np.cos(a) + v * rb * np.sin(a), u * ra * np.cos(b) + v * rb * np.sin(b)
        q = [c0 + A, c0 + Bb, c1 + Bb, c1 + A]; nn = np.cross(q[1] - q[0], q[2] - q[0]); nn /= np.linalg.norm(nn)
        o = [0, 1, 2, 0, 2, 3]
        if nn @ (A + Bb) < 0: nn = -nn; o = o[::-1]
        for k in o: V.append(q[k]); N.append(nn); M.append(m)
        if n == 4:
            for e, s in ((c0, -1), (c1, 1)):  # the ends of a rail
                t = [e, e + A, e + Bb]; e2 = np.zeros(3); e2[ax] = s
                if np.cross(t[1] - t[0], t[2] - t[0]) @ e2 < 0: t = [t[0], t[2], t[1]]
                for x in t: V.append(x); N.append(e2); M.append(m)


zc = (lo[2] + hi[2]) / 2
for g in G.values():
    g = np.array(g); a, b = g.min(0), g.max(0); c, s = (a + b) / 2, (b - a) / 2
    print("bar", a.round(1), b.round(1), len(g))
    if s[1] > s[0]: prism(np.array([c[0], a[1], c[2]]), np.array([c[0], b[1], c[2]]), s[0] * 1.1, s[2] * 1.1, "bar")
    else: prism(np.array([a[0], c[1], c[2]]), np.array([b[0], c[1], c[2]]), s[1] * 1.1, s[2] * 1.1, "bar")
for y in (lo[1], hi[1]): prism(np.array([lo[0], y, zc]), np.array([hi[0], y, zc]), 1.7, 1.7, "frame", 4)
V, N, M = np.array(V), np.array(N), np.array(M)
V = (V - [lo[0], lo[1], zc]) / [W, H, H]
b, bv, ac, pr = b"", [], [], []
for m in ("bar", "frame"):
    q = M == m; R = np.concatenate([V[q].round(5), N[q].round(3)], 1); U, ix = np.unique(R, axis=0, return_inverse=True); print(m, q.sum() // 3)
    for a, t, ct in ((U[:, :3].astype("<f4"), "VEC3", 5126), (U[:, 3:].astype("<f4"), "VEC3", 5126), (ix.ravel().astype("<u2"), "SCALAR", 5123)):
        e = {"bufferView": len(bv), "componentType": ct, "count": len(a), "type": t}
        if t == "VEC3": e["min"], e["max"] = a.min(0).tolist(), a.max(0).tolist()
        ac.append(e); bv.append({"buffer": 0, "byteOffset": len(b), "byteLength": a.nbytes}); b += a.tobytes(); b += b"\0" * (-len(b) % 4)
    k = len(ac); pr.append({"attributes": {"POSITION": k - 3, "NORMAL": k - 2}, "indices": k - 1, "material": len(pr)})
J = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}], "meshes": [{"primitives": pr}],
     "materials": [{"name": n, "pbrMetallicRoughness": {"metallicFactor": 0}} for n in ("bar", "frame")], "accessors": ac, "bufferViews": bv, "buffers": [{"byteLength": len(b)}]}
t = json.dumps(J, separators=(",", ":")).encode(); t += b" " * (-len(t) % 4)
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "models")
open(os.path.join(D, "ic-bars.glb"), "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(t) + len(b)) + struct.pack("<I4s", len(t), b"JSON") + t + struct.pack("<I4s", len(b), b"BIN\0") + b)
f2 = os.path.join(D, "order.json"); O = json.load(open(f2))
if "ic-bars" not in O: O.append("ic-bars"); json.dump(O, open(f2, "w"))

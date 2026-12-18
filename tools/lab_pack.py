#!/usr/bin/env python3
"""The flasks of the biolab: assets/models/ic-flasks.glb, meshes "a" (round shoulders) and "b" (a cone), each 1 m high standing on y = 0: _g the glass,
_l the liquid (the game gives its colour). Flat shaded in the game: only points and triangles.
usage: python3 tools/lab_pack.py <folder with round.glb erl.glb>"""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "park_pack.py")).read().split('\n\nP, N, C = load("bench")')[0])

def stand(P, like): return (P - [0, like[:, 1].min(), 0]) / np.ptp(like[:, 1])
def below(T, h):  # the triangles cut off above the height h
    R = []
    for t in T.reshape(-1, 3, 3):
        Q = []
        for i in range(3):
            a, b = t[i], t[(i + 1) % 3]
            if a[1] <= h: Q.append(a)
            if (a[1] - h) * (b[1] - h) < 0: Q.append(a + (b - a) * (h - a[1]) / (b[1] - a[1]))
        for i in range(1, len(Q) - 1): R += [Q[0], Q[i], Q[i + 1]]
    return np.array(R)
P, N, C = load("round")
red = C[:, 1] < C[:, 0] * 0.6
M = {"a_g": stand(P[~red], P), "a_l": stand(P[red], P)}
P, N, C = load("erl")  # one plain cone with a neck: the liquid is its lower part, a little thinner, with a lid
P = stand(P, P); L = below(P, 0.5)
rim = np.unique(L[abs(L[:, 1] - 0.5) < 1e-6].round(5), axis=0); rim = rim[np.argsort(np.arctan2(rim[:, 2], rim[:, 0]))]
lid = [q for i in range(len(rim)) for q in (np.array([0, 0.5, 0]), rim[(i + 1) % len(rim)], rim[i])]
L = np.concatenate([L, lid]) * [0.93, 0.97, 0.93] + [0, 0.015, 0]
M["b_g"], M["b_l"] = P, L
b, bv, ac, ms = b"", [], [], []
for k, T in M.items():
    U, ix = np.unique(T.round(4), axis=0, return_inverse=True); U = U.astype("<f4"); ix = ix.ravel().astype("<u2")
    for a, x in ((U, dict(componentType=5126, count=len(U), type="VEC3", min=U.min(0).tolist(), max=U.max(0).tolist())), (ix, dict(componentType=5123, count=len(ix), type="SCALAR"))):
        ac.append(dict(bufferView=len(bv), **x)); bv.append(dict(buffer=0, byteOffset=len(b), byteLength=a.nbytes)); b += a.tobytes() + b"\0" * (-a.nbytes % 4)
    ms.append(dict(name=k, primitives=[dict(attributes=dict(POSITION=len(ac) - 2), indices=len(ac) - 1, material=0)])); print(k, len(ix) // 3, U.min(0), U.max(0))
j = dict(asset=dict(version="2.0"), scene=0, scenes=[dict(nodes=[0, 1, 2, 3])], nodes=[dict(mesh=i, name=m["name"]) for i, m in enumerate(ms)], meshes=ms,
         materials=[dict(name="flask", pbrMetallicRoughness=dict(metallicFactor=0))], accessors=ac, bufferViews=bv, buffers=[dict(byteLength=len(b))])
t = json.dumps(j, separators=(",", ":")).encode(); t += b" " * (-len(t) % 4)
open(os.path.join(OUT, "ic-flasks.glb"), "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(t) + len(b)) + struct.pack("<I4s", len(t), b"JSON") + t + struct.pack("<I4s", len(b), b"BIN\0") + b)
o = os.path.join(OUT, "order.json"); L = json.load(open(o))
if "ic-flasks" not in L: L.append("ic-flasks"); json.dump(L, open(o, "w"))

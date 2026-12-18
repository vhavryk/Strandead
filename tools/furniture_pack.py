#!/usr/bin/env python3
"""Packs Kenney's Furniture Kit 2.0 (CC0) for the studio flats:
    python3 tools/furniture_pack.py "<kit>/Models/GLTF format"   ->  assets/furniture.bin + assets/furniture.json
Only what the game needs: for each model its points (int16, 1/10000 of a kit unit, centred on x/z, standing on y = 0) and
triangles by material. Walls, floors, stairs and doors are left out. The game merges a whole flat into one mesh with
vertex colours (14b-studios.js), so normals, textures and materials are not stored."""
import glob, json, os, re, struct, sys
src, root = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def mul(a, b): return [[sum(a[i][k] * b[k][c] for k in range(4)) for c in range(4)] for i in range(4)]
def mat(n):
    if 'matrix' in n: return [[n['matrix'][c * 4 + r] for c in range(4)] for r in range(4)]
    t, (x, y, z, w), s = n.get('translation', [0, 0, 0]), n.get('rotation', [0, 0, 0, 1]), n.get('scale', [1, 1, 1])
    R = [[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]]
    return [[R[i][c] * s[c] for c in range(3)] + [t[i]] for i in range(3)] + [[0, 0, 0, 1]]
F = {5126: ('f', 4), 5123: ('H', 2), 5125: ('I', 4), 5121: ('B', 1)}
mats, idx, blob, DUP = [], [], bytearray(), {}
for f in sorted(glob.glob(os.path.join(src, '*.glb'))):
    name = os.path.basename(f)[:-4]
    if re.match(r'(wall|floor|stairs|doorway|paneling)', name): continue
    b = open(f, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); B = b[28 + L:]
    def acc(i, n):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t, s = F[a['componentType']]
        o, st = v.get('byteOffset', 0) + a.get('byteOffset', 0), v.get('byteStride', s * n)
        return [struct.unpack_from('<' + t * n, B, o + k * st) for k in range(a['count'])]
    tris = {}
    def walk(i, M):
        n = j['nodes'][i]; M = mul(M, mat(n))
        if 'mesh' in n:
            for p in j['meshes'][n['mesh']]['primitives']:
                P = [tuple(sum(M[r][c] * q[c] for c in range(3)) + M[r][3] for r in range(3)) for q in acc(p['attributes']['POSITION'], 3)]
                I = [q[0] for q in acc(p['indices'], 1)]
                tris.setdefault(j['materials'][p['material']]['name'], []).extend(P[k] for k in I)
        for c in n.get('children', []): walk(c, M)
    for r in j['scenes'][0]['nodes']: walk(r, [[float(i == k) for k in range(4)] for i in range(4)])
    # two materials in the same plane flicker: where one covers the other, the covered triangle is dropped (wood wins over
    # white, then the material with the smaller triangles there: a detail painted on a bigger face)
    def plane(t):
        u, v = [t[1][i] - t[0][i] for i in range(3)], [t[2][i] - t[0][i] for i in range(3)]
        n = (u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]); l = sum(a*a for a in n) ** .5
        if l < 1e-9: return None
        n = [a / l for a in n]; return n, sum(n[i] * t[0][i] for i in range(3)), l / 2
    def inside(p, t, n):
        k = max(range(3), key=lambda i: abs(n[i])); a, b = [i for i in range(3) if i != k]
        s = [(t[i][a]-p[a])*(t[(i+1)%3][b]-p[b]) - (t[(i+1)%3][a]-p[a])*(t[i][b]-p[b]) for i in range(3)]
        return all(v > 1e-9 for v in s) or all(v < -1e-9 for v in s)
    TR = [(m, [tris[m][k:k+3] for k in range(0, len(tris[m]), 3)]) for m in tris]
    TR = [(m, t, plane(t)) for m, L2 in TR for t in L2]; drop = set()
    for i, (m, t, q) in enumerate(TR):
        if not q: continue
        S = [[sum(t[k][c] * w[k] for k in range(3)) for c in range(3)] for w in ((.34, .33, .33), (.7, .15, .15), (.15, .7, .15), (.15, .15, .7), (.45, .45, .1), (.45, .1, .45), (.1, .45, .45))]
        cov = [False] * len(S)
        for j, (m2, t2, q2) in enumerate(TR):
            if m2 == m or not q2 or j in drop or sum(q[0][k] * q2[0][k] for k in range(3)) < .999 or abs(q[1] - q2[1]) > 4e-4: continue
            win = m2 == 'wood' if 'wood' in (m, m2) and {m, m2} & {'carpetWhite', '_defaultMat'} else q2[2] < q[2]
            if win: cov = [c or inside(p, t2, q[0]) for c, p in zip(cov, S)]
        if any(cov): DUP.setdefault(name, []).append((m, round(q[2], 4), sum(cov)))
        if sum(cov) >= 6: drop.add(i)
        elif any(cov): TR[i] = (m, [tuple(p[c] - q[0][c] * .003 for c in range(3)) for p in t], None)  # partly covered: 1 cm behind
    tris = {}
    for i, (m, t, q) in enumerate(TR):
        if i not in drop: tris.setdefault(m, []).extend(t)
    A = [p for t in tris.values() for p in t]
    mn, mx = [min(p[k] for p in A) for k in range(3)], [max(p[k] for p in A) for k in range(3)]
    c = ((mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2)
    V, pts, I, G = {}, [], [], []
    for m in sorted(tris):
        n = 0
        for k in range(0, len(tris[m]), 3):
            t = []
            for p in tris[m][k:k + 3]:
                q = tuple(round((p[i] - c[i]) * 10000) for i in range(3))
                if q not in V: V[q] = len(pts); pts.append(q)
                t.append(V[q])
            if len(set(t)) == 3: I += t; n += 3
        if m not in mats: mats.append(m)
        G.append([mats.index(m), n])
    o = len(blob); blob += struct.pack('<%dh' % (3 * len(pts)), *[v for p in pts for v in p]); blob += struct.pack('<%dH' % len(I), *I)
    idx.append([name, o, len(pts), G, [round(mx[k] - mn[k], 3) for k in range(3)]])
open(os.path.join(root, 'assets/furniture.bin'), 'wb').write(blob)
json.dump({'mats': mats, 'i': idx}, open(os.path.join(root, 'assets/furniture.json'), 'w'), separators=(',', ':'))
import gzip
print(len(idx), 'models,', len(blob), 'bytes, gzip', len(gzip.compress(bytes(blob), 9)), mats)
print('coplanar faces fixed in:', {k: len(v) for k, v in DUP.items()})

#!/usr/bin/env python3
"""Adds the Office Pack (poly.pizza bundle) to the packed furniture, after tools/furniture_pack.py:
    python3 tools/office_pack.py "<folder with the .glb files>"   ->  assets/furniture.bin + assets/furniture.json
The list, sizes and turns are in tools/office.txt. Each model becomes points (int16) + triangles by colour, like the
Kenney kit; textures are read once per triangle and turned into flat colours; heavy models are simplified.
Needs: pip install numpy pillow fast-simplification"""
import io, json, os, re, struct, sys
import numpy as np
from PIL import Image
import fast_simplification as fs
SRC, R = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = 3.15  # the game's furniture scale: sizes in office.txt are metres in the game
J = json.load(open(R + '/assets/furniture.json')); blob = bytearray(open(R + '/assets/furniture.bin', 'rb').read())
J['i'] = [e for e in J['i'] if len(e) == 5]; J['mats'] = [m for m in J['mats'] if m[0] not in '#@']  # (a second run starts from the Kenney kit)
last = J['i'][-1]; blob = blob[:last[1] + last[2] * 6 + 2 * sum(g[1] for g in last[3])]
mats = J['mats']
F = {5126: 'f4', 5123: 'u2', 5125: 'u4', 5121: 'u1'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def mat(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    x, y, z, w = n.get('rotation', [0, 0, 0, 1]); M = np.eye(4)
    M[:3, :3] = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]]) * np.array(n.get('scale', [1, 1, 1]))
    M[:3, 3] = n.get('translation', [0, 0, 0]); return M
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
def hexc(c):  # 0..1 sRGB; black is lifted a little (it would be a hole in a lit room), steps of 12
    c = .1 + .9 * np.clip(c, 0, 1); v = (np.round(c * 255 / 12) * 12).clip(0, 255).astype(int); return '#%02x%02x%02x' % tuple(v)
def load(path):
    b = open(path, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); B = b[28 + L:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; n = NC[a['type']]; t = np.dtype('<' + F[a['componentType']])
        st = v.get('byteStride') or t.itemsize * n; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        r = np.lib.stride_tricks.as_strided(np.frombuffer(B, t, offset=o, count=(st * (a['count'] - 1)) // t.itemsize + n), (a['count'], n), (st, t.itemsize)).copy()
        return r.astype(float) / np.iinfo(t).max if a.get('normalized') else r
    img = {}
    def tex(m):
        t = m.get('pbrMetallicRoughness', {}).get('baseColorTexture')
        if not t: return None
        i = j['textures'][t['index']].get('source')
        if i is None: return None
        if i not in img:
            v = j['bufferViews'][j['images'][i]['bufferView']]; o = v.get('byteOffset', 0)
            img[i] = np.asarray(Image.open(io.BytesIO(B[o:o + v['byteLength']])).convert('RGB')) / 255.
        return img[i], t.get('texCoord', 0)
    out = []  # (points of a triangle, colour or material name)
    def walk(i, M):
        n = j['nodes'][i]; M = M @ mat(n)
        if 'mesh' in n:
            for p in j['meshes'][n['mesh']]['primitives']:
                P = acc(p['attributes']['POSITION']) @ M[:3, :3].T + M[:3, 3]
                I = acc(p['indices']).reshape(-1, 3).astype(int) if 'indices' in p else np.arange(len(P)).reshape(-1, 3)
                if np.linalg.det(M[:3, :3]) < 0: I = I[:, ::-1]
                m = j['materials'][p['material']]; f = np.array(m.get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1, 1])); t = tex(m)
                glass = m.get('alphaMode') == 'BLEND' and f[3] < .95
                if t is None: C = [hexc(srgb(f[:3]))] * len(I)
                else:
                    im, k = t; uv = acc(p['attributes']['TEXCOORD_%d' % k]); h, w = im.shape[:2]; C = []
                    for tr in I:
                        s = [(q @ uv[tr]) % 1 for q in np.array([[1/3]*3, [.6, .2, .2], [.2, .6, .2], [.2, .2, .6]])]
                        px = np.array([im[min(h - 1, int(v * h)), min(w - 1, int(u * w))] for u, v in s])
                        C.append(hexc(np.round(np.median(px, 0) * srgb(f[:3]) * 10) / 10))
                for tr, c in zip(I, C): out.append((P[tr], 'glass' if glass else c, m.get('name', '') if t is None else '*' + m.get('name', '')))
        for c in n.get('children', []): walk(c, M)
    for r in j['scenes'][j.get('scene', 0)]['nodes']: walk(r, np.eye(4))
    return out
def coplanar(T):
    """two colours in one plane flicker: the smaller triangle comes 1 cm forward"""
    A = np.array([t[0] for t in T]); n = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); l = np.linalg.norm(n, axis=1); ok = l > 1e-9; n[ok] /= l[ok, None]; d = (n * A[:, 0]).sum(1); c = np.array([hash(t[1]) for t in T]); k = 0
    mn, mx = A.min(1), A.max(1); mv = []
    for i in range(len(T)):
        if not ok[i]: continue
        m = ok & (c != c[i]) & (n @ n[i] > .999) & (abs(d - d[i]) < .004) & (l > l[i] * 1.02) & (mn < mx[i] + 1e-6).all(1) & (mx > mn[i] - 1e-6).all(1)
        if m.any(): mv.append(i)
    for i in mv: T[i] = (T[i][0] + n[i] * .009, *T[i][1:])
    return len(mv)
TWO = re.compile('Houseplant|Plant|Potted')
tot = 0
for ln in open(R + '/tools/office.txt', encoding='utf-8'):
    if not ln.strip() or ln[0] == '#': continue
    ln = ln.replace('Couch | Wide', 'Couch ! Wide'); c = [a.strip() for a in ln.split('|')] + [''] * 4
    file, name, turn, (ax, size), cap, rc = c[0].replace('!', '|'), c[1], int(c[2]), c[3].split(), int(c[4] or 0), dict(a.split('=') for a in c[5].split())
    T = load(os.path.join(SRC, file + '.glb')); rc.update({'*' + k: v for k, v in rc.items()}); A = np.array([t[0] for t in T])
    for _ in range(turn): A = np.stack([A[..., 2], A[..., 1], -A[..., 0]], -1)
    mn, mx = A.reshape(-1, 3).min(0), A.reshape(-1, 3).max(0); d = mx - mn
    if turn % 2 and ax in 'wd': ax = {'w': 'd', 'd': 'w'}[ax]  # (w and d are given for the model as it lies in its file)
    k = float(size) / d['whd'.index(ax)]; A = (A - [(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2]) * k
    T = [(a, (rc[t[2]] if rc[t[2]][0] in '#!' else '@' + rc[t[2]]) if t[2] in rc else t[1], t[2]) for a, t in zip(A, T)]
    if name.startswith('door'): T = [(t[0] * [1, 1, 1.7], *t[1:]) for t in T]  # a deeper frame: it covers the edges of the wall
    n0 = len(T)
    if cap and n0 > cap:
        O = []
        G = {}
        for t in T: G.setdefault(t[1], []).append(t[0])
        for m, L in G.items():
            P = np.round(np.array(L).reshape(-1, 3), 4); u, inv = np.unique(P, axis=0, return_inverse=True); f = inv.reshape(-1, 3); f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
            want = max(8, int(len(f) * cap / n0))
            if len(f) > 12: u, f = fs.simplify(u.astype(np.float32), f.astype(np.int32), target_count=want, agg=3)
            O += [(u[q].astype(float), m, '') for q in f]
        T = O
    cp = 0 if any(t[2][:1] == '*' for t in T) or name == 'notepad' else coplanar(T)  # (* from a texture: nothing overlaps there)
    if TWO.search(file): T += [(t[0][::-1], t[1], '') for t in T if (lambda h: h[0] == '#' and int(h[3:5], 16) > int(h[1:3], 16) + 10 and int(h[3:5], 16) > int(h[5:7], 16) + 10)(t[1])]
    if name == 'curtain': T += [(t[0][::-1], t[1], '') for t in T if t[1][0] == '@']  # (cloth is seen from both sides)
    V, pts, I, G, D = {}, [], [], [], {}
    for t in T: D.setdefault(t[1], []).append(t[0])
    for m in sorted(D):
        n = 0
        for tr in D[m]:
            q = []
            for p in tr:
                v = tuple(int(round(a / S * 10000)) for a in p)
                if v not in V: V[v] = len(pts); pts.append(v)
                q.append(V[v])
            if len(set(q)) == 3: I += q; n += 3
        if not n: continue
        if m not in mats: mats.append(m)
        G.append([mats.index(m), n])
    o = len(blob); blob += struct.pack('<%dh' % (3 * len(pts)), *[v for p in pts for v in p]); blob += struct.pack('<%dH' % len(I), *I)
    dim = [(max(p[q] for p in pts) - min(p[q] for p in pts)) / 10000 for q in range(3)]
    J['i'].append([name, o, len(pts), G, [round(v, 3) for v in dim], 1]); tot += len(I) // 3
    print('%-12s %5d -> %4d tris, %2d colours, %s m%s' % (name, n0, len(I) // 3, len(G), ' x '.join('%.2f' % (v * S) for v in dim), ', %d faces moved' % cp if cp else ''))
open(R + '/assets/furniture.bin', 'wb').write(blob); json.dump(J, open(R + '/assets/furniture.json', 'w'), separators=(',', ':'))
import gzip
print(len(J['i']), 'models,', tot, 'office triangles,', len(blob), 'bytes, gzip', len(gzip.compress(bytes(blob), 9)), len(mats), 'colours')

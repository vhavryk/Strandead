#!/usr/bin/env python3
"""Packs Kenney's Mini Shop 2.1 (CC0) for the supermarket into one model, assets/models/ic-shop.glb:
    python3 tools/shop_pack.py "<kit>/Models/GLB format"
One mesh per thing, its colours taken from the kit's texture into the vertices (COLOR_0, 0-255, not converted); the goods on
the shelves are a mesh of their own (name + "_g"), so the game can recolour them. Flat shaded in the game: no normals."""
import json, os, struct, sys
import numpy as np
from PIL import Image
src, root = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = ['shelf-boxes', 'shelf-bags', 'shelf-end', 'freezers-standing', 'freezer', 'cash-register', 'cash-register-self', 'display-bread',
         'display-fruit', 'display-cans', 'display-flowers', 'bottle-return', 'gacha-machine', 'clothing-rack', 'clothing-table',
         'mannequin', 'hand-truck', 'shopping-cart', 'shopping-basket']
im = np.asarray(Image.open(os.path.join(src, 'Textures/colormap.png')).convert('RGB')); H, W = im.shape[:2]
TY = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}
blob, bv, ac, meshes, nodes = b'', [], [], [], []
def put(a, kind, ct, **k):
    global blob
    ac.append(dict(bufferView=len(bv), componentType=ct, count=len(a), type=kind, **k))
    bv.append(dict(buffer=0, byteOffset=len(blob), byteLength=a.nbytes)); blob += a.tobytes(); blob += b'\0' * (-len(blob) % 4)
    return len(ac) - 1
for name in NAMES:
    b = open(os.path.join(src, name + '.glb'), 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); B = b[28 + L:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        t = np.dtype(TY[a['componentType']]); o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride', t.itemsize * n)
        return np.stack([np.frombuffer(B, t, n, o + s * q) for q in range(a['count'])])
    part = {'': [], '_g': []}
    def walk(i, M, deep):
        n = j['nodes'][i]; x, y, z, w = n.get('rotation', [0, 0, 0, 1]); T = np.eye(4)
        T[:3, :3] = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]]) * np.array(n.get('scale', [1, 1, 1]))
        T[:3, 3] = n.get('translation', [0, 0, 0]); M = M @ (np.array(n['matrix']).reshape(4, 4).T if 'matrix' in n else T)
        if 'mesh' in n:
            for p in j['meshes'][n['mesh']]['primitives']:
                I = acc(p['indices']).ravel(); P = acc(p['attributes']['POSITION'])[I] @ M[:3, :3].T + M[:3, 3]; U = acc(p['attributes']['TEXCOORD_0'])[I]
                C = im[np.clip((U[:, 1] * H).astype(int), 0, H - 1), np.clip((U[:, 0] * W).astype(int), 0, W - 1)]
                part['_g' if deep and name.startswith('shelf') else ''].append(np.concatenate([P.round(4), C], 1))
        for c in n.get('children', []): walk(c, M, deep + 1)
    for r in j['scenes'][0]['nodes']: walk(r, np.eye(4), 0)
    tot = 0
    for suf, A in part.items():
        if not A: continue
        X, ix = np.unique(np.concatenate(A), axis=0, return_inverse=True); ix = ix.reshape(-1, 3)
        ix = ix[(ix[:, 0] != ix[:, 1]) & (ix[:, 1] != ix[:, 2]) & (ix[:, 0] != ix[:, 2])].ravel()
        P = X[:, :3].astype('<f4'); C = np.concatenate([X[:, 3:], np.full((len(X), 1), 255)], 1).astype('u1'); tot += len(ix) // 3
        pr = dict(attributes=dict(POSITION=put(P, 'VEC3', 5126, min=P.min(0).tolist(), max=P.max(0).tolist()), COLOR_0=put(C, 'VEC4', 5121, normalized=True)),
                  indices=put(ix.astype('<u2'), 'SCALAR', 5123), material=0)
        nodes.append(dict(mesh=len(meshes), name=name + suf)); meshes.append(dict(primitives=[pr], name=name + suf))
    print(name, tot)
J = dict(asset=dict(version='2.0', copyright='Mini Shop 2.1 by Kenney, CC0'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes,
         materials=[dict(name='shop', pbrMetallicRoughness=dict(metallicFactor=0))], accessors=ac, bufferViews=bv, buffers=[dict(byteLength=len(blob))])
t = json.dumps(J, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); D = os.path.join(root, 'assets/models/')
open(D + 'ic-shop.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(blob)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
o = json.load(open(D + 'order.json'))
if 'ic-shop' not in o: o.append('ic-shop'); json.dump(o, open(D + 'order.json', 'w'))

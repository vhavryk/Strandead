#!/usr/bin/env python3
"""The simpler copies (LOD) of the trees: python3 tools/tree_lods.py <folder of the user's Lumi-Nature *.glb>
-> assets/models/pf-*_1.glb, order.json. LOD1 of the same tree, made 1 / (height of its LOD0) as big, as tools/polya_trees.py did with
LOD0, so a copy stands exactly in its tree; the linear colours there as seen on the screen here. LOD2 (57-232 triangles) looks too
different from the tree: one saw the change from the car (the user, 1.1.2027), so it is not used."""
import json, os, struct, sys
import numpy as np
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'models')
NAMES = {'Birch': 'pf-birch', 'Oak': 'pf-oak', 'ScotsPine': 'pf-pine', 'WindPine': 'pf-pine2', 'Spruce': 'pf-spruce', 'SpruceYoung': 'pf-spruce2'}
DT = {5126: ('f4', 4), 5123: ('u2', 2), 5125: ('u4', 4), 5121: ('u1', 1)}
K = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}
def rd(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + n]), b[28 + n:]
def ac(j, B, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; d, s = DT[a['componentType']]; k = K[a['type']]
    o, st = v.get('byteOffset', 0) + a.get('byteOffset', 0), v.get('byteStride', s * k)
    return np.array([np.frombuffer(B, '<' + d, k, o + q * st) for q in range(a['count'])])
def mesh(j, B, m):
    p = j['meshes'][m]['primitives'][0]; a = p['attributes']; P = ac(j, B, a['POSITION'])
    I = ac(j, B, p['indices']).ravel().astype(int) if 'indices' in p else np.arange(len(P))
    return P.astype(float), ac(j, B, a['NORMAL']).astype(float), ac(j, B, a['COLOR_0'])[:, :3], I
def srgb(c):
    c = c / 255
    return np.round(255 * np.where(c < .0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - .055)).astype('u1')
def put(name, P, N, C, I):
    V = np.zeros(len(P), dtype=[('p', '<f4', 3), ('n', '<f4', 3), ('c', 'u1', 4)])
    V['p'], V['n'], V['c'][:, :3], V['c'][:, 3] = P, N, C, 255
    V, ix = np.unique(V[I], return_inverse=True)
    parts = [V['p'].tobytes(), V['n'].tobytes(), V['c'].tobytes(), ix.astype('<u2').tobytes()]
    views, buf = [], b''
    for q in parts:
        views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(q)}); buf += q + b'\0' * (-len(q) % 4)
    n = len(V)
    js = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': name}],
          'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'COLOR_0': 2}, 'indices': 3, 'material': 0}]}],
          'materials': [{'name': 'tree', 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 1}}],
          'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': n, 'type': 'VEC3', 'min': V['p'].min(0).tolist(), 'max': V['p'].max(0).tolist()},
                        {'bufferView': 1, 'componentType': 5126, 'count': n, 'type': 'VEC3'}, {'bufferView': 2, 'componentType': 5121, 'normalized': True, 'count': n, 'type': 'VEC4'},
                        {'bufferView': 3, 'componentType': 5123, 'count': len(ix), 'type': 'SCALAR'}], 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}
    t = json.dumps(js, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    b = struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(buf)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(buf), b'BIN\0') + buf
    open(os.path.join(D, name + '.glb'), 'wb').write(b)
    print(name, len(ix) // 3, 'triangles', n, 'corners', len(b), 'bytes')
made = []
for k, name in NAMES.items():
    if not os.path.exists(os.path.join(sys.argv[1], k + '-low-poly.glb')): continue
    j, B = rd(os.path.join(sys.argv[1], k + '-low-poly.glb'))
    h = mesh(j, B, 0)[0][:, 1].max()
    if name == 'pf-birch':  # (the user's new birch, 2.1.2027: 449 / 258 triangles; the tree itself comes from his file too)
        P, N, C, I = mesh(j, B, 0); put(name, P / h, N, srgb(C), I); made.append(name)
    P, N, C, I = mesh(j, B, 0); P0, N0, C0, I0 = mesh(*rd(os.path.join(D, name + '.glb')), 0)
    print(name, 'LOD0 against ours: corners', np.abs(P[I] / h - P0[I0]).max().round(5) if len(I) == len(I0) else 'other order', 'colours', np.abs(srgb(C)[I].astype(int) - C0[I0]).max() if len(I) == len(I0) else '-')
    for l in (1,):
        P, N, C, I = mesh(j, B, l)
        put(f'{name}_{l}', P / h, N, srgb(C), I); made.append(f'{name}_{l}')
p = os.path.join(D, 'order.json'); L = [n for n in json.load(open(p)) if n not in made] + made
json.dump(L, open(p, 'w'))

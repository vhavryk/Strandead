#!/usr/bin/env python3
"""The user's leafy tree (Quaternius, "Tree", 1.1.2027, in place of the birches) as a model of this game, its shape and colours as they are:
python3 tools/leafy_tree.py path/to/tree.glb -> assets/models/pf-leafy.glb, order.json. 1 m high, the foot of the trunk at 0, 0, the two
plain colours of its materials (linear there, as seen on the screen here) at the corners."""
import json, os, struct, sys
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'models')
b = open(sys.argv[1], 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
J, B = json.loads(b[20:20 + n]), b[28 + n:]
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]
    f, s = {5126: ('f', 4), 5123: ('H', 2), 5125: ('I', 4)}[a['componentType']]
    k = {'SCALAR': 1, 'VEC3': 3}[a['type']]
    o, st = v.get('byteOffset', 0) + a.get('byteOffset', 0), v.get('byteStride', s * k)
    return [struct.unpack_from('<%d%s' % (k, f), B, o + q * st) for q in range(a['count'])]
up = lambda p: (p[0], p[2], -p[1])  # (its node stands it up: z is the height)
V, N, C, X = [], [], [], []
for p in J['meshes'][0]['primitives']:
    c = J['materials'][p['material']]['pbrMetallicRoughness']['baseColorFactor'][:3]
    c = bytes(round(255 * (12.92 * q if q < .0031308 else 1.055 * q ** (1 / 2.4) - .055)) for q in c) + b'\xff'
    X += [i[0] + len(V) for i in acc(p['indices'])]
    P = [up(q) for q in acc(p['attributes']['POSITION'])]
    V += P; N += [up(q) for q in acc(p['attributes']['NORMAL'])]; C += [c] * len(P)
y0, y1 = min(p[1] for p in V), max(p[1] for p in V)
h = y1 - y0
foot = [p for p in V if p[1] < y0 + .02 * h]
fx, fz = [(min(p[a] for p in foot) + max(p[a] for p in foot)) / 2 for a in (0, 2)]
V = [((p[0] - fx) / h, (p[1] - y0) / h, (p[2] - fz) / h) for p in V]
views, buf = [], b''
for q in (b''.join(struct.pack('<3f', *p) for p in V), b''.join(struct.pack('<3f', *p) for p in N), b''.join(C), struct.pack('<%dH' % len(X), *X)):
    views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(q)}); buf += q + b'\0' * (-len(q) % 4)
js = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': 'pf-leafy'}],
      'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'COLOR_0': 2}, 'indices': 3, 'material': 0}]}],
      'materials': [{'name': 'tree', 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 1}}],
      'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(V), 'type': 'VEC3', 'min': [min(p[a] for p in V) for a in range(3)], 'max': [max(p[a] for p in V) for a in range(3)]},
                    {'bufferView': 1, 'componentType': 5126, 'count': len(V), 'type': 'VEC3'},
                    {'bufferView': 2, 'componentType': 5121, 'normalized': True, 'count': len(V), 'type': 'VEC4'},
                    {'bufferView': 3, 'componentType': 5123, 'count': len(X), 'type': 'SCALAR'}], 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}
j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(os.path.join(D, 'pf-leafy.glb'), 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(buf)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(buf), b'BIN\0') + buf)
p = os.path.join(D, 'order.json'); L = json.load(open(p))
if 'pf-leafy' not in L: L.append('pf-leafy')
json.dump(L, open(p, 'w'))
w = [max(p[a] for p in V) - min(p[a] for p in V) for a in (0, 2)]
print(len(X) // 3, 'triangles,', len(V), 'corners, width', [round(q, 3) for q in w], 'x range', round(min(p[0] for p in V), 3), round(max(p[0] for p in V), 3))

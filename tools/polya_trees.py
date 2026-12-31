#!/usr/bin/env python3
"""The six trees of the user's own game polya-flight (github.com/vhavryk/polya-flight) as models of this game:
python3 tools/polya_trees.py path/to/polya-flight/index.html -> assets/models/pf-*.glb, order.json.
There a tree is a row of triangle corners of 12 bytes: x y z (int16 / 12000, the tree is 1 high), colour, normal."""
import base64, json, os, struct, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(root, 'assets', 'models')
NAMES = {'Oak': 'pf-oak', 'Birch': 'pf-birch', 'ScotsPine': 'pf-pine', 'WindPine': 'pf-pine2', 'Spruce': 'pf-spruce', 'SpruceYoung': 'pf-spruce2'}
s = open(sys.argv[1], encoding='utf-8').read()
i = s.index('Object.entries({"Fescue"') + len('Object.entries(')
o = json.loads(s[i:s.index('}))', i) + 1])
for k, name in NAMES.items():
    d = base64.b64decode(o[k][1])
    V, X = {}, []
    for q in range(len(d) // 12):
        X.append(V.setdefault(d[q * 12:q * 12 + 12], len(V)))
    pos = b''.join(struct.pack('<3f', *(v / 12000 for v in struct.unpack('<3h', c[:6]))) for c in V)
    col = b''.join(c[6:9] + b'\xff' for c in V)
    # (bytes 0..255 are -1..1 there)
    nor = b''.join(struct.pack('<3f', *(b / 127.5 - 1 for b in c[9:12])) for c in V)
    idx = struct.pack('<%dH' % len(X), *X)
    idx += b'\0' * (-len(idx) % 4)
    P = [struct.unpack('<3f', pos[a * 12:a * 12 + 12]) for a in range(len(V))]
    views, buf = [], b''
    for b in (pos, nor, col, idx):
        views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(b)})
        buf += b
    js = {
        'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': name}],
        'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'COLOR_0': 2}, 'indices': 3, 'material': 0}]}],
        'materials': [{'name': 'tree', 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 1}}],
        'accessors': [
            {'bufferView': 0, 'componentType': 5126, 'count': len(V), 'type': 'VEC3', 'min': [min(p[a] for p in P) for a in range(3)], 'max': [max(p[a] for p in P) for a in range(3)]},
            {'bufferView': 1, 'componentType': 5126, 'count': len(V), 'type': 'VEC3'},
            {'bufferView': 2, 'componentType': 5121, 'normalized': True, 'count': len(V), 'type': 'VEC4'},
            {'bufferView': 3, 'componentType': 5123, 'count': len(X), 'type': 'SCALAR'}],
        'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}
    j = json.dumps(js, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    g = struct.pack('<4sII', b'glTF', 2, 20 + len(j) + 8 + len(buf)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(buf), b'BIN\0') + buf
    open(os.path.join(D, name + '.glb'), 'wb').write(g)
    print(name, len(X) // 3, 'triangles', len(V), 'corners', len(g), 'bytes')
p = os.path.join(D, 'order.json')
L = [n for n in json.load(open(p)) if not n.startswith(('nat-', 'pf-'))] + list(NAMES.values())
json.dump(L, open(p, 'w'))

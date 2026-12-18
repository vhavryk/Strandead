#!/usr/bin/env python3
"""The cryo capsule ("Alien Computer" by sirkitree, poly.pizza, tools/cryopod.glb) -> assets/furniture.bin + .json
    python3 tools/cryopod.py      (after tools/office_pack.py, before tools/halls.py)
The front screen of the model becomes glass with a bunk and cold light behind it, the back one a monitor with the sleeper's
pulse. Pieces: cryopod (shell), cryoglass, cryoglassup (lifted), cryoscreen1-8 (monitor + number plate; 7 is the hero's: alarm)"""
import json, math, os, struct
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = 3.15; H = 3.3  # height in metres
J = json.load(open(R + '/assets/furniture.json')); blob = bytearray(open(R + '/assets/furniture.bin', 'rb').read())
J['i'] = [e for e in J['i'] if not e[0].startswith('cryo')]; l = J['i'][-1]; blob = blob[:l[1] + l[2] * 6 + 2 * sum(g[1] for g in l[3])]
b = open(R + '/tools/cryopod.glb', 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); B = b[28 + L:]
def acc(i, f, n):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); t = struct.calcsize('<' + f) * n; st = v.get('byteStride', t)
    return [struct.unpack_from('<%d%s' % (n, f), B, o + st * k) for k in range(a['count'])]
PR = j['meshes'][0]['primitives']; raw = [acc(p['attributes']['POSITION'], 'f', 3) for p in PR]; al = [p for q in raw for p in q]
mn, mx = [min(p[k] for p in al) for k in range(3)], [max(p[k] for p in al) for k in range(3)]; K = H / (mx[1] - mn[1])
T3 = lambda p: ((p[0] - (mn[0] + mx[0]) / 2) * K, (p[1] - mn[1]) * K, (p[2] - (mn[2] + mx[2]) / 2) * K)
tris = []  # (mat, a, b, c)
for p, q in zip(PR, raw):
    I = [i[0] for i in acc(p['indices'], {5123: 'H', 5125: 'I'}[j['accessors'][p['indices']]['componentType']], 1)]
    tris += [(p['material'], *[T3(q[i]) for i in I[k:k + 3]]) for k in range(0, len(I), 3)]
glass = [t for t in tris if t[0] == 2 and t[1][2] > 0]; mon = [t for t in tris if t[0] == 2 and t[1][2] < 0]
def add(name, T):
    V, pts, I, G, D = {}, [], [], [], {}
    for t in T: D.setdefault(t[0], []).append(t[1:])
    for m in D:
        if m not in J['mats']: J['mats'].append(m)
        n = 0
        for tr in D[m]:
            for p in tr:
                v = tuple(int(round(a / S * 10000)) for a in p)
                if v not in V: V[v] = len(pts); pts.append(v)
                I.append(V[v]); n += 1
        G.append([J['mats'].index(m), n])
    o = len(blob); blob.extend(struct.pack('<%dh' % (3 * len(pts)), *[v for p in pts for v in p])); blob.extend(struct.pack('<%dH' % len(I), *I))
    J['i'].append([name, o, len(pts), G, [round((max(p[q] for p in pts) - min(p[q] for p in pts)) / 10000, 3) for q in range(3)], 1]); print(name, len(I) // 3, 'triangles', [round(v * S, 2) for v in J['i'][-1][4]])
def box(x, y, z, w, h, d, c):
    v = lambda i: (x + (w if i & 1 else -w) / 2, y + (h if i & 2 else -h) / 2, z + (d if i & 4 else -d) / 2); o = []
    for a, b, e, f in ((4, 5, 7, 6), (1, 0, 2, 3), (5, 1, 3, 7), (0, 4, 6, 2), (6, 7, 3, 2), (0, 1, 5, 4)): o += [(c, v(a), v(b), v(e)), (c, v(a), v(e), v(f))]
    return o
# ---- the shell: outside as in the model, inside a pale blue lining (the back of every outer face) ----
shell = []
for m, a, b_, c in tris:
    if m != 2: shell += [(('#dfe8ee', '!52e0ff')[m], a, b_, c), ('#86b4d2', c, b_, a)]
shell += [('#0c1420', *t[1:]) for t in mon] + [('#86b4d2', *t[:0:-1]) for t in mon]
shell += box(0, .34, .1, 1.35, .3, 1.9, '#5f7f96') + box(0, .51, .1, 1.1, .05, 1.1, '!c9f2ff')                  # plinth with a light in it
shell += box(0, 1.75, -.62, 1.25, 2.3, .16, '#eef5f9') + box(0, 2.45, -.5, .7, .42, .1, '#4f9fd0')             # bunk and headrest
shell += [t for s in (-1, 1) for t in box(s * .56, 1.75, -.5, .07, 2.1, .1, '!7fdcff')]                         # two light tubes
shell += box(0, H + .2, .35, .95, .5, .16, '#33475c') + box(0, H, .35, .5, .12, .3, '#33475c')                   # the plate for the number
add('cryopod', shell)
# ---- glass and its shine ----
P = [p for t in glass for p in t[1:]]; up = max(P, key=lambda p: p[1]); ys = sorted({round(p[1], 4) for p in P}); hy, hz = up[1], up[2]
def plane(T):  # the big flat part: foot and head of the middle line, half width
    Q = [p for t in T for p in t[1:]]; w = max(abs(p[0]) for p in Q); W = [p for p in Q if abs(abs(p[0]) - w) < .01]; lo, hi = min(W, key=lambda p: p[1]), max(Q, key=lambda p: p[1]); return lo, hi, w
def on(T, out, u, v):  # point on the panel: u across, v from the foot up (metres), moved out of it
    lo, hi, w = plane(T); d = (hi[1] - lo[1], hi[2] - lo[2]); l = math.hypot(*d); dy, dz = d[0] / l, d[1] / l; s = 1 if lo[2] > 0 else -1
    ny, nz = (-dz, dy) if dy * s > 0 else (dz, -dy); return (u * s, lo[1] + dy * v + ny * out, lo[2] + dz * v + nz * out)
def quad(T, c, out, *uv): p = [on(T, out, *q) for q in uv]; return [(c, p[0], p[1], p[2]), (c, p[0], p[2], p[3])]
G = [('glass', *t[1:]) for t in glass]
for u in (-.35, .02): G += quad(glass, 'glass', .02, (u, .5), (u + (.22 if u < 0 else .09), .5), (u + (.62 if u < 0 else .49), 1.7), (u + .4, 1.7))
add('cryoglass', G)
A = math.radians(82); rot = lambda p: (p[0], hy + (p[1] - hy) * math.cos(A) + (p[2] - hz) * math.sin(A), hz - (p[1] - hy) * math.sin(A) + (p[2] - hz) * math.cos(A))
add('cryoglassup', [(t[0], *map(rot, t[1:])) for t in G] + [(c, *map(rot, t)) for s in (-1, 1) for c, *t in quad(glass, '#6f8290', .03, (s * .7 - .04, .2), (s * .7 + .04, .2), (s * .7 + .04, 2.2), (s * .7 - .04, 2.2)) + quad(glass, '#6f8290', -.03, (s * .7 + .04, .2), (s * .7 - .04, .2), (s * .7 - .04, 2.2), (s * .7 + .04, 2.2))])
# ---- monitors ----
SEG = {1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg'}
def digit(n, x, y, h, put):  # seven segments, left bottom corner x y
    w, t = h * .55, h * .14; R_ = {'a': (0, h - t, w, t), 'g': (0, h / 2 - t / 2, w, t), 'd': (0, 0, w, t), 'f': (0, h / 2, t, h / 2), 'b': (w - t, h / 2, t, h / 2), 'e': (0, 0, t, h / 2), 'c': (w - t, 0, t, h / 2)}
    for s in SEG[n]: a, b, c, d = R_[s]; put(x + a, y + b, c, d)
for n in range(1, 9):
    al = n == 7; c, dim = ('!ff4a3a', '!7a2018') if al else ('!5dffa0', '!1d6a58'); T = []
    rect = lambda c, x, y, w, h, o=.02: T.extend(quad(mon, c, o, (x, y), (x + w, y), (x + w, y + h), (x, y + h)))
    digit(n, -.5, 1.72, .46, lambda *r: rect('!ff4a3a' if al else '!7fe8ff', *r))
    for i, w in enumerate((.62, .45, .55)): rect('!3a6f8a', -.1, 2.08 - i * .16, w, .07)                           # lines of "text"
    for k in range(5): rect('!173446', -.58, .72 + k * .2, 1.16, .012)                                             # the pulse on a grid
    E = [(-.58, 1.1), (.58, 1.1)] if al else [(-.58, 1.1), (-.34, 1.1), (-.27, 1.2), (-.2, 1.1), (-.12, 1.1), (-.05, .85), (.04, 1.55), (.13, .78), (.2, 1.1), (.32, 1.1), (.4, 1.24), (.48, 1.1), (.58, 1.1)]
    for (x0, y0), (x1, y1) in zip(E, E[1:]):
        l = math.hypot(x1 - x0, y1 - y0); a, b_ = -(y1 - y0) / l * .022, (x1 - x0) / l * .022; T += quad(mon, c, .025, (x0 - a, y0 - b_), (x1 - a, y1 - b_), (x1 + a, y1 + b_), (x0 + a, y0 + b_))
    for i in range(3):                                                                                             # cold, air, power
        f = (.1, .16, .5)[i] if al else (.92, .8 - n % 3 * .1, .6 + n % 4 * .1)[i]; y = .46 - i * .15; rect('!173446', -.58, y, 1.16, .09); rect(dim if al else ('!7fe8ff', '!5dffa0', '!ffd257')[i], -.58, y, 1.16 * f, .09, .035)
    if al:                                                                                                         # a warning sign in place of a heart
        p = [on(mon, .025, *q) for q in ((.2, 1.32), (.52, 1.32), (.36, 1.6))]; T.append(('!ffd257', *p)); p = [on(mon, .03, *q) for q in ((.345, 1.42), (.375, 1.42), (.375, 1.53), (.345, 1.53))]; T += [('!2a1208', *p[:3]), ('!2a1208', p[0], p[2], p[3])]
    digit(n, -.1, H + .05, .34, lambda x, y, w, h: T.extend([(('!ff4a3a' if al else '!7fe8ff'), (x, y, .44), (x + w, y, .44), (x + w, y + h, .44)), (('!ff4a3a' if al else '!7fe8ff'), (x, y, .44), (x + w, y + h, .44), (x, y + h, .44))]))
    # both triangles must look away from the capsule
    add('cryoscreen%d' % n, [t if ((t[2][0]-t[1][0]) * (t[3][1]-t[1][1]) - (t[2][1]-t[1][1]) * (t[3][0]-t[1][0])) * (1 if t[1][2] > 0 else -1) > 0 else (t[0], t[1], t[3], t[2]) for t in T])
open(R + '/assets/furniture.bin', 'wb').write(blob); json.dump(J, open(R + '/assets/furniture.json', 'w'), separators=(',', ':'))

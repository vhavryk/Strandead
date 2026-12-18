#!/usr/bin/env python3
"""The rooms of the named characters (and the cryo centre):  python3 tools/halls.py  ->  assets/halls.json
Furniture of the Office Pack and the Kenney kit with coordinates written by hand, in metres from the middle of the hall
(x to the east, z to the south). Turns: 0 looks south, 1 east, 2 north, 3 west. The script checks that nothing overlaps or
blocks the characters, the things to take and the door, and that the hero can walk everywhere."""
import json, math, os, struct, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PK = json.load(open(R + '/assets/furniture.json')); BIN = open(R + '/assets/furniture.bin', 'rb').read()
S, GAP = 3.15, .38
IX = {}
for i, e in enumerate(PK['i']): assert e[0] not in IX, e[0]; IX[e[0]] = i
DIM = {e[0]: [v * S for v in e[4]] for e in PK['i']}
W, T, D = (lambda n: DIM[n][0]), (lambda n: DIM[n][1]), (lambda n: DIM[n][2])
_top = {}
DIM['poster'] = [1.75, 1.2, .04]; DIM['window'] = [2.7, 3.3, .3]  # (drawn by the game, not models of the packs)
def top(n):
    """the height of the board things stand on: the highest big level face"""
    if n in _top: return _top[n]
    e = PK['i'][IX[n]]; P = [struct.unpack_from('<3h', BIN, e[1] + 6 * k) for k in range(e[2])]; o = e[1] + 6 * e[2]; N = sum(g[1] for g in e[3]); I = struct.unpack_from('<%dH' % N, BIN, o); A = {}
    for k in range(0, N, 3):
        a, b, c = (P[i] for i in I[k:k + 3])
        if max(a[1], b[1], c[1]) - min(a[1], b[1], c[1]) < 40: y = round(max(a[1], b[1], c[1]) / 60); A[y] = A.get(y, 0) + abs((b[0]-a[0])*(c[2]-a[2]) - (b[2]-a[2])*(c[0]-a[0]))
    big = max(A.values()); _top[n] = max(y for y, v in A.items() if v > big * .35) * 60 * S / 10000; return _top[n]
def turn(u, v, r):
    for _ in range(r % 4): u, v = v, -u
    return u, v

class Hall:
    def __init__(s, id, hx, hz, door, keep, posters=1):
        s.id, s.hx, s.hz, s.door, s.keep, s.f, s.w, s.b, s.free = id, hx, hz, door, keep, [], [], [], set()
    def put(s, n, x, z, r=0, y=0, free=0):
        assert n in DIM, n
        s.f.append((n, x, z, r % 4, y))
        if free: s.free.add(len(s.f) - 1)
    def grp(s, x, z, r, L):
        for n, u, v, q, y in L:
            a, b = turn(u, v, r); s.put(n, x + a, z + b, r + q, y)
    def wall(s, side, n, p, y=0, off=0):  # with its back to a wall: p along it
        g = (.27 if y > 1.2 else GAP) + D(n) / 2 + off
        s.put(n, *{'N': (p, -s.hz + g, 0), 'S': (p, s.hz - g, 2), 'W': (-s.hx + g, p, 1), 'E': (s.hx - g, p, 3)}[side], y)
    def window(s, side, p, y=1.9):  # daylight behind blinds
        s.wall(side, 'window', p, y); g = .27
        x, z, q = {'N': (p, -s.hz + g, 0), 'S': (p, s.hz - g, 2), 'W': (-s.hx + g, p, 1), 'E': (s.hx - g, p, 3)}[side]; a, b = turn(0, .04, q); w = lambda l, t: (t, l) if q % 2 else (l, t)
        for dy, c in ((1.0, '#cfe9f8'), (2.3, '#a9d6f5')): l, t = w(2.5, .05); s.box(x + a, y + dy, z + b, l, 1.3, t, c, 1)
        a, b = turn(0, .08, q); l, t = w(2.8, .16); s.box(x + a, y + .28, z + b, l, .14, t, '#f2f2ee')
        a, b = turn(0, .2, q); s.put('blinds', x + a, z + b, q, y + .06, 1)
    def on(s, side, base, n, p, off=0, v=None, r=0):  # on a piece that stands at a wall
        g = GAP + (D(base) / 2 if v is None else v)
        x, z, q = {'N': (p, -s.hz + g, 0), 'S': (p, s.hz - g, 2), 'W': (-s.hx + g, p, 1), 'E': (s.hx - g, p, 3)}[side]
        s.put(n, x, z, q + r, top(base))
    def fill(s, side, base, p):  # books and small things on the shelves of a bookcase at a wall
        e = PK['i'][IX[base]]; P = [struct.unpack_from('<3h', BIN, e[1] + 6 * k) for k in range(e[2])]; o = e[1] + 6 * e[2]; N = sum(g[1] for g in e[3]); I = struct.unpack_from('<%dH' % N, BIN, o); B = {}
        for k in range(0, N, 3):
            a, b, c = (P[i] for i in I[k:k + 3])
            if max(a[1], b[1], c[1]) - min(a[1], b[1], c[1]) > 20 or (b[2]-a[2])*(c[0]-a[0]) - (b[0]-a[0])*(c[2]-a[2]) < 4e5: continue  # level, looking up, big
            y = round(a[1] * S / 10000, 2); q = B.setdefault(y, [9, -9]); X = [v[0] * S / 10000 for v in (a, b, c)]; q[0], q[1] = min(q[0], *X), max(q[1], *X)
        L = ['books', 'obooks', 'books', 'fern', 'books', 'cactus', 'obooks', 'box1']; n = 0
        for y, (u0, u1) in sorted(B.items()):
            if y < .05 or y > 2.6: continue
            u = u0 + .4
            while u < u1 - .3:
                w = L[(n * 3 + n // 3) % 7]; n += 1
                if y + T(w) < 2.75 and not any(y + T(w) > v > y + .05 for v in B): x = (GAP if T(base) else 0) + D(base) / 2; v, z, q = {'N': (p + u, -s.hz + x, 0), 'S': (p - u, s.hz - x, 2), 'W': (-s.hx + x, p - u, 1), 'E': (s.hx - x, p + u, 3)}[side]; s.put(w, v, z, q, y)
                u += .78
    def part(s, x1, z1, x2, z2, doors=()):  # a 4 m partition along x or z, with openings (from, to)
        ax = abs(x2 - x1) > abs(z2 - z1); a, b = (x1, x2) if ax else (z1, z2); q = a
        for d0, d1 in sorted(doors) + [(b, b)]:
            if d0 - q > .05: c, l = (q + d0) / 2, d0 - q; s.w.append((c, z1, l, .3, 0) if ax else (x1, c, .3, l, 0))
            if d1 > d0: c, l = (d0 + d1) / 2, d1 - d0; s.w.append((c, z1, l, .3, 1) if ax else (x1, c, .3, l, 1))
            q = d1
    def box(s, x, y, z, w, h, d, c, lit=0): s.b.append((round(x, 2), round(y, 2), round(z, 2), w, h, d, c, lit))
    def hang(s, n, x, z, y=3.1):  # a lamp over a table: its cable goes up to the ceiling
        s.put(n, x, z, 0, y); s.box(x, (y + T(n) + 8) / 2, z, .05, 8 - y - T(n) + .05, .05, '#33363d')
    # groups
    def station(s, x, z, r, desk='desk1', mon='imac', chair='ochair', ex=('pencils', 'deskphone', 'paper1')):
        y = top(desk); w = W(desk); L = [(desk, 0, 0, 0, 0)]
        mv = -D(desk) / 2 + (D(mon) / 2 + .12 if mon != 'pc' else .62)
        L.append((mon, 0 if mon != 'pc' else .25, mv, 0, y))
        if mon != 'pc': L += [('keys', 0, .22 if D(desk) > 1.2 else .3, 0, y), ('omouse', .56, .25, 0, y)]
        spots = [(-w / 2 + .3, -.35), (w / 2 - .36, -.3), (-w / 2 + .42, .3), (w / 2 - .3, .42)]
        if mon == 'pc': spots = [(-w / 2 + .28, -.3), (-w / 2 + .3, .35)]
        for e, (u, v) in zip(ex, spots):
            if e: L.append((e, u, v, 0, y))
        if chair: L.append((chair, 0, D(desk) / 2 + D(chair) / 2 - .2, 2, 0))
        s.grp(x, z, r, L)
    def lounge(s, x, z, r, sofa='couch', tab='coffeetable', seat=None, rug='orug', ex=('magazine', 'mug')):  # x,z: the middle of the sofa's back
        d = D(sofa); L = [(sofa, 0, d / 2, 0, 0), (tab, 0, d + .75 + D(tab) / 2, 0, 0)]
        if rug: L.insert(0, (rug, 0, d + .9, 0, 0))
        if len(ex) > 0: L.append((ex[0], -.45, d + .75 + D(tab) / 2, 0, top(tab)))
        if len(ex) > 1: L.append((ex[1], .4, d + .65 + D(tab) / 2, 1, top(tab)))
        if seat: L.append((seat, W(sofa) / 2 + D(seat) / 2 + .15, d + .75 + D(tab) / 2, 3, 0))
        s.grp(x, z, r, L)
    def meeting(s, x, z, r, tab='roundtable', chair='chairModernCushion', n=4, ex=()):
        t = top(tab); s.put(tab, x, z, r)
        if tab == 'roundtable':
            for k in range(4): a, b = turn(0, -W(tab) / 2 - .05, k); s.put(chair, x + a, z + b, k)
        else:
            for u in ([-.65, .65] if n >= 4 else [0]):
                for v, q in ((-1, 0), (1, 2)): a, b = turn(u, v * (D(tab) / 2 + .22), r); s.put(chair, x + a, z + b, r + q)
        for e, u, v in ex: a, b = turn(u, v, r); s.put(e, x + a, z + b, r, t)
    def exits(s, ext=1):  # the sign over the door, a fire extinguisher beside it
        hx, hz = s.hx, s.hz
        if s.door == 'N': s.wall('N', 'exit', 0, 3.42); s.wall('N', 'ext', 3.6, 0); s.wall('N', 'lswitch', -3.4, 1.6)
        if s.door == 'W': s.wall('W', 'exit', 0, 3.42); s.wall('W', 'ext', 3.6, 0); s.wall('W', 'lswitch', -3.4, 1.6)
        if s.door == 'E': s.wall('E', 'exit', 0, 3.42); s.wall('E', 'ext', -3.6, 0); s.wall('E', 'lswitch', 2.75, 1.6)

H = []
exec(open(R + '/tools/halls_plan.py', encoding='utf-8').read())

# ---- checks and output ----
class Box:
    def __init__(s, x, z, w, d, y0, y1, n): s.x, s.z, s.w, s.d, s.y0, s.y1, s.n = x, z, w / 2, d / 2, y0, y1, n
def circles(b):
    L, q = max(b.w, b.d), min(b.w, b.d); r = max(.3, min(q, 1.0))
    nl = 1 if L - q < .25 else max(2, math.ceil(2 * (L - r) / (1.3 * r)) + 1); ns = 1 if q - r < .2 else max(2, math.ceil(2 * (q - r) / (1.3 * r)) + 1); o = []
    for i in range(nl):
        for j in range(ns):
            a = 0 if nl == 1 else -(L - r) + 2 * (L - r) * i / (nl - 1); c = 0 if ns == 1 else -(q - r) + 2 * (q - r) * j / (ns - 1)
            o.append((b.x + (a if b.w >= b.d else c), b.z + (c if b.w >= b.d else a), r))
    return o
FLAT = lambda n: n.startswith('rug') or n in ('orug', 'oround')
SEAT = lambda n: n.startswith(('chair', 'stool', 'ochair', 'execchair'))
bad, out, used = 0, {}, set()
for h in H:
    B = []
    for n, x, z, r, y in h.f:
        if n == 'blinds' or n.startswith(('cryog', 'cryos')): continue
        w, d = (D(n), W(n)) if r % 2 else (W(n), D(n)); b = Box(x, z, w, d, y, y + T(n), n); B.append(b); used.add(n)
        if abs(x) + b.w > h.hx - .2 or abs(z) + b.d > h.hz - .2: print('!!', h.id, n, 'in the wall', round(x, 1), round(z, 1)); bad += 1
    for i, a in enumerate(B):
        if FLAT(a.n): continue
        for b in B[:i]:
            if FLAT(b.n) or b.n in ('bookshelf', 'stairshelf'): continue
            w, d, t = min(a.x + a.w, b.x + b.w) - max(a.x - a.w, b.x - b.w), min(a.z + a.d, b.z + b.d) - max(a.z - a.d, b.z - b.d), min(a.y1, b.y1) - max(a.y0, b.y0)
            if w > .03 and d > .03 and t > .12 and w * d > (.55 * 4 * min(a.w * a.d, b.w * b.d) if SEAT(a.n) or SEAT(b.n) else .02): print('!!', h.id, a.n, 'inside', b.n, 'at', round(a.x, 1), round(a.z, 1), 'by %.2f x %.2f' % (w, d)); bad += 1
        for x, z, w, d, dr in h.w:
            if (dr == 0 or a.y0 < 3) and abs(a.x - x) < a.w + w / 2 and abs(a.z - z) < a.d + d / 2: print('!!', h.id, a.n, 'in a partition' if not dr else 'in a doorway', round(a.x, 1), round(a.z, 1)); bad += 1
    cir = [k for b in B if b.y0 < 1 and not FLAT(b.n) for k in circles(b)]
    for x, z, w, d, dr in h.w:
        if not dr: cir += circles(Box(x, z, w, d, 0, 4, ''))
    for x, z, r in h.keep.get('fixed', []): cir.append((x, z, r))
    st = .2; nx, nz = int(h.hx * 2 / st), int(h.hz * 2 / st); P = lambda i, j: (-h.hx + i * st, -h.hz + j * st)
    free = {(i, j) for i in range(nx) for j in range(nz) if abs(P(i, j)[0]) < h.hx - 1.4 and abs(P(i, j)[1]) < h.hz - 1.4 and all((P(i, j)[0] - a)**2 + (P(i, j)[1] - b)**2 >= (r + .5)**2 for a, b, r in cir)}
    dx, dz = {'N': (0, -h.hz + 2), 'W': (-h.hx + 2, 0), 'E': (h.hx - 2, 0)}[h.door]
    s0 = min(free, key=lambda t: (P(*t)[0] - dx)**2 + (P(*t)[1] - dz)**2); assert math.dist(P(*s0), (dx, dz)) < .5, h.id + ' door blocked'
    seen, todo = {s0}, [s0]
    while todo:
        i, j = todo.pop()
        for t in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
            if t in free and t not in seen: seen.add(t); todo.append(t)
    R0 = [P(*t) for t in seen]
    for nm, (x, z, r) in h.keep['spots'].items():
        c = min((math.hypot(a - x, b - z) - r for a, b, r in cir), default=9); q = min(math.dist(p, (x, z)) for p in R0)
        if c < r and nm not in h.keep.get('own', {}) or q > 2.3: print('!!', h.id, nm, 'clear %.1f of %.1f, the hero gets to %.1f m' % (c, r, q)); bad += 1
    for b in B:
        if b.y0 < .1 and b.n in ('wc', 'vending', 'desk1', 'desk2', 'desk3', 'couch', 'widecouch', 'bedSingle', 'couch1', 'cooler') and not h.keep.get('cell', lambda x, z: 0)(b.x, b.z) and min(max(abs(x - b.x) - b.w, 0)**2 + max(abs(z - b.z) - b.d, 0)**2 for x, z in R0) > 1.8: print('!!', h.id, b.n, 'cannot be reached', round(b.x, 1), round(b.z, 1)); bad += 1
    if len(seen) < .93 * len([1 for t in free if not h.keep.get('cell', lambda x, z: 0)(*P(*t))]): print('!!', h.id, 'cut-off floor', len(seen), len(free)); bad += 1
    tri = sum(sum(g[1] for g in PK['i'][IX[n]][3]) // 3 for n, *_ in h.f if n in IX)
    print('%-11s %3d pieces, %6d triangles, floor free %2d%%' % (h.id, len(h.f), tri, 100 * len(seen) / nx / nz))
    out[h.id] = {'f': [[IX[n], round(x, 2), round(z, 2), r, round(y, 2)] for n, x, z, r, y in h.f if n in IX], 'p': [[round(x, 2), round(y + .68, 2), round(z, 2), r] for n, x, z, r, y in h.f if n == 'poster'], 'w': [[round(v, 2) for v in w] for w in h.w], 'b': h.b}
json.dump(out, open(R + '/assets/halls.json', 'w'), separators=(',', ':'))
print('problems:', bad, '| office models not used:', [e[0] for e in PK['i'] if len(e) == 6 and e[0] not in used])

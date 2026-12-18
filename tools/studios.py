#!/usr/bin/env python3
"""The 50 studio flats:  python3 tools/studios.py  ->  assets/studios.json
Each flat below is written by hand: name, half-sizes of the room (m), colours, bathroom, and what stands where
(zone@wall:place along it, or zone@C:x,z,turn for the middle of the room). This script turns the zones into furniture
with coordinates, moves a zone along its wall when it touches another one, checks that the hero can walk to everything,
finds windows, pictures and places for loot, and writes plain JSON. 'm' mirrors the flat (bathroom on the south side)."""
import json, math, os, struct, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PK = json.load(open(R + '/assets/furniture.json')); BIN = open(R + '/assets/furniture.bin', 'rb').read()
S = 3.15  # furniture scale in the houses: 1.5 x the 2.1 of the other buildings
IX = {e[0]: i for i, e in enumerate(PK['i'])}
DIM = {e[0]: [v * S for v in e[4]] for e in PK['i']}
PTS = {e[0]: [struct.unpack_from('<3h', BIN, e[1] + 6 * k) for k in range(e[2])] for e in PK['i']}
GAP = .36; H = math.pi / 2
W = lambda n: DIM[n][0]
T = lambda n: DIM[n][1]
Dp = lambda n: DIM[n][2]
def top(n):
    """the height of the board things stand on: the highest big level face (a sink's tap or a splash edge is higher)"""
    e = PK['i'][IX[n]]; P = PTS[n]; o = e[1] + 6 * e[2]; N = sum(g[1] for g in e[3]); I = struct.unpack_from('<%dH' % N, BIN, o); A = {}
    for k in range(0, N, 3):
        a, b, c = (P[i] for i in I[k:k + 3])
        if a[1] == b[1] == c[1]: A[a[1]] = A.get(a[1], 0) + abs((b[0]-a[0])*(c[2]-a[2]) - (b[2]-a[2])*(c[0]-a[0]))
    big = max(A.values()); return max(y for y, v in A.items() if v > big * .35) * S / 10000
RUG = lambda n: n.startswith('rug')
# which turn makes a model look like its own mirror image (z -> -z)
def occ(P, q, flip=0):
    o = set()
    for x, y, z in P:
        if flip: z = -z
        for _ in range(q): x, z = z, -x
        o.add((round(x / 900), round(y / 900), round(z / 900)))
    return o
MIR = {n: max((2, 1, 3, 0), key=lambda q: len(occ(P, 0, 1) & occ(P, q)) / len(occ(P, 0, 1) | occ(P, q)) + (q == 2) * .02) for n, P in PTS.items()}

# ---- zones: items (name, u along the wall, v from the wall, turn in quarters, height) ----
def it(n, u, v=None, r=0, y=0): return (n, u, Dp(n) / 2 if v is None else v, r, y)
def on(b, n, u, v=None, r=0): return (n, u, Dp(b) / 2 if v is None else v, r, top(b))
def lampstand(u, cab='cabinetBedDrawer', lamp='lampRoundTable'): return [it(cab, u), on(cab, lamp, u)]
def kitchen(*m, low=0):
    tot = sum(W(a.split('+')[0]) for a in m); u = -tot / 2; o = []
    for a in m:
        p = a.split('+'); w = W(p[0]); c = u + w / 2; o.append(it(p[0], c)); u += w
        for q in p[1:]:
            if q.startswith('hood'): o.append((q, c, Dp(q) / 2, 0, 2.55))
            elif q.startswith('kitchenCabinetUpper'): o.append((q, c, Dp(q) / 2, 0, 2.45))
            else: o.append((q, c, .6, 0, top(p[0])))
    return o
def tv(cab, t='televisionModern', sp=None):
    o = [it(cab, 0), (t, 0, Dp(cab) / 2, 0, top(cab))]
    if sp: o += [it(sp, s * (W(cab) / 2 + .45)) for s in (-1, 1)]
    return o
def chairs(n, dx, dz, k=4):  # round a table in the middle
    L = [(-dx, -dz, 0), (dx, -dz, 0), (-dx, dz, 2), (dx, dz, 2)] if k == 4 else [(0, -dz, 0), (0, dz, 2)]
    return [(n, x, z, r, 0) for x, z, r in L]
UP, UD, UL = 'kitchenCabinetUpper', 'kitchenCabinetUpperDouble', 'kitchenCabinetUpperLow'
Z = {
 'B1': lambda: [it('bedDouble', 0), ('rugRectangle', 0, 2.6, 0, 0), it('lampWall', 0, y=3.6)] + lampstand(-2.1) + lampstand(2.1),
 'B2': lambda: [it('bedDouble', 0), ('rugRound', 1.9, 2.6, 0, 0)] + lampstand(2.1, 'cabinetBedDrawerTable', 'lampSquareTable'),
 'B3': lambda: [it('bedSingle', 0), ('bear', 0, .4, 0, 3.0), ('rugSquare', 1.6, 2.2, 0, 0)] + lampstand(1.5, 'cabinetBed', 'lampSquareTable'),
 'B4': lambda: [it('bedBunk', 0), it('bookcaseOpenLow', 1.7), on('bookcaseOpenLow', 'books', 1.6), on('bookcaseOpenLow', 'plantSmall2', 2.1), ('rugRounded', 1.6, 2.4, 0, 0)],
 'B5': lambda: [it('bedSingle', -1.55), it('bedSingle', 1.55), ('rugSquare', 0, 2.8, 0, 0)] + lampstand(0, 'cabinetBedDrawerTable'),
 'B6': lambda: [it('bedDouble', 0), ('benchCushionLow', -.7, 4.1, 2, 0), ('benchCushionLow', .7, 4.1, 2, 0), ('rugRounded', 0, 3, 0, 0)] + lampstand(-2.1, 'cabinetBed', 'lampSquareTable') + lampstand(2.1, 'cabinetBed', 'lampSquareTable'),
 'B7': lambda: [it('bedSingle', -1.5), it('desk', 1.0), on('desk', 'laptop', 1.0), on('desk', 'lampSquareTable', .2, .4), ('chairDesk', 1.0, 1.75, 2, 0), on('desk', 'books', 1.8, .4)],
 'B8': lambda: [it('bedDouble', 0), it('bookcaseOpen', -2.3), it('bookcaseOpen', 2.3), ('rugRectangle', 0, 2.9, 0, 0), ('books', 2.3, .45, 0, 1.62)],
 'B9': lambda: [it('bedDouble', 0), it('sideTable', 2.5), on('sideTable', 'radio', 2.2), on('sideTable', 'plantSmall1', 3.0), ('pillowBlueLong', 0, 1.0, 0, 1.0), ('rugRound', 0, 3.4, 0, 0)],
 'L1': lambda: tv('cabinetTelevision', sp='speaker') + [('rugRectangle', 0, 3.2, 0, 0), ('tableCoffee', 0, 2.9, 0, 0), ('loungeSofa', 0, 5.0, 2, 0), ('pillow', -.8, 4.75, 2, 1.0), ('books', .4, 2.9, 0, top('tableCoffee'))],
 'L2': lambda: tv('cabinetTelevisionDoors', 'televisionVintage') + [('televisionAntenna', 0, .5, 0, top('cabinetTelevisionDoors') + T('televisionVintage')), ('rugRound', 0, 3.1, 0, 0), ('tableCoffeeSquare', 0, 2.9, 0, 0), ('loungeChair', -1.1, 4.8, 2, 0), ('loungeChair', 1.1, 4.8, 2, 0)],
 'L3': lambda: tv('cabinetTelevisionDoors', sp='speakerSmall') + [('rugSquare', -.3, 3.1, 0, 0), ('tableCoffeeGlassSquare', -.4, 2.9, 0, 0), ('loungeSofaCorner', 0, 4.4, 2, 0)],
 'L4': lambda: tv('cabinetTelevision') + [('rugRounded', 0, 3.1, 0, 0), ('tableCoffeeGlass', 0, 2.9, 0, 0), ('loungeDesignSofa', 0, 4.9, 2, 0), ('pillowBlue', .8, 4.7, 2, .9), ('plantSmall3', -.3, 2.9, 0, top('tableCoffeeGlass'))],
 'L5': lambda: [it('loungeSofa', 0), ('pillowLong', -.6, .75, 0, .95), ('rugRectangle', 0, 2.5, 0, 0), ('tableCoffee', 0, 2.5, 0, 0), ('loungeChair', 2.9, 2.3, 3, 0), it('lampRoundFloor', -2.0), ('laptop', .3, 2.5, 2, top('tableCoffee'))],
 'L6': lambda: [('loungeChairRelax', -.9, 1.4, 0, 0), it('bookcaseClosed', .7), ('books', .7, .5, 0, 1.0), it('lampSquareFloor', 1.7), ('rugSquare', -.9, 2.3, 0, 0)],
 'L7': lambda: [it('loungeSofaLong', 0), ('pillow', .5, .7, 0, .95), it('sideTable', 2.6), on('sideTable', 'radio', 2.6), ('rugRound', 0, 3.2, 0, 0), ('loungeSofaOttoman', .7, 3.8, 0, 0), it('pottedPlant', -2.2)],
 'L8': lambda: [it('loungeDesignSofaCorner', 0), ('pillowBlueLong', 0, .7, 0, .9), ('tableCoffeeGlassSquare', .5, 2.8, 0, 0), it('lampRoundFloor', -2.6), it('pottedPlant', 2.7)],
 'L9': lambda: [it('loungeDesignSofa', 0), ('rugRounded', 0, 2.5, 0, 0), ('tableCoffeeSquare', 0, 2.5, 0, 0), ('loungeDesignChair', 0, 4.4, 2, 0), it('sideTableDrawers', 2.8), on('sideTableDrawers', 'televisionVintage', 2.8)],
 'K1': lambda: kitchen('kitchenFridge', 'kitchenCabinetDrawer+' + UP + '+toaster', 'kitchenSink', 'kitchenStove+hoodModern', 'kitchenCabinet+' + UP + '+kitchenMicrowave'),
 'K2': lambda: kitchen('kitchenFridgeSmall+kitchenMicrowave', 'kitchenSink+' + UL, 'kitchenStoveElectric+hoodLarge'),
 'K3': lambda: kitchen('kitchenFridgeBuiltIn', 'kitchenSink+' + UD, 'kitchenStoveElectric+hoodModern', 'kitchenCabinetDrawer+' + UD + '+kitchenCoffeeMachine') + [('kitchenBar', -.67, 3.5, 2, 0), ('kitchenBar', .67, 3.5, 2, 0), ('kitchenBarEnd', 1.5, 3.5, 2, 0), ('stoolBar', -.7, 4.5, 2, 0), ('stoolBar', .7, 4.5, 2, 0), ('plantSmall1', -1, 3.5, 0, top('kitchenBar'))],
 'K4': lambda: kitchen('kitchenFridgeLarge', 'kitchenCabinet+' + UD + '+kitchenBlender', 'kitchenStove+hoodLarge', 'kitchenSink+' + UL, 'kitchenCabinetDrawer+' + UP + '+kitchenCoffeeMachine') + [('kitchenCabinetUpperCorner', W('kitchenFridgeLarge') / 2 + 2 * W('kitchenSink') + .36, .33, 0, 2.45)],
 'K5': lambda: kitchen('kitchenCabinetCornerRound+kitchenCoffeeMachine', 'kitchenCabinetDrawer+' + UP + '+toaster', 'kitchenStoveElectric+hoodModern', 'kitchenSink', 'kitchenFridge'),
 'K6': lambda: kitchen('kitchenFridgeSmall+kitchenCoffeeMachine', 'kitchenSink+' + UP, 'washer+' + UP, 'kitchenStove+hoodLarge', 'kitchenCabinet+' + UP + '+kitchenMicrowave'),
 'D1': lambda: [('table', 0, 0, 0, 0)] + chairs('chair', .65, 1.0) + [('plantSmall2', 0, 0, 0, top('table'))],
 'D2': lambda: [('rugRound', 0, 0, 0, 0), ('tableRound', 0, 0, 0, 0), ('chairRounded', -1.5, 0, 1, 0), ('chairRounded', 1.5, 0, 3, 0), ('chairRounded', 0, -1.6, 0, 0), ('chairRounded', 0, 1.6, 2, 0)],
 'D3': lambda: [('tableGlass', 0, 0, 0, 0)] + chairs('chairModernCushion', .65, 1.0) + [('plantSmall3', 0, 0, 0, top('tableGlass'))],
 'D4': lambda: [('tableCloth', 0, 0, 0, 0)] + chairs('chairCushion', .65, 1.0),
 'D5': lambda: [('tableCross', 0, 0, 0, 0)] + chairs('bench', .68, 1.15) + [('kitchenBlender', .4, 0, 0, top('tableCross'))],
 'D6': lambda: [('tableCrossCloth', 0, 0, 0, 0)] + chairs('chairModernFrameCushion', 0, 1.05, 2) + [('plantSmall1', 0, 0, 0, top('tableCrossCloth'))],
 'D7': lambda: [('kitchenBar', -.67, 0, 0, 0), ('kitchenBar', .67, 0, 0, 0), ('kitchenBarEnd', 1.5, 0, 0, 0)] + [('stoolBarSquare', u, 1.0, 2, 0) for u in (-1, 0, 1)] + [('toaster', -.8, 0, 0, top('kitchenBar'))],
 'W1': lambda: [it('desk', 0), on('desk', 'computerScreen', 0, .35), on('desk', 'computerKeyboard', 0, .85), on('desk', 'computerMouse', .65, .85), on('desk', 'lampRoundTable', -.9, .4), ('chairDesk', 0, 1.85, 2, 0), ('rugDoormat', 0, 2.1, 0, 0)],
 'W2': lambda: [it('deskCorner', 0), on('deskCorner', 'computerScreen', .4, .4), on('deskCorner', 'computerKeyboard', .4, .9), on('deskCorner', 'speakerSmall', 1.2, .4), ('chairDesk', .4, 2.1, 2, 0)],
 'W3': lambda: [it('desk', -.75), on('desk', 'laptop', -.75), on('desk', 'lampSquareTable', -1.6, .4), ('chairDesk', -.75, 1.8, 2, 0), it('bookcaseClosed', 1.2), it('bookcaseClosedDoors', 2.47), ('books', 1.2, .5, 0, 1.75)],
 'W4': lambda: [it('sideTableDrawers', 0), on('sideTableDrawers', 'laptop', -.2), on('sideTableDrawers', 'plantSmall2', .6), ('chairModernFrameCushion', -.2, 1.1, 2, 0)],
 'S1': lambda: [it('bookcaseOpen', -.65), it('bookcaseClosed', .65), ('books', -.7, .45, 0, 1.62), ('books', .65, .5, 0, 1.0), it('pottedPlant', 1.8)],
 'S2': lambda: [it('bookcaseClosedWide', 0), ('plantSmall1', -.6, .4, 0, top('bookcaseClosedWide')), ('books', .3, .5, 0, .9), ('cardboardBoxClosed', .8, .4, 0, top('bookcaseClosedWide'))],
 'S3': lambda: [it('bookcaseClosedDoors', -.64), it('bookcaseClosedDoors', .64)],
 'S4': lambda: [it('cardboardBoxClosed', -.6), it('cardboardBoxOpen', .5), ('cardboardBoxClosed', -.6, .34, 1, T('cardboardBoxClosed'))],
 'S5': lambda: [it('bookcaseOpenLow', -.65), it('bookcaseOpenLow', .65), on('bookcaseOpenLow', 'radio', -.65), on('bookcaseOpenLow', 'plantSmall3', .4), on('bookcaseOpenLow', 'books', .9)],
 'S6': lambda: [it('bookcaseClosedDoors', -1.28), it('bookcaseClosedDoors', 0), it('bookcaseClosedDoors', 1.28), it('lampSquareFloor', 2.3)],
 'S8': lambda: [it('speaker', -1.3), it('speaker', 1.3), it('sideTable', 0), on('sideTable', 'radio', 0)],
 'E1': lambda: [it('coatRackStanding', -1.2), it('sideTableDrawers', .4), on('sideTableDrawers', 'lampRoundTable', .9)],
 'E2': lambda: [('coatRack', 0, .2, 0, 2.6), it('benchCushion', -.65), it('benchCushion', .65)],
 'E3': lambda: [it('sideTable', 0), ('bathroomMirror', 0, .2, 0, 1.9), on('sideTable', 'plantSmall3', -.5), it('trashcan', 1.4)],
 'E4': lambda: [('coatRack', 0, .2, 0, 2.6), it('cardboardBoxOpen', -.3), it('pottedPlant', 1.2)],
 'P1': lambda: [it('pottedPlant', 0)],
 'P2': lambda: [it('lampSquareFloor', 0)],
 'P3': lambda: [it('lampRoundFloor', 0)],
 'P4': lambda: [it('trashcan', 0)],
}
# bathrooms: a from the east wall, b from the north wall; turns: 0 looks south, 3 west, 1 east
BW = 5.4
def bath(k):
    c = BW - .5
    sink = lambda n, b=2.9: [(n, BW - .2 - Dp(n) / 2, b, 1, 0), ('bathroomMirror', BW - .2 - Dp('bathroomMirror') / 2, b, 1, 1.9)]
    wc = lambda n, b: [(n, GAP + Dp(n) / 2, b, 3, 0)]
    nw = lambda n, a: [(n, a, GAP + Dp(n) / 2, 0, 0)]
    if k == 1: return nw('bathtub', GAP + W('bathtub') / 2) + wc('toilet', 3.1) + sink('bathroomSink') + [('trashcan', BW - .6, .75, 0, 0)]
    if k == 2: return nw('shower', GAP + .9) + nw('washer', 2.95) + nw('dryer', 4.25) + wc('toiletSquare', 3.1) + sink('bathroomSinkSquare')
    if k == 3: return nw('showerRound', GAP + .9) + nw('washerDryerStacked', 3.0) + wc('toilet', 3.1) + sink('bathroomCabinetDrawer') + [('bathroomCabinet', GAP + .1, 3.1, 3, 2.6)]
    if k == 4: return nw('bathtub', GAP + W('bathtub') / 2) + wc('toiletSquare', 3.1) + sink('bathroomCabinetDrawer') + [('rugDoormat', 2.6, 2.9, 0, 0), ('plantSmall1', BW - .5, 2.45, 0, top('bathroomCabinetDrawer'))]
    return nw('shower', GAP + .9) + nw('bathroomCabinetDrawer', 3.2) + [('bathroomMirror', 3.2, GAP + Dp('bathroomMirror') / 2, 0, 1.9)] + wc('toilet', 3.1) + [('washer', BW - .2 - Dp('washer') / 2, 2.7, 1, 0)]

# ---- the flats: name | hx,hz | colours | bathroom | zones | m = mirrored ----
F = open(R + '/tools/studios.txt', encoding='utf-8').read()

class Box:
    def __init__(s, x, z, w, d, y0, y1, n, g): s.x, s.z, s.w, s.d, s.y0, s.y1, s.n, s.g = x, z, w / 2, d / 2, y0, y1, n, g
def hit(a, b, m=0): return abs(a.x - b.x) < a.w + b.w + m and abs(a.z - b.z) < a.d + b.d + m
def put(items, wall, p, q, rot, hx, hz, g):
    """zone items -> (name, x, z, quarter turns, y) in the room"""
    xb = hx - BW; o = []
    k = {'N': 0, 'S': 2, 'W': 1, 'E': 3, 'P': 3, 'C': rot}[wall]
    for n, u, v, r, y in items:
        x, z = u, v
        for _ in range(k): x, z = z, -x
        if wall == 'N': x += p; z += -hz + GAP
        elif wall == 'S': x += p; z += hz - GAP
        elif wall == 'W': x += -hx + GAP; z += p
        elif wall == 'E': x += hx - GAP; z += p
        elif wall == 'P': x += xb - .22; z += p
        else: x += p; z += q
        w, d = W(n), Dp(n)
        if (r + k) % 2: w, d = d, w
        o.append((n, x, z, (r + k) % 4, y, Box(x, z, w, d, y, y + T(n), n, g)))
    return o
def circles(b):
    """a solid item as a row of round obstacles (the game's collisions are circles)"""
    L, s = max(b.w, b.d), min(b.w, b.d); r = max(.3, min(s, 1.0))
    nl = 1 if L - s < .25 else max(2, math.ceil(2 * (L - r) / (1.3 * r)) + 1); ns = 1 if s - r < .2 else max(2, math.ceil(2 * (s - r) / (1.3 * r)) + 1)
    o = []
    for i in range(nl):
        for j in range(ns):
            a = 0 if nl == 1 else -(L - r) + 2 * (L - r) * i / (nl - 1); c = 0 if ns == 1 else -(s - r) + 2 * (s - r) * j / (ns - 1)
            o.append((b.x + (a if b.w >= b.d else c), b.z + (c if b.w >= b.d else a), r))
    return o
FREE = lambda n: RUG(n) or n in ('televisionAntenna',)
out, used, bad = [], set(), 0
for ln in F.splitlines():
    if not ln.strip() or ln[0] == '#': continue
    c = [a.strip() for a in ln.split('|')]
    name, (hx, hz), col, bk, zs, mir = c[0], map(float, c[1].split(',')), int(c[2]), int(c[3]), c[4].split(), len(c) > 5 and c[5] == 'm'
    xb = hx - BW; zb = -2.3
    L = [(n, hx - a, -hz + b, r, y, Box(hx - a, -hz + b, *((Dp(n), W(n)) if r % 2 else (W(n), Dp(n))), y, y + T(n), n, 0)) for n, a, b, r, y in bath(bk)]
    walls = [Box(xb, (-hz + zb) / 2, .3, hz + zb, 0, 4, 'wall', -1)]
    door = (hx - 4.5, hx - 2.1)  # the gap into the bathroom
    for a, b in ((xb, door[0]), (door[1], hx)): walls.append(Box((a + b) / 2, zb, b - a, .3, 0, 4, 'wall', -1))
    keep = [Box(hx - 2.2, 0, 4.4, 4.2, 0, 4, 'entry', -1), Box(hx - 3.3, zb + .9, 2.6, 2.2, 0, 4, 'bathdoor', -1)]
    solid = lambda q: [e[5] for e in q if not FREE(e[0])]
    for g, z in enumerate(zs, 1):
        k, a = z.split('@'); wall, p = a.split(':'); p = [float(v) for v in p.split(',')]
        base, best = Z[k](), None
        sh = [(d, 0) for i in range(25) for d in ({0} if i == 0 else (i * .2, -i * .2))] if wall != 'C' else sorted([(i * .25, j * .25) for i in range(-12, 13) for j in range(-12, 13)], key=lambda t: t[0]**2 + t[1]**2)
        for d, e in sh:
            q = put(base, wall, p[0] + d, (p[1] + e) if wall == 'C' else 0, int(p[2]) if wall == 'C' and len(p) > 2 else 0, hx, hz, g)
            bx = solid(q)
            if any(abs(b.x) + b.w > hx - .2 or abs(b.z) + b.d > hz - .2 for b in bx) or any(abs(b[5].x) + b[5].w > hx - .25 or abs(b[5].z) + b[5].d > hz - .25 for b in q): continue
            low = [b for b in bx if b.y0 < 2]
            if any(hit(b, w, .02) for b in bx for w in walls) or any(hit(b, w) for b in low for w in keep) or any(hit(e2[5], w) for e2 in q for w in walls): continue
            m = .75 if wall == 'C' else .12
            if any(hit(b, o[5], .9 if (o[5].g and (wall == 'C' or zs[o[5].g - 1].split('@')[1][0] == 'C')) else m) for b in bx for o in L if not FREE(o[0]) and not (b.y0 >= o[5].y1 or o[5].y0 >= b.y1)): continue
            best = q; break
        if not best: print('!!', name, z, 'does not fit'); bad += 1; continue
        L += best
    # walk over the flat: a 0.2 m grid, the hero is 0.5 m wide each way
    cir = [k for e in L if e[4] < 1 and not FREE(e[0]) for k in circles(e[5])]
    for w in walls: cir += circles(Box(w.x, w.z, w.w * 2, w.d * 2, 0, 1, '', 0))
    st = .2; nx, nz = int(hx * 2 / st), int(hz * 2 / st)
    P = lambda i, j: (-hx + i * st, -hz + j * st)
    free = {(i, j) for i in range(nx) for j in range(nz) if abs(P(i, j)[0]) < hx - 1.4 + (P(i, j)[0] < 0) * .2 and abs(P(i, j)[1]) < hz - 1.2 and all((P(i, j)[0] - a)**2 + (P(i, j)[1] - b)**2 >= (r + .5)**2 for a, b, r in cir)}
    s0 = min(free, key=lambda t: abs(P(*t)[0] - hx + 2) + abs(P(*t)[1])); seen = {s0}; todo = [s0]
    while todo:
        i, j = todo.pop()
        for t in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
            if t in free and t not in seen: seen.add(t); todo.append(t)
    R0 = [P(*t) for t in seen]
    def near(b, d=1.5): return any(max(abs(x - b.x) - b.w, 0)**2 + max(abs(z - b.z) - b.d, 0)**2 < d * d for x, z in R0)
    for e in L:
        if e[4] < .1 and not FREE(e[0]) and e[0] not in ('trashcan', 'pottedPlant') and not e[0].startswith(('lamp', 'cabinetBed')) and not near(e[5]): print('!!', name, e[0], 'cannot be reached', round(e[1], 1), round(e[2], 1)); bad += 1
    if len(seen) < .88 * len(free): print('!!', name, 'cut-off floor', len(seen), len(free)); bad += 1
    if not any(x > xb + .5 and z < zb - 1 for x, z in R0): print('!!', name, 'no way into the bathroom'); bad += 1
    # loot: 4 open places far apart, 1.1 m from the furniture
    op = [(x, z) for x, z in R0 if x < hx - 3.5 and all((x - a)**2 + (z - b)**2 >= (r + .85)**2 for a, b, r in cir)]
    if len(op) < 4: op = [(x, z) for x, z in R0 if x < hx - 3]
    loot = [min(op, key=lambda q: (q[0] + 1)**2 + q[1]**2)]
    while len(loot) < 4: loot.append(max(op, key=lambda q: min((q[0] - a)**2 + (q[1] - b)**2 for a, b in loot)))
    # windows and pictures on the free walls
    win, pic = [], []
    ex = [e[5] for e in L]
    def clear(wl, p, w, y0, y1):
        for b in ex:
            if wl in 'NS':
                if abs(b.x - p) < b.w + w and (b.z * (-1 if wl == 'N' else 1)) + b.d > hz - 1.4 and b.y1 > y0 and b.y0 < y1: return False
            elif abs(b.z - p) < b.d + w and -b.x + b.w > hx - 1.4 and b.y1 > y0 and b.y0 < y1: return False
        return True
    for wl, a, b, want in (('W', -hz, hz, 2), ('S', -hx, hx - 1, 2), ('N', -hx, xb - .3, 1)):
        cand = [a + 2 + i * .25 for i in range(int((b - a - 4) / .25) + 1)]
        got = []
        for p in sorted(cand, key=lambda p: abs(abs(p - (a + b) / 2) - (b - a) / 4)):
            if len(got) < want and clear(wl, p, 1.7, 2.35, 5.6) and all(abs(p - q) > 4.2 for q in got): got.append(p)
        win += [(wl, p) for p in got]
        n = 0
        for p in cand:
            if n < 1 and clear(wl, p, 1.0, 2.7, 4.4) and all(abs(p - q) > 2.9 for w2, q in win if w2 == wl): pic.append((wl, p)); n += 1
    if not win: print('!!', name, 'has no window'); bad += 1
    if mir:
        L = [(n, x, -z, (MIR[n] - r) % 4, y) for n, x, z, r, y, _ in L]
        loot = [(x, -z) for x, z in loot]
        f = {'N': 'S', 'S': 'N', 'W': 'W'}
        win, pic = [[(f[w], -p if w == 'W' else p) for w, p in q] for q in (win, pic)]
    else: L = [e[:5] for e in L]
    # on the ceiling: a fan over the middle of the flat or two lamps (the long row of lights runs along z = 0)
    hang = [('ceilingFan', -1.5, 2.6)] if len(out) % 2 else [('lampSquareCeiling', -hx + 3.5, -3), ('lampSquareCeiling', 0, 3)]
    L += [(n, x, z, 0, 8 - T(n)) for n, x, z in hang]
    used |= {e[0] for e in L}
    out.append({'n': name, 'hx': hx, 'hz': hz, 'c': col, 'm': int(mir), 'f': [[IX[n], round(x, 2), round(z, 2), r, round(y, 2)] for n, x, z, r, y in L],
                'w': [[w, round(p, 2)] for w, p in win], 'p': [[w, round(p, 2)] for w, p in pic], 'l': [[round(x, 1), round(z, 1)] for x, z in loot]})
print(len(out), 'flats,', sum(len(o['f']) for o in out), 'pieces,', len(used), 'of', len(IX), 'models; not used:', sorted(set(IX) - used), 'problems:', bad)
if len({json.dumps(o['f']) for o in out}) != len(out): print('!! two flats are the same')
json.dump(out, open(R + '/assets/studios.json', 'w'), separators=(',', ':'))

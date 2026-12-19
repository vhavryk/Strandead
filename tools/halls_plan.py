# The plans of the halls (read by halls.py). Fixed things of the game: 'spots' (a character or a thing to take: x, z, free
# radius around it) and 'fixed' (other obstacles: x, z, radius).

# ---- cryo centre: the pods in two rows, a control room corner by the door, a corner to come round in ----
h = Hall('cryoin', 12, 8, 'E', {'spots': {'start': (-9, -1.5, .6)}}); H.append(h)
# eight capsules, the glass to the aisle, the monitors to the walls (one can walk behind them); number 7 is the hero's
for i, n in enumerate((7, 5, 3, 1)): h.grp(-9 + i * 3, -4, 0, [('cryopod', 0, 0, 0, 0), ('cryoglassup' if n == 7 else 'cryoglass', 0, 0, 0, 0), ('cryoscreen%d' % n, 0, 0, 0, 0)])
for i, n in enumerate((8, 6, 4, 2)): h.grp(-9 + i * 3, 4, 2, [('cryopod', 0, 0, 0, 0), ('cryoglass', 0, 0, 0, 0), ('cryoscreen%d' % n, 0, 0, 0, 0)])
h.exits()
h.wall('W', 'poster', 5.6, 2.6); h.wall('W', 'poster', -5.6, 2.6)
h.station(4.6, -6.9, 0, 'desk1', 'dual', 'ochair', (None, None, 'mug', 'notepad'))
h.station(7.4, -6.9, 0, 'desk1', 'imac', 'ochair', ('pencils', 'paperCup', 'notepad'))
for p in (9.7, 10.6): h.wall('N', 'file', p)
h.wall('N', 'whiteboard', 6, 2.9); h.wall('N', 'clock', 9.9, 3.4)
h.lounge(5.2, 7.6, 2, 'couch', 'coffeetable', None, 'orug', ('magazine', 'paperCup'))
h.wall('S', 'cooler', 2.6); h.wall('S', 'snake', 7.8); h.wall('S', 'vending', 10.2); h.put('wastebin', 6, -7.3, 0); h.wall('S', 'art7', 4.4, 2.8); h.wall('S', 'art2', 6, 2.8)
for p in (-.95, .35): h.wall('W', 'file', p)
h.on('W', 'file', 'fern', .35); h.wall('W', 'corkboard', 0, 3)
h.put('cctv', 1.5, 0, 0, 7.4)

# ---- hospital: reception and waiting room by the door, a ward of six beds, Mira's office, a toilet ----
h = Hall('hospitalin', 14, 10, 'W', {'spots': {'mira': (6, 0, 1.4)}}); H.append(h)
h.exits()
h.wall('N', 'poster', 11.9, 2.6); h.wall('W', 'poster', -7.6, 2.6)
for i in range(6):
    x = -10.6 + i * 3.6
    h.wall('N', 'bedSingle', x); h.wall('N', 'nightstand', x + 1.45)
    h.on('N', 'nightstand', ('lampSquareTable', 'tissue', 'lampSquareTable', 'fern', 'lampSquareTable', 'mug')[i], x + 1.45)
    h.wall('N', 'clipboard', x, 1.9)
    if i < 5: h.put('curtain', x + 2.25, -8.1, 1); h.box(x + 2.25, 1.75, -6.75, .07, 3.4, .07, '#8d949c')
# the waiting corner
h.lounge(-10.2, 9.6, 2, 'couch', 'coffeetable', None, 'orug', ('magazine', 'mug'))
h.wall('W', 'vending', 6.2); h.wall('W', 'banana', 8.9)
h.wall('S', 'cooler', -7.6); h.window('S', -10.2)
for p in (-5.6, -4.8, -4): h.wall('S', 'chairModernCushion', p)
h.wall('S', 'corkboard', -4.8, 2.6); h.wall('S', 'snake', -6.6); h.put('wastebin', -.6, 4.4); h.wall('W', 'floorlamp', 4.8)
# reception: two desks in an L, files behind
h.station(-2.2, 4.0, 2, 'desk1', 'imac', 'ochair', ('deskphone', 'pencils', 'paper1'))
h.put('desk1', -4.1, 4.5, 3); h.put('printer', -4.1, 4.2, 3, top('desk1')); h.put('aloe', -4.1, 5.3, 0, top('desk1'))
for p in (-2.6, -1.7, -.8): h.wall('S', 'file', p)
h.on('S', 'file', 'trophy', -1.7); h.wall('S', 'clock', -1.7, 3.5)
# the toilet
h.part(.6, 5, 5, 5, [(1.6, 3.8)]); h.part(.6, 5, .6, 9.75); h.part(5, 3, 5, 9.75)
h.wall('S', 'wc', 1.9); h.wall('S', 'roll', 2.9, 1.4); h.wall('S', 'basin', 4, 1.0); h.wall('S', 'bathroomMirror', 4, 2.2)
h.put('towel', 4.72, 7.6, 3, 1.8); h.put('pedalbin', 1.25, 6.4, 1)
h.wall('S', 'rolls', 3.1)
# Mira's office
h.part(5, 3, 13.75, 3, [(5.9, 8.3)])
h.station(10.2, 6.6, 1, 'desk2', 'imac', 'execchair', ('desklamp', 'paper2', 'mug'))
h.put('chairModernCushion', 8.5, 5.9, 1); h.put('chairModernCushion', 8.5, 7.2, 1)
h.wall('E', 'bookshelf', 6.4); h.fill('E', 'bookshelf', 6.4); h.wall('S', 'cabinet', 6.2); h.on('S', 'cabinet', 'obooks', 6.2); h.window('S', 9.6)
h.wall('S', 'banana', 12.2); h.put('coat', 12.9, 3.9); h.put('art3', 10.6, 3.21, 0, 2)
# medicines
for p in (-4.4, -3, -1.6): h.wall('E', 'kitchenFridge', p)
h.wall('E', 'bathroomCabinetDrawer', -.2); h.wall('E', 'bathroomMirror', -.2, 2.0); h.wall('E', 'pedalbin', .95)
h.wall('E', 'art7', 2, 2.3)
h.wall('N', 'cabinet', 11.3); h.on('N', 'cabinet', 'rolls', 11); h.on('N', 'cabinet', 'tissue', 11.7); h.wall('N', 'snake', 12.8)

# ---- biolab: a long bench with sinks at the back, islands with computers, cold store, a shower by the door ----
h = Hall('biolabin', 14, 10, 'N', {'spots': {'oleg': (0, 1, 1.4)}, 'fixed': [(-10, 2, 2.2), (10, 2, 2.2)]}); H.append(h)
h.exits()
h.window('W', -5.4)
h.wall('E', 'poster', -2.5, 3.4); h.wall('W', 'poster', 2, 3.6)
def bench(x, L, side='S'):
    u = x - sum(W(a.split('+')[0]) for a in L) / 2
    for a in L:
        p = a.split('+'); w = W(p[0]); h.wall(side, p[0], u + w / 2)
        for q in p[1:]: h.on(side, p[0], q, u + w / 2, v=.75)
        u += w
bench(-6.6, ['kitchenCabinetDrawer+aloe', 'kitchenSink', 'kitchenCabinet+kitchenBlender', 'kitchenCabinet+kitchenCoffeeMachine', 'kitchenCabinetDrawer+tissue'])
bench(6.6, ['kitchenCabinetDrawer+paper2', 'kitchenCabinet+kitchenMicrowave', 'kitchenCabinet+clipboard', 'kitchenSink', 'kitchenCabinetDrawer+pencils'])
for x in (-9, -7.5, 7.5, 9): h.wall('S', 'kitchenCabinetUpper', x, 2.9)
h.wall('S', 'whiteboard', 0, 2); h.wall('S', 'pedalbin', -2.6); h.wall('S', 'bins', 2.4, 0); h.wall('S', 'clock', 4.2, 3.4)
for s in (-1, 1):
    h.station(s * 5, -2.2, 2, 'desk1', 'pc' if s < 0 else 'dual', 'ochair', ('desklamp', 'paper1', 'mug') if s > 0 else ('desklamp', 'mug'))
    h.station(s * 5, -.7, 0, 'desk1', 'imac', 'ochair', ('pencils', 'paperCup', 'notepad'))
    h.hang('pendcube', s * 5, -1.4, 3.6)
for p in (-3.2, -1.8): h.wall('E', 'kitchenFridge', p)
h.wall('E', 'kitchenFridgeLarge', 5.4); h.wall('E', 'kitchenFridge', 7); h.wall('E', 'box2', 8.6)
for p in (5.2, 6.5): h.wall('W', 'bookcaseClosedDoors', p)
h.wall('W', 'bookcaseOpen', 7.8); h.wall('W', 'file', -1.6); h.wall('W', 'file', -2.5); h.on('W', 'file', 'cactus', -1.6); h.wall('W', 'corkboard', -2, 2.6)
h.lounge(-13.6, -5.4, 1, 'couch', 'coffeetable', 'couch1', 'orug', ('magazine', 'paperCup'))
h.wall('N', 'cooler', -8.9); h.wall('N', 'snake', -11.2); h.wall('N', 'poster', -12.4, 2.5); h.wall('N', 'stairshelf', -6); h.fill('N', 'stairshelf', -6)
# the shower: wash off the spores before leaving
h.part(8, -5, 13.75, -5, [(9, 11.2)]); h.part(8, -9.75, 8, -5)
h.wall('N', 'shower', 12.6); h.wall('N', 'showerRound', 9.5); h.wall('E', 'basin', -6, 1.0); h.wall('E', 'bathroomMirror', -6, 2.2); h.wall('N', 'towel', 11, 1.8)
h.put('coat', 7.2, -8.9); h.wall('N', 'benchCushion', 5.5)

# ---- workshop: the machines stay; Tess's office in the corner by the door, a drawing table, stores ----
h = Hall('workshopin', 14, 9, 'E', {'spots': {'tess': (-3, 0, 1.4), 'harvester': (4.5, -2.5, 1.2), 'cloak': (4.5, 2, 1.2), 'saw': (9.9, -5.4, .9)},
 'fixed': [(x + s, -6, 1.2) for x in (-9.9, -5.5, -1.1, 3.3) for s in (-1.1, 1.1)] + [(-3.3, -3.4, 1.3), (1.1, -3.4, 1.3), (-11, 7.2, 1.7), (-8, 7.2, 1.7), (-5, 7.2, 1.7), (-1.5, 7.2, 1.7), (-12.4, -1.8, 1.3), (-12.4, 2.2, 1.3), (12.6, -6.4, 1.1)]}); H.append(h)
h.exits()
h.wall('W', 'poster', -2.2, 3.6); h.wall('S', 'poster', -6.5, 4)
# the bench of the saw: 7.5 x 1.9 m, the saw in the middle of it (SAWP in 16)
for x in (7.4, 9.9, 12.4):
    for z in (-8.2, -7.24): h.put('otable', x, z)
h.wall('N', 'corkboard', 9.9, 2.4); h.put('ladder', 5, -8, 0)
h.put('pencils', 12.9, -7.5, 0, top('otable')); h.put('desklamp', 7.3, -8, 0, top('otable')); h.put('can', 12.1, -7.2, 0, top('otable'))
h.part(6.6, 3.2, 13.75, 3.2, [(7.4, 9.8)]); h.part(6.6, 3.2, 6.6, 8.75)
h.station(12.6, 6.2, 3, 'desk2', 'pc', 'ochair', ('desklamp', 'mug')); h.wall('E', 'whiteboard', 6.2, 2.2)
h.wall('S', 'file', 12.9); h.wall('S', 'file', 12); h.wall('S', 'beanbag', 8.6); h.wall('S', 'skate', 10.3); h.window('S', 9.4)
h.put('snake', 7.2, 8.1); h.put('rugRound', 9.2, 5.8); h.put('coat', 13, 4.1)
h.grp(1.4, 5.4, 0, [('otable', 0, 0, 0, 0), ('paper1', -.6, 0, 0, top('otable')), ('notepad', .1, .1, 0, top('otable')), ('pencils', .8, -.1, 0, top('otable')), ('stoolBar', 0, 1.0, 2, 0)])
h.hang('pend', 1.4, 5.4, 3.2)
for p in (2.9, 4.2, 5.5): h.wall('S', 'bookcaseOpen' if p > 4 else 'bookcaseClosedDoors', p - .1)
h.wall('W', 'boxes', 5, 0); h.wall('W', 'boxes', -5, 0); h.wall('W', 'bins', -7.3, 0); h.wall('S', 'box2', 1, 0); h.put('tripod', 3.3, 6.1, 3); h.wall('W', 'sticky', 3.6, 2.6)
h.wall('W', 'clock', 0, 4); h.wall('W', 'dartboard', 2.2, 2.6)

# ---- armory: the counter of guns, racks at the back, Aid's desk, lockers, a corner with the dartboard ----
h = Hall('armoryin', 16, 10, 'N', {'spots': {'aid': (0, 1, 1.2), 'rocket': (-3, .5, .9)}, 'own': {'rocket': 1},
 'fixed': [(-11, -3, 1.5)] + [(x, 8.8, 1.3) for x in (-12, -8, -4, 0, 4, 8, 12)]}); H.append(h)
h.exits()
h.put('fan', 11, -6, 0, 8 - T('fan') - .02)
h.wall('W', 'poster', -3.6, 2.6); h.wall('S', 'poster', -6, 3); h.wall('S', 'poster', 6, 3)
for x in (-8, 0, 8): h.put('orug', x, 4.5); h.put('otable', x, 4.5)
h.put('otable', -3, .5)
h.station(4.6, -.6, 1, 'desk2', 'imac', 'execchair', ('deskphone', 'desklamp', 'paper1'))
for p in (-.4, .9, 2.2): h.wall('E', 'bookcaseClosedDoors', p)
for p in (4.2, 5.1, 6): h.wall('E', 'file', p)
h.on('E', 'file', 'trophy', 5.1)
h.lounge(15.6, -6, 3, 'widecouch', 'coffeetable', None, 'orug', ('can', 'magazine'))
h.wall('N', 'vending', 10.6); h.wall('N', 'cooler', 12.1); h.wall('N', 'floorlamp', 15.2); h.put('snake', 15.2, -3.2); h.wall('N', 'dartboard', 8, 2.3); h.wall('N', 'art5', 13.6, 2.6)
h.wall('E', 'art3', -7, 2.6); h.wall('E', 'art6', -5, 2.6); h.wall('N', 'tvstand', 6.8); h.on('N', 'tvstand', 'televisionVintage', 6.8)
for p in (1.2, 2.5, 3.8): h.wall('W', 'bookcaseClosedDoors', p)
h.wall('W', 'boxes', 5.9, 0); h.wall('W', 'box1', -.4, 0)
h.wall('N', 'otable', -12.6); h.on('N', 'otable', 'pencils', -13.4); h.on('N', 'otable', 'desklamp', -12); h.wall('N', 'corkboard', -12.6, 2.4); h.put('stoolBar', -12.6, -8, 2)
h.wall('N', 'cabinet', -9.8); h.on('N', 'cabinet', 'radio', -9.8); h.wall('N', 'stairshelf', -6.8); h.fill('N', 'stairshelf', -6.8); h.wall('W', 'bins', -6.4, 0)
h.put('roundbin', 6.3, -3); h.wall('W', 'clock', 2.5, 3.6)

# ---- police: the front desk, two offices, a furnished cell, a briefing table, an evidence board ----
h = Hall('militaryin', 16, 10, 'N', {'spots': {'rex': (0, 1, 1.3), 'shield': (3, -2, 1.2)}, 'fixed': [(8.6, -8.4 + k * 1.4, .5) for k in range(8)] + [(8.6 + k * 1.4, 1.6, .5) for k in range(6)], 'cell': lambda x, z: x > 8.6 and z < 1.6}); H.append(h)
h.exits()
h.put('fan', -7, -4, 0, 8 - T('fan') - .02)

h.window('W', -8) ; h.wall('E', 'poster', 3, 2.8)
for i, x in enumerate((-9.4, -7, -4.6)):
    h.station(x, 2.2, 2, 'desk1', ('imac', 'dual', 'imac')[i], 'ochair', (('deskphone', 'pencils', 'paper1'), ('soda', None, None), ('deskphone', 'aloe', 'notepad'))[i])
h.put('cctv', -7, -.5, 0, 7.4); h.put('cctv', 7.5, -3, 0, 7.4)
for p in (-13, -11.8, -10.6): h.wall('N', 'chairModernCushion', p)
h.wall('N', 'corkboard', -11.8, 2.4); h.wall('N', 'vending', -8.4); h.wall('N', 'cooler', -6.9); h.wall('N', 'floorlamp', -14.8); h.wall('W', 'snake', -2.9)
h.wall('W', 'couch', -5.4); h.put('coffeetable', -12.2, -5.4, 1); h.put('magazine', -12.2, -5.2, 1, top('coffeetable')); h.put('orug', -12.6, -5.4, 1)
h.wall('W', 'art7', -6.2, 2.6); h.wall('W', 'art2', -4.6, 2.6)
# the sergeant's office
h.part(-15.75, 5.6, -8, 5.6, [(-11, -8.6)]); h.part(-8, 5.6, -8, 9.75)
h.station(-13.1, 8.5, 2, 'desk2', 'imac', None, ('desklamp', 'deskphone', 'mug'))
h.put('execchair', -13.1, 7.2, 0); h.wall('S', 'file', -10.6); h.wall('S', 'file', -9.7); h.on('S', 'file', 'trophy', -9.7); h.wall('S', 'art3', -11.6, 2.4)
for p in (1.4, 2.7, 4): h.wall('W', 'bookcaseClosedDoors', p)
# the briefing corner with the case on the wall
h.meeting(-1.6, 7, 0, 'roundtable', 'chairModernCushion', ex=(('paper1', -.6, .2), ('paperCup', .5, -.4), ('polaroids', 0, 0))[:2])
h.hang('pendico', -1.6, 7, 3.3); h.wall('S', 'whiteboard', -3.6, 2.2); h.wall('S', 'polaroids', -.2, 2.4); h.wall('S', 'clock', 1.6, 3.2); h.wall('S', 'sticky', -5.9, 2.5); h.put('oround', -1.6, 7)
for p in (3.4, 4.3, 5.2, 6.1): h.wall('S', 'file', p)
h.on('S', 'file', 'box1', 3.4); h.on('S', 'file', 'fern', 5.2)
h.station(14.1, 6, 3, 'desk1', 'pc', 'ochair', ('desklamp', 'mug')); h.wall('S', 'boxes', 9.9); h.wall('S', 'cabinet', 11.8); h.on('S', 'cabinet', 'printer', 11.8, r=0); h.wall('E', 'corkboard', 6, 2.4); h.wall('S', 'monstera', 14.2)
h.wall('S', 'door1', 7.9, 0, -.16)
# the cell
h.wall('E', 'bedSingle', -2.2)
h.wall('N', 'wc', 10.4); h.wall('N', 'basin', 12, 1.0); h.wall('N', 'roll', 11.1, 1.2)
h.wall('E', 'bench', -6.5)

# ---- demolition shop: benches with plans, explosives at the wall, Bohdan's corner with a bed ----
h = Hall('demoin', 14, 10, 'N', {'spots': {'bohdan': (0, 4, 1.4), 'bomb': (4.5, 1, 1.2)}, 'fixed': [(-11.8, z, 1.2) for z in (-5, -1, 3, 7)]}); H.append(h)
h.exits()
h.put('fan', 9.6, 6.6, 0, 8 - T('fan') - .02)
h.wall('W', 'poster', 1, 2.8); h.wall('E', 'poster', -4.6, 2.8)
for x in (-7.6, -4.6): h.wall('S', 'desk3', x)
h.on('S', 'desk3', 'desklamp', -8.5); h.on('S', 'desk3', 'paper2', -7.6); h.on('S', 'desk3', 'can', -6.8); h.on('S', 'desk3', 'radio', -4.2); h.on('S', 'desk3', 'pencils', -5.4); h.on('S', 'desk3', 'notepad', -4.9, v=1)
h.put('stoolBar', -7.4, 7.4, 0); h.put('stoolBar', -4.6, 7.4, 0)
h.wall('S', 'whiteboard', -7.2, 2.2); h.wall('S', 'file', -2.4); h.wall('S', 'file', -1.5); h.wall('S', 'cabinet', 0); h.on('S', 'cabinet', 'box1', 0)
h.station(6.2, -4.6, 2, 'desk1', 'pc', 'ochair', ('desklamp', 'mug')); h.put('orug', 6.2, -4.6)
h.put('otable', 9.6, -4.6, 1); h.put('paper1', 9.6, -5.2, 1, top('otable')); h.put('notepad', 9.6, -4.4, 1, top('otable')); h.put('pencils', 9.6, -3.8, 0, top('otable'))
h.hang('pend', 7.8, -4.6, 3.8)
h.put('desk3', -5, -.8, 0); h.put('desk3', -5, .66, 2)
t = top('desk3')
for n, x, z, q in (('box1', -5.9, -.9, 0), ('case', -4.5, -.6, 1), ('pencils', -4, -1, 0), ('radio', -5.6, .8, 2), ('notepad', -4.7, .7, 2), ('can', -4, .4, 0), ('desklamp', -6, .4, 1)): h.put(n, x, z, q, t)
for x in (-5.7, -4.3): h.put('stoolBar', x, -2, 0); h.put('stoolBar', x, 1.9, 2)
h.hang('pend', -5.8, -.1, 3.3); h.hang('pend', -4.2, -.1, 3.3)
# where Bohdan lives
h.part(6, 3.4, 13.75, 3.4, [(7, 9.4)]); h.part(6, 3.4, 6, 9.75)
h.wall('S', 'bedSingle', 12.4); h.wall('S', 'nightstand', 10.9); h.on('S', 'nightstand', 'lampRoundTable', 10.9); h.wall('S', 'armchair', 8); h.wall('S', 'art5', 8, 2.4); h.wall('S', 'art3', 10.6, 2.4)
h.wall('E', 'cabinet', 4.8); h.on('E', 'cabinet', 'mug', 4.5); h.on('E', 'cabinet', 'obooks', 5.1); h.put('rugRound', 9.6, 6.6); h.put('coat', 6.6, 6.2)
for p in (-.6, .7, 2): h.wall('E', 'bookcaseClosedDoors' if p < 1 else 'bookcaseOpen', p)
h.wall('E', 'boxes', -7.6); h.wall('N', 'boxes', 11.2); h.wall('N', 'box2', 9.4); h.wall('N', 'ladder', 7.4); h.wall('N', 'ext', 5.6, 0); h.wall('N', 'ext', 5.1, 0)
h.wall('N', 'corkboard', -7, 2.3); h.wall('N', 'vending', -10.4); h.wall('N', 'cooler', -8.9); h.wall('N', 'chairModernCushion', -7.6); h.wall('N', 'chairModernCushion', -6.8); h.wall('N', 'snake', -5.8); h.wall('N', 'bins', -12.5, 0)

# ---- headquarters: the captain's desk opposite the door, the map table, radio post, briefing chairs, bunks ----
h = Hall('hqin', 14, 10, 'N', {'spots': {'john': (0, 3, 1.2), 'crate': (4, 3, .9)}, 'own': {'crate': 1}, 'fixed': [(4, 3, 1.2)]}); H.append(h)
h.exits()
h.put('fan', 0, -3, 0, 8 - T('fan') - .02)
h.wall('E', 'poster', 3.2, 2.7); h.window('S', -10.6); h.wall('W', 'poster', -4.2, 2.8)
h.station(0, 6.6, 2, 'desk3', 'imac', 'execchair', ('desklamp', 'deskphone', 'paper1', 'trophy')); h.put('orug', 0, 6.4)
for p in (-3.6, 3.6): h.wall('S', 'bookshelf', p); h.fill('S', 'bookshelf', p)
h.wall('S', 'snake', -1.5); h.wall('S', 'snake', 1.5)
# the map table with lamps over it
h.put('roundtable', -6.5, 0); h.hang('pendico', -6.5, 0, 3.3); h.put('oround', -6.5, 0)
for k in range(4): a, b = turn(0, -1.5, k); h.put('chairModernCushion', -6.5 + a, b, k)
h.box(-6.5, top('roundtable') + .12, 0, 1.7, .03, 1.2, '#8fae7a'); h.box(-6.8, top('roundtable') + .14, .15, .5, .03, .3, '#5f9fd0'); h.box(-6.1, top('roundtable') + .14, -.2, .7, .03, .12, '#d9c48a')
h.put('pencils', -5.6, .8, 0, top('roundtable')); h.put('paperCup', -7.4, -.7, 0, top('roundtable')); h.put('rubik', -5.5, -.6, 0, top('roundtable'))
h.wall('W', 'corkboard', 0, 2.5); h.wall('W', 'file', -2.2); h.wall('W', 'file', 2.2)
# briefing: chairs before the whiteboard
h.wall('W', 'whiteboard', 6.4, 2.1)
for x in (-10.6, -9.2):
    for z in (5.2, 6.3, 7.4): h.put('chairModernCushion', x, z, 3)
h.wall('S', 'monstera', -7)
# radio post
for z, m in ((-3.6, 'dual'), (-.9, 'pc')): h.station(12.6, z, 3, 'desk1', m, 'ochair', ('desklamp', 'mug') if m == 'pc' else ('deskphone', 'paper1', 'paperCup'))
h.put('radio', 12.9, 1.4, 3, top('cabinet')); h.wall('E', 'cabinet', 1.4); h.wall('E', 'clock', -6.2, 3.3)
# table tennis
h.put('pingpong', 6.2, -3)
# bunks
h.part(7.5, 4.8, 13.75, 4.8, [(8.2, 10.6)]); h.part(7.5, 4.8, 7.5, 9.75)
h.wall('S', 'bedBunk', 12.5); h.wall('S', 'bedBunk', 9); h.wall('S', 'nightstand', 10.75); h.on('S', 'nightstand', 'lampRoundTable', 10.75)
# by the door: coats, a sofa, water
h.lounge(-13.6, -5.1, 1, 'couch', 'coffeetable', 'couch1', 'orug', ('magazine', 'mug'))
h.wall('N', 'vending', -8.6); h.wall('N', 'cooler', -7.1); h.wall('N', 'banana', -12.75); h.wall('N', 'art7', -10.6, 2.5); h.put('coat', -5.2, -9.1)
h.wall('N', 'bookcaseClosedDoors', 6); h.wall('N', 'bookcaseClosedDoors', 7.3); h.wall('N', 'bookcaseClosedDoors', 8.6); h.wall('N', 'boxes', 12.4); h.wall('N', 'box1', 10.6)

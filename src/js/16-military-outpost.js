// ---- things of the military base ----
// several models in one mesh: [model, x, z, turn, size or [sx, sy, sz], tint, y]. Null while the models are loading
function kitMesh(L) {
  const P = [],
    N = [],
    C = [],
    I = [],
    v = new THREE.Vector3(),
    q = new THREE.Vector3();
  let mat = null;
  for (const [n, x, z, ry, S, tint, y] of L) {
    if (!LMOK || !kmodels[n]) return null;
    let m = null;
    kmodels[n].traverse((o) => o.isMesh && (m = o));
    mat = mat || m.material;
    const [sx, sy, sz] = S.length ? S : [S, S, S],
      a = m.geometry.attributes,
      k = a.color.normalized ? 1 / 255 : 1,
      t = new THREE.Color(tint === undefined ? 0xffffff : tint),
      cs = Math.cos(ry),
      sn = Math.sin(ry),
      b = P.length / 3;
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i);
      q.fromBufferAttribute(a.normal, i);
      v.set(v.x * sx, v.y * sy, v.z * sz);
      q.set(q.x / sx, q.y / sy, q.z / sz).normalize();
      P.push(x + v.x * cs + v.z * sn, (y || 0) + v.y, z - v.x * sn + v.z * cs);
      N.push(q.x * cs + q.z * sn, q.y, q.z * cs - q.x * sn);
      C.push(a.color.getX(i) * k * t.r, a.color.getY(i) * k * t.g, a.color.getZ(i) * k * t.b);
    }
    for (const i of m.geometry.index.array) I.push(b + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return new THREE.Mesh(g, mat);
}
// the things of the bases, put into L for kitMesh, with their collisions (tools/mil_pack.py)
// sandbags, 3.2 m long and 1.1 m high; they bulge to the side ry looks at
function milBags(g, L, x, z, ry, id) {
  L.push(["ic-sandbags", x, z, ry - Math.PI / 2, 1]);
  const c = Math.cos(ry),
    s = Math.sin(ry);
  for (const [t, d] of [[-1.15, -0.15], [-0.4, 0.12], [0.4, 0.12], [1.15, -0.15]]) ob(g, x + c * t + s * d, z - s * t + c * d, 0.45, id);
}
// a watchtower, 3.9 m wide and 10 m high at size 1; only its legs stop the hero, he can walk under it
function milTower(g, L, x, z, ry, S, id) {
  L.push(["ic-tower", x, z, ry, S]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) ob(g, x + a * 1.6 * S, z + b * 1.6 * S, 0.3 * S, id);
}
// the flag on its pole, 8.1 m at size 1; the pole stands at x, z
function milFlag(g, L, x, z, ry, S, id) {
  L.push(["ic-flag", x + 1.87 * S * Math.cos(ry), z - 1.87 * S * Math.sin(ry), ry, S]);
  if (id) ob(g, x, z, 0.3, id);
}
let REX = 0;
// after the ship is destroyed nobody speaks of it any more, nor of the bomb for it (the user, 26.12.2026): what the three say then, by
// what the hero does now: clearing the places (14), the monsters (15), the captives in the nests (16), the nests (17)
const AFTERT = {
  sapper: {
    14: ["First the streets. Clear them place by place, a bomb is no good there.", "But keep the bomb recipe: the nests are next."],
    15: ["Something that big does not sit still for a bomb. Rockets, if you have them.", "I will keep the fuses dry for the nests."],
    16: ["Wait with the bombs while people are inside. Break every capsule in a nest first.", "Once it is empty, it is mine. I mean, yours."],
    17: ["Everyone is out? Then plant a bomb in every nest. Twenty-five seconds, so do not stop to look.", "Wood, crystals and a gland. You know the recipe."],
  },
  john: {
    14: ["You did what my whole garrison could not. Respect, civilian.", "Now take the streets back. One place at a time, until nothing moves."],
    15: ["Something big is walking out there. I can feel it through the floor.", "Keep your distance and keep shooting."],
    16: ["Our people are in those nests, asleep in capsules. Get them out.", "Nobody gets left behind."],
    17: ["The captives are safe. Now burn every nest that still stands.", "Bohdan's bombs do not fail."],
  },
  rex: {
    14: ["My radio does not shut up today. Everyone asks when they can come out.", "Clear the streets, place by place, and I will tell them: now."],
    15: ["Everybody stays inside until that monster is dead. Even me.", "Stay on the move and do not let it corner you."],
    16: ["Families call me on the radio all day. They ask about the ones who were taken.", "They are in the nests. Break the capsules and bring them home."],
    17: ["The last nests, and then it is over. I almost forgot what that sounds like.", "Stay alive. We are nearly there."],
  },
};
function talkAfter(n) {
  const L = shipGone() && AFTERT[n.id] && AFTERT[n.id][Q.s];
  if (L) talkLines(n.name, L);
  return !!L;
}
function talkSapper(n) {
  const N = n.name;
  if (talkAfter(n)) return;
  if (Q.s < 8)
    talkLines(N, [
      "Bohdan, sapper. This is my demolition shop in Diana. Explosives are my trade.",
      "Come back when you know what you are going to blow up.",
    ]);
  else if (Q.s == 8)
    talkLines(
      N,
      [
        "Rex sent you? So that is the alien ship. A normal charge will not do.",
        "I need a special detonation magazine. The army kept them at the military base, 5 km north of the city.",
        "Take the road north past the police station and follow the signs. Captain John holds the base. He has the crate.",
        "Then bring me the magazine, " + prTxt(PRC.bomb) + ", and I will build you a bomb.",
      ],
      () => {
        Q.s = 9;
        say("Task: find Captain John at the military base, 5 km north");
      },
    );
  else if (Q.s == 9)
    talkLines(N, ["The magazine is with Captain John at the military base, 5 km north past the police station. Follow the signs."]);
  else if (Q.s == 10) {
    if (inv.mag && prHas(PRC.bomb))
      talkLines(
        N,
        [
          "That is it. Give me a minute…",
          "Done. The bomb is ready. But you cannot walk up to that ship: it is crawling with guards.",
          "Engineer Tess has an invisibility cloak in her workshop. Go and see her about it.",
          "And the bomb recipe is on the table right next to me: wood, crystals and a gland. Alien nests burn nicely.",
        ],
        () => {
          inv.mag = 0;
          prPay(PRC.bomb);
          gear.bomb = (gear.bomb || 0) + 1;
          Q.s = 11;
          ui();
          say("Bomb received. Pick up the bomb recipe next to Bohdan. Then get the invisibility cloak at Tess's workshop");
        },
      );
    else
      talkLines(N, [
        "I need the magazine plus " + prTxt(PRC.bomb) + ". You have: magazine " + (inv.mag ? "yes" : "no") + ", " + prHave(PRC.bomb) + ".",
      ]);
  } else
    talkLines(N, [
      "The ship is 2 km east of the supermarket. Plant the bomb and run. Thirty seconds. Good luck.",
    ]);
}
function talkRex(n) {
  const N = n.name;
  if (!REX)
    talkLines(
      N,
      [
        "Halt. Show me your hands… you are not coughing? Rare.",
        "I am Rex, I hold this post. They left the patrol car here with the radio, but the police are long gone.",
        "If you want a gun, find Aid in the east. He can teach you to build a pistol.",
        "Let me patch you up. You will not get far without a bandage.",
      ],
      () => {
        REX = 1;
        hp = MAXHP;
        bleed = false;
        ui();
        say("Rex bandaged you: health restored");
      },
    );
  else if (Q.s == 7)
    talkLines(
      N,
      [
        "Radio from the survivors: everyone is hiding. The streets belong to the aliens now, about a thousand of them.",
        "Their mothership landed 2 km east of the supermarket. We have to blow it up. Our sapper, Bohdan, has a demolition shop in the village of Diana, 2 km south along the road. Go to him.",
      ],
      () => {
        Q.s = 8;
        say("Task: find Sapper Bohdan in the village of Diana (2 km south)");
      },
    );
  else if (talkAfter(n)) return;
  else if (Q.s >= 8)
    talkLines(N, ["Bohdan is the man for the job. His shop is in Diana, 2 km south. Stay alive."]);
  else talkLines(N, ["Stay on the roads. The aliens are faster in the open."]);
}
// ---- military base 5 km north of the city: Captain John keeps the detonation magazine for Bohdan ----
// layout in local coords (x east, z south). Walls 110 x 110 m, 5 m high, the gate in the west wall faces the road x = -496.
// BASEPLAN is shared with the far mockup (poiFar0), so both always match.
const BWH = 55, // half size of the walled square
  BWALLH = 5,
  BGATE = 6, // half width of the gate opening
  BDRV = [-93, -55.5, 10], // driveway: from x, to x, width (local, along z = 0)
  BASEPLAN = [
    // [w, h, d, x, z, colour, model of the City Kit Industrial (w: its width)]
    [24, 9.5, 10.4, 25, 18, 0x7a7f5c, "ind-barracks"], // barracks
    [24, 9.5, 10.4, 25, 36, 0x7a7f5c, "ind-barracks"], // barracks
    [22, 9, 18.2, -25, -30, 0x5d6650, "ind-hangar"], // hangar
    [12, 5.1, 7.1, -30, 30, 0x8a7a5a, "ind-depot"], // depot
  ],
  // shipping containers, 6.1 x 2.7 x 2.6 m: [x, z, turn, kind, stands on another one]
  BCONT = [
    [-45, 22, 0, "a"],
    [-41.4, 22.4, 0.06, "b"],
    [-45, 22.2, 0, "c", 1],
    [-45, 30, 0, "c"],
    [-6, -44, Math.PI / 2, "b"],
    [-6, -40.4, Math.PI / 2 + 0.05, "a"],
    [-6, -44, Math.PI / 2, "a", 1],
  ],
  BTOWERS = [
    [-49, -49],
    [49, -49],
    [49, 49],
    [-49, 49],
  ],
  // wall pieces [x0, z0, x1, z1]
  BWALLS = [
    [-BWH, -BWH, BWH, -BWH],
    [-BWH, BWH, BWH, BWH],
    [BWH, -BWH, BWH, BWH],
    [-BWH, -BWH, -BWH, -BGATE],
    [-BWH, BGATE, -BWH, BWH],
  ];
var JOHN = { s: 0 }; // 0 not met, 1 hunting 20 brutes, 2 magazine given
// John and the crate are inside the headquarters: its hall (y = UG, like every interior) lies at INTC.base
const JOHNP = [0, 3]; // John in the hall (local to the hall)
function obRect(g, x, z, w, d, id) {
  // a rectangle of collision circles (rounded corners)
  const r = Math.min(w, d) / 2 + 0.2,
    L = Math.max(w, d),
    ax = w >= d;
  const n = Math.max(1, Math.ceil((L - 2 * r) / r) + 1);
  for (let i = 0; i < n; i++) {
    const t = n == 1 ? 0 : -L / 2 + r + ((L - 2 * r) * i) / (n - 1);
    ob(g, ax ? x + t : x, ax ? z : z + t, r, id);
  }
}
const BCONTS = 7.4; // the size of the containers
// a military crate (the same model as Captain John's), 1.3 m, with its collision
function milCrate(g, x, z, ry, id, y) {
  const o = boxMesh(CRG) || A(G(), Bx(1.3, 1.2, 1.3), 0x647885, 0, 0, 0),
    h = CRG.g ? CRG.g.boundingBox.max.y - CRG.g.boundingBox.min.y : 1.2;
  o.position.set(x, (y || 0) * h + h / 2, z);
  o.rotation.y = ry || 0;
  g.add(o);
  if (!y) ob(g, x, z, 0.72, id);
}
function buildBase(g) {
  const id = g.userData.id;
  // high concrete wall: panels (0.4 m thick) between posts, with a dark wire strip on top
  const KL = [];
  for (const [x0, z0, x1, z1] of BWALLS) {
    const L = Math.hypot(x1 - x0, z1 - z0),
      cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      hor = z0 == z1;
    const np = Math.round(L / 4.2);
    for (let i = 0; i <= np; i++) {
      const t = i / np,
        u = (i + 0.5) / np,
        r = hor ? Math.PI / 2 : 0;
      KL.push(["ic-wallpanel", x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, r, [0.7, BWALLH + 0.15, 0.7], 0x7c7d76]);
      if (i < np) KL.push(["ic-wallpanel", x0 + (x1 - x0) * u, z0 + (z1 - z0) * u, r, [0.4, BWALLH, L / np], i % 2 ? 0x9c9d94 : 0x969789]);
    }
    A(g, hor ? Bx(L + 0.6, 0.35, 0.3) : Bx(0.3, 0.35, L + 0.6), 0x3a3a3a, cx, BWALLH + 0.17, cz);
    const n = Math.ceil(L / 1.5);
    for (let i = 0; i <= n; i++) ob(g, x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, 1, id);
    if (typeof FPR != "undefined") FPR.push({ g, lx: cx, lz: cz, hx: hor ? L / 2 : 0.3, hz: hor ? 0.3 : L / 2, id });
  }
  // gate: two pillars, a beam with the sign, sandbags inside
  for (const s of [-1, 1]) {
    A(g, Bx(1.4, 6.6, 1.4), 0x6f705f, -BWH, 3.3, s * (BGATE + 0.7));
    ob(g, -BWH, s * (BGATE + 0.7), 1.1, id);
    for (const x of [-BWH + 5, -BWH - 4]) milBags(g, KL, x, s * (BGATE + 3), -Math.PI / 2, id);
  }
  A(g, Bx(0.5, 1.4, BGATE * 2 + 2.8), 0x4a5a3a, -BWH, 6.9, 0);
  {
    const sg = new THREE.Mesh(
      new THREE.PlaneGeometry(BGATE * 2 + 1.6, 1.2),
      new THREE.MeshBasicMaterial({ map: signTex("MILITARY BASE", 768, 72, "#2f3d24", "#f2e6b0") }),
    );
    sg.position.set(-BWH - 0.3, 6.9, 0);
    sg.rotation.y = -Math.PI / 2;
    g.add(sg);
  }
  // red-white barrier, raised
  {
    const b = G();
    for (let i = 0; i < 6; i++) A(b, Bx(0.18, 1.1, 0.18), i % 2 ? 0xffffff : 0xd1292f, 0, 0.55 + i * 1.1, 0);
    b.position.set(-BWH + 0.6, 1.1, -BGATE + 0.4);
    b.rotation.x = 0.25;
    g.add(b);
  }
  // buildings with flat dark roofs and doors
  for (const [w, h, d, x, z, c, nm] of BASEPLAN) {
    if (nm && kmodels[nm]) {
      const o = kc(nm, w);
      o.position.set(x, 0, z);
      g.add(o);
      obRect(g, x, z, w, d, id);
      if (typeof FPR != "undefined") FPR.push({ g, lx: x, lz: z, hx: w / 2, hz: d / 2, id });
      continue;
    }
    A(g, Bx(w, h, d), c, x, h / 2, z);
    A(g, Bx(w + 0.6, 0.4, d + 0.6), 0x4a4d3e, x, h + 0.2, z);
    A(g, Bx(2.2, 2.6, 0.12), 0x3a3227, x, 1.3, z + d / 2 + 0.06);
    for (const k of [-1, 1]) A(g, Bx(1.8, 1.1, 0.1), 0x9ad0ff, x + k * w * 0.3, h * 0.55, z + d / 2 + 0.05);
    obRect(g, x, z, w, d, id);
    if (typeof FPR != "undefined") FPR.push({ g, lx: x, lz: z, hx: w / 2, hz: d / 2, id });
  }
  for (const [x, z, ry, k, up] of BCONT) {
    const km = kmodels["ind-box-" + k];
    if (!km) continue;
    const o = km.clone(true);
    o.scale.setScalar(BCONTS);
    o.position.set(x, up ? 0.35 * BCONTS : 0, z);
    o.rotation.y = ry;
    g.add(o);
    if (!up) for (const t of [-2.2, -1.1, 0, 1.1, 2.2]) ob(g, x + Math.sin(ry) * t, z + Math.cos(ry) * t, 1.15, id);
  }
  // watchtowers in the corners
  for (const [x, z] of BTOWERS) milTower(g, KL, x, z, 0, 1, id);
  // flag, trucks, ammo boxes
  milFlag(g, KL, 2, -26, Math.PI, 1.15, id); // (the cloth flies away from the headquarters)
  {
    const m = kitMesh(KL);
    if (m) g.add(m);
  }
  for (const [x, z] of [
    [-12, 40],
    [-8, 40],
    [-30, 42],
  ]) {
    milCrate(g, x, z, x * 0.7, id);
  }
  if (kmodels.truck) {
    carAt(g, "truck", -8, -6, 0.2);
    carAt(g, "truck", -20, 8, -0.3);
  }
  // Bohdan's crate next to John (until he hands over the magazine)
  // the headquarters is a building of its own (POI "hq", a Kenney model with a door, like every character's building)
  buildGateBlock(g);
  // driveway from the road (x = -96 local) to the gate, with white edge lines, and two parked cars outside
  {
    const L = BDRV[1] - BDRV[0],
      cx = (BDRV[0] + BDRV[1]) / 2,
      mat = (c) =>
        new THREE.MeshLambertMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const a = new THREE.Mesh(new THREE.PlaneGeometry(L, BDRV[2]), mat(0x5b5f6b));
    a.rotation.x = -Math.PI / 2;
    a.position.set(cx, 0.03, 0);
    g.add(a);
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.25), mat(0xe8e8e0));
      e.rotation.x = -Math.PI / 2;
      e.position.set(cx, 0.04, s * (BDRV[2] / 2 - 0.5));
      g.add(e);
    }
  }
  carAt(g, "suv", -72, -8.5, Math.PI / 2);
  carAt(g, "truck", -80, 8.5, -Math.PI / 2);
}
// the crate is taken away together with its obstacle (it used to leave an invisible wall)
function baseCrateOff(g) {
  const o = g.userData.crate;
  if (!o) return;
  g.remove(o);
  g.userData.crate = null;
  arrDrop(obstacles, (q) => o.userData.obs.includes(q));
}
function baseCrate(g) {
  const id = g.userData.id;
  {
    const o = G(),
      bm = A(o, Cy(0.9, 0.9, 5, 14), 0xff9a30, 0, 2.5, 0, 0xc05a10);
    bm.material.transparent = true;
    bm.material.opacity = 0.3;
    beamify(bm); // fades out upwards, with a ring of light on the ground
    const bx = boxMesh(CRG);
    if (bx) {
      bx.position.y = (CRG.g.boundingBox.max.y - CRG.g.boundingBox.min.y) / 2;
      bx.rotation.y = Math.PI / 2 - 0.3; // the yellow stripes look at the door
      o.add(bx);
    } else A(o, Bx(1.3, 1.2, 1.3), 0x647885, 0, 0.6, 0); // (the models are still loading)
    o.position.set(JOHNP[0] + 4, 0, JOHNP[1]);
    g.add(o);
    const n = obstacles.length;
    ob(g, JOHNP[0] + 4, JOHNP[1], 0.75, "hqin");
    o.userData.obs = obstacles.slice(n);
    g.userData.crate = o;
  }
}
// the headquarters hall: map table, lockers, the flag, John and Bohdan's crate
function buildBaseIn(g) {
  hallN(g, "hqin", 14, 10);
  {
    const L = [];
    milFlag(g, L, 13.45, -0.9, Math.PI / 2, 0.6); // by the wall, 4.9 m
    const m = kitMesh(L);
    if (m) g.add(m);
  }
  A(g, Bx(3.6, 3, 0.3), 0x4a5a3a, 0, 5.9, -10.4, 0x203010);
  doorGlass(g, "hqin", "z", -10);
  (TP.hq = TP.hq || {}).in = rectPad(mkPad(g, 0, -7.4), "z", 0, -9.7, 28, 1.6);
  if (!MAGTAKEN) baseCrate(g);
}
function talkJohn(n) {
  const N = n.name,
    BP = POIS.find((p) => p.id == "hqin");
  if (talkAfter(n)) return;
  if (Q.s < 9)
    talkLines(N, [
      "Captain John. This is a military zone, civilian.",
      "Whatever is in my crates stays in my crates. Move along.",
    ]);
  else if (Q.s == 9 && JOHN.s == 0)
    talkLines(
      N,
      [
        "Bohdan sent you? The old sapper is still alive. Good.",
        "Yes, the detonation magazine is in that crate. It is the last one we have.",
        "I will not hand it to somebody who dies on the way back. Show me you can fight.",
        "Kill twenty brutes, the big ones. Then the crate is yours.",
      ],
      () => {
        JOHN.s = 1;
        WAR.jb = 0;
        say("Task: kill 20 brutes for Captain John (0/20)");
      },
    );
  else if (Q.s == 9 && JOHN.s == 1) {
    if ((WAR.jb || 0) >= 20)
      talkLines(
        N,
        [
          "Twenty brutes. I watched some of it from the tower. Not bad at all.",
          "The magazine is yours. Handle it like a newborn, and get it to Bohdan in Diana.",
        ],
        () => {
          JOHN.s = 2;
          inv.mag = 1;
          MAGTAKEN = 1;
          if (BP && BP.g) baseCrateOff(BP.g);
          Q.s = 10;
          ui();
          say("Detonation magazine received. Take it to Bohdan in Diana");
        },
      );
    else talkLines(N, ["Brutes so far: " + (WAR.jb || 0) + " of 20. The crate is not going anywhere."]);
  } else talkLines(N, ["Bohdan builds bombs that do not fail. Go and blow that ship to pieces."]);
}
// ---- the base gate is blocked: hard rock rubble outside, an electric fence in the opening (30 damage on touch) ----
// the rubble breaks only with the rock harvester from Tess (3 hits per boulder); then the switch on the gate pillar cuts the power
var GBLK = { r: [3, 3, 3], pw: 1, seen: 0 },
  RHQ = 0; // 1: Tess asked for the harvester materials
const BLKR = [
    [-57.2, -3.6, 2.3],
    [-57.6, 0.2, 2.3],
    [-57.2, 3.9, 2.3],
  ],
  BFX = -53, // fence line (local x), across the gate opening
  BSW = [-56.2, 5.9], // power switch on the south gate pillar
  RHN = PRC.harv;
function buildGateBlock(g) {
  const id = g.userData.id,
    U = (g.userData.blk = { rocks: [], fob: [], wires: [] });
  // hard rock: dark basalt with glowing orange veins
  BLKR.forEach(([x, z, r], i) => {
    const o = G();
    const a = A(o, Ic(r), 0x3b414d, 0, r * 0.75, 0);
    a.scale.set(1, 0.8, 1.1);
    const b = A(o, Ic(r * 0.6), 0x2f343e, r * 0.5, r * 0.35, -r * 0.4);
    b.rotation.y = 0.7;
    for (let k = 0; k < 3; k++) {
      const v = A(o, Bx(0.12, 0.12, r * 1.4), 0xff7a2a, 0, r * (0.5 + k * 0.25), 0, 0xff5a10);
      v.rotation.set(0.3 * k, 0.9 * k + i, 0.4);
    }
    o.position.set(x, 0, z);
    o.rotation.y = i * 1.3;
    g.add(o);
    obstacles.push({ x: g.position.x + x, z: g.position.z + z, r, c: "poi:" + id });
    U.rocks.push({ m: o, ob: obstacles[obstacles.length - 1], x: g.position.x + x, z: g.position.z + z });
  });
  // electric fence: posts, wires, warning sign
  for (let z = -BGATE; z <= BGATE + 0.01; z += 2) A(g, Bx(0.2, 2.6, 0.2), 0x55585e, BFX, 1.3, z);
  for (const y of [0.5, 1.1, 1.7, 2.3]) {
    const w = A(g, Bx(0.06, 0.06, BGATE * 2), 0x9fe6ff, BFX, y, 0, 0x4ab8ff);
    U.wires.push(w);
  }
  for (let z = -BGATE + 0.5; z < BGATE; z += 1) {
    obstacles.push({ x: g.position.x + BFX, z: g.position.z + z, r: 0.6, c: "poi:" + id });
    U.fob.push(obstacles[obstacles.length - 1]);
  }
  {
    const sg = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.8),
      new THREE.MeshBasicMaterial({ map: signTex("DANGER! HIGH VOLTAGE", 512, 120, "#ffd21a", "#1a1a1a") }),
    );
    sg.position.set(BFX - 0.15, 1.6, 0);
    sg.rotation.y = -Math.PI / 2;
    g.add(sg);
    U.wires.push(null);
  }
  // power switch box
  const sw = G();
  A(sw, Bx(0.3, 0.9, 0.7), 0x4a4f58, 0, 1.4, 0);
  U.lamp = A(sw, Bx(0.12, 0.2, 0.2), 0xff3030, -0.18, 1.75, 0, 0xff2020);
  sw.position.set(BSW[0], 0, BSW[1]);
  g.add(sw);
  blkSync(g);
}
// make meshes and collision follow GBLK (also after a load or a debug reset)
function blkSync(g) {
  const U = g && g.userData.blk;
  if (!U) return;
  U.rocks.forEach((k, i) => {
    const hp = GBLK.r[i];
    k.m.visible = hp > 0;
    k.m.scale.setScalar(0.55 + (0.45 * Math.max(0, hp)) / 3);
    k.ob.x = hp > 0 ? k.x : 1e9;
  });
  const gx = g.position.x;
  U.fob.forEach((o) => (o.x = GBLK.pw ? gx + BFX : 1e9));
  for (const w of U.wires) if (w) w.visible = !!GBLK.pw;
  if (U.lamp) U.lamp.material.color.setHex(GBLK.pw ? 0xff3030 : 0x30ff60), U.lamp.material.emissive && U.lamp.material.emissive.setHex(GBLK.pw ? 0xff2020 : 0x20c040);
}
function blkRocksLeft() {
  return GBLK.r.some((h) => h > 0);
}
// melee hit on the rubble or the switch; true when the hit was used here
function blkHit() {
  const bp = POIS.find((p) => p.id == "base"),
    g = bp && bp.g;
  if (!g || !g.userData.blk) return false;
  const px = pl.position.x,
    pz = pl.position.z;
  if (Math.hypot(px - bp.x, pz - bp.z) > 90) return false;
  const U = g.userData.blk;
  for (let i = 0; i < U.rocks.length; i++) {
    const k = U.rocks[i];
    if (GBLK.r[i] <= 0 || Math.hypot(px - k.x, pz - k.z) > BLKR[i][2] + 2.2) continue;
    if (!window.BLKT || performance.now() - window.BLKT > 2500) {
      window.BLKT = performance.now();
      say(
        gear.rh
          ? "Too hard for the axe. Swap to the rock harvester and hold Hit"
          : "This rock is too hard for the axe. Tess might have a tool for it",
      );
    }
    return true;
  }
  if (GBLK.pw && !blkRocksLeft() && Math.hypot(px - (bp.x + BSW[0]), pz - (bp.z + BSW[1])) < 3) {
    GBLK.pw = 0;
    sparks(bp.x + BSW[0], 1.5, bp.z + BSW[1], 0x9fe6ff, 14);
    blkSync(g);
    say("Fence power off. The way into the base is open");
    return true;
  }
  return false;
}
function gateUpd(dt) {
  const bp = POIS.find((p) => p.id == "base"),
    g = bp && bp.g;
  if (!g || !g.userData.blk || !g.visible) return;
  const px = pl.position.x,
    pz = pl.position.z,
    lx = px - bp.x,
    lz = pz - bp.z;
  if (!GBLK.seen && Math.hypot(lx + 58, lz) < 30) {
    GBLK.seen = 1;
    say(
      gear.rh
        ? "The gate is blocked by hard rock and an electric fence. Crush the rock with the harvester"
        : "The gate is blocked by hard rock and an electric fence. The axe won't do - Tess has a gift for you that will",
    );
  }
  if (GBLK.pw && !blkRocksLeft()) {
    // rubble already gone (older save): the fence is dead
    GBLK.pw = 0;
    blkSync(g);
  }
  if (!GBLK.pw) return;
  const U = g.userData.blk,
    t = performance.now() * 0.02;
  for (const w of U.wires) if (w) w.material.emissive && w.material.emissive.setHex(Math.sin(t + w.position.y * 3) > 0.6 ? 0xd8f4ff : 0x2a7ad0);
  // touching the live fence: 30 damage and a jolt back
  if (Math.abs(lz) < BGATE + 0.3 && Math.abs(lx - BFX) < 1.25 && !DRIVE) {
    hurt(30);
    const s = lx < BFX ? -1 : 1;
    pl.position.x = bp.x + BFX + s * 1.6;
    sparks(px, 1.2, pz, 0x9fe6ff, 12);
    if (!window.BLKZ || performance.now() - window.BLKZ > 2000) {
      window.BLKZ = performance.now();
      say("Zap! The fence is live");
    }
  }
}
// ---- the rock harvester (a weapon slot): works like the crystal collector - press Use and for 45 s (one battery)
// it takes every ordinary stone you walk over and drills a hard boulder in reach (3 s each); Use again pauses it ----
const HV = { i: -1, p: 0, sp: 0, c: 0 };
var HVT = 0,
  HVON = false,
  HVF = [],
  HVGM = null,
  HVMM = null;
function harvRock() {
  // the hard boulder in reach, or -1
  const bp = POIS.find((p) => p.id == "base"),
    g = bp && bp.g;
  if (!g || !g.userData.blk) return -1;
  const U = g.userData.blk;
  for (let i = 0; i < U.rocks.length; i++) {
    const k = U.rocks[i];
    if (GBLK.r[i] > 0 && Math.hypot(pl.position.x - k.x, pl.position.z - k.z) < BLKR[i][2] + 2.4) return i;
  }
  return -1;
}
function harvLabel() {
  if (HVT > 0 && HVON) return harvRock() >= 0 && HV.p > 0 ? "Drill " + Math.round(HV.p * 100) + "%" : Math.ceil(HVT) + "s";
  return HVT > 0 || inv.batt > 0 ? "Use" : "Empty";
}
function harvHit() {
  if (harvRock() < 0 && !HVON && blkHit()) return; // the fence switch also works with the harvester in hand
  if (HVT > 0) {
    cd = 0.3;
    HVON = !HVON;
    ui();
    say(HVON ? "Rock harvester on" : "Rock harvester stopped. " + Math.ceil(HVT) + " s left");
    return;
  }
  if (!(inv.batt > 0)) {
    cd = 0.25;
    say("No battery: craft a harvester battery (2 crystals, 2 stone)");
    cwOpen("c");
    return;
  }
  inv.batt--;
  HVT = 45;
  HVON = true;
  cd = 0.4;
  ui();
  say("Rock harvester on for 45 s");
}
function harvUpd(dt) {
  if (GUN.cur != "harv" || !gear.rh) HVON = false;
  const px = pl.position.x,
    pz = pl.position.z,
    dr = TOOLX.harv.userData.drum;
  // stones flying to the hero
  for (let i = HVF.length - 1; i >= 0; i--) {
    const f = HVF[i];
    f.t += dt;
    const k = Math.min(1, f.t / f.d),
      e = k * k * (3 - 2 * k);
    f.m.position.set(f.x + (px - f.x) * e, f.y + (pl.position.y + 1.1 - f.y) * e + Math.sin(k * Math.PI) * 0.9, f.z + (pz - f.z) * e);
    f.m.rotation.y += dt * 9;
    f.m.scale.setScalar(1 - 0.5 * k);
    if (k >= 1) {
      scene.remove(f.m);
      HVF.splice(i, 1);
      inv.stone += f.g;
      sparks(px, pl.position.y + 1.1, pz, 0xcfd6dd, 6);
      ui();
    }
  }
  if (!(HVT > 0 && HVON) || DRIVE || FLYING || INSIDE) {
    HV.p = Math.max(0, HV.p - dt * 0.2);
    return;
  }
  HVT -= dt;
  if (dr) dr.rotation.x += dt * 12; // slow enough for the 8 steel sectors to read as a spin on screen
  if (HVT <= 0) {
    HVT = 0;
    HVON = false;
    say(inv.batt > 0 ? "Rock harvester battery empty. Press Use for the next one (" + inv.batt + ")" : "Rock harvester battery empty");
    ui();
  }
  // the running disc cuts enemies in front of you exactly like the chainsaw: 8 damage every 0.9 s up to 3.5 m
  HV.k = (HV.k || 0) - dt;
  if (HVON && HV.k <= 0) {
    HV.k = 0.9;
    sawCut();
  }
  // ordinary stones: only the ones you walk over or right next to (2.3 m; a stone's collision keeps you 1.5 m away)
  HV.c -= dt;
  if (HV.c <= 0) {
    HV.c = 0.1;
    for (const n of nodes) {
      if (n.type != "stone" || n.t > 0 || !n.m.visible) continue;
      const dx = n.x - px,
        dz = n.z - pz,
        d2 = dx * dx + dz * dz;
      if (d2 > 5.3) continue;
      n.m.visible = false;
      nodeTaken(n);
      n.hp = n.max;
      if (!HVGM) {
        HVGM = new THREE.DodecahedronGeometry(0.45, 0);
        HVMM = new THREE.MeshLambertMaterial({ color: 0x9aa0a8 });
      }
      const m = new THREE.Mesh(HVGM, HVMM),
        y = H(n.x, n.z) + 1;
      m.position.set(n.x, y, n.z);
      scene.add(m);
      HVF.push({ m, x: n.x, y, z: n.z, t: 0, d: 0.35 + Math.sqrt(d2) / 45, g: n.gain });
      sparks(n.x, 1, n.z, 0xcfd6dd, 6);
    }
  }
  // a hard boulder in reach: drilled through in 3 s of running time
  const i = harvRock();
  if (i != HV.i) {
    HV.i = i;
    HV.p = 0;
  }
  if (i >= 0) {
    HV.p += dt / 3;
    HV.sp -= dt;
    const k = harvKey(i);
    if (HV.sp <= 0) {
      HV.sp = 0.12;
      sparks(k.x, 1 + Math.random(), k.z, 0xffa040, 4);
    }
    if (HV.p >= 1) {
      GBLK.r[i] = 0;
      inv.stone += 5;
      HV.p = 0;
      sparks(k.x, 1.5, k.z, 0xffa040, 18);
      // the last boulder lay on the fence cable: drilling through it cuts the power, the way in is open
      if (!blkRocksLeft()) GBLK.pw = 0;
      say(blkRocksLeft() ? "Boulder drilled through! +5 stone" : "Rubble cleared! +5 stone. The fence cable is cut: the way into the base is open");
      const bp = POIS.find((p) => p.id == "base");
      if (bp && bp.g) blkSync(bp.g);
      ui();
    }
  }
}
function harvKey(i) {
  const bp = POIS.find((p) => p.id == "base");
  return bp.g.userData.blk.rocks[i];
}
// Tess builds the rock harvester
// after the spraying Tess has a gift for you: the rock harvester (an angle grinder) turning in her workshop.
// Take it once you have the things she needs (RHN) to rebuild it; with it the battery recipe and one battery
const RHP = [-75.5, -112.5]; // world x/z in the workshop hall: open floor, clear of the machines
function rhHave() {
  return prHave(RHN);
}
function talkTessRH(n) {
  if (gear.rh || Q.s < 7) return false;
  talkLines(n.name, [
    "You sprayed the whole region - people are getting better everywhere. Thank you. The gift is over there: a rock harvester I built from an old angle grinder.",
    "Switch it on and for 45 seconds it swallows every stone you walk over, and it cuts even the hardest rock.",
    "It still needs parts: " + prTxt(RHN) + ". You have " + rhHave() + ". Bring them and take it.",
  ]);
  return true;
}
function rhObj() {
  const bp = POIS.find((p) => p.id == "workshopin"),
    g = bp && bp.g;
  if (!g) return null;
  if (!g.userData.rh || (!g.userData.rh._m && kmodels["lp-grinder"])) {
    if (g.userData.rh) g.remove(g.userData.rh);
    const o = G();
    if (kmodels["lp-grinder"]) {
      const c = kmodels["lp-grinder"].clone(true);
      c.scale.setScalar(2.6);
      c.position.set(0, -0.3, 0.35);
      o.add(c);
      o._m = 1;
    } else o.add(harvProc());
    const bm = A(o, Cy(0.7, 0.7, 3, 12), 0x5ab8ff, 0, 1.2, 0, 0x2a6ac0);
    bm.material.transparent = true;
    bm.material.opacity = 0.18;
    beamify(bm);
    o.position.set(RHP[0] - g.position.x, 1.3, RHP[1] - g.position.z);
    g.add(o);
    g.userData.rh = o;
  }
  return g.userData.rh;
}
function rhNear() {
  if (gear.rh || Q.s < 7 || !inInt(pl.position.x, pl.position.z)) return false;
  const o = rhObj();
  return !!(o && o.visible && Math.hypot(RHP[0] - pl.position.x, RHP[1] - pl.position.z) < 3);
}
function rhTake() {
  cd = 0.5;
  if (Object.keys(RHN).some((k) => (inv[k] || 0) < RHN[k])) {
    talkLines("Engineer Tess", ["Not yet - I still need parts for it: " + prTxt(RHN) + ". You have " + rhHave() + "."]);
    return;
  }
  for (const k in RHN) inv[k] -= RHN[k];
  gear.rh = 1;
  RHQ = 1;
  unlock("batt", "Harvester battery");
  inv.batt = (inv.batt || 0) + 1;
  setW("harv");
  ui();
  say("Rock harvester received! It is in your weapons (Swap). One battery included");
}
function rhUpd(dt) {
  const o = Q.s >= 7 ? rhObj() : null;
  if (!o) return;
  o.visible = !gear.rh;
  if (o.visible) {
    o.rotation.y += dt * 1.4;
    o.position.y = 1.3 + Math.sin(T * 2 + 1) * 0.08;
  }
}
// ---- chainsaw: appears on Tess's workbench once she is vaccinated. Running through a tree fells it;
// while it runs on fuel it cuts every enemy right in front of you ----
const SAWP = [-70.1, -117.72]; // the workbench in the workshop hall (world x/z; the hall is at y = UG)
let SAWO = null;
function sawPrep() {
  // the chainsaw lying on the workbench (shown only while it is there to take)
  const bp = POIS.find((p) => p.id == "workshopin"),
    g = bp && bp.g;
  if (!g) return null;
  if (!g.userData.saw || (!g.userData.saw._m && kmodels["lp-saw"])) {
    if (g.userData.saw) g.remove(g.userData.saw);
    let o;
    if (kmodels["lp-saw"]) {
      o = G();
      const c = sawModel(1.2);
      o.add(c);
      o._m = 1;
    } else o = sawProc();
    // it lies along the bench (7.5 x 1.9 m, its top at 1.29 m): the middle of the saw over the middle of the table, its lowest point on the top
    o.rotation.y = 1.45;
    o.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(o),
      m = o.worldToLocal(b.getCenter(new THREE.Vector3()));
    o.position.set(SAWP[0] - g.position.x - (b.min.x + b.max.x) / 2, 1.3 - b.min.y, SAWP[1] - g.position.z - (b.min.z + b.max.z) / 2);
    const bm = A(o, Cy(0.7, 0.7, 3, 12), 0xff9a30, m.x, b.min.y + 1.5, m.z, 0xc05a10);
    bm.material.transparent = true;
    bm.material.opacity = 0.22;
    beamify(bm);
    g.add(o);
    g.userData.saw = o;
  }
  return g.userData.saw;
}
function sawNear() {
  if (!VAC.tess || gear.saw || !inInt(pl.position.x, pl.position.z)) return false;
  const o = sawPrep();
  return !!(o && o.visible && Math.hypot(SAWP[0] - pl.position.x, SAWP[1] - pl.position.z) < 3.2);
}
const SAWN = PRC.saw; // what Tess wants for the chainsaw
function sawTake() {
  cd = 0.5;
  const lack = Object.keys(SAWN).filter((k) => (inv[k] || 0) < SAWN[k]);
  if (lack.length) {
    takeTask("saw");
    talkLines("Engineer Tess", [
      "The chainsaw is yours once I get the parts for my own work back: " + prTxt(SAWN) + ".",
      "You have " + prHave(SAWN) + ".",
      "It is on your task list now.",
    ]);
    return;
  }
  for (const k in SAWN) inv[k] -= SAWN[k];
  gear.saw = 1;
  unlock("fuel", "Chainsaw fuel");
  inv.fuel = (inv.fuel || 0) + 1; // one tank to start with
  const o = sawPrep();
  if (o) o.visible = false;
  setW("saw");
  ui();
  talkLines("Engineer Tess", [
    "Feeling human again - thanks for the shot. Take the chainsaw, I fixed it up while I was sick and bored.",
    "It runs on fuel: one tank is a minute of work, here is a full one. I'll show you how to mix more: two wood, one crystal.",
    "Start it and run through trees, it fells them. And anything with claws that comes too close gets cut.",
  ]);
}
// fuel: like the crystal collector - Use starts it for 60 s (one fuel), Use again pauses it
var SAWT = 0,
  SAWON = false;
let SAWS = 0,
  SAWC = 0;
function sawLabel() {
  return SAWT > 0 && SAWON ? Math.ceil(SAWT) + "s" : SAWT > 0 || inv.fuel > 0 ? "Use" : "Empty";
}
function sawHit() {
  if (SAWT > 0) {
    cd = 0.3;
    SAWON = !SAWON;
    ui();
    say(SAWON ? "Chainsaw on" : "Chainsaw stopped. " + Math.ceil(SAWT) + " s left");
    return;
  }
  if (!(inv.fuel > 0)) {
    cd = 0.25;
    say("No fuel: craft chainsaw fuel (2 wood, 1 crystal)");
    cwOpen("c");
    return;
  }
  inv.fuel--;
  SAWT = 60;
  SAWON = true;
  cd = 0.4;
  ui();
  say("Chainsaw on for 60 s");
}
// a running saw cuts every enemy right in front of you (up to 3.5 m) as hard as a point-blank shotgun blast, every 0.9 s
function sawCut() {
  const fx = -Math.sin(yaw),
    fz = -Math.cos(yaw);
  for (const f of foes) {
    if (f.dead) continue;
    const dx = f.m.position.x - pl.position.x,
      dz = f.m.position.z - pl.position.z,
      al = dx * fx + dz * fz;
    if (al < -0.5 || al > 3.5) continue;
    if (Math.abs(dx * fz - dz * fx) > 1.5 * Math.max(1, f.m.scale.x)) continue;
    f.hp -= 8;
    hitFx(f, f.hp <= 0);
    foePush(f, fx, fz, 8);
    sparks(f.m.position.x, 1.2, f.m.position.z, 0xff5040, 8);
    if (f.hp <= 0) {
      f.dead = 10;
      f.m.visible = false;
      dropFor(f);
    }
  }
}
function sawUpd(dt) {
  // the chainsaw on the workbench: visible once Tess is vaccinated, until you take it
  const o = SAWO || null;
  if (VAC.tess && !gear.saw) {
    const s = sawPrep();
    if (s) s.visible = true;
  } else {
    const bp = POIS.find((p) => p.id == "workshopin");
    if (bp && bp.g && bp.g.userData.saw) bp.g.userData.saw.visible = false;
  }
  if (GUN.cur != "saw" || !gear.saw) SAWON = false;
  if (!(SAWT > 0 && SAWON) || DRIVE || FLYING || INSIDE) return;
  SAWT -= dt;
  if (SAWT <= 0) {
    SAWT = 0;
    SAWON = false;
    say(inv.fuel > 0 ? "Chainsaw out of fuel. Press Use for the next tank (" + inv.fuel + ")" : "Chainsaw out of fuel");
    ui();
    return;
  }
  SAWC -= dt;
  if (SAWC <= 0) {
    SAWC = 0.9;
    sawCut();
  }
  // running chain: the top run slides towards the nose and the bottom run back, one tooth pitch (0.13) at a time
  const ch = TOOLX.saw.userData.chain;
  if (ch) {
    const k = ((T * 7) % 1) * 0.13;
    for (const m of ch.top) m.position.z = -k;
    for (const m of ch.bot) m.position.z = k;
  }
  const px = pl.position.x,
    pz = pl.position.z;
  SAWS -= dt;
  if (SAWS > 0) return;
  SAWS = 0.1;
  // trees within 3 m (a tree's collision keeps you about 1.2 m from its centre): cut down
  for (const n of nodes) {
    if (n.type != "wood" || n.t > 0 || n.hp <= 0 || !n.m.visible) continue;
    const dx = n.x - px,
      dz = n.z - pz;
    if (dx * dx + dz * dz > 9) continue;
    n.hp = 0;
    inv.wood += n.gain;
    treeFell(n, dx, dz); // it falls away from the hero (25zc)
    nodeTaken(n);
    sparks(n.x, 1.2, n.z, 0xc8a060, 10);
    say("+" + n.gain + " wood");
    ui();
  }
}
// ---- the invisibility cloak: turning above the floor next to Tess (once she is vaccinated).
// Take it for PRC.cloak: 3 cloaks and the recipe ----
const CLKP = [-75.5, -108]; // world x/z in the workshop hall: open floor in front of the entrance, clear of the machines
// the violet cloak on an almost invisible man: the statue by Zsky (assets/models/ic-cloak.glb), its cloth cut off
// from the body (two materials: cloth, body)
function cloakFig(h) {
  if (!kmodels["ic-cloak"]) return null;
  const f = kmodels["ic-cloak"].clone(true);
  f.traverse((q) => {
    if (!q.isMesh) return;
    const body = q.material.name == "body";
    q.material = new THREE.MeshLambertMaterial(
      body
        ? { color: 0xc8b0ff, emissive: 0x6a4ad0, transparent: true, opacity: 0.28, side: THREE.DoubleSide }
        : { color: 0x7a4ad8, emissive: 0x2a1060, side: THREE.DoubleSide },
    );
  });
  const b = new THREE.Box3().setFromObject(f),
    k = h / (b.max.y - b.min.y),
    c = b.getCenter(new THREE.Vector3()),
    w = G();
  f.position.sub(c);
  w.add(f);
  w.scale.setScalar(k);
  return w;
}
function cloakProc() {
  const o = G(),
    m = cloakFig(1.7) || A(o, Bx(0.8, 1.4, 0.4), 0x7a4ad8, 0, 0, 0, 0x2a1060);
  o.add(m);
  const bm = A(o, Cy(1, 1, 4.2, 14), 0x9a7aff, 0, 0.95, 0, 0x5a3ac0);
  bm.material.transparent = true;
  bm.material.opacity = 0.18;
  beamify(bm);
  o.userData.m = m;
  return o;
}
function cloakObj() {
  const bp = POIS.find((p) => p.id == "workshopin"),
    g = bp && bp.g;
  if (!g) return null;
  if (!g.userData.clk) {
    const o = cloakProc();
    o.position.set(CLKP[0] - g.position.x, 1.3, CLKP[1] - g.position.z);
    g.add(o);
    g.userData.clk = o;
  }
  return g.userData.clk;
}
function cloakNear() {
  if (!VAC.tess || window.UNL.clkT || !inInt(pl.position.x, pl.position.z)) return false;
  const o = cloakObj();
  return !!(o && o.visible && Math.hypot(CLKP[0] - pl.position.x, CLKP[1] - pl.position.z) < 3);
}
function cloakTake() {
  cd = 0.5;
  if (cloakWait()) {
    if (Q.s != 11) takeTask("cloak"); // (at stage 11 it is the task of the story)
    talkLines("Engineer Tess", [
      "The cloak? It hides you from their eyes. Tuning it eats a lot: " + prTxt(CLKN) + ".",
      "You have " +
        prHave(CLKN) +
        ".",
      "It is on your task list now.",
    ]);
    return;
  }
  // paid (cloakWait took the material and gave 3 cloaks)
  window.UNL.clkT = 1;
  unlock("cloak", "Invisibility cloak");
  showRecipe("cloak");
  const o = cloakObj();
  if (o) o.visible = false;
  say("Invisibility cloak: 3 charges, and you can craft more");
}
function cloakTableUpd(dt) {
  const o = VAC.tess ? cloakObj() : null;
  if (!o) return;
  o.visible = !window.UNL.clkT;
  if (o.visible) {
    o.rotation.y += dt * 1.4;
    o.position.y = 1.3 + Math.sin(T * 2) * 0.08;
  }
}
// ---- automatic tool for the resource you walk up to (only with no enemy within 20 m):
// tree -> chainsaw, else axe; crystal -> crystal collector, else axe; stone -> rock harvester, else axe.
// A tool counts only if it can run (time left or a charge in stock). Switches once per resource, so Swap still works ----
let ATK = null,
  ATC = null, // the resource you are standing by, and since when
  ATS = 0,
  ATP = null, // last position, for the speed check
  ATW = null, // the weapon that was in hand before an automatic switch to a tool
  ATT = null; // the tool switched to
const AUTOR = 20; // a live enemy this close: the weapon comes back, no switching to tools
const WEAPS = ["pistol", "shotgun", "rifle", "rocket", "mine"];
function foeWithin(r) {
  for (const f of foes)
    if (!f.dead && f.m.visible && Math.hypot(f.m.position.x - pl.position.x, f.m.position.z - pl.position.z) < r) return true;
  return false;
}
function autoTool() {
  if (DRIVE || FLYING || INSIDE || dlgOpen) return;
  // enemies around: the weapon comes back (unless you changed the tool yourself meanwhile)
  if (ATW) {
    if (GUN.cur != ATT) ATW = null;
    else if (foeWithin(AUTOR) && !toolKeep()) {
      const w = ATW;
      ATW = null;
      setW(w);
      if (GUN.cur == w) {
        refTool();
        ui();
      }
      return;
    }
  }
  const px = pl.position.x,
    pz = pl.position.z;
  let best = null,
    bd = 4.5 * 4.5;
  for (const n of nodes) {
    if (n.t > 0 || n.hp <= 0 || !n.m.visible) continue;
    const dx = n.x - px,
      dz = n.z - pz,
      d = dx * dx + dz * dz;
    if (d < bd) {
      bd = d;
      best = n;
    }
  }
  if (!best) {
    ATK = null;
    ATC = null;
    return;
  }
  if (best === ATK) return; // already chosen for this one: a manual Swap is not overridden
  if (foeWithin(AUTOR) || T - AIMW.seen < 3) return;
  // only after about 0.5 s by the same resource without running past it (speed under 1.5 m/s)
  const now = performance.now(),
    sp = ATP && now > ATP.t ? Math.hypot(px - ATP.x, pz - ATP.z) / ((now - ATP.t) / 1000) : 0;
  ATP = { x: px, z: pz, t: now };
  if (best !== ATC || sp > 1.5) {
    ATC = best;
    ATS = now;
    return;
  }
  if (now - ATS < 500) return;
  ATK = best;
  const t = best.type,
    w =
      // the tool is picked whenever you own it, even with no fuel / battery / charge left (Use then says what to craft)
      t == "wood"
        ? gear.saw
          ? "saw"
          : "melee"
        : t == "crystal"
          ? gear.collector || MAGT > 0
            ? "magnet"
            : "melee"
          : t == "stone"
            ? gear.rh
              ? "harv"
              : "melee"
            : null;
  // the axe is picked when this resource has no tool of its own in hand (e.g. a stone without the harvester), even if
  // other tools are owned; never with enemies near (foeWithin above)
  if (!w || GUN.cur == w || (w == "melee" && !gear.pipe)) return;
  if (WEAPS.includes(GUN.cur)) ATW = GUN.cur;
  else if (!ATW) ATW = null;
  ATT = w;
  GUN.cur = w;
  refTool();
  ui();
}

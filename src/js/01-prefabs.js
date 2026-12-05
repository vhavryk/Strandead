// ---- prefab library (procedural low-poly) ----
const A = (o, g, c, x, y, z, e) => {
  const m = new THREE.Mesh(g, M(c, e));
  m.position.set(x, y, z);
  o.add(m);
  return m;
};
const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d),
  Cy = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 6),
  Co = (r, h, s) => new THREE.ConeGeometry(r, h, s || 6),
  Ic = (r) => new THREE.IcosahedronGeometry(r, 0);
const G = () => new THREE.Group();
const PF = {
  pine() {
    const o = G();
    A(o, Cy(0.25, 0.4, 2, 5), 0x6b4a3a, 0, 1, 0);
    A(o, Co(1.6, 2.2), 0x2f8f5b, 0, 2.6, 0);
    A(o, Co(1.1, 2), 0x3fae6e, 0, 3.8, 0);
    return o;
  },
  oak() {
    const o = G();
    A(o, Cy(0.3, 0.45, 2.2, 5), 0x7a5238, 0, 1.1, 0);
    A(o, Ic(1.7), 0x4fb36b, 0, 3.3, 0);
    A(o, Ic(1.1), 0x62c97a, 0.8, 4.1, 0.3);
    return o;
  },
  birch() {
    const o = G();
    A(o, Cy(0.18, 0.25, 3, 5), 0xeeeadf, 0, 1.5, 0);
    A(o, Ic(1.3), 0xb8d94a, 0, 3.6, 0);
    return o;
  },
  rock() {
    const o = G();
    const r = A(o, new THREE.DodecahedronGeometry(1, 0), 0x8c8aa0, 0, 0.5, 0);
    r.scale.set(1 + R() * 0.5, 0.7 + R() * 0.4, 1 + R() * 0.5);
    return o;
  },
  stone() {
    return PF.rock();
  },
  crystal() {
    const o = G();
    A(o, new THREE.OctahedronGeometry(0.7, 0), 0x55e0f0, 0, 1.2, 0, 0x1a8a9a).scale.y = 1.9;
    return o;
  },
  bush() {
    const o = G();
    A(o, Ic(0.9), 0x3b9d5a, 0, 0.6, 0).scale.y = 0.8;
    return o;
  },
  bench() {
    const o = G();
    A(o, Bx(2, 0.15, 0.7), 0x9a6b44, 0, 0.55, 0);
    A(o, Bx(2, 0.7, 0.12), 0x9a6b44, 0, 0.95, -0.3);
    for (const s of [-1, 1]) A(o, Bx(0.15, 0.5, 0.6), 0x44445a, s * 0.85, 0.25, 0);
    return o;
  },
  lamp() {
    const o = G();
    A(o, Cy(0.2, 0.25, 0.3, 6), 0x44445a, 0, 0.15, 0);
    A(o, Cy(0.08, 0.1, 3.2, 5), 0x44445a, 0, 1.6, 0);
    A(o, Ic(0.3), 0xfff2a8, 0, 3.3, 0, 0xffd45a);
    return o;
  },
  fountain() {
    const o = G();
    A(o, Cy(2.4, 2.6, 0.7, 8), 0xb8b8c8, 0, 0.35, 0);
    A(o, Cy(2, 2, 0.3, 8), 0x5ec8ff, 0, 0.75, 0);
    A(o, Cy(0.3, 0.4, 1.6, 6), 0xb8b8c8, 0, 1.2, 0);
    A(o, Cy(1, 0.5, 0.35, 8), 0xb8b8c8, 0, 2, 0);
    A(o, Cy(0.85, 0.85, 0.1, 8), 0x5ec8ff, 0, 2.2, 0);
    return o;
  },
  flowers() {
    const o = G();
    A(o, Bx(2.4, 0.3, 2.4), 0x7a5238, 0, 0.15, 0);
    const cs = [0xff5c8a, 0xffd23f, 0xffffff, 0xb06cff];
    for (let i = 0; i < 8; i++) A(o, Ic(0.22), cs[i % 4], (R() - 0.5) * 1.8, 0.45, (R() - 0.5) * 1.8);
    return o;
  },
  table() {
    const o = G();
    A(o, Bx(2.4, 0.12, 1.2), 0x9a6b44, 0, 1, 0);
    for (const s of [-1, 1]) {
      A(o, Bx(2.4, 0.1, 0.5), 0x9a6b44, 0, 0.55, s * 1);
      for (const x of [-1, 1]) A(o, Bx(0.12, 1, 0.12), 0x6b4a3a, x * 1, 0.5, s * 0.4);
    }
    return o;
  },
  gazebo() {
    const o = G();
    A(o, Cy(3.2, 3.2, 0.2, 6), 0xe6d5b0, 0, 0.1, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      A(o, Cy(0.12, 0.12, 2.6, 5), 0xf4efe2, Math.cos(a) * 2.8, 1.5, Math.sin(a) * 2.8);
    }
    A(o, Co(3.8, 1.6), 0xd1495b, 0, 3.6, 0);
    return o;
  },
  pond() {
    const o = G();
    A(o, Cy(4, 4, 0.08, 10), 0x4fb9ee, 0, 0.04, 0);
    for (let i = 0; i < 9; i++) {
      const a = (i * Math.PI * 2) / 9;
      A(o, Ic(0.5), 0x9a98ad, Math.cos(a) * 4.1, 0.25, Math.sin(a) * 4.1);
    }
    return o;
  },
  swing() {
    const o = G();
    for (const x of [-1.8, 1.8]) for (const z of [-0.6, 0.6]) A(o, Bx(0.12, 2.8, 0.12), 0xd1495b, x, 1.4, z);
    A(o, Bx(3.8, 0.14, 0.14), 0xd1495b, 0, 2.8, 0);
    for (const x of [-0.6, 0.6]) {
      A(o, Bx(0.04, 1.9, 0.04), 0x44445a, x, 1.85, 0);
      A(o, Bx(0.6, 0.08, 0.3), 0xffd23f, x, 0.9, 0);
    }
    return o;
  },
};
function mk2(t) {
  return t == "wood" ? PF[["pine", "oak", "birch"][Math.floor(R() * 3)]]() : PF[t]();
}
function put(n, x, z, ry, r) {
  const o = PF[n]();
  o.position.set(x, 0, z);
  o.rotation.y = ry || 0;
  scene.add(o);
  if (r) obstacles.push({ x, z, r, c: "p:" + n });
}
function park() {
  const pad = (w, d, x, z, c) => A(scene, Bx(w, 0.06, d), c, x, 0.03, z);
  pad(44, 4, 0, 0, 0xdccfa8);
  pad(4, 44, 0, 0, 0xdccfa8);
  A(scene, Cy(7, 7, 0.07, 16), 0xe8dcb8, 0, 0.035, 0);
  put("fountain", 0, 0, 0, 2.8);
  for (const [x, z] of [
    [9, 3.2],
    [-9, -3.2],
    [3.2, -10],
    [-3.2, 10],
    [16, -3.2],
    [-16, 3.2],
  ])
    put("bench", x, z, Math.atan2(-x, -z), 0.9);
  for (const [x, z] of [
    [6, -2.6],
    [-6, 2.6],
    [14, 2.6],
    [-14, -2.6],
    [2.6, 14],
    [-2.6, -14],
    [2.6, -18],
    [-2.6, 18],
  ])
    put("lamp", x, z, 0, 0.4);
  for (const [x, z] of [
    [10, 10],
    [-10, 10],
    [10, -10],
    [-10, -10],
  ])
    put("flowers", x, z, 0, 0);
  put("gazebo", 17, 17, 0, 3.2);
  put("pond", -17, 15, 0, 4.2);
  put("table", -17, -9, 0.4, 1.8);
  put("table", 14, -17, 0, 1.8);
  put("swing", 19, -9, 0, 2.6);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.283 + 0.2,
      r = 24 + R() * 2;
    addNode("wood", Math.cos(a) * r, Math.sin(a) * r);
  }
  for (let i = 0; i < 14; i++) {
    const a = R() * 6.283,
      r = 9 + R() * 14,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (
      Math.abs(x) > 3 &&
      Math.abs(z) > 3 &&
      Math.hypot(x + 17, z - 15) > 6 &&
      Math.hypot(x - 17, z - 17) > 5
    )
      put("bush", x, z, 0, 0.7);
  }
  addNode("stone", -22, 19);
  addNode("stone", -12, 19);
  addNode("crystal", -17, 21);
}
function mk(type) {
  const o = new THREE.Group();
  if (type == "wood") {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 2, 5), M(0x6b4a3a));
    t.position.y = 1;
    o.add(t);
    [0x8a4fd1, 0xb05fe0].forEach((c, i) => {
      const f = new THREE.Mesh(new THREE.ConeGeometry(1.6 - i * 0.5, 2.2, 6), M(c));
      f.position.y = 2.6 + i * 1.2;
      o.add(f);
    });
  } else if (type == "stone") {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), M(0x8c8aa0));
    r.scale.set(1 + R() * 0.5, 0.7 + R() * 0.4, 1 + R() * 0.5);
    r.position.y = 0.5;
    o.add(r);
  } else {
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), M(0x55e0f0, 0x1a8a9a));
    c.scale.y = 1.9;
    c.position.y = 1.2;
    o.add(c);
  }
  return o;
}
function addNode(type, x, z) {
  const m = mk2(type);
  m.position.set(x, H(x, z), z);
  m.rotation.y = R() * 6;
  scene.add(m);
  const hp = type == "crystal" ? 4 : 3;
  const n = { m, type, hp, max: hp, x, z, t: 0, gain: type == "crystal" ? 1 : 2 };
  nodes.push(n);
  obstacles.push({ x, z, r: type == "wood" ? 0.7 : 1, n });
}
var LASTHIT = null,
  LASTT = -9,
  OBPOOL = [],
  OBLB = [],
  OBG = null;
function obViz() {
  if (!OBG) OBG = new THREE.CylinderGeometry(1, 1, 3, 14, 1, true);
  let k = 0,
    nl = 0;
  const px = pl.position.x,
    pz = pl.position.z;
  for (const o of obstacles) {
    const dx = o.x - px,
      dz = o.z - pz;
    if (dx * dx + dz * dz > 2500) continue;
    if (k >= OBPOOL.length) {
      const m = new THREE.Mesh(
        OBG,
        new THREE.MeshBasicMaterial({
          color: 0xff0000,
          transparent: true,
          opacity: 0.5,
          depthTest: false,
          side: THREE.DoubleSide,
        }),
      );
      m.renderOrder = 999;
      scene.add(m);
      OBPOOL.push(m);
    }
    const m = OBPOOL[k++];
    m.visible = true;
    m.position.set(o.x, 1.5, o.z);
    m.scale.set(o.r, 1, o.r);
    if (nl < 45 && dx * dx + dz * dz < 900) {
      const q = new THREE.Vector3(o.x, 2, o.z).project(cam);
      if (q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1) {
        if (nl >= OBLB.length) {
          const e = document.createElement("div");
          e.style.cssText =
            "position:fixed;z-index:7;pointer-events:none;font:600 13.8px system-ui;color:#fff;background:#000a;padding:1px 4px;border-radius:4px;transform:translate(-50%,-50%);white-space:nowrap";
          document.body.appendChild(e);
          OBLB.push(e);
        }
        const e = OBLB[nl++];
        e.style.display = "block";
        e.style.left = ((q.x + 1) / 2) * innerWidth + "px";
        e.style.top = ((1 - q.y) / 2) * innerHeight + "px";
        e.textContent =
          o.c ||
          (o.v ? "NPC" : o.n ? "node " + o.n.type : o === (VAN && VAN.ob) ? "my car" : "?") +
            (o.I ? " [int]" : "") +
            " r" +
            o.r;
      }
    }
    m.material.color.setHex(
      o === LASTHIT && T - LASTT < 1
        ? 0xff00ff
        : o.v
          ? 0x3a7bff
          : o.I
            ? 0xff9a00
            : o.n
              ? 0xffe000
              : o === (VAN && VAN.ob)
                ? 0x30ff60
                : 0xff2020,
    );
  }
  for (; k < OBPOOL.length; k++) OBPOOL[k].visible = false;
  for (; nl < OBLB.length; nl++) OBLB[nl].style.display = "none";
}
var INSIDE = null;
function obP(o) {
  if (o.I === undefined) o.I = inInt(o.x, o.z);
  return o.I && !INSIDE;
}
function obI(o, x, z) {
  if (o.I === undefined) o.I = inInt(o.x, o.z);
  return o.I && !inInt(x, z);
}
function inInt(x, z) {
  try {
    for (const k in HSZ) {
      const c = INTC[k],
        s = HSZ[k];
      if (Math.abs(x - c[0]) < s[0] + 3 && Math.abs(z - c[1]) < s[1] + 3) return true;
    }
    if (Math.abs(x - HCX) < 15 && Math.abs(z - HCZ) < 11) return true;
  } catch (e) {}
  return false;
}
const SHIP = { x: -1700, z: 1600 };
var SHIPACT = false;
function far(f) {
  let x = 0,
    z = 0;
  if (f && f.gn) {
    if (f.gn.R) {
      let q = null;
      for (let i = 0; i < 10; i++) {
        const a = R() * 6.283,
          d = f.gn.R * Math.sqrt(R());
        q = [f.gn.x + Math.cos(a) * d, f.gn.z + Math.sin(a) * d];
        if (!inWater(q[0], q[1]) && !inInt(q[0], q[1])) break;
      }
      return q;
    }
    const a = R() * 6.283,
      d = R() < 0.75 ? 6 + R() * 26 : 40 + R() * 30;
    return [f.gn.x + Math.cos(a) * d, f.gn.z + Math.sin(a) * d];
  }
  if (SHIPACT) {
    const a = R() * 6.283,
      d = R() < 0.75 ? 6 + R() * 26 : 40 + R() * 30;
    return [SHIP.x + Math.cos(a) * d, SHIP.z + Math.sin(a) * d];
  }
  for (let i = 0; i < 14; i++) {
    const a = R() * 6.283,
      d = 45 + R() * 35;
    x = pl.position.x + Math.cos(a) * d;
    z = pl.position.z + Math.sin(a) * d;
    if (!inWater(x, z) && !inInt(x, z) && !inCleared(x, z)) break;
  }
  return [x, z];
}

// enemies
const foes = [];
function addFoe() {
  const m = new THREE.Group();
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), M(0xff8a5c));
  b.scale.y = 0.8;
  m.add(b);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.14, 5, 4), M(0x2a1b45));
    e.position.set(s * 0.3, 0.15, 0.7);
    m.add(e);
  }
  const [x, z] = far();
  m.position.set(x, H(x, z) + 0.8, z);
  scene.add(m);
  foes.push({ m, hp: 3, x, z, vx: 0, vz: 0, wt: 0, dead: 0, b });
}
for (let i = 0; i < 6; i++) addFoe();
park();

// state
const inv = { wood: 0, stone: 0, crystal: 0 },
  gear = { sword: 0, shield: 0 };
const GUN = { pistol: 0, shotgun: 0, ammo: 0, rammo: 0, shells: 0, cur: "melee", key: 0, nt: -9 };
const MAXHP = 200;
let bleed = false,
  MED = 0,
  hp = MAXHP,
  cd = 0,
  swing = 0,
  inv_t = 0,
  won = false,
  msgT = 0;
const rec = [
  { id: "pistol", n: "Pistol", c: { wood: 2, stone: 4, crystal: 1 }, lock: 1 },
  { id: "shield", n: "Shield", c: { wood: 2, stone: 3 } },
  { id: "plasma", n: "Plasma blade", c: { crystal: 3, spore: 2, gland: 1 }, lock: 1 },
  { id: "shotgun", n: "Shotgun", c: { wood: 3, stone: 5, crystal: 2, gland: 1 }, lock: 1 },
  { id: "rifle", n: "Assault rifle", c: { wood: 4, stone: 6, crystal: 3, spore: 1 }, lock: 1 },
  { id: "medkit", n: "Medkit", c: { crystal: 3 }, lock: 1 },
  { id: "collector", n: "Crystal collector", c: { wood: 2, stone: 4, crystal: 2 }, lock: 1 },
  { id: "magcharge", n: "Magnet charge (90 s)", c: { crystal: 3 }, lock: 1 },
  { id: "rocket", n: "Rocket launcher", c: { crystal: 100 }, lock: 1 },
  { id: "energy", n: "Energy drink (90 s)", c: { wood: 1, crystal: 2 }, lock: 1 },
  { id: "canister", n: "Spray canister", c: { wood: 4, stone: 4, crystal: 2 }, lock: 1 },
  { id: "bomb", n: "Bomb", c: { wood: 4, crystal: 8, gland: 1 }, lock: 1 },
];
var EN = 0;
var MEDCR = 0,
  COLCR = 0;
function aqFrame(n) {
  if (!WS.last) return;
  const d = n - WS.last;
  if (d > 200 || d <= 0) return;
  AQE = AQE ? AQE * 0.9 + d * 0.1 : d;
  if (++AQN < 30) return;
  AQN = 0;
  if (AQC > 0) {
    AQC--;
    return;
  }
  let k = AQS;
  if (AQE > 33 && AQS > 0.6) k = Math.max(0.6, AQS - 0.15);
  else if (AQE < 24 && AQS < 1) k = Math.min(1, AQS + 0.1);
  if (k !== AQS) {
    AQS = k;
    AQC = 3;
    AQE = 0;
    applyQ();
  }
}
function wsFrame() {
  const n = performance.now();
  aqFrame(n);
  if (WS.on && WS.last) {
    WS.fr.push(n - WS.last);
    if (WS.fr.length > 120) WS.fr.shift();
  }
  WS.last = n;
  WS.t0 = n;
}
function wsBreak() {
  const mp = new Map(),
    set = (o, c) => {
      if (o) mp.set(o, c);
    };
  for (const c of chunks.values()) {
    set(c.grp, "Terrain+roads+signs" + (c.lite ? " (far)" : ""));
    for (const o of c.objs) set(o, "Deco (small objects)");
  }
  for (const n of nodes) set(n.m, "Trees/rocks/crystals");
  for (const p of POIS) if (p.g) set(p.g, "POI " + p.id);
  for (const o of FSC.values()) set(o.grp, "Far sign chunks");
  if (typeof FARR !== "undefined") set(FARR, "Far roads/rivers");
  for (const v of VEH) set(v.g, "Cars");
  for (const f of foes) set(f.m, "Enemies");
  for (const s of SURV) set(s.m, "People");
  for (const n of NPCS) set(n.m, "NPC");
  const R = {};
  let top = 0;
  for (const o of scene.children) {
    if (!o.visible) continue;
    let c = mp.get(o);
    if (!c) {
      let k = 0,
        h = "";
      o.traverse((q) => {
        if (q.isMesh) {
          if (!k) {
            const m = q.material;
            h =
              ((q.geometry && q.geometry.type) || "?").replace("Geometry", "") +
              " #" +
              ((m && m.color && m.color.getHexString()) || "-");
          }
          k++;
        }
      });
      c =
        "Other " +
        (o.type || "") +
        (o.name ? " " + o.name : "") +
        (o.type == "Group"
          ? " [" +
            k +
            " meshes each, " +
            h +
            ((o.userData && o.userData.id ? ", " + o.userData.id : "") + ", y" + Math.round(o.position.y)) +
            "]"
          : "");
    }
    const e = R[c] || (R[c] = { m: 0, t: 0, n: 0 });
    e.n++;
    o.traverseVisible((q) => {
      if (q.isMesh && q.geometry) {
        e.m++;
        const g = q.geometry;
        e.t += ((g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3) | 0;
      }
    });
  }
  const A = Object.entries(R),
    P = A.filter((x) => x[0].startsWith("POI ")),
    O = A.filter((x) => !x[0].startsWith("POI "));
  if (P.length) {
    const s = P.reduce((a, x) => ({ m: a.m + x[1].m, t: a.t + x[1].t, n: a.n + x[1].n }), {
      m: 0,
      t: 0,
      n: 0,
    });
    O.push(["POIs total (" + P.length + ")", s]);
    P.sort((a, b) => b[1].m - a[1].m);
    for (const x of P.slice(0, 3)) O.push(["  " + x[0], x[1]]);
  }
  O.sort((a, b) => (a[0].startsWith("  ") ? 0 : 1) - (b[0].startsWith("  ") ? 0 : 1) || b[1].m - a[1].m);
  return O.slice(0, 14).map(
    (x) =>
      x[0] +
      ": " +
      (x[1].n > 1 ? x[1].n + " objs, " : "") +
      x[1].m +
      " meshes, " +
      (x[1].t > 9999 ? (x[1].t / 1000).toFixed(0) + "k" : x[1].t) +
      " tris",
  );
}
let WSB = [],
  WSBT = 0;
function wsCopy() {
  const t = WS.box && WS.box.textContent;
  if (!t) return;
  const full = new Date().toISOString() + "\n" + t;
  const fb = () => {
    try {
      const a = document.createElement("textarea");
      a.value = full;
      a.style.cssText = "position:fixed;left:-9999px";
      document.body.appendChild(a);
      a.select();
      document.execCommand("copy");
      a.remove();
      say("Stats copied to clipboard");
    } catch (e) {
      say("Could not copy stats");
    }
  };
  try {
    navigator.clipboard.writeText(full).then(() => say("Stats copied to clipboard"), fb);
  } catch (e) {
    fb();
  }
}
function wsShow() {
  const n = performance.now();
  if (n - WS.shown < 500 || !WS.fr.length) return;
  WS.shown = n;
  const a = WS.fr.reduce((p, v) => p + v, 0) / WS.fr.length,
    mx = Math.max(...WS.fr),
    s = [...WS.fr].sort((p, q) => p - q),
    p95 = s[Math.floor(s.length * 0.95)],
    i = ren.info;
  let tot = 0,
    vis = 0,
    sk = 0;
  scene.traverse((o) => {
    tot++;
  });
  scene.traverseVisible((o) => {
    if (o.isMesh) vis++;
    if (o.isSkinnedMesh) sk++;
  });
  let lite = 0;
  for (const c of chunks.values()) if (c.lite) lite++;
  let pb = 0;
  for (const p of POIS) if (p.g) pb++;
  const mem = performance.memory
    ? (performance.memory.usedJSHeapSize / 1048576).toFixed(0) +
      " / " +
      (performance.memory.jsHeapSizeLimit / 1048576).toFixed(0) +
      " MB"
    : "n/a";
  const L = [
    "FPS " +
      (1000 / a).toFixed(0) +
      "  frame " +
      a.toFixed(1) +
      " ms  p95 " +
      p95.toFixed(1) +
      "  worst " +
      mx.toFixed(0),
    "JS update " + WS.u.toFixed(1) + " ms   render submit " + WS.r.toFixed(1) + " ms",
    "Draw calls " + i.render.calls + "   Triangles " + i.render.triangles,
    "Signs large " +
      SIGNC.large +
      " turn " +
      SIGNC.turn +
      "   Lines " +
      i.render.lines +
      "   Points " +
      i.render.points,
    "Geometries " +
      i.memory.geometries +
      "   Textures " +
      i.memory.textures +
      "   Programs " +
      (i.programs ? i.programs.length : 0),
    "Scene objects " + tot + "   visible meshes " + vis + "   skinned " + sk,
    "Chunks " + chunks.size + " (lite " + lite + ")  POIs built " + pb + "/" + POIS.length,
    "Far roads " +
      (FARR ? FARR.geometry.attributes.position.count / 6 : "none") +
      " cells, visible " +
      (FARR ? FARR.visible : "-") +
      "  far ground " +
      (FARG ? FARG.visible : "none"),
    "Nodes " +
      nodes.length +
      "  foes " +
      foes.length +
      "  cars " +
      VEH.length +
      "  mixers " +
      kmix.length +
      "+" +
      kmixE.length,
    "JS heap " + mem,
    "Screen " +
      innerWidth +
      "x" +
      innerHeight +
      " @" +
      ren.getPixelRatio() +
      " = " +
      ren.domElement.width +
      "x" +
      ren.domElement.height,
    "Kenney ok " +
      kok +
      " fail " +
      kfail +
      (kerr ? " (" + kerr + ")" : "") +
      "  KSOK " +
      KSOK() +
      "  signs L" +
      SIGNC.large +
      " T" +
      SIGNC.turn,
    "Houses: pads " +
      HPADS.length +
      ", nearest " +
      (() => {
        let b = 1e9,
          w = new THREE.Vector3();
        for (const e of HPADS) {
          try {
            e.pad.getWorldPosition(w);
            b = Math.min(b, Math.hypot(w.x - pl.position.x, w.z - pl.position.z));
          } catch (x) {}
        }
        return b < 1e9 ? b.toFixed(1) + " m" : "none";
      })() +
      "  inside " +
      !!HOUSE.cur,
    "Errors: " + ((window.ERRL || []).slice(-4).join(" || ") || "none"),
    "Mode " +
      (FLYING ? "FLY" : DRIVE ? "DRIVE" : "WALK") +
      "  chunk radius " +
      CR +
      "  fog " +
      scene.fog.near +
      "-" +
      scene.fog.far +
      "  far " +
      cam.far,
  ];
  if (n - WSBT > 2000) {
    WSBT = n;
    try {
      WSB = wsBreak();
    } catch (e) {
      WSB = ["breakdown error " + e.message];
    }
  }
  L.push("-- Visible meshes by group --");
  for (const x of WSB) L.push(x);
  WS.box.textContent = L.join("\n");
  if (WS.copy) {
    WS.copy = 0;
    wsCopy();
  }
}
function say(t) {
  if (!/drone|^Debug/i.test(t)) return;
  const m = $("msg");
  m.textContent = t;
  m.style.opacity = 1;
  msgT = 2.5;
}
function ui() {
  shUI();
  $("hp").style.background = bleed ? "#a45bff" : "#ff6b8a";
  $("inv").textContent =
    `Wood ${inv.wood}  Stone ${inv.stone}  Crystal ${inv.crystal}  Samples ${inv.sample || 0}  Glands ${inv.gland || 0}  Spores ${inv.spore || 0}` +
    (GUN.pistol ? "  Pistol ammo " + GUN.ammo : "") +
    (GUN.shotgun ? "  Shells " + GUN.shells : "") +
    (GUN.rifle ? "  Rifle ammo " + GUN.rammo : "") +
    (GUN.pistol || GUN.shotgun || GUN.rifle ? "  [" + GUN.cur + "]" : "") +
    (bleed ? "  BLEEDING" : "") +
    (MED ? "  Medkit x1" : "") +
    (inv.dose ? "  Doses " + inv.dose : "") +
    (inv.tank ? "  Canisters " + inv.tank : "") +
    (inv.mag ? "  Det. magazine" : "") +
    (EN > 0 ? "  Energy " + Math.ceil(EN) + "s" : "") +
    (gear.bomb ? "  Bomb" + (gear.bomb > 1 ? " x" + gear.bomb : "") : "") +
    (gear.cloak > 0 ? "  Cloak" + (gear.cloak > 1 ? " x" + gear.cloak : "") : "") +
    (gear.rocket ? "  Rocket" : "");
  $("hp").style.height = Math.max(0, (hp / MAXHP) * 100) + "%";
  if (MEDCR > 0 && !MEDS.some((q) => q.craft && q.m && q.m.parent)) MEDCR = 0;
  if (COLCR > 0 && !CDROP.length) COLCR = 0;
  [...$("craft").children].forEach((b, i) => {
    const r = rec[i];
    b.style.display = r.lock && !(window.UNL || {})[r.id] ? "none" : "block";
    try {
      const why =
        r.id == "medkit"
          ? MED >= 1
            ? " (you carry one)"
            : MEDCR > 0
              ? " (pick up the dropped one)"
              : ""
          : r.id == "collector"
            ? gear.collector
              ? " (you have it)"
              : COLCR > 0
                ? " (pick up the dropped one)"
                : ""
            : "";
      if (b._w !== why) {
        b._w = why;
        b.textContent =
          r.n +
          ": " +
          Object.entries(r.c)
            .map(([k, v]) => v + RU[k])
            .join(" ") +
          why;
      }
    } catch (e) {}
    b.disabled =
      (gear[r.id] && r.id != "beacon" && r.id != "bomb") ||
      (r.id == "medkit" && (MED >= 1 || MEDCR > 0)) ||
      (r.id == "collector" && COLCR > 0) ||
      (r.id == "beacon" && won) ||
      Object.keys(r.c).some((k) => inv[k] < r.c[k]);
  });
}
rec.forEach((r) => {
  const b = document.createElement("button");
  b.textContent =
    `${r.n}: ` +
    Object.entries(r.c)
      .map(([k, v]) => v + " " + k)
      .join(", ");
  b.onclick = () => {
    Object.keys(r.c).forEach((k) => (inv[k] -= r.c[k]));
    if (r.id == "collector") {
      dropCollector();
      COLCR++;
      say("Crystal collector crafted. It dropped in front of you");
      ui();
      return;
    }
    if (r.id == "magcharge") {
      inv.magc = (inv.magc || 0) + 1;
      say("Magnet charge crafted (" + inv.magc + ")");
      ui();
      return;
    }
    if (r.id == "canister") {
      inv.tank = (inv.tank || 0) + 1;
      say("Spray canister crafted (" + inv.tank + "). The plane uses it when the spray runs out");
      ui();
      return;
    }
    if (r.id == "energy") {
      inv.drink = (inv.drink || 0) + 1;
      say("Energy drink crafted (" + inv.drink + "). Press Run to drink one");
      ui();
      return;
    }
    if (r.id == "shield") {
      gear.shield = 5;
      bleed = false;
      say("Shield crafted: it blocks the next 5 hits");
      ui();
      return;
    }
    if (r.id == "bomb") {
      gear.bomb = (gear.bomb || 0) + 1;
      say("Bomb crafted (" + gear.bomb + "). Plant it on an alien nest and run");
      ui();
      return;
    }
    if (r.id == "medkit") {
      dropMed();
      MEDCR++;
      say("Medkit crafted. It dropped in front of you");
      ui();
      return;
    }
    if (r.id == "beacon") {
      won = true;
      const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 80, 6), M(0xffee88, 0xffcc44));
      bm.position.set(-42, 40, -38);
      scene.add(bm);
      say("Beacon lit! Rescue is on the way. You win!");
    } else {
      gear[r.id] = 1;
      if (r.id == "pistol") {
        GUN.pistol = 1;
        GUN.ammo += 100;
        GUN.cur = "pistol";
      }
      if (r.id == "shotgun") {
        GUN.shotgun = 1;
        GUN.shells += 70;
        GUN.cur = "shotgun";
      }
      if (r.id == "rifle") {
        GUN.rifle = 1;
        GUN.rammo += 200;
        GUN.cur = "rifle";
      }
      say(r.n + ": crafted");
    }
    ui();
  };
  {
    const h0 = b.onclick,
      CL = {
        collector: "Crystal collector (dropped in front of you)",
        magcharge: "+1 Magnet charge",
        canister: "+1 Spray canister",
        energy: "+1 Energy drink",
        shield: "Shield: 5 hits",
        bomb: "+1 Bomb",
        medkit: "Medkit (dropped in front of you)",
        pistol: "Pistol crafted",
        shotgun: "Shotgun crafted",
        rifle: "Rifle crafted",
        beacon: "Beacon lit",
      };
    b.onclick = () => {
      if (b.disabled) return;
      const rc = b.getBoundingClientRect();
      h0();
      b.classList.remove("cf");
      void b.offsetWidth;
      b.classList.add("cf");
      setTimeout(() => b.classList.remove("cf"), 500);
      const t = document.createElement("div");
      t.className = "cft";
      t.textContent = CL[r.id] || "+ " + r.n;
      t.style.left = Math.max(6, rc.left + rc.width / 2 - 90) + "px";
      t.style.top = rc.top + rc.height / 2 - 10 + "px";
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 1500);
    };
  }
  $("craft").appendChild(b);
});
(function () {
  const st = document.createElement("style");
  st.textContent =
    ".cf{animation:cfp .45s}@keyframes cfp{0%{transform:scale(1)}30%{transform:scale(.92);filter:brightness(1.8)}100%{transform:scale(1);filter:none}}.cft{position:fixed;z-index:99999;width:180px;text-align:center;pointer-events:none;font:700 15px sans-serif;color:#aaffb8;text-shadow:0 0 4px #000,0 0 2px #000;animation:cfu 1.4s ease-out forwards}@keyframes cfu{0%{opacity:0;transform:translateY(0)}15%{opacity:1}100%{opacity:0;transform:translateY(-42px)}}";
  document.head.appendChild(st);
})();
(function () {
  const d = $("dbg");
  const mk = (t, f, par) => {
    const b = document.createElement("button");
    b.textContent = t;
    b.onclick = f;
    (par || d).appendChild(b);
    return b;
  };
  mk("All weapons + ammo", () => {
    gear.pistol = gear.shotgun = gear.rifle = 1;
    GUN.pistol = GUN.shotgun = GUN.rifle = 1;
    GUN.ammo = Math.max(GUN.ammo, 100);
    GUN.shells = Math.max(GUN.shells, 70);
    GUN.rammo = Math.max(GUN.rammo, 200);
    GUN.cur = "rifle";
    ui();
    if (typeof refTool == "function") refTool();
    say("Debug: all weapons and ammo");
  });
  mk("Give medkit", () => {
    MED = 1;
    ui();
    say("Debug: medkit added");
  });
  mk("Craft invisibility cloak", () => {
    gear.cloak = (gear.cloak || 0) + 1;
    ui();
    say("Debug: invisibility cloak crafted");
  });
  mk("Give crystal collector (magnet)", () => {
    gear.collector = 1;
    COLCR = 0;
    inv.magc = (inv.magc || 0) + 1;
    refTool();
    ui();
    say("Debug: crystal collector and 1 charge added. Swap to it and press Hit");
  });
  mk("Craft shield (5 hits)", () => {
    gear.shield = 5;
    bleed = false;
    ui();
    say("Debug: shield crafted");
  });
  mk("Craft bomb", () => {
    gear.bomb = (gear.bomb || 0) + 1;
    window.UNL && (window.UNL.bomb = 1);
    if (typeof refTool == "function") refTool();
    ui();
    say("Debug: bomb crafted. Swap to Mine and press it");
  });
  mk("Stats (draw calls)", () => {
    if (!WS.box) {
      const b = document.createElement("pre");
      b.style.cssText =
        "position:fixed;left:8px;top:8px;margin:0;padding:6px 8px;background:rgba(0,0,0,.65);color:#9fe;font:13.8px/1.35 monospace;z-index:9;pointer-events:none;white-space:pre";
      document.body.appendChild(b);
      WS.box = b;
    }
    WS.on = !WS.on;
    WS.box.style.display = WS.on ? "block" : "none";
    if (WS.on) WS.copy = 1;
    else wsCopy();
    WS.fr.length = 0;
    WS.shown = 0;
  });
  mk("Plane: refill spray", () => {
    FLY.tank = TANK;
    FLY.used = 1;
    ui();
    say("Debug: plane spray tank refilled");
  });
  mk("Resources +20", () => {
    for (const k of ["wood", "stone", "crystal", "sample", "gland", "spore"]) inv[k] = (inv[k] || 0) + 20;
    ui();
    say("Debug: +20 resources");
  });
  const tl = document.createElement("div");
  tl.id = "tpl";
  const tgl = () => {
    const on = tl.style.display != "flex";
    tl.style.display = on ? "flex" : "none";
    [...d.children].forEach((e) => {
      if (e !== tl) e.style.display = on ? "none" : "";
    });
  };
  mk("Teleport", tgl);
  d.appendChild(tl);
  mk("\u2190 Back", tgl, tl).style.cssText = "background:#d1292f;color:#fff";
  mk(
    "Alien ship",
    () => {
      if (DRIVE) {
        say("Exit the vehicle first");
        return;
      }
      if (FLYING) {
        say("Land first");
        return;
      }
      if (HOUSE.cur) exitHouse();
      pl.position.x = 4000;
      pl.position.z = -40 + 48;
      INSIDE = false;
      yaw = 0;
      say("Debug: teleported to the alien ship");
    },
    tl,
  );
  [
    ["Cryo center", "cryo"],
    ["Hospital", "hospital"],
    ["Biolab", "biolab"],
    ["Workshop", "workshop"],
    ["Armory", "armory"],
    ["Police station", "military"],
    ["Supermarket", "market"],
    ["Demolition shop", "demo"],
  ].forEach(([n, id]) =>
    mk(
      n,
      () => {
        if (DRIVE) {
          say("Exit the vehicle first");
          return;
        }
        const p = POIS.find((q) => q.id == id);
        if (!p) return;
        pl.position.x = p.x;
        pl.position.z = p.z + 34;
        INSIDE = false;
        setTimeout(() => {
          const t = TP[id],
            pd = t && t.out;
          if (pd) {
            pd.updateMatrixWorld(true);
            const w = new THREE.Vector3();
            pd.getWorldPosition(w);
            let dx = w.x - p.x,
              dz = w.z - p.z;
            const l = Math.hypot(dx, dz) || 1;
            dx /= l;
            dz /= l;
            pl.position.x = w.x + dx * 3.2;
            pl.position.z = w.z + dz * 3.2;
            yaw = Math.atan2(dx, dz);
          } else {
            pl.position.x = p.x;
            pl.position.z = p.z + 14;
            yaw = Math.PI;
          }
        }, 500);
        say("Debug: teleported to " + n);
      },
      tl,
    ),
  );
  $("dbgb").onclick = () => {
    d.style.display = d.style.display == "flex" ? "none" : "flex";
  };
})();
$("cb").onclick = () => {
  const c = $("craft");
  c.style.display = c.style.display == "flex" ? "none" : "flex";
};
ui();
say(
  "You woke up in the cryo center. Step on the glowing pad by the door to go outside, then find a weapon: look for the beacon.",
);

// input
const keys = {};
let jx = 0,
  jz = 0;
let yaw = -Math.PI / 2,
  pitch = 0,
  lk = null;
cam.rotation.order = "YXZ";
const cv = ren.domElement;
cv.addEventListener("pointerdown", (e) => {
  lk = { x: e.clientX, y: e.clientY };
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener("pointermove", (e) => {
  if (!lk) return;
  yaw -= (e.clientX - lk.x) * 0.006 * SENS;
  pitch = Math.max(-1.2, Math.min(1.2, pitch - (e.clientY - lk.y) * 0.006 * SENS));
  lk = { x: e.clientX, y: e.clientY };
});
const lu = () => (lk = null);
cv.addEventListener("pointerup", lu);
cv.addEventListener("pointercancel", lu);
addEventListener("keydown", (e) => {
  keys[e.code] = 1;
  if (e.code == "Space") hit();
  if (e.code == "KeyC") $("cb").click();
});
addEventListener("keyup", (e) => (keys[e.code] = 0));
let HELD = 0;
$("hit").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  HELD = 1;
  hit();
});
addEventListener("pointerup", () => (HELD = 0));
addEventListener("pointercancel", () => (HELD = 0));
const st = $("stick"),
  kn = $("knob");
function jm(e) {
  const r = st.getBoundingClientRect(),
    dx = e.clientX - (r.left + 80),
    dy = e.clientY - (r.top + 80),
    d = Math.min(1, Math.hypot(dx, dy) / 67),
    a = Math.atan2(dy, dx);
  jx = Math.cos(a) * d;
  jz = Math.sin(a) * d;
  kn.style.transform = `translate(${jx * 53}px,${jz * 53}px)`;
}
st.addEventListener("pointerdown", (e) => {
  st.setPointerCapture(e.pointerId);
  jm(e);
});
st.addEventListener("pointermove", (e) => {
  if (e.buttons || e.pointerType == "touch") jm(e);
});
const rel = () => {
  jx = jz = 0;
  kn.style.transform = "";
};
st.addEventListener("pointerup", rel);
st.addEventListener("pointercancel", rel);

function sprayEmpty() {
  return !!FLYING && FLY.tank <= 0 && !((inv.tank || 0) > 0);
}
function hit() {
  if (dlgOpen) {
    dlgNext();
    return;
  }
  if (FLYING) {
    if (sprayEmpty()) {
      cd = 0.25;
      cwOpen("c");
      return;
    }
    FLY.sp = !FLY.sp;
    cd = 0.25;
    return;
  }
  if (DRIVE) return;
  if (nearVanV && !nearNpcV) {
    enterVan();
    return;
  }
  if (cd > 0) return;
  {
    const mn = medNear();
    if (mn) {
      cd = 0.4;
      takeMed(mn[0], mn[1]);
      return;
    }
  }
  {
    const dp = dispNear();
    if (dp) {
      cd = 0.4;
      dispTake(dp);
      return;
    }
  }
  if (nearPlane()) {
    cd = 1;
    startFlight();
    return;
  }
  {
    const hn = nearHN();
    if (hn) {
      cd = 0.4;
      talkHN(hn);
      return;
    }
  }
  const npc = nearNpc();
  if (npc) {
    cd = 0.3;
    talk(npc);
    return;
  }
  const sv = nearSurv();
  if (sv) {
    cd = 0.5;
    talkSurv(sv);
    return;
  }
  if (nestHit()) return;
  if (GUN.cur == "magnet") {
    useMagnet();
    return;
  }
  if (GUN.cur == "mine") {
    useMine();
    return;
  }
  if (GUN.cur != "melee") {
    shoot();
    return;
  }
  cd = 0.45;
  swing = 1;
  let best = null,
    bd = 4.6;
  for (const n of nodes)
    if (n.t <= 0) {
      const dx = n.x - pl.position.x,
        dz = n.z - pl.position.z,
        d = Math.hypot(dx, dz);
      if (d < bd && (d < 1.5 || (-dx * Math.sin(yaw) - dz * Math.cos(yaw)) / d > 0.5)) {
        bd = d;
        best = { n };
      }
    }
  for (const f of foes)
    if (!f.dead) {
      const dx = f.m.position.x - pl.position.x,
        dz = f.m.position.z - pl.position.z,
        d = Math.hypot(dx, dz);
      if (d < bd && (d < 1.5 || (-dx * Math.sin(yaw) - dz * Math.cos(yaw)) / d > 0.5)) {
        bd = d;
        best = { f };
      }
    }
  if (!best) return;

  if (best.n) {
    const n = best.n;
    n.hp--;
    n.m.scale.setScalar(0.65 + (0.35 * n.hp) / n.max);
    if (n.hp <= 0) {
      inv[n.type] += n.gain;
      n.m.visible = false;
      n.t = 30;
      say("+" + n.gain + " " + n.type);
    }
    ui();
  } else {
    const f = best.f;
    f.hp -= 1 + (gear.plasma ? 4 : gear.spear ? 3 : gear.sword ? 2 : gear.pipe ? 1 : 0);
    hitFx(f, f.hp <= 0);
    f.vx = -Math.sin(yaw) * 12;
    f.vz = -Math.cos(yaw) * 12;
    if (f.hp <= 0) {
      f.dead = 10;
      f.m.visible = false;
      dropFor(f);
      ui();
    }
  }
}

// loop
const clock = new THREE.Clock();
let T = 0;
function loop() {
  requestAnimationFrame(loop);
  if (MENUON) {
    clock.getDelta();
    return;
  }
  wsFrame();
  const dt = Math.min(0.05, clock.getDelta());
  T += dt;
  MOVC = !!(DRIVE && VAN && Math.abs(VAN.v) > 0.5);
  fxUpd(dt);
  for (let i = WT.length - 1; i >= 0; i--) {
    const w = WT[i];
    if (!w.parent) {
      WT.splice(i, 1);
      continue;
    }
    if (MOVC || FLYING) {
      w.getWorldPosition(_wv);
      const dx = _wv.x - pl.position.x,
        dz = _wv.z - pl.position.z;
      if (dx * dx + dz * dz > (FLYING ? 360000 : 10000)) continue;
    }
    w.userData.rot.rotation[w.userData.ax || "z"] += w.userData.sp * dt;
  }
  let ix = jx + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0),
    iz = jz + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (DRIVE || FLYING) {
    ix = 0;
    iz = 0;
  }
  const l = Math.hypot(ix, iz);
  if (l > 1) {
    ix /= l;
    iz /= l;
  }
  yaw += ((keys.KeyQ ? 1 : 0) - (keys.KeyE ? 1 : 0)) * 2 * dt;
  if (l > 0.1) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const SPD = EN > 0 ? 18 : 6;
    pl.position.x += (c * ix + s * iz) * SPD * dt;
    pl.position.z += (-s * ix + c * iz) * SPD * dt;
  }
  for (const o of obstacles) {
    if (
      (o.v && (!o.v.visible || o.v.position.y < -5)) ||
      (o.n && o.n.t > 0) ||
      (DRIVE && VAN && o === VAN.ob) ||
      obP(o)
    )
      continue;
    const ox = pl.position.x - o.x,
      oz = pl.position.z - o.z,
      od = Math.hypot(ox, oz),
      mm = o.r + 0.5;
    if (od < mm && od > 0) {
      pl.position.x = o.x + (ox / od) * mm;
      pl.position.z = o.z + (oz / od) * mm;
    }
  }

  if (DRIVE || FLYING) INSIDE = false;
  else if (INSIDE === null) INSIDE = inInt(pl.position.x, pl.position.z);
  pl.position.y =
    (INSIDE ? UG : H(pl.position.x, pl.position.z)) + Math.abs(Math.sin(T * 12)) * (l > 0.1 ? 0.12 : 0);
  cd -= dt;
  if (EN > 0) {
    EN -= dt;
    if (EN <= 0) {
      EN = 0;
      say("The energy drink wore off");
      ui();
    }
  }
  runBtn();
  swing = Math.max(0, swing - dt * 3);
  {
    const p = 1 - swing;
    if (TOOLX.axe.visible) axeAnim(p);
    else {
      tool.rotation.x = -swing * 1.6;
      tool.rotation.z = 0;
      tool.position.set(0.45, -0.4, -0.5);
    }
  }
  inv_t -= dt;
  if (bleed) {
    hp -= dt * (PV ? 0.6 : 1);
    if (hp <= 0) die();
  } else hp = Math.min(MAXHP, hp + dt * 0.5);
  if (!FLYING) for (const mx of kmix) if (animNear(mx)) mx.update(dt);
  if (!FLYING)
    for (let i = kmixE.length - 1; i >= 0; i--) {
      const mx = kmixE[i],
        r = mx.getRoot();
      let a = r,
        ok = false;
      while (a) {
        if (a === scene) {
          ok = true;
          break;
        }
        a = a.parent;
      }
      if (!ok) {
        kmixE.splice(i, 1);
        continue;
      }
      if (animNear(mx)) mx.update(dt);
    }
  stream();
  cmpUpd();
  storyUpd(dt);
  combatUpd(dt);
  for (const n of nodes)
    if (n.t > 0) {
      n.t -= dt;
      if (n.t <= 0) {
        n.hp = n.max;
        n.m.scale.setScalar(1);
        n.m.visible = !FLYING && !(DRIVE && n.type != "wood");
      }
    }
  for (const f of FLYING ? [] : foes) {
    if (f.dead > 0) {
      f.dead -= dt;
      if (f.dead <= 0) {
        const [x, z] = far(f);
        f.m.position.set(x, 0, z);
        f.hp = f.maxhp || 3;
        f.dead = 0;
        f.m.visible = !FLYING;
        if (f.bsc) f.m.scale.setScalar(f.bsc);
        f.fz = 0;
        f.wd = 0;
        f.bs = 0;
      }
      continue;
    }
    const p = f.m.position,
      dx = pl.position.x - p.x,
      dz = pl.position.z - p.z,
      d = Math.hypot(dx, dz);
    if (f.boss) bossTick(f, dt);
    if (!f.gn && !f.ship && !f.boss && SWZ && inCleared(p.x, p.z)) {
      f.dead = 30;
      f.m.visible = false;
      continue;
    }
    if (d > 85 && !f.boss) {
      if (f.gn || f.ship) {
        if (d > 110) continue;
      } else {
        const q = far(f);
        p.x = q[0];
        p.z = q[1];
        continue;
      }
    }
    if (
      !f.m.visible &&
      !(f.bs > 0) &&
      !FLYING &&
      !f._h &&
      d < 70 &&
      !(f.ship && !SHIPACT) &&
      !(f.gn && !f.gn.act) &&
      inInt(p.x, p.z) == inInt(pl.position.x, pl.position.z)
    )
      f.m.visible = true;
    if (f.type == "crawler") {
      f.pc = (f.pc || 0) - dt;
      if (f.pc <= 0 && d > 3 && d < 7.5 && !INF && !DRIVE && !cloakOn()) {
        f.pc = 3.2 + R();
        f.vx = (dx / d) * 34;
        f.vz = (dz / d) * 34;
      }
    } else if (f.type == "phantom") {
      f.bk = (f.bk == null ? 3 + R() * 3 : f.bk) - dt;
      if (f.bs > 0) {
        f.bs -= dt;
        if (f.bs <= 0) {
          const a = R() * 6.283,
            rr = 3 + R() * 1.5,
            nx = pl.position.x + Math.cos(a) * rr,
            nz = pl.position.z + Math.sin(a) * rr;
          if (!inWater(nx, nz) && inInt(nx, nz) == inInt(pl.position.x, pl.position.z)) {
            p.x = nx;
            p.z = nz;
          }
          f.m.visible = !FLYING;
          phA(f, 0.92);
          sparks(p.x, 1, p.z, 0xa0f0ff, 12);
        }
        continue;
      }
      if (
        f.bk <= 0 &&
        d > 6 &&
        d < 18 &&
        !INF &&
        !DRIVE &&
        !cloakOn() &&
        inInt(p.x, p.z) == inInt(pl.position.x, pl.position.z)
      ) {
        f.bk = 5 + R() * 3;
        f.bs = 0.6;
        sparks(p.x, 1, p.z, 0xa0f0ff, 12);
        phA(f, 0.14);
        continue;
      }
    } else if (f.type == "burster") {
      if (f.fz > 0) {
        f.fz -= dt;
        const k = 1 - Math.max(0, f.fz) / 1.4;
        f.m.scale.setScalar(f.bsc * (1 + 0.45 * k));
        const g = (Math.sin(T * 28) > 0 ? 1 : 0.3) * k;
        if (f.mt) for (const m of f.mt) m.emissive.setRGB(g, g * 0.62, 0);
        if (f.fz <= 0) {
          f.fz = 0;
          f.wd = 0;
          f.m.scale.setScalar(f.bsc);
          if (f.mt) for (const m of f.mt) m.emissive.setHex(0);
          boom(p.x, p.z);
          for (let i = 0; i < 24; i++) {
            const a = (i / 24) * 6.283;
            sparks(p.x + Math.cos(a) * 3, 1, p.z + Math.sin(a) * 3, i % 2 ? 0xff9a1a : 0xffe04a, 2);
          }
          if (d < 6.5 && inInt(p.x, p.z) == inInt(pl.position.x, pl.position.z)) {
            DIEBY = "burster";
            DIET = T;
            hurt(2);
          }
          if (f.boss) {
            f.m.scale.setScalar(f.bsc);
            f.fz = 0;
            f.wd = 0;
          } else {
            f.dead = 10;
            if (f.gn && f.gn.sw) swCount(f);
            f.m.visible = false;
            continue;
          }
        }
      } else if (d < 5.2 && !INF && !DRIVE) {
        f.fz = 1.4;
        f.wd = 1.4;
      }
    } else if (f.type == "brute") {
      f.sl = (f.sl || 0) - dt;
      if (f.wd > 0) {
        f.wd -= dt;
        if (f.wd <= 0) {
          f.sl = 4.5;
          slam(f);
        }
      } else if (f.sl <= 0 && d < 5.6 && !INF && !DRIVE) f.wd = 0.9;
      f.m.scale.y = (f.bsc || 2.4) * (f.wd > 0 ? 0.75 + 0.25 * Math.abs(Math.sin(T * 30)) : 1);
    }
    let wx = 0,
      wz = 0,
      CH = 0;
    if (d < (cloakOn() ? 0 : f.agro || 14)) {
      CH = 1;
      const sp = f.wd > 0 ? 0 : f.hold ? (d < f.hold - 1 ? -1.2 : d < f.hold + 1 ? 0 : f.spd) : f.spd || 3.2;
      wx = (dx / d) * sp;
      wz = (dz / d) * sp;
    } else {
      f.wt -= dt;
      if (f.wt <= 0) {
        f.wt = 2 + R() * 2;
        const a = R() * 6.3;
        f.wx = Math.cos(a) * 1.2;
        f.wz = Math.sin(a) * 1.2;
      }
      wx = f.wx || 0;
      wz = f.wz || 0;
    }
    if (CH && (wx || wz)) {
      const L = Math.hypot(wx, wz),
        ux = wx / L,
        uz = wz / L;
      let bo = null,
        bt = 9,
        bl = 0;
      for (const o of obstacles) {
        if (o.r < 1.4 || o.n || (o.v && (!o.v.visible || o.v.position.y < -5)) || obI(o, p.x, p.z)) continue;
        const qx = o.x - p.x,
          qz = o.z - p.z;
        if (qx > 14 || qx < -14 || qz > 14 || qz < -14) continue;
        const t = qx * ux + qz * uz;
        if (t < -o.r || t > 9) continue;
        const lat = qx * uz - qz * ux;
        if (Math.abs(lat) < o.r + 1.2 && t < bt) {
          bt = t;
          bo = o;
          bl = lat;
        }
      }
      if (bo) {
        if (!f.sd) f.sd = bl > 0 ? -1 : 1;
        f.sdT = 0.8;
        const k = 1.7,
          nx = ux - uz * f.sd * k,
          nz = uz + ux * f.sd * k,
          nl = Math.hypot(nx, nz) || 1;
        wx = (nx / nl) * L;
        wz = (nz / nl) * L;
      } else if (f.sdT > 0) {
        f.sdT -= dt;
        if (f.sdT <= 0) f.sd = 0;
      }
    }
    {
      const ox = p.x,
        oz = p.z;
      p.x += (wx + f.vx) * dt;
      p.z += (wz + f.vz) * dt;
      if (inWater(p.x, p.z) && !f.boss) {
        p.x = ox;
        p.z = oz;
      } else {
        for (const o of obstacles) {
          if ((o.v && (!o.v.visible || o.v.position.y < -5)) || (o.n && o.n.t > 0) || obI(o, p.x, p.z))
            continue;
          const qx = p.x - o.x,
            qz = p.z - o.z;
          if (qx > 3.5 || qx < -3.5 || qz > 3.5 || qz < -3.5) continue;
          const od = Math.hypot(qx, qz),
            mm = o.r + 0.5;
          if (od < mm && od > 0.001) {
            p.x = o.x + (qx / od) * mm;
            p.z = o.z + (qz / od) * mm;
          }
        }
        if (inInt(p.x, p.z) && !inInt(ox, oz)) {
          p.x = ox;
          p.z = oz;
        }
      }
    }
    f.vx *= 0.9;
    f.vz *= 0.9;
    p.y = H(p.x, p.z) + (f.ch ? 0 : 0.8 + Math.abs(Math.sin(T * 6 + f.x)) * 0.3);
    f.m.rotation.y = Math.atan2(dx, dz);
    if (!INF && !DRIVE && d < (f.reach || 1.4) && inv_t <= 0) {
      DIEBY = f.type;
      DIET = T;
      inv_t = 1;
      if (!shBlock()) {
        hp -= f.dmg || 1;
        if (!bleed) {
          bleed = true;
          BN = 1;
        }
        ui();
        dmgMsg(f.dmg || 1);
        if (hp <= 0) die();
      }
    }
  }
  crowdUpd();
  thrUpd();
  if (msgT > 0) {
    msgT -= dt;
    if (msgT <= 0) $("msg").style.opacity = 0;
  }
  $("hp").style.height = Math.max(0, (hp / MAXHP) * 100) + "%";
  $("hp").style.background = bleed ? "#a45bff" : "#ff6b8a";
  $("bar").classList.toggle("low", hp > 0 && hp / MAXHP < 0.25);
  if (FLYING) flyCam();
  else if (DRIVE) driveCam();
  else {
    cam.position.set(pl.position.x, pl.position.y + 1.7, pl.position.z);
    cam.rotation.set(pitch + (SHK > 0 ? (R() - 0.5) * SHK : 0), yaw + (SHK > 0 ? (R() - 0.5) * SHK : 0), 0);
  }
  if (FLYING) {
    for (const v of VEH) if (v.g && v.g.visible) v.g.visible = false;
    for (const q of SURV)
      if (q.m && q.m.visible) {
        q.m.visible = false;
        PHID.push([q.m, 1]);
      }
    for (const q of NPCS)
      if (q.m && q.m.visible) {
        q.m.visible = false;
        PHID.push([q.m, 0]);
      }
    for (const f of foes) if (f.m && f.m.visible) f.m.visible = false;
  }
  WS.u = performance.now() - WS.t0;
  const _r = performance.now();
  ren.render(scene, cam);
  if (tool.visible) {
    ren.clearDepth();
    WCAM.projectionMatrix.copy(cam.projectionMatrix);
    WCAM.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    ren.autoClear = false;
    ren.render(WSC, WCAM);
    ren.autoClear = true;
  }
  WS.r = performance.now() - _r;
  if (WS.on) wsShow();
}

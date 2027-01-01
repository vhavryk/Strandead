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
  bush: () => kitObj("ic-bush"),
  // models (tools/park_pack.py): the bench looks to +z; the gazebo is open at the side -x +z
  bench: () => kitObj("ic-bench"),
  sandbox: () => kitObj("ic-sandbox"),
  fountain: () => kitObj("ic-fountain"),
  gazebo: () => kitObj("ic-gazebo"),
  // a street lamp of Kenney's City Kit Roads, 6 m: one head over the road (it looks to -z), or two heads (two = 1)
  lamp(two) {
    const o = G();
    o.userData.two = two;
    // street lamps are hidden in the plane
    LAMPS.push(o);
    o.visible = !FLYING;
    lampFill(o);
    return o;
  },
  flowers: () => kitObj("ic-flowerbed"),
  table: () => kitObj("ic-table"),
  pond: () => kitObj("ic-pond"),
  swing: () => kitObj("ic-swing"),
};
var LAMPS = [];
// a thing that is one model; those made before the models are loaded (the start park) are filled in later (KITW)
const KITW = [];
function kitObj(n) {
  const o = G();
  o.userData.kit = n;
  if (!kitFill(o)) KITW.push(o);
  return o;
}
let BUSHM = null;
function bushMat() {
  if (BUSHM) return BUSHM;
  const t = new THREE.TextureLoader().load(BUSHTX); // (25o-bush-leaves.js)
  t.flipY = false;
  return (BUSHM = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.45, side: THREE.DoubleSide }));
}
function kitFill(o) {
  if (!LMOK || !kmodels[o.userData.kit]) return false;
  const c = kmodels[o.userData.kit].clone(true);
  if (o.userData.kit == "ic-bush")
    c.traverse((q) => {
      if (q.isMesh) q.material = bushMat();
    });
  o.add(c);
  return true;
}
// what stops the hero and cars at the bigger things of a park: circles [x, z, r] that follow the model
const PKOB = {
    bench: [[-0.8, 0, 0.45], [0, 0, 0.45], [0.8, 0, 0.45]],
    table: [[0, 0, 1], [0.85, 0.85, 0.6], [0.85, -0.85, 0.6], [-0.85, 0.85, 0.6], [-0.85, -0.85, 0.6]],
    // the legs at both ends and the two seats: one can walk between them
    swing: [-1, 1].flatMap((s) => [...[-1.3, -0.65, 0, 0.65, 1.3].map((z) => [s * 2.2, z, 0.2]), [s * 0.8, 0, 0.3], [s * 1.35, 0, 0.3]]),
    // the ring of stones: how far it reaches every 30 degrees
    pond: [[0, 0, 2.9], ...[3.9, 4.4, 3.5, 3.3, 3.9, 4.6, 4.2, 3.4, 3, 3.4, 3.5, 3.4].map((d, i) => {
      const a = ((i * 30 - 180) * Math.PI) / 180;
      return [(d - 1.1) * Math.cos(a), (d - 1.1) * Math.sin(a), 1];
    })],
    fountain: [[0, 0, 2.4], [1.75, 0, 1.6], [-1.75, 0, 1.6], [0, 1.75, 1.6], [0, -1.75, 1.6]],
    // the six posts and the railings between them; the opening has none, so the gazebo can be entered
    gazebo: (() => {
      const L = [],
        c = [0, 1, 2, 3, 4, 5].map((i) => [2.68 * Math.cos((i * Math.PI) / 3), 2.68 * Math.sin((i * Math.PI) / 3)]);
      c.forEach(([x, z], i) => {
        const q = c[(i + 1) % 6];
        L.push([x, z, 0.25]);
        if (i != 2) for (const t of [0.2, 0.4, 0.6, 0.8]) L.push([x + (q[0] - x) * t, z + (q[1] - z) * t, 0.2]);
      });
      return L;
    })(),
  },
  // the trees of the parks: the kinds that grow between the fields (17b-fields.js)
  PKT = ["pf-oak", "pf-leafy", "pf-spruce", "pf-oak", "pf-pine", "pf-leafy", "pf-oak", "pf-spruce2", "pf-leafy", "pf-pine", "pf-oak", "pf-leafy"];
function parkObs(n, x, z, ry, r) {
  const c = Math.cos(ry || 0),
    s = Math.sin(ry || 0);
  return (PKOB[n] || [[0, 0, r]]).map(([a, b, q]) => [x + a * c + b * s, z - a * s + b * c, q]);
}
// the turn of a gazebo at x, z with its opening to the middle of the park
const parkFree = (x, z) =>
  Math.abs(x) > 3 &&
  Math.abs(z) > 3 &&
  // pond, gazebo, sandbox, two tables, swing, four flower beds, benches
  ![[-17, 15, 6], [17, 17, 6], [-9, -17, 3.5], [-17, -9, 3], [14, -17, 3], [19, -9, 3.6], [10, 10, 2.6], [-10, 10, 2.6], [10, -10, 2.6], [-10, -10, 2.6],
    [9, 3.2, 2.3], [-9, -3.2, 2.3], [3.2, -10, 2.3], [-3.2, 10, 2.3], [16, -3.2, 2.3], [-16, 3.2, 2.3]].some(([a, b, r]) => Math.hypot(x - a, z - b) < r);
const gazTurn = (x, z) => (Math.PI * 5) / 6 - Math.atan2(-z, -x);
const LMG = {};
var LMOK = 0; // the models are loaded (the start park is built before "kmodels" exists)
// the model of a lamp: the pole with the kit's picture and the white glass under its head as a mesh of its own, which glows.
// The start park is built before the models are there: lampFill is called again for its lamps after loading
function lampFill(o) {
  if (!LMOK || o.children.length) return;
  const q = lampGeo(o.userData.two ? "rd-lamp2" : "rd-lamp");
  if (q) o.add(new THREE.Mesh(q[0], q[1]), new THREE.Mesh(q[2], q[3]));
}
function lampGeo(n) {
  const src = kmodels[n];
  if (!src) return null;
  if (!LMG[n]) {
    const P = [[], []],
      N = [[], []],
      U = [];
    let mt = null;
    src.updateMatrixWorld(true);
    src.traverse((q) => {
      if (!q.isMesh) return;
      mt = q.material;
      const a = q.geometry.toNonIndexed().applyMatrix4(q.matrixWorld).attributes;
      for (let i = 0; i < a.position.count; i += 3) {
        // the glass: the faces that look down, high above the ground
        const k = a.normal.getY(i) < -0.9 && a.position.getY(i) > 0.5 && Math.abs(a.position.getZ(i) + a.position.getZ(i + 1) + a.position.getZ(i + 2)) > 0.42 ? 1 : 0;
        for (let e = i; e < i + 3; e++) {
          P[k].push(a.position.getX(e), a.position.getY(e), a.position.getZ(e));
          N[k].push(a.normal.getX(e), a.normal.getY(e), a.normal.getZ(e));
          if (!k) U.push(a.uv.getX(e), a.uv.getY(e));
        }
      }
    });
    const mk = (k) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P[k], 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(N[k], 3));
      if (!k) g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
      g.scale(9, 9, 9);
      return g;
    };
    mt = mt.clone();
    mt.polygonOffset = false;
    LMG[n] = [mk(0), mt, mk(1), LMG.b || (LMG.b = new THREE.MeshBasicMaterial({ color: 0xffe9a0 }))];
  }
  return LMG[n];
}
function lampsFly(fly) {
  for (let i = LAMPS.length - 1; i >= 0; i--) {
    const o = LAMPS[i];
    if (!inScene(o)) {
      if (!o.parent || !inScene(o.parent)) LAMPS.splice(i, 1); // gone with its place
      continue;
    }
    o.visible = !fly;
  }
}
function mk2(t) {
  return t == "wood" ? PF[["pine", "oak", "birch"][Math.floor(R() * 3)]]() : PF[t]();
}
function put(n, x, z, ry, r, v) {
  const o = PF[n](v);
  o.position.set(x, 0, z);
  o.rotation.y = ry || 0;
  scene.add(o);
  if (r) for (const [a, b, q] of parkObs(n, x, z, ry, r)) obstacles.push({ x: a, z: b, r: q, c: "p:" + n });
}
function park() {
  A(scene, Cy(7, 7, 0.07, 16), 0xa49a80, 0, 0.035, 0);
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
    put("lamp", x, z, Math.abs(x) > Math.abs(z) ? 0 : Math.PI / 2, 0.4, 1);
  for (const [x, z] of [
    [10, 10],
    [-10, 10],
    [10, -10],
    [-10, -10],
  ])
    put("flowers", x, z, x + z, 1.35);
  put("gazebo", 17, 17, gazTurn(17, 17), 3.2);
  put("sandbox", -9, -17, 0.5, 2.2);
  put("pond", -17, 15, 0, 4.2);
  put("table", -17, -9, 0.4, 1.8);
  put("table", 14, -17, 0, 1.8);
  put("swing", 19, -9, 0, 2.6);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.283 + 0.2,
      r = 24 + R() * 2;
    addNode("wood", Math.cos(a) * r, Math.sin(a) * r);
    const nd = nodes[nodes.length - 1];
    nd.kd = PKT[(i * 5) % 12];
    nd.bs = 2; // 10 m high (17c)
    nd.m.rotation.y = 0; // (as its picture)
    nd.m.scale.setScalar(2);
    obstacles[obstacles.length - 1].r = 0.84;
  }
  for (let i = 0; i < 14; i++) {
    const a = R() * 6.283,
      r = 9 + R() * 14,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (
      parkFree(x, z)
    )
      put("bush", x, z, a, 0.8);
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
// a felled tree / mined stone / crystal grows back after 5 minutes (was 30 s), also when its chunk is unloaded and rebuilt
// (plain function declarations + wall clock: addNode also runs while the script is still loading)
function harvK(n) {
  return n.type + ":" + Math.round(n.x * 10) + "," + Math.round(n.z * 10);
}
function harvM() {
  return window.HARVM || (window.HARVM = new Map());
}
function nodeTaken(n) {
  n.t = 300;
  sfx("pick");
  harvM().set(harvK(n), performance.now() / 1000 + 300);
}
function addNode(type, x, z) {
  const m = mk2(type);
  m.position.set(x, H(x, z), z);
  m.rotation.y = R() * 6;
  scene.add(m);
  const hp = type == "crystal" ? 4 : 3;
  const n = { m, type, hp, max: hp, x, z, t: 0, gain: type == "crystal" ? 1 : 2 };
  // taken earlier and the chunk was rebuilt: it stays gone for the rest of its respawn time
  const e = harvM().get(harvK(n)),
    now = performance.now() / 1000;
  if (e !== undefined) {
    if (e > now) {
      n.t = e - now;
      m.visible = false;
    } else harvM().delete(harvK(n));
  }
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
      const q = hillProj(new THREE.Vector3(o.x, 2, o.z));
      if (q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1) {
        if (nl >= OBLB.length) {
          const e = document.createElement("div");
          e.style.cssText =
            "position:fixed;z-index:7;pointer-events:none;font:600 var(--tb) system-ui;color:#fff;background:#000a;padding:1px 4px;border-radius:4px;transform:translate(-50%,-50%);white-space:nowrap";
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
// is the PLAYER really inside an interior hall (not just standing on the surface above one)
function pIn(x, z) {
  return INSIDE === null ? inInt(x, z) : !!INSIDE;
}
// called ~1250 times a frame, nearly always for the hero's own spot (obI): the last answer is kept for the frame
// the aliens live on the surface, never in a hall. A hall lies under the ground behind its building (the hospital's: 53-87 m
// north of the road), so "in the hall" must be asked of the hero's INSIDE, not of the coordinates: aliens could not enter
// that piece of ground, and whoever stood on it was neither chased nor hurt
function heroOut() {
  return !pIn(pl.position.x, pl.position.z);
}
function obHall(o) {
  return o.I === undefined ? (o.I = inInt(o.x, o.z)) : o.I;
}
let IIX = NaN,
  IIZ = NaN,
  IIR = false,
  IIT = -1;
function inInt(x, z) {
  if (x === IIX && z === IIZ && IIT === WS.t0) return IIR;
  IIX = x;
  IIZ = z;
  IIT = WS.t0;
  IIR = inInt0(x, z);
  return IIR;
}
function inInt0(x, z) {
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
// places where enemies were killed: no new enemy appears within KZR m of them for KZT seconds
var KZ = [],
  FARBAD = false;
const KZR = 70,
  KZT = 180;
function kzAdd(x, z) {
  for (const k of KZ)
    if (Math.hypot(k.x - x, k.z - z) < 30) {
      k.t = KZT;
      return;
    }
  KZ.push({ x, z, t: KZT });
}
function inKZ(x, z) {
  for (const k of KZ) if (Math.abs(k.x - x) < KZR && Math.abs(k.z - z) < KZR && Math.hypot(k.x - x, k.z - z) < KZR) return true;
  return false;
}
function far(f) {
  let x = 0,
    z = 0;
  FARBAD = false;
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
    return waterOut(f.gn.x + Math.cos(a) * d, f.gn.z + Math.sin(a) * d);
  }
  if (SHIPACT && f && f.ship) {
    const a = R() * 6.283,
      d = R() < 0.75 ? 6 + R() * 26 : 40 + R() * 30;
    return [SHIP.x + Math.cos(a) * d, SHIP.z + Math.sin(a) * d];
  }
  let ok = false;
  for (let i = 0; i < 14; i++) {
    const a = R() * 6.283,
      d = 45 + R() * 35;
    x = pl.position.x + Math.cos(a) * d;
    z = pl.position.z + Math.sin(a) * d;
    // not before the hero's eyes: ahead of him only from 68 m on, where the fog hides it
    if (foes.length >= 5 && i < 10 && d < 68 && -Math.cos(a) * Math.sin(yaw) - Math.sin(a) * Math.cos(yaw) > 0.4) continue;
    if (!inWater(x, z) && !inInt(x, z) && !inCleared(x, z) && !inKZ(x, z)) {
      ok = true;
      break;
    }
  }
  // by a lake or on a bridge every try may have been water: once more without looking where the hero looks, then the shore itself
  for (let i = 0; i < 20 && !ok && inWater(x, z); i++) {
    const a = R() * 6.283,
      d = 55 + R() * 40;
    x = pl.position.x + Math.cos(a) * d;
    z = pl.position.z + Math.sin(a) * d;
  }
  if (RIVOK) [x, z] = waterOut(x, z); // (the first ones are made while the game loads)
  FARBAD = !ok && KZ.length > 0 && inKZ(x, z); // only spots in a fresh kill zone: the enemy waits
  return [x, z];
}

// enemies
const foes = [];
// does the segment a->b cross the rectangle (cx, cz, hx, hz)?
function segRect(ax, az, bx, bz, cx, cz, hx, hz) {
  let t0 = 0,
    t1 = 1;
  const dx = bx - ax,
    dz = bz - az;
  for (const [p, q] of [
    [-dx, ax - (cx - hx)],
    [dx, cx + hx - ax],
    [-dz, az - (cz - hz)],
    [dz, cz + hz - az],
  ]) {
    if (p == 0) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return true;
}
// a way point round the first building in the way from (ax, az) to (bx, bz), or null if the way is free
// m: how much further from the walls to stay (drones)
function fprWay(ax, az, bx, bz, m = 0) {
  let best = null,
    bt = 1e9;
  for (const r of FPR) {
    if (!r.g.parent) continue;
    const cx = r.g.position.x + r.lx,
      cz = r.g.position.z + r.lz;
    if (Math.abs(cx - ax) > 60 || Math.abs(cz - az) > 60) continue;
    if (!segRect(ax, az, bx, bz, cx, cz, r.hx + m, r.hz + m)) continue;
    // corners, 2.5 m out
    const ex = r.hx + 2.5 + m,
      ez = r.hz + 2.5 + m;
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const kx = cx + sx * ex,
        kz = cz + sz * ez;
      if (segRect(ax, az, kx, kz, cx, cz, r.hx + 0.3 + m, r.hz + 0.3 + m)) continue; // can not reach this corner directly
      const c = Math.hypot(kx - ax, kz - az) + Math.hypot(bx - kx, bz - kz);
      if (c < bt) {
        bt = c;
        best = [kx, kz];
      }
    }
  }
  return best;
}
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
for (let i = 0; i < 5; i++) addFoe(); // 5 roaming aliens, one of every kind
park();

// state
const inv = { wood: 0, stone: 0, crystal: 0 },
  gear = { sword: 0, shield: 0 };
const SHMAX = 20; // most shield hits you can carry
// speeds, m/s: the hero on foot and with the energy drink; FOEK: how much faster all the aliens go than the spd in ET
const HWALK = 9,
  HRUN = 18,
  FOEK = 1.5;
const GUN = { pistol: 0, shotgun: 0, ammo: 0, rammo: 0, shells: 0, cur: "melee", key: 0, nt: -9 };
const MAXHP = 200;
let bleed = false,
  MED = 0,
  hp = MAXHP,
  cd = 0,
  swing = 0,
  AXP = false,
  inv_t = 0,
  won = false,
  msgT = 0;
// what the tasks cost: the user's Google Sheet "Strandead: ресурсы", tab "Задачи" (20.12.2026); the guns are in rec.
// The talks and the texts of the tasks take their numbers from here
const PRC = {
  samples: { sample: 15 },
  vaccine: { crystal: 20, gland: 20, spore: 20, sample: 20 },
  sprayer: { wood: 20, stone: 20, crystal: 20 },
  harv: { wood: 30, stone: 50, crystal: 20, sample: 10 },
  saw: { wood: 20, stone: 10, crystal: 5 },
  bomb: { wood: 50, crystal: 50, spore: 20 },
  cloak: { wood: 10, stone: 10, crystal: 10, gland: 10, spore: 10, sample: 10 },
  launcher: { crystal: 100, spore: 50 },
};
const PRN = { wood: "wood", stone: "stone", crystal: "crystals", gland: "glands", spore: "spores", sample: "tissue" };
const prHas = (c) => Object.keys(c).every((k) => (inv[k] || 0) >= c[k]);
const prPay = (c) => {
  for (const k in c) inv[k] -= c[k];
};
// "2/20 crystals, 0/20 glands": the menu makes rows of it (mnSplit)
const prHave = (c) =>
  Object.keys(c)
    .map((k) => Math.min(inv[k] || 0, c[k]) + "/" + c[k] + " " + PRN[k])
    .join(", ");
// "20 crystals, 20 glands and 20 tissue samples" for the talks
const prTxt = (c) => {
  const l = Object.keys(c).map((k) => c[k] + " " + (k == "sample" ? "tissue samples" : c[k] == 1 && k != "wood" && k != "stone" ? k : PRN[k]));
  return l.length > 1 ? l.slice(0, -1).join(", ") + " and " + l[l.length - 1] : l[0];
};
// too little for a thing one takes from somebody (k: cloak, saw, rocket): it becomes a task, UNL["t_" + k] (the user, 31.12.2026)
function takeTask(k) {
  window.UNL["t_" + k] = 1;
  ui();
}
const recC = (id) => rec.find((r) => r.id == id).c;
const rec = [
  { id: "pistol", n: "Pistol", c: { wood: 10, stone: 20, crystal: 5 }, hid: 1 },
  { id: "shield", n: "Shield (+5 hits, up to 20)", c: { wood: 4, stone: 4, crystal: 1 }, lock: 1 },
  { id: "shotgun", n: "Shotgun", c: { wood: 15, stone: 25, crystal: 10, gland: 5 }, hid: 1 },
  { id: "rifle", n: "Assault rifle", c: { wood: 20, stone: 30, crystal: 15, spore: 5 }, hid: 1 },
  { id: "medkit", n: "Medkit", c: { crystal: 2 }, lock: 1 },
  { id: "collector", n: "Crystal collector", c: { wood: 2, stone: 4, crystal: 2 }, lock: 1 },
  { id: "magcharge", n: "Magnet charge (90 s)", c: { crystal: 3 }, lock: 1 },
  { id: "batt", n: "Harvester battery", c: { crystal: 2, stone: 2 }, lock: 1 },
  { id: "fuel", n: "Chainsaw fuel (60 s)", c: { wood: 2, crystal: 1 }, lock: 1 },
  { id: "rocket", n: "Rocket (+1)", c: { crystal: 5, wood: 2 }, lock: 1 },
  { id: "energy", n: "Energy drink (90 s)", c: { wood: 1, crystal: 2 }, lock: 1 },
  { id: "canister", n: "Spray canister", c: { wood: 4, stone: 4, crystal: 2 }, lock: 1 },
  { id: "bomb", n: "Bomb", c: { wood: 4, crystal: 8, gland: 1 }, lock: 1 },
  { id: "cloak", n: "Invisibility cloak", c: { crystal: 6, gland: 1, spore: 1 }, lock: 1 },
  { id: "ammo", n: "Pistol ammo (+12)", c: { stone: 2, crystal: 1 }, lock: 1 },
  { id: "shells", n: "Shotgun shells (+6)", c: { stone: 3, crystal: 1 }, lock: 1 },
  { id: "rammo", n: "Rifle ammo (+30)", c: { stone: 3, crystal: 2 }, lock: 1 },
];
var EN = 0;
var MEDCR = 0,
  COLCR = 0;
const AQL = []; // the frame times since the last check
let AQR = 0; // checks in a row with a slow plain mean
var AQG = 0,
  AQB = 99, // best smoothed frame time seen (ms)
  AQNEED = 8, // calm checks in a row needed to step up
  AQUT = -1e9; // when it last stepped up
function aqFrame(n) {
  if (!WS.last || FLYING || JT.on) return; // in the plane the resolution is fixed (pxRatio)
  const d = n - WS.last;
  if (d > 200 || d <= 0) return;
  AQL.push(d);
  if (++AQN < 30) return;
  AQN = 0;
  // the mean of the last 30 frames without the 6 longest: single late frames of the browser (a finger on the screen inside the
  // claude.ai page, 20-35 ms each) are not the graphics chip's fault. They lowered the resolution, and each step makes the canvas
  // anew, a jerk of its own: 6 times in 75 s on the tablet (its dump, 30.12.2026). Frames slow all the time still lower it
  // ... but a second and a half with many of them is the graphics chip after all (on foot, 31.12.2026: 52 frames a second at 95 %). Not below 65 %: late frames of
  // the browser may stay however low it goes
  AQR = AQL.reduce((a, b) => a + b, 0) / AQL.length > 19.5 ? AQR + 1 : 0;
  AQL.sort((a, b) => a - b);
  AQE = AQL.slice(0, Math.ceil(AQL.length * 0.8)).reduce((a, b) => a + b, 0) / Math.ceil(AQL.length * 0.8);
  AQL.length = 0;
  if (AQC > 0) {
    AQC--;
    return;
  }
  let k = AQS;
  // the lowest steps, as shares of the full resolution: 60 % when all frames are slow, 65 % (Low: 80 % of its own) when only many are
  const lo = QLOW ? 0.6 : 0.6 / GRES1,
    lo2 = QLOW ? 0.8 : 0.65 / GRES1;
  // phones run at 60 Hz with vsync: a frame just over 16.7 ms already halves the rate to 30 fps, so the resolution is
  // lowered as soon as frames take over ~18.5 ms (below a steady 60 fps); it goes back up only after ~8 calm checks in a row at a full 60 fps
  // the screen's own best frame time (the smoothed minimum): a short hitch (a new shader, a loading burst) used to
  // lower the resolution for good, because on a ~60-65 Hz screen frames can never get under 14.5 ms to raise it back
  AQB = Math.min(AQB, AQE);
  if ((AQE > 18.8 && AQS > lo + 0.001) || (AQR >= 3 && AQS > lo2 + 0.001)) { // below ~53 fps: a little lower resolution (5% steps) to get back to 60
    k = Math.max(AQE > 18.8 ? lo : lo2, AQS - 0.05);
    AQR = 0;
    AQG = 0;
    // dropped again soon after going up: wait twice as long before the next try (no see-saw)
    if (performance.now() - AQUT < 12000) AQNEED = Math.min(64, AQNEED * 2);
  } else if (AQE < Math.max(14.5, AQB * 1.07) && AQS < 1) { // steady at the screen's full rate: try one step up
    if (++AQG >= AQNEED) {
      k = Math.min(1, AQS + 0.05);
      AQG = 0;
      AQUT = performance.now();
    }
  } else AQG = 0;
  if (k !== AQS) {
    AQS = k;
    AQC = 3;
    AQE = 0;
    applyQ();
  }
}
// enemy level of detail: the skinned model is not drawn (and not animated) beyond the fog, behind the player or outside
// the side of the view; from 45 m it is animated at a third of the rate
const _fd = new THREE.Vector3();
var KMF = 0;
let BRUTET = -99, // last time a brute near the hero began a slam
  BURSTT = -99; // ... and a burster lit its fuse
function foeLod() {
  cam.getWorldDirection(_fd);
  const half = Math.min(1.9, Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect) + 0.3),
    cl = Math.cos(half),
    lim = Math.min(cam.far, scene.fog ? scene.fog.far : 110) + 12;
  for (const f of foes) {
    if (!f.sk) continue;
    const p = f.m.position,
      dx = p.x - cam.position.x,
      dz = p.z - cam.position.z,
      d2 = dx * dx + dz * dz,
      d = Math.sqrt(d2);
    let vis = d2 < lim * lim;
    if (vis && d > 30) {
      const fl = Math.hypot(_fd.x, _fd.z) || 1;
      if ((dx * _fd.x + dz * _fd.z) / (d * fl) < cl) vis = false;
    }
    if (f.boss) vis = d2 < lim * lim * 4;
    if (Math.abs(p.y - cam.position.y) > 100) vis = false; // the hero is in a room, 500 m below (not culled: skinned)
    f.sk.visible = vis;
    if (f.mx) {
      f.mx.hid = !vis;
      f.mx.far = !f.boss && d2 > 2025; // the boss is animated at full rate at any distance
      if (f.boss) f.mx._boss = 1;
      if (f.mx.fr === undefined) f.mx.fr = 0;
    }
  }
}
function wsFrame() {
  const n = performance.now();
  aqFrame(n);
  if (WS.last && n - WS.last > 50 && n - WS.last < 1000) {
    WS.long = (WS.long || 0) + 1;
    WS.longL = (n - WS.last).toFixed(0) + " ms " + (FLYING ? "flying" : DRIVE ? "driving" : "walking");
  }
  {
    const pg = ren.info.programs ? ren.info.programs.length : 0;
    if (WS.pg !== undefined && pg > WS.pg) {
      WS.npg = (WS.npg || 0) + pg - WS.pg;
      WS.npgL = (FLYING ? "flying" : DRIVE ? "driving" : "walking") + ", " + pg + " in all";
      // which ones, for the dump: the kind, i = drawn many at once, t = seconds since the start
      const N = (WS.npgN = WS.npgN || []);
      // (and what sets it apart: b bones, m a picture, c colours in the corners, f flat, 2 both sides, h haze, r lifted as a whole)
      for (const p of ren.info.programs.slice(WS.pg)) {
        if (N.length >= 8) break;
        const gl = ren.getContext(),
          s = gl.getShaderSource(p.vertexShader) + gl.getShaderSource(p.fragmentShader),
          w = [["i", "USE_INSTANCING"], ["b", "USE_SKINNING"], ["m", "USE_MAP"], ["c", "USE_COLOR"], ["f", "FLAT_SHADED"], ["2", "DOUBLE_SIDED"], ["h", "USE_FOG"], ["r", "HRIG"]].filter((q) => new RegExp("#define " + q[1] + "\\b").test(s)).map((q) => q[0]).join("");
        N.push(p.name.replace(/Mesh|Material/g, "") + (w ? " " + w : "") + " " + (n / 1000).toFixed(0) + " s");
      }
    }
    WS.pg = pg;
  }
  if (WS.on && WS.last) {
    // a gap over 1 s is a pause (menu, app in the background), not a frame: not counted
    if (n - WS.last < 1000) WS.fr.push(n - WS.last);
    if (WS.fr.length > 120) WS.fr.shift();
  }
  WS.last = n;
  WS.t0 = n;
  // what the previous frame did (heavy jobs push a word into WS.tg), for the jerk log
  WS.pt = WS.tg;
  WS.tg = [];
  const hm = performance.memory ? performance.memory.usedJSHeapSize : 0;
  if (WS.hm - hm > 2e6) WS.pt.push("memory cleanup -" + ((WS.hm - hm) / 1048576).toFixed(0) + " MB");
  WS.hm = hm;
  if (WS.auto) fpsWatch(n);
  if (PROF.until && n < PROF.until && !PROF.on) profOn();
  if (PROF.on && !(PROF.until && n < PROF.until)) profOff();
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
  WS.mp = mp; // reused by wsObjBreak
  for (const o of scene.children) {
    if (!o.visible) continue;
    const c = wsLabel(o, mp);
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
  return wsBreakOut(R);
}
// every object in the scene, hidden ones included, by kind: how many objects, how many of them hidden, how many bones
function wsObjBreak() {
  const mp = WS.mp || new Map(),
    R = {};
  for (const o of scene.children) {
    const c = wsLabel(o, mp).replace(/ \[.*$/, ""),
      e = R[c] || (R[c] = { n: 0, all: 0, hid: 0, bone: 0 });
    e.n++;
    const walk = (q, vis) => {
      e.all++;
      if (!vis) e.hid++;
      if (q.isBone) e.bone++;
      for (const k of q.children) walk(k, vis && k.visible);
    };
    walk(o, o.visible);
  }
  return Object.entries(R)
    .sort((a, b) => b[1].all - a[1].all)
    .slice(0, 12)
    .map(
      ([k, e]) =>
        "  " + k + ": " + e.all + " objects in " + e.n + " groups" + (e.hid ? ", hidden " + e.hid : "") + (e.bone ? ", bones " + e.bone : ""),
    );
}
function wsLabel(o, mp) {
  {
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
    return c;
  }
}
function wsBreakOut(R) {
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
// the short report: only the lines that usually matter (~15); the full one is a separate Debug button
const WSHORT = ["WHERE", "CAR", "STEER", "JERK", "  1 ", "  2 ", "  3 ", "  4 ", "  5 ", "  6 ", "FPS", "JS update", "  JS by function", "  worst frame", "  black-flash", "Draw calls", "Geometries",
  "Scene objects", "Chunks", "Enemies:", "JS heap", "Resolution", "Errors:", "Position", "Mode"];
function wsCopy(full0) {
  let t = WS.box && WS.box.textContent;
  if (!t) return;
  if (!full0) t = t.split("\n").filter((l) => WSHORT.some((k) => l.startsWith(k))).join("\n");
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
      say("Debug: stats copied to clipboard");
    } catch (e) {
      say("Debug: could not copy stats");
    }
  };
  try {
    navigator.clipboard.writeText(full).then(() => say("Debug: stats copied to clipboard"), fb);
  } catch (e) {
    fb();
  }
}
let WSO = [];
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
    DRIVE && VAN
      ? "CAR speed " +
        Math.abs(VAN.v).toFixed(1) +
        " m/s = " +
        Math.round(Math.abs(VAN.v) * 3.6) +
        " km/h  (max " +
        vMax(VAN).toFixed(1) +
        " m/s, condition " +
        Math.round((VAN.hp ?? 1) * 100) +
        "%)"
      : "CAR: not driving",
    whereTxt(),
    steerTxt(),
    jerkTxt(),
    "JERK TEST RESULT: " + (JT.last || "not run yet"),
    "FPS " +
      (1000 / a).toFixed(0) +
      "  frame " +
      a.toFixed(1) +
      " ms  p95 " +
      p95.toFixed(1) +
      "  worst " +
      mx.toFixed(0),
    "JS update " +
      WS.u.toFixed(1) +
      " ms (avg " +
      (WS.ua || 0).toFixed(1) +
      ", worst " +
      Math.max(0, ...(WS.uh || [0])).toFixed(1) +
      ")   render submit " +
      WS.r.toFixed(1) +
      " ms   graphics chip " +
      gpuText(),
    "  of JS: world streaming " +
      (WS.st || 0).toFixed(1) +
      " ms (new chunks " +
      (WS.gc || 0).toFixed(1) +
      " ms = ground " +
      (WS.gt || 0).toFixed(1) +
      " + signs " +
      (WS.gs || 0).toFixed(1) +
      " + trees/rocks " +
      (WS.gn || 0).toFixed(1) +
      " + people " +
      (WS.gp || 0).toFixed(1) +
      " + grass/flowers " +
      (WS.gd || 0).toFixed(1) +
      ", " +
      ((WS.gn || 0) * (1000 / a)).toFixed(1) +
      " per s; decor cull " +
      (WS.dc || 0).toFixed(1) +
      " ms), new effects " +
      (WS.fx || 0).toFixed(1) +
      " ms",
    (() => {
      const t = profTop(10);
      if (!PROF.on) return "  JS by function: off (on for 60 s now: press the stats button again to include it)";
      return "  JS by function (ms per frame): " + t.txt + "; outside these " + Math.max(0, (WS.ua || 0) - t.sum).toFixed(1);
    })(),
    "  " + profWorst(),
    "  last place unloaded: " + (WS.pu || "-"),
    "  black-flash suspects: fades " + (WS.fades || 0) +
      ", frames over 50 ms " + (WS.long || 0) + (WS.longL ? " (last " + WS.longL + ")" : "") +
      ", new shaders " + (WS.npg || 0) + (WS.npgL ? " (last " + WS.npgL + (WS.npgN ? ": " + WS.npgN.join(", ") : "") + ")" : "") +
      ", canvas re-created " + (WS.rsz || 0) +
      "; shader warm-up: " + (SHW.done ? SHW.n + " programs in " + SHW.ms.toFixed(0) + " ms" : "not yet"),
    "  tests: skip hidden objects " + (UMWOFF ? "OFF" : "on") + ", free unloaded places " + (PFOFF ? "OFF" : "on"),
    "  freed from unloaded places: " + PFS.places + " places, " + PFS.geo + " geometries, " + PFS.mat + " materials, " + (PFS.tex || 0) + " textures; far-sign texts freed " + SGTF.n + ", textures used by the scene " + SGTF.used + "; last " + (PFS.last || "-"),
    (() => {
      // drone check: what the game thinks about hiding right now
      const px = pl.position.x,
        pz = pl.position.z;
      return (
        "Drone (10 kills): " +
        (DR.m ? (DR.leave ? "flying away" : DR.wait > 0 ? "searching" : DR.ph ? "hunting" : "inbound") : "none") +
        ", kills near " + KILLS + "/" + DRONEK +
        ", INSIDE " + INSIDE +
        ", in hall area " + inInt(px, pz) +
        ", in house " + !!(typeof HOUSE != "undefined" && HOUSE.cur) +
        ", cloak " + !!cloakOn() +
        "; nest drone " + (RV.on ? (RV.m ? (RV.lv ? "flying away" : RV.wait > 0 ? "searching" : "hunting") : "coming") : "off") +
        "; ship drone " + (ZN.m ? (ZN.lv ? "flying away" : ZN.wait > 0 ? "searching" : "on") : "off") +
        (ZN.cool > 0 ? " (back in " + Math.ceil(ZN.cool) + " s outside)" : "")
      );
    })(),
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
      (FARR ? FARR.cells.reduce((p, q) => p + q, 0) : "none") +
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
    "Auto fire: " + (AUTOF ? "on" : "OFF") + ", in hand " + GUN.cur + ", ammo rifle " + GUN.rammo + " shotgun " + GUN.shells + " pistol " + GUN.ammo + ", shots " + AFIRE.n + ", last held back: " + (AFIRE.why ? AFIRE.why + " " + (T - AFIRE.at).toFixed(1) + " s ago" : "never"),
    "Enemies: " +
      (() => {
        let vis = 0,
          alive = 0,
          near = 0,
          g = 0;
        for (const f of foes) {
          if (f.dead > 0) continue;
          alive++;
          if (f.ship || f.gn) g++;
          if (f.m.visible && (!f.sk || f.sk.visible)) vis++;
          if (Math.hypot(f.m.position.x - pl.position.x, f.m.position.z - pl.position.z) < 100) near++;
        }
        return (
          "visible " + vis + ", alive " + alive + ", within 100 m " + near + ", guards " + g +
          "  (story stage " + (typeof Q !== "undefined" ? Q.s : "?") + ", ship active " + SHIPACT + ")"
        );
      })(),
    // invisible-enemy hunt: the nearest live enemy's own state
    "Nearest enemy: " +
      (() => {
        let b = null,
          bd = 1e9;
        for (const f of foes) {
          if (f.dead > 0) continue;
          const d = Math.hypot(f.m.position.x - pl.position.x, f.m.position.z - pl.position.z);
          if (d < bd) ((bd = d), (b = f));
        }
        if (!b) return "none";
        let ms = 0,
          sh = 0,
          dg = 0;
        b.m.traverse((o) => {
          if (!o.isMesh) return;
          ms++;
          let v = true;
          for (let q = o; q && q !== scene; q = q.parent) if (!q.visible) v = false;
          if (v) sh++;
          if (!o.geometry || !o.geometry.attributes.position || !o.material) dg++;
        });
        let top = b.m;
        while (top.parent && top.parent !== scene) top = top.parent;
        return (
          bd.toFixed(1) + " m" +
          ", y " + b.m.position.y.toFixed(1) +
          ", root " + (b.m.visible ? "shown" : "HIDDEN") +
          ", model " + (b.sk ? (b.sk.visible ? "shown" : "HIDDEN") : "none") +
          ", in scene " + (top.parent === scene ? "yes" : "NO") +
          ", meshes " + sh + "/" + ms + " drawable" + (dg ? ", broken " + dg : "") +
          ", hp " + (b.hp != null ? Math.round(b.hp) : "?") + (b.boss ? ", boss" : "") + (b.gn ? ", guard" : "") +
          (() => {
            // where it is relative to the view, and whether three.js would draw it (its frustum test)
            const v = new THREE.Vector3(),
              dir = new THREE.Vector3();
            b.m.getWorldPosition(v);
            cam.getWorldDirection(dir);
            v.y += 0.9;
            v.sub(cam.position);
            const ang = (Math.acos(Math.max(-1, Math.min(1, v.normalize().dot(dir)))) * 180) / Math.PI;
            const fr = new THREE.Frustum().setFromProjectionMatrix(
              new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
            );
            let pass = 0,
              tot = 0,
              far = "";
            b.m.traverse((o) => {
              if (!o.isMesh) return;
              tot++;
              if (!o.frustumCulled || fr.intersectsObject(o)) pass++;
              const w = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
              const dd = w.distanceTo(b.m.position);
              if (dd > 3) far = ", mesh drawn " + dd.toFixed(0) + " m from the enemy";
            });
            return ", " + ang.toFixed(0) + " deg off the view, frustum test " + pass + "/" + tot + far;
          })()
        );
      })(),
    "Nearest place: " +
      (() => {
        let b = null,
          bd = 1e9;
        for (const p of POIS) {
          if (/in$/.test(p.id) || p.dead) continue;
          const d = Math.hypot(p.x - pl.position.x, p.z - pl.position.z);
          if (d < bd) {
            bd = d;
            b = p;
          }
        }
        if (!b) return "none";
        let mod = 0,
          box = 0;
        if (b.g)
          for (const o of b.g.children)
            if (o.isLOD && o.levels && o.levels.length > 1) {
              if (o.levels[0].object.visible) mod++;
              else if (o.levels[1].object.visible) box++;
            }
        return (
          b.id + " " + Math.round(bd) + " m (r " + b.r + ")  real group " +
          (b.g ? (b.g.visible ? "SHOWN" : "built, hidden") : "not built") +
          "  far mockup " + (b.fp ? (b.fp.visible ? "SHOWN" : "hidden") : "none") +
          "  houses: models " + mod + ", boxes " + box +
          "; copies in view " + HCP.n + " (" + Math.round(HCP.tri / 1000) + "k tris)" // (25y)
        );
      })(),
    "Signs: " +
      (() => {
        let all = 0,
          far = 0,
          real = 0,
          hid = 0;
        for (const ch of [...chunks.values(), ...FSC.values()])
          if (ch.rd)
            for (const o of ch.rd) {
              if (!o.userData || !o.userData.sg) continue;
              all++;
              if (FLYING && !o.userData.nr) far++;
              else {
                real++;
                if (ch.grp && !ch.grp.visible) hid++;
              }
            }
        return (
          "total " + all + ", far (merged) " + far + ", real " + real + " (in hidden chunks " + hid + ")" +
          ", merged mesh " + (SGMB ? (SGMB.visible ? "shown" : "hidden") : "none") +
          ", far chunks " + FSC.size + ", chunks " + chunks.size
        );
      })(),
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
    "Tree shadows " + (TREESH ? "on" : "off") + ", " + TSH.n + " trees, last made in " + TSH.ms.toFixed(1) + " ms; real trees drawn " + TB.n + "\n" +
    "Resolution max " +
      Math.round(innerWidth * Math.min(devicePixelRatio, 3)) +
      "x" +
      Math.round(innerHeight * Math.min(devicePixelRatio, 3)) +
      " (@" +
      Math.min(devicePixelRatio, 3) +
      ")  current " +
      ren.domElement.width +
      "x" +
      ren.domElement.height +
      " (@" +
      ren.getPixelRatio() +
      ")  " +
      Math.round((ren.getPixelRatio() / Math.min(devicePixelRatio, 3)) * 100) +
      "%  MSAA " +
      (ren.getContextAttributes && ren.getContextAttributes().antialias ? "on" : "off") +
      "  [" +
      (QLOW ? "Low quality ON" : "High quality") +
      (FLYING ? ", flight: fixed 65%" : QLOW ? "" : ", on the ground " + GRES1 * 100 + "% at most") +
      ", canvas re-created " +
      (WS.rsz || 0) +
      "x" +
      ", adaptive scale " +
      AQS.toFixed(2) +
      "]",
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
      ", footprints " +
      (typeof FPR != "undefined" ? FPR.length : 0) +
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
    "Position x " +
      pl.position.x.toFixed(1) +
      ", z " +
      pl.position.z.toFixed(1) +
      "  river " +
      (typeof riverDist == "function" ? riverDist(pl.position.x, pl.position.z).toFixed(1) : "?") +
      " m  in water " +
      (typeof inWater == "function" && inWater(pl.position.x, pl.position.z)),
    "Nearest obstacles: " +
      (() => {
        const L = [];
        for (const o of obstacles) {
          if (o.v && !o.v.visible) continue;
          const d = Math.hypot(o.x - pl.position.x, o.z - pl.position.z);
          if (d < o.r + 15) L.push([d - o.r, o]);
        }
        L.sort((a, b) => a[0] - b[0]);
        return (
          L.slice(0, 5)
            .map(
              ([d, o]) =>
                (o.c || (o.v ? "car" : o.n ? "resource " + o.n.type : "tree")) +
                " r" +
                o.r.toFixed(1) +
                " " +
                d.toFixed(1) +
                " m",
            )
            .join("; ") || "none within 15 m"
        );
      })(),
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
      WSO = wsObjBreak();
    } catch (e) {
      WSB = ["breakdown error " + e.message];
    }
  }
  L.push("-- Visible meshes by group --");
  for (const x of WSB) L.push(x);
  L.push("-- All scene objects by kind (hidden included) --");
  for (const x of WSO) L.push(x);
  WS.box.textContent = L.join("\n");
  if (WS.copy) {
    WS.copy = 0;
    wsCopy();
  }
}
// HUD text / class, written only when it changes: writing the same value every frame made the browser lay out and
// repaint the whole HUD every frame
function setTx(e, t) {
  t = String(t);
  if (e.textContent !== t) e.textContent = t;
}
function setCl(e, c, on) {
  if (e.classList.contains(c) !== !!on) e.classList.toggle(c, !!on);
}
// the heart: filled in 3% steps and touched only when a step changes. While health was coming back its height changed
// every frame, which restarted its animation and repainted the (masked, so expensive) heart every frame
function hpBar() {
  const e = $("hp"),
    k = hp <= 0 ? 0 : Math.min(100, Math.ceil((hp / MAXHP) * 33.4) * 3),
    c = bleed ? "#a45bff" : "#ff6b8a";
  if (e._k !== k) e.style.height = (e._k = k) + "%";
  if (e._c !== c) e.style.background = e._c = c;
  setTx($("hpn"), Math.max(0, Math.ceil(hp)));
}
function say(t) {
  if (!/^Debug/.test(t)) return;
  const m = $("msg");
  m.textContent = t;
  m.style.opacity = 1;
  msgT = 2.5;
}
function ui() {
  shUI();
  $("inv").textContent =
    `Wood ${inv.wood}  Stone ${inv.stone}  Crystal ${inv.crystal}  Samples ${inv.sample || 0}  Glands ${inv.gland || 0}  Spores ${inv.spore || 0}` +
    (GUN.pistol ? "  Pistol ammo " + GUN.ammo : "") +
    (GUN.shotgun ? "  Shells " + GUN.shells : "") +
    (GUN.rifle ? "  Rifle ammo " + GUN.rammo : "") +
    (GUN.pistol || GUN.shotgun || GUN.rifle ? "  [" + GUN.cur + "]" : "") +
    (bleed ? "  BLEEDING" : "") +
    (MED ? "  Medkit x" + MED : "") +
    (inv.dose ? "  Doses " + inv.dose : "") +
    (inv.tank ? "  Canisters " + inv.tank : "") +
    (inv.mag ? "  Det. magazine" : "") +
    (EN > 0 ? "  Energy " + Math.ceil(EN) + "s" : "") +
    (gear.bomb ? "  Bomb" + (gear.bomb > 1 ? " x" + gear.bomb : "") : "") +
    (gear.cloak > 0 ? "  Cloak" + (gear.cloak > 1 ? " x" + gear.cloak : "") : "") +
    (gear.launcher ? "  Rockets " + (inv.rkt || 0) : "");
  hpBar();
  if (MEDCR > 0 && !MEDS.some((q) => q.craft && q.m && q.m.parent)) MEDCR = 0;
  if (COLCR > 0 && !CDROP.length) COLCR = 0;
  [...$("craft").children].forEach((b, i) => {
    const r = rec[i];
    b.style.display = r.hid || (r.lock && !(window.UNL || {})[r.id]) ? "none" : "block";
    try {
      const why =
        r.id == "medkit"
          ? MED >= 3
            ? " (you carry 3 - extra ones drop next to you)"
            : ""
          : r.id == "collector"
            ? gear.collector
              ? " (you have it)"
              : COLCR > 0
                ? " (pick up the dropped one)"
                : ""
            : "";
      // icon and name on the left, what you already have under the name, the cost on the right: a number in green
      // when you have enough of that resource, in red when you do not
      const wi = wI(r.id, ""),
        hv = craftHave(r.id),
        cost = Object.entries(r.c)
          .map(([k, v]) => '<b class="' + ((inv[k] || 0) >= v ? "ok" : "no") + '">' + v + "</b>" + RU[k])
          .join(" "),
        h =
          '<span class="ri">' +
          wi +
          '</span><span class="rn">' +
          r.n +
          (hv != null || why ? "<small>" + (hv != null ? "have " + hv : "") + why + "</small>" : "") +
          '</span><span class="rc">' +
          cost +
          "</span>";
      if (b._w !== h) {
        b._w = h;
        b.innerHTML = h;
      }
    } catch (e) {}
    b.disabled =
      (gear[r.id] && r.id != "beacon" && r.id != "bomb" && r.id != "cloak" && r.id != "shield") ||
      (r.id == "shield" && (gear.shield | 0) >= SHMAX) ||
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
    if (r.id == "fuel") {
      inv.fuel = (inv.fuel || 0) + 1;
      say("Chainsaw fuel crafted (" + inv.fuel + ")");
      ui();
      return;
    }
    if (r.id == "batt") {
      inv.batt = (inv.batt || 0) + 1;
      say("Harvester battery crafted (" + inv.batt + ")");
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
      // shields stack: +5 blocked hits each, at most 20
      gear.shield = Math.min(SHMAX, (gear.shield | 0) + 5);
      bleed = false;
      say("Shield: it blocks the next " + gear.shield + " hits");
      ui();
      return;
    }
    if (r.id == "ammo" || r.id == "shells" || r.id == "rammo") {
      GUN[r.id] += r.id == "ammo" ? 12 : r.id == "shells" ? 6 : 30;
      say(r.n + " crafted");
      ui();
      return;
    }
    if (r.id == "rocket") {
      inv.rkt = (inv.rkt || 0) + 1;
      say("Rocket crafted (" + inv.rkt + ")");
      ui();
      return;
    }
    if (r.id == "bomb") {
      gear.bomb = (gear.bomb || 0) + 1;
      say("Bomb crafted (" + gear.bomb + "). Plant it on an alien nest and run");
      ui();
      return;
    }
    if (r.id == "cloak") {
      gear.cloak = (gear.cloak || 0) + 1;
      say("Invisibility cloak crafted (" + gear.cloak + ")");
      ui();
      return;
    }
    if (r.id == "medkit") {
      // straight into the pack, 3 at most; what does not fit lies next to the hero
      if (MED < 3) MED++;
      else {
        dropMed();
        MEDCR++;
      }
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
        batt: "+1 Harvester battery",
        fuel: "+1 Chainsaw fuel",
        canister: "+1 Spray canister",
        energy: "+1 Energy drink",
        shield: "Shield: +5 hits (up to 20)",
        bomb: "+1 Bomb",
        cloak: "+1 Invisibility cloak",
        pistol: "Pistol crafted",
        shotgun: "Shotgun crafted",
        rifle: "Rifle crafted",
        beacon: "Beacon lit",
      };
    b.onclick = () => {
      if (b.disabled) return;
      const m0 = MED;
      h0();
      b.classList.remove("cf");
      void b.offsetWidth;
      b.classList.add("cf");
      setTimeout(() => b.classList.remove("cf"), 500);
      // in the middle of the screen with the menu open, higher in play: the crosshair stays free
      // (the buttons of #craft are hidden since the new menu, they have no place of their own)
      for (const o of document.querySelectorAll(".cft")) o.remove();
      const t = document.createElement("div");
      t.className = "cft";
      t.textContent = (r.id == "medkit" && (MED > m0 ? "+1 Medkit (" + MED + " of 3)" : "You carry 3 medkits: this one is next to you")) || CL[r.id] || "+ " + r.n;
      t.style.top = MENUON ? "50%" : "30%";
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 1500);
    };
  }
  $("craft").appendChild(b);
});
(function () {
  const st = document.createElement("style");
  st.textContent =
    ".cf{animation:cfp .45s}@keyframes cfp{0%{transform:scale(1)}30%{transform:scale(.92);filter:brightness(1.8)}100%{transform:scale(1);filter:none}}.cft{position:fixed;z-index:99999;left:50%;translate:-50% -50%;width:max-content;max-width:86vw;box-sizing:border-box;padding:10px 20px;border-radius:14px;background:rgba(12,9,28,.9);text-align:center;pointer-events:none;font:800 var(--th) system-ui,sans-serif;color:#aaffb8;text-shadow:0 0 4px #000,0 0 2px #000;animation:cfu 1.4s ease-out forwards}@keyframes cfu{0%{opacity:0;transform:translateY(0)}15%{opacity:1}100%{opacity:0;transform:translateY(-42px)}}";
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
    gear.launcher = 1;
    window.UNL.rktTaken = window.UNL.rocket = 1;
    inv.rkt = Math.max(inv.rkt || 0, 20);
    gear.collector = 1;
    COLCR = 0;
    inv.magc = Math.max(inv.magc || 0, 5);
    // chainsaw and rock harvester, with fuel / batteries and their recipes
    gear.saw = 1;
    gear.rh = 1;
    RHQ = 1;
    window.UNL.fuel = window.UNL.batt = 1;
    inv.fuel = Math.max(inv.fuel || 0, 5);
    inv.batt = Math.max(inv.batt || 0, 5);
    ui();
    if (typeof refTool == "function") refTool();
    say("Debug: all weapons, rocket launcher, collector, chainsaw and rock harvester");
  });
  mk("Give medkit", () => {
    MED = 3;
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
  // the report is built at the press and copied to the clipboard; nothing is shown on screen
  const stats = (full) => {
    if (!WS.box) {
      const b = document.createElement("pre");
      b.style.display = "none";
      document.body.appendChild(b);
      WS.box = b;
    }
    WS.on = 1;
    WS.shown = 0;
    wsShow();
    wsCopy(full);
    // per-function timing for the next 60 s (press again within that minute to get it in the report)
    PROF.until = performance.now() + 60000;
  };
  mk("Stats: copy short (15 lines)", () => stats(0));
  mk("Stats: copy full", () => stats(1));
  // FPS + jerk watch: when a second averages under 57 FPS or the view jerks (car, plane, on foot), the full report of that moment goes to the clipboard (25e-profile.js)
  const fw = mk("FPS + jerk watch: OFF", () => {
    WS.auto = !WS.auto;
    WS.aw = null;
    fw.textContent = "FPS + jerk watch: " + (WS.auto ? "ON" : "OFF");
    say(WS.auto ? "Debug: watch ON. Under " + FPSMIN + " FPS or on a jerk the full log is copied (then 15 s pause)" : "Debug: watch OFF");
  });
  mk("Jerk test: plane, car or foot", () => jtStart());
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
  // everything that gives items or resources goes into its own "Resources" page (with a Back button)
  const rs = document.createElement("div");
  rs.id = "rsp";
  const RSN = [
    "All weapons + ammo",
    "Give medkit",
    "Craft invisibility cloak",
    "Give crystal collector (magnet)",
    "Craft shield (5 hits)",
    "Craft bomb",
    "Plane: refill spray",
    "Resources +20",
  ];
  const rtg = () => {
    const on = rs.style.display != "flex";
    rs.style.display = on ? "flex" : "none";
    [...d.children].forEach((e) => {
      if (e !== rs) e.style.display = on ? "none" : "";
    });
    if (typeof tl != "undefined") tl.style.display = "none";
  };
  mk("Resources", rtg);
  d.appendChild(rs);
  mk("\u2190 Back", rtg, rs).style.cssText = "background:#d1292f;color:#fff";
  for (const b of [...d.children]) if (b.tagName == "BUTTON" && RSN.includes(b.textContent)) rs.appendChild(b);
  // Taskpoints: jump the story to a saved point (state as if everything before it was done)
  const tk = document.createElement("div");
  tk.id = "tkp";
  const ktg = () => {
    const on = tk.style.display != "flex";
    tk.style.display = on ? "flex" : "none";
    [...d.children].forEach((e) => {
      if (e !== tk) e.style.display = on ? "none" : "";
    });
  };
  mk("Taskpoints", ktg);
  d.appendChild(tk);
  mk("\u2190 Back", ktg, tk).style.cssText = "background:#d1292f;color:#fff";
  const tkGo = () => {
    if (FLYING) return say("Land first"), false;
    if (DRIVE) return say("Exit the vehicle first"), false;
    if (HOUSE.cur) exitHouse();
    return true;
  };
  // in front of the military base gate, looking in
  const toBase = () => {
    pl.position.set(-400 - 64, 0, -5040);
    INSIDE = false;
    yaw = Math.PI / 2;
  };
  const tp1 = () => {
      SWKILL = {}; // (the sweep of an earlier run: all places cleared at once, a nest burst open right after the ship)
      SWZ = null;
      // stages 0-6 done: axe, people talked to, samples, vaccinated (you + Aid, Oleg, Tess), mass vaccine, sprayer, spraying
      gear.pipe = 1;
      for (let i = 0; i < 3; i++) TALKED[i] = 1;
      PV = 1;
      VAC.aid = VAC.oleg = VAC.tess = 1;
      TOLD.oleg = 1;
      inv.dose = 0;
      window.UNL.medkit = 1;
      window.UNL.canister = 1;
      PLFIND = false;
      if (PLANE.g) PLANE.g.visible = true;
      REC = true;
      Q.s = 7;
      WAR.left = 1000;
      warBoost();
      SURV.forEach((s) => (s.m.visible = false));
      INSIDE = false;
      pl.position.set(PLANE.x + 8, 0, PLANE.z + 6);
      yaw = 0;
  };
  mk(
    "1. After spraying",
    () => {
      if (!tkGo()) return;
      tp1();
      ktg();
      ui();
      say("Debug taskpoint: the vaccine is sprayed. Talk to Sergeant Rex at the police station");
    },
    tk,
  );
  mk(
    "2. Find John",
    () => {
      if (!tkGo()) return;
      tp1();
      // Rex told about the ship, Bohdan sent you to the military base
      REX = 1;
      Q.s = 9;
      JOHN.s = 0;
      WAR.jb = 0;
      inv.mag = 0;
      MAGTAKEN = 0;
      const bp = POIS.find((q) => q.id == "base"),
        bi = POIS.find((q) => q.id == "hqin");
      if (bi && bi.g && !bi.g.userData.crate) baseCrate(bi.g); // the crate back if it was taken
      // the gate blocked again, no harvester
      GBLK = { r: [3, 3, 3], pw: 1, seen: 0 };
      RHQ = 0;
      gear.rh = 0;
      if (bp && bp.g) blkSync(bp.g);
      toBase();
      ktg();
      ui();
      say("Debug taskpoint: find Captain John at the military base");
    },
    tk,
  );
  mk(
    "3. Magazine, no bomb",
    () => {
      if (!tkGo()) return;
      tp1();
      // John handed over the detonation magazine; Bohdan has not built the bomb yet
      REX = 1;
      Q.s = 10;
      JOHN.s = 2;
      WAR.jb = 20;
      inv.mag = 1;
      MAGTAKEN = 1;
      GBLK = { r: [0, 0, 0], pw: 0, seen: 1 };
      RHQ = 1;
      gear.rh = 1;
      gear.bomb = 0;
      window.UNL.bomb = 0;
      WAR.kts = 0;
      window.UNL.batt = 1;
      for (const k in PRC.bomb) inv[k] = Math.max(inv[k] || 0, PRC.bomb[k]);
      const bp = POIS.find((q) => q.id == "base"),
        bi = POIS.find((q) => q.id == "hqin");
      if (bp && bp.g) blkSync(bp.g);
      if (bi && bi.g) baseCrateOff(bi.g);
      // outside Bohdan's demolition shop in Diana, facing its door
      pl.position.set(-540, 0, 1928 + 18);
      INSIDE = false;
      yaw = 0;
      ktg();
      ui();
      say("Debug taskpoint: you have the magazine. Take it to Bohdan in Diana");
    },
    tk,
  );
  const tl = document.createElement("div");
  tl.id = "tpl";
  const tgl = () => {
    const on = tl.style.display != "flex";
    tl.style.display = on ? "flex" : "none";
    [...d.children].forEach((e) => {
      if (e !== tl) e.style.display = on ? "none" : "";
    });
    rs.style.display = "none";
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
  mk(
    "Military base",
    () => {
      if (!tkGo()) return;
      toBase();
      say("Debug: teleported to the military base gate");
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
  // the lakes (17e) one after another: at the shore, looking at the water
  mk(
    "Next lake",
    () => {
      if (!tkGo()) return;
      const L = LAKES[(LKR.n = ((LKR.n === undefined ? -1 : LKR.n) + 1) % LAKES.length)],
        [x, z] = waterOut(L.x + 1, L.z);
      pl.position.x = x;
      pl.position.z = z;
      yaw = Math.PI / 2;
      say("Debug: lake " + (LKR.n + 1) + " of " + LAKES.length + ", " + (Math.hypot(L.x, L.z) / 1000).toFixed(1) + " km from the start");
    },
    tl,
  );
  // the Debug button is there only on claude.ai (the user, 19.12.2026): the address of the page, of the pages around it or of the one before
  const at = [];
  try {
    at.push(location.hostname, document.referrer, ...(location.ancestorOrigins || []));
  } catch (e) {}
  if (!at.some((u) => /claude/i.test(u || ""))) document.body.classList.add("nodbg");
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
  if (e.pointerType != "touch")
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (_) {}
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
let HELD = 0,
  HOLDF = false; // this press began with a shot: the rifle goes on firing while it is held
$("hit").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  HELD = 1;
  hit();
});
addEventListener("pointerup", () => (HELD = 0));
addEventListener("pointercancel", () => (HELD = 0));
const st = $("stick"),
  kn = $("knob");
// The finger's events only note where it is (stickAt); the stick itself is worked out once a frame (stickUpd), and the
// knob moves only when it changes by a pixel. A finger needs no pointer capture: the browser keeps it on the stick.
const SPT0 = { r: null, x: 0, y: 0, on: 0, new: 0, kx: 0, ky: 0 };
function stickAt(x, y, down) {
  const S = SPT0;
  if (down) {
    S.r = st.getBoundingClientRect(); // measured when the finger goes down only
    S.on = 1;
  }
  if (!S.on) return;
  S.x = x;
  S.y = y;
  S.new = 1;
}
function stickUpd() {
  const S = SPT0;
  if (!S.new || !S.on) return;
  S.new = 0;
  const r = S.r,
    dx = S.x - (r.left + r.width / 2),
    dy = S.y - (r.top + r.height / 2),
    d = Math.min(1, Math.hypot(dx, dy) / (r.width * 0.42)),
    a = Math.atan2(dy, dx);
  jx = Math.cos(a) * d;
  jz = Math.sin(a) * d;
  if (!(JT.on && JT.knob)) knobAt(Math.round(jx * r.width * 0.27), Math.round(jz * r.width * 0.27));
}
function knobAt(x, y) {
  const S = SPT0;
  if (S.kx === x && S.ky === y) return;
  S.kx = x;
  S.ky = y;
  if (STKG.dom) kn.style.transform = `translate(${x}px,${y}px)`; // (drawn by stickDraw, 25q)
}
function rel() {
  SPT0.on = SPT0.new = 0;
  jx = jz = 0;
  knobAt(0, 0);
}
// jerk test: the stick by touch events instead of pointer events
const stTev = (e) => JT.tev && e.pointerType == "touch";
st.addEventListener("pointerdown", (e) => {
  if (stTev(e)) return;
  if (e.pointerType != "touch")
    try {
      st.setPointerCapture(e.pointerId);
    } catch (_) {}
  stickAt(e.clientX, e.clientY, 1);
});
st.addEventListener("pointermove", (e) => {
  JT.ev++;
  if (!stTev(e) && (e.buttons || e.pointerType == "touch")) stickAt(e.clientX, e.clientY);
});
for (const n of ["pointerup", "pointercancel"]) st.addEventListener(n, (e) => stTev(e) || rel());
const TEVS = {
  touchstart: (e) => stickAt(e.targetTouches[0].clientX, e.targetTouches[0].clientY, 1),
  touchmove: (e) => {
    stickAt(e.targetTouches[0].clientX, e.targetTouches[0].clientY);
    JT.ev++;
  },
  touchend: rel,
  touchcancel: rel,
};
function stickTouch(on) {
  for (const n in TEVS) on ? st.addEventListener(n, TEVS[n], { passive: true }) : st.removeEventListener(n, TEVS[n]);
}

function sprayEmpty() {
  return !!FLYING && FLY.tank <= 0 && !((inv.tank || 0) > 0);
}
const SELFT = [
  ["Is anyone here?", "...Great. The walls are not talking back."],
  ["Hello? Anybody?", "Nope. Just me, myself and my terrible ideas."],
  ["Talking to myself again.", "On the bright side, I always agree with me."],
  ["Hey, you. Yes, you.", "Oh wait. That is me. Awkward."],
  ["Let us review the plan.", "Step one: survive. Step two: ...I will think of step two."],
  ["Is the apocalypse always this quiet?", "Somebody should really turn the music on."],
  ["I wonder what the aliens eat besides people.", "Please let it be broccoli."],
  ["If I find a fridge in here, I am moving in.", "No fridge. Typical."],
  ["Note to self: stop talking to yourself.", "Good advice. I will think about it. Probably."],
  ["I would ask for directions, but nobody is home.", "Or alive. Mostly."],
  ["Some say I talk to myself too much.", "I disagree. And so do I."],
  ["Knock knock.", "Who is there? Nobody. Still funny, somehow."],
  ["They do not pay me enough for this.", "They do not pay me at all. Even worse."],
  ["Did I leave the stove on?", "Pretty sure the whole world is on fire anyway."],
  ["What would a hero say right now?", "Probably something cooler. I will stick with: Hmm."],
];
// the recipe for what the weapon in hand (or the plane's sprayer) has run out of
function emptyRec() {
  const ok = (id) => id;
  if (FLYING) return sprayEmpty() ? ok("canister") : null;
  const c = GUN.cur;
  if (c == "magnet" && !(MAGT > 0) && !(inv.magc > 0)) return ok("magcharge");
  if (c == "harv" && gear.rh && !(HVT > 0) && !(inv.batt > 0)) return ok("batt");
  if (c == "saw" && gear.saw && !(SAWT > 0) && !(inv.fuel > 0)) return ok("fuel");
  if (c == "mine" && !MINES.length && !(gear.bomb > 0)) return ok("bomb");
  if (c == "rocket" && gear.launcher && !(inv.rkt > 0)) return ok("rocket");
  if (c == "pistol" && GUN.pistol && !(GUN.ammo > 0)) return ok("ammo");
  if (c == "shotgun" && GUN.shotgun && !(GUN.shells > 0)) return ok("shells");
  if (c == "rifle" && GUN.rifle && !(GUN.rammo > 0)) return ok("rammo");
  return null;
}
// x0 on a button (a weapon, a tool, the sprayer, Heal, Run): a press always opens the Craft tab (the user, 19.12.2026). What has run out
// is crafted there with one press: then the tab closes and the thing starts at once
var OUTW = null;
function outMenu(id) {
  cd = 0.3;
  if (MENUON || DYING) return;
  MN.sel.c = id; // chosen already: one press on Craft is left (mnMake, 26a)
  cwOpen("c");
  OUTW = id; // cwClose() forgets it
}
// whoever the hero can talk to now: [kind, person], or null. Beside a person the button is always Talk, whatever is in hand or
// parked near; only a thing to take that lies right at the hero's feet, nearer than the person, comes first
function talkTo() {
  const px = pl.position.x,
    pz = pl.position.z,
    hn = nearHN(),
    np = nearNpc(),
    sv = hn || np ? null : nearSurv(),
    w = hn ? ["h", hn] : np ? ["n", np] : sv ? ["s", sv] : null;
  if (!w) return null;
  const q = w[1],
    o = q.x !== undefined ? q : q.m ? q.m.position : null,
    d = o ? Math.hypot(o.x - px, o.z - pz) : 2,
    mn = medNear(),
    dp = dispNear(),
    th = (mn && mn[0]) || dp || (rktNear() ? RKTB : null),
    e = th ? Math.hypot(th.x - px, th.z - pz) : 99;
  return e < 1.9 && e < d ? null : w;
}
function hit() {
  if (WAKE.on) return;
  // (the tap that closed a dialogue used to fire the rifle at the person in front: he died and Talk became Hit)
  HOLDF = false;
  if (dlgOpen) {
    dlgNext();
    return;
  }
  if (window.HITCR) {
    outMenu(window.HITCR);
    return;
  }
  if (FLYING) {
    if (sprayEmpty()) {
      cd = 0.25;
      cwOpen("c");
      return;
    }
    sprayOn(!FLY.sp);
    cd = 0.25;
    return;
  }
  if (DRIVE) return;
  {
    const w = talkTo();
    if (w) {
      if (cd > 0) return;
      cd = 0.4;
      w[0] == "h" ? talkHN(w[1]) : w[0] == "n" ? talk(w[1]) : talkSurv(w[1]);
      return;
    }
  }
  if (nearVanV) {
    enterVan();
    return;
  }
  if (cd > 0) {
    HOLDF = true; // pressed between two shots
    return;
  }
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
  if (rktNear()) {
    rktTake();
    return;
  }
  if (sawNear()) {
    sawTake();
    return;
  }
  if (cloakNear()) {
    cloakTake();
    return;
  }
  if (rhNear()) {
    rhTake();
    return;
  }
  if (nearPlane()) {
    cd = 1;
    startFlight();
    return;
  }
  if (pIn(pl.position.x, pl.position.z)) {
    cd = 1.2;
    const L = SELFT[(R() * SELFT.length) | 0];
    talkLines("Me", L);
    return;
  }
  if (podHit() || nestHit()) return;
  if (GUN.cur == "saw" && !DRIVE) {
    sawHit();
    return;
  }
  if (GUN.cur == "harv") {
    harvHit();
    return;
  }
  if (GUN.cur == "magnet") {
    useMagnet();
    return;
  }
  if (GUN.cur == "mine") {
    useMine();
    return;
  }
  if (GUN.cur != "melee") {
    HOLDF = true;
    shoot();
    return;
  }
  cd = 0.45;
  if (TOOLX.axe.visible) {
    // the axe deals its damage when the chop lands, not at the click
    if (swing > 0.04) return;
    swing = 1;
    AXP = true;
    return;
  }
  swing = 1;
  fistHit(); // (nothing in the hands: a punch, 25za)
  meleeDmg();
}
const FOEMIN = 2.1; // m, for an alien of the usual size (brutes in proportion)
function meleeDmg() {
  const snd = tool.visible ? "chop" : "punch"; // only when something is hit: a miss has the whistle alone (25zd)
  if (typeof blkHit == "function" && blkHit()) return sfx(snd);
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
  sfx(snd);

  if (best.n) {
    const n = best.n;
    n.hp--;
    if (n.type != "wood") n.m.scale.setScalar((n.bs || 1) * (0.65 + (0.35 * n.hp) / n.max));
    nodeHitFx(n); // wobble and chips
    if (n.hp <= 0) {
      inv[n.type] += n.gain;
      if (n.type == "wood") treeFell(n, n.x - pl.position.x, n.z - pl.position.z); // (25zc)
      else {
        n.m.visible = false;
        stoneBits(n, 6, 3.4);
        sfx("crack");
      }
      nodeTaken(n);
      say("+" + n.gain + " " + n.type);
    }
    ui();
  } else {
    const f = best.f;
    const dm = 1 + (gear.plasma ? 4 : gear.spear ? 3 : gear.sword ? 2 : gear.pipe ? 1 : 0);
    f.hp -= dm;
    hitFx(f, f.hp <= 0);
    foePush(f, -Math.sin(yaw), -Math.cos(yaw), dm);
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
const JTPX = new Uint8Array(4);
// ---- the inner loops of the frame, as functions of their own ----
// loop() is so long that the browser never optimises it: there every fractional number worked out in a loop became a piece
// of garbage in memory (220 KB a frame), and the clean-ups made the frames uneven. Keep such loops out of it
// the hero is kept out of everything solid
function heroPush() {
  const P = pl.position;
  let px = P.x,
    pz = P.z;
  const F = NEARF,
    n = NEARO.length;
  for (let i = 0; i < n; i++) {
    const ex = F[i * 3],
      ez = F[i * 3 + 1],
      mm = F[i * 3 + 2] + 0.5,
      ox = px - ex,
      oz = pz - ez,
      d2 = ox * ox + oz * oz;
    if (d2 >= mm * mm || d2 <= 0) continue;
    const o = NEARO[i];
    if ((o.v && (!o.v.visible || o.v.position.y < -5)) || (o.n && o.n.t > 0) || (DRIVE && VAN && o === VAN.ob) || obP(o)) continue;
    const od = Math.sqrt(d2);
    P.x = px = ex + (ox / od) * mm;
    P.z = pz = ez + (oz / od) * mm;
  }
}
// the first big obstacle in the way (ux, uz) of enemy f within 9 m, or null; FAH.l: how far it lies to the side
const FAH = { l: 0 };
function foeAhead(f, p, ux, uz) {
  let bo = null,
    bt = 9;
  FAH.l = 0;
  const F = NEARF,
    n = NEARO.length,
    px = p.x,
    pz = p.z;
  for (let i = 0; i < n; i++) {
    const qx = F[i * 3] - px,
      qz = F[i * 3 + 1] - pz,
      or = F[i * 3 + 2];
    if (qx > 14 || qx < -14 || qz > 14 || qz < -14 || or < 1.4) continue;
    const o = NEARO[i];
    if ( o.n || (o.v && (!o.v.visible || o.v.position.y < -5)) || obHall(o)) continue;
    if (f.boss && o.c && (o.c == "poi:ship" || o.c.indexOf("poi:nest") == 0)) continue; // the boss walks through its own nest
    const t = qx * ux + qz * uz;
    if (t < -or || t > 9) continue;
    const lat = qx * uz - qz * ux;
    if (Math.abs(lat) < or + 1.2 && t < bt) {
      bt = t;
      bo = o;
      FAH.l = lat;
    }
  }
  return bo;
}
// enemy f is kept out of everything solid
function foeWalls(f, p) {
  let px = p.x,
    pz = p.z;
  const F = NEARF,
    n = NEARO.length;
  for (let i = 0; i < n; i++) {
    const ex = F[i * 3],
      ez = F[i * 3 + 1],
      mm = F[i * 3 + 2] + 0.5,
      qx = px - ex,
      qz = pz - ez,
      d2 = qx * qx + qz * qz;
    if (d2 >= mm * mm || d2 <= 1e-6) continue;
    const o = NEARO[i];
    if ((o.v && (!o.v.visible || o.v.position.y < -5)) || (o.n && o.n.t > 0) || obHall(o)) continue;
    if (f.boss && o.c && (o.c == "poi:ship" || o.c.indexOf("poi:nest") == 0)) continue;
    const od = Math.sqrt(d2);
    p.x = px = ex + (qx / od) * mm;
    p.z = pz = ez + (qz / od) * mm;
  }
}
// inside a building model (slipped between its collision circles or spawned there): out to the nearest side
function foeInB(f, p) {
  for (let i = 0; i < FPR.length; i++) {
    const r = FPR[i];
    if (!r.g.parent) continue;
    const cx = r.g.position.x + r.lx,
      cz = r.g.position.z + r.lz,
      qx = p.x - cx,
      qz = p.z - cz;
    if (Math.abs(qx) > r.hx - 0.6 || Math.abs(qz) > r.hz - 0.6) continue;
    if (r.hx - Math.abs(qx) < r.hz - Math.abs(qz)) p.x = cx + Math.sign(qx || 1) * (r.hx + 1);
    else p.z = cz + Math.sign(qz || 1) * (r.hz + 1);
    f.wpT = 0;
    break;
  }
}
// trees, stones and crystals that were taken grow back
function nodesUpd(dt) {
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (!(n.t > 0)) continue;
    n.t -= dt;
    if (n.t <= 0) {
      n.hp = n.max;
      n.m.scale.setScalar(n.bs || 1);
      if (n.q0) n.m.quaternion.copy(n.q0); // (it leaned over from the blows, 25zc)
      n.ln = 0;
      n.m.visible = !FLYING && !(DRIVE && n.type != "wood");
    }
  }
}
function loop(ts) {
  requestAnimationFrame(loop);
  if (MENUON) {
    clock.getDelta();
    audHush(); // engines and wind stop while a menu is open
    return;
  }
  WS.late = ts ? Math.max(0, performance.now() - ts) : 0; // how long after the screen's tick this frame could start
  wsFrame();
  safe(stickUpd);
  const dtRaw = clock.getDelta(),
    hk = hitStop(dtRaw), // the world almost stops for a moment when a big one dies (25a)
    dt = Math.min(0.05, dtRaw) * hk,
    dtM = Math.min(0.1, dtRaw) * hk; // walking uses real time: at low fps (outdoors) the hero was slower than indoors
  T += dt;
  MOVC = !!(DRIVE && VAN && Math.abs(VAN.v) > 0.5);
  // each part of a frame on its own (safe): an error in one leaves the others and the picture going
  safe(fxUpd, dt);
  safe(turbUpd);
  const l = safe(heroMove, dt, dtM) || 0; // how far the stick is pushed
  safe(heroFree, dt, l);
  safe(heroLife, dt, l);
  safe(animUpd, dt);
  safe(stream);
  safe(cmpUpd);
  safe(storyUpd, dt);
  safe(combatUpd, dt);
  safe(nodesUpd, dt);
  for (let i = KZ.length - 1; i >= 0; i--) if ((KZ[i].t -= dt) <= 0) KZ.splice(i, 1);
  if (!FLYING) for (const f of foes) safe(foeStep, f, dt);
  safe(crowdUpd);
  safe(thrUpd);
  safe(hudUpd, dt);
  safe(camUpd, dt, dtRaw);
  if (FLYING) safe(flyHide);
  safe(wsNums, dt, dtRaw);
  const _r = performance.now();
  if (safe(drawAll, dt, l) === undefined) drawReset();
  WS.r = performance.now() - _r;
  pageProbe();
  if (WS.on && WS.box && WS.box.style.display !== "none") wsShow(); // (the report is hidden: built only on copy)
}
// runs one part of a frame; an error in it is written down (once for each place) and the frame goes on. (Before, an error in any
// of them came before the picture was drawn: the screen stood still while the game went on; user, 31.12.2026)
const SAFEN = {};
function safe(f, a, b, c) {
  try {
    return f(a, b, c);
  } catch (e) {
    errNote(e);
  }
}
function errNote(e) {
  const k = ((e && e.stack) || e + "").split("\n").slice(0, 2).join(" ").trim().slice(0, 160);
  if ((SAFEN[k] = (SAFEN[k] || 0) + 1) == 1) {
    (window.ERRL = window.ERRL || []).push(k);
    if (window.ERRL.length > 20) window.ERRL.shift();
    console.error(e);
  }
}
// the same for each single thing three.js draws: one that cannot be drawn is left out. Before, everything after it was missing too, first
// of all the ground, which comes last (white land without a weapon and a stick: the user's picture, 1.1.2027)
{
  const draw = ren.renderBufferDirect;
  ren.renderBufferDirect = (c, s, g, m, o, r) => {
    try {
      draw(c, s, g, m, o, r);
    } catch (e) {
      errNote(e);
    }
  };
}
// the wind turbines turn
function turbUpd() {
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
      if (dx * dx + dz * dz > (FLYING ? 5290000 : 70000)) continue;
    }
    const u = w.userData;
    if (u.ph === undefined) {
      w.getWorldPosition(_wv);
      const r = rng((Math.round(_wv.x) * 7 + Math.round(_wv.z) * 29) | 0);
      u.sp = 0.45 + r() * 0.3;
      u.ph = r() * 6.283;
    }
    u.rot.rotation[u.ax] = (u.ph + T * u.sp) % 6.2832;
  }
}
// the stick and the keys move the hero; returns how far the stick is pushed
function heroMove(dt, dtM) {
  let ix = jx + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0),
    iz = jz + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (DRIVE || FLYING || WAKE.on) {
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
    const SPD = EN > 0 ? HRUN : HWALK;
    pl.position.x += (c * ix + s * iz) * SPD * dtM;
    pl.position.z += (-s * ix + c * iz) * SPD * dtM;
  }
  nearObs(); // obstacles within 150 m: the hero and the enemies below test only these
  heroPush();
  return l;
}
// out of the walls of a building
function heroFree(dt, l) {
  // standing inside a building model: out through the door (pad) if it has one, else to the nearest outside edge
  if (!DRIVE && !FLYING && !INSIDE && typeof FPR != "undefined" && !(HOUSE && HOUSE.cur) && !inInt(pl.position.x, pl.position.z)) {
    const px = pl.position.x,
      pz = pl.position.z;
    for (let i = FPR.length - 1; i >= 0; i--) {
      const r = FPR[i];
      if (!r.g.parent) {
        if (!inScene(r.g)) FPR.splice(i, 1);
        continue;
      }
      if (r.nh) continue; // a footprint only for the drone and the aliens (its entrance is open)
      const cx = r.g.position.x + r.lx,
        cz = r.g.position.z + r.lz,
        qx = px - cx,
        qz = pz - cz;
      if (Math.abs(qx) > r.hx - 0.6 || Math.abs(qz) > r.hz - 0.6) continue;
      const pd = TP[r.id] && TP[r.id].out;
      if (pd && inScene(pd)) {
        pd.getWorldPosition(_wv);
        pl.position.x = _wv.x;
        pl.position.z = _wv.z;
      } else {
        // nearest side
        const ex = r.hx - Math.abs(qx),
          ez = r.hz - Math.abs(qz);
        if (ex < ez) pl.position.x = cx + Math.sign(qx || 1) * (r.hx + 1.2);
        else pl.position.z = cz + Math.sign(qz || 1) * (r.hz + 1.2);
      }
      say("You were inside the building walls, so you stepped back out");
      break;
    }
  }
  // stuck inside a building model (between its collision circles): the hero keeps pushing the stick but hardly moves.
  // Remember the last spot that was clear of buildings; after 2 s of being stuck, step back out there
  if (!DRIVE && !FLYING && !INSIDE && !inInt(pl.position.x, pl.position.z) && !(typeof HOUSE != "undefined" && HOUSE && HOUSE.cur)) {
    const U = (window.STK = window.STK || { t: 0, x: pl.position.x, z: pl.position.z, fx: pl.position.x, fz: pl.position.z, ft: 0, k: 0 });
    U.t += dt;
    U.ft += dt;
    if (U.ft > 0.5) {
      U.ft = 0;
      let clear = true;
      for (const o of obstacles)
        if (o.r >= 2 && Math.abs(o.x - pl.position.x) < o.r + 3 && Math.abs(o.z - pl.position.z) < o.r + 3 && Math.hypot(o.x - pl.position.x, o.z - pl.position.z) < o.r + 2.5) {
          clear = false;
          break;
        }
      if (clear) {
        U.fx = pl.position.x;
        U.fz = pl.position.z;
      }
    }
    if (U.t > 2) {
      const mv = Math.hypot(pl.position.x - U.x, pl.position.z - U.z);
      if (U.k > 1.6 && mv < 1.2 && Math.hypot(U.fx - pl.position.x, U.fz - pl.position.z) > 1.5) {
        pl.position.x = U.fx;
        pl.position.z = U.fz;
        say("You were stuck inside a building, so you stepped back outside");
      }
      U.t = 0;
      U.k = 0;
      U.x = pl.position.x;
      U.z = pl.position.z;
    }
    if (l > 0.3) U.k += dt; // time spent pushing the stick in these 2 s
  }
}
function heroLife(dt, l) {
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
  swing = Math.max(0, swing - dt * (TOOLX.axe.visible ? 1.52 : 3));
  if (AXP && swing <= 0.6) {
    AXP = false;
    meleeDmg();
  }
  inv_t -= dt;
  if (bleed) {
    hp -= dt * (PV ? 0.6 : 1);
    if (hp <= 0) die();
  } else hp = Math.min(MAXHP, hp + dt * 0.5);
}
function animUpd(dt) {
  if (!FLYING) foeLod();
  if (!FLYING) {
    // people: animated within 70 m; from 25 m on every 3rd frame with the accumulated time
    KMF++;
    for (const mx of kmix) {
      // in the car people hold still: the animation stops in its current pose (a sitter stays seated; every
      // person gets a valid pose when made, see hum) until the hero gets out
      if (DRIVE && !mx.go) continue; // (go: he runs from something, 25zf)
      if (!animNear(mx)) continue;
      const q = mx.getRoot();
      q.getWorldPosition(_av);
      const ex = _av.x - pl.position.x,
        ez = _av.z - pl.position.z;
      if (ex * ex + ez * ez > 625) {
        mx.acc = (mx.acc || 0) + dt;
        if ((KMF + (mx.sl || (mx.sl = 1 + Math.floor(Math.random() * 3)))) % 3) continue;
        mx.update(mx.acc);
        mx.acc = 0;
      } else mx.update(dt);
    }
  }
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
      if (mx.hid) continue; // enemy hidden (far away or outside the view): no skeleton animation
      if (animNear(mx, 9500)) {
        // 45 m and further: animate every 3rd frame with the accumulated time
        if (mx.far) {
          mx.acc = (mx.acc || 0) + dt;
          if (++mx.fr % 3) continue;
          mx.update(mx.acc);
          mx.acc = 0;
        } else mx.update(dt);
      }
    }
}
// one alien, one frame
function foeStep(f, dt) {
  if (f.dead > 0) {
    // a kill (not a hidden or waiting enemy): that place stays empty for 3 minutes
    if (!f.kzr && !f.boss && !f.gn && !f.ship && !f.ns) kzAdd(f.m.position.x, f.m.position.z);
    f.kzr = 1;
    f.dead -= dt;
    if (f.dead <= 0) {
      const [x, z] = far(f);
      if (FARBAD) {
        f.dead = 2; // try again in 2 s
        return;
      }
      f.kzr = 0;
      f.m.position.set(x, 0, z);
      retype(f);
      f.hp = f.maxhp || 3;
      f.dead = 0;
      f.kx = f.kz = f.sx = f.sz = 0;
      f.m.visible = !FLYING;
      if (f.type == "phantom") phA(f, 1); // (killed while it faded: it came back as a ghost)
      if (f.bsc) f.m.scale.setScalar(f.bsc);
      f.fz = 0;
      f.wd = 0;
      f.bs = 0;
    }
    return;
  }
  const p = f.m.position,
    fx0 = p.x,
    fz0 = p.z,
    dx = pl.position.x - p.x,
    dz = pl.position.z - p.z,
    d = Math.hypot(dx, dz);
  foeHurt(f, dt);
  if (f.boss) bossTick(f, dt);
  if (!f.gn && !f.ship && !f.boss && !f.ns && SWZ && inCleared(p.x, p.z)) {
    f.kzr = 1;
    f.dead = 30;
    f.m.visible = false;
    return;
  }
  if (d > 95 && !f.boss) {
    if (f.gn || f.ship || f.ns) {
      if (d > 110) return;
    } else {
      const q = far(f);
      if (FARBAD) {
        // nowhere to stand outside the kill zones: wait hidden
        f.kzr = 1;
        f.dead = 2;
        f.m.visible = false;
        return;
      }
      p.x = q[0];
      p.z = q[1];
      return;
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
    heroOut()
  )
    f.m.visible = true;
  if (f.type == "crawler") {
    f.pc = (f.pc || 0) - dt;
    if (f.pc <= 0 && !(f.hr > 0) && d > 3 && d < 7.5 && !INF && !DRIVE && !cloakOn()) {
      f.pc = 3.2 + R();
      const lp = f.boss ? 34 : 22; // ~5.5 m; an ordinary one flies it in 0.7 s instead of jerking forward
      f.vx = (dx / d) * lp;
      f.vz = (dz / d) * lp;
      if (!f.boss && bossPlay(f, "jump", 1, 1)) f.jp = 0.7;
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
        if (!inWater(nx, nz) && heroOut()) {
          p.x = nx;
          p.z = nz;
        }
        f.m.visible = !FLYING;
        phA(f, 1);
        sparks(p.x, 1, p.z, 0xa0f0ff, 12);
      }
      return;
    }
    if (
      f.bk <= 0 &&
      d > 6 &&
      d < 18 &&
      !INF &&
      !DRIVE &&
      !cloakOn() &&
      heroOut()
    ) {
      f.bk = 5 + R() * 3;
      f.bs = 0.6;
      sparks(p.x, 1, p.z, 0xa0f0ff, 12);
      phA(f, 0.35);
      return;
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
        boom(p.x, p.z, f.boss ? BCOL.m : undefined, f.boss ? 5 : 2);
        slam(f, f.boss ? 100 : 50); // the visible blast wave
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * 6.283;
          sparks(p.x + Math.cos(a) * (f.boss ? 15 : 10), 1, p.z + Math.sin(a) * (f.boss ? 15 : 10), f.boss ? (i % 2 ? BCOL.m : BCOL.l) : i % 2 ? 0xff9a1a : 0xffe04a, 2);
        }
        // blast wave: 50 m and 10 damage (boss: 100 m and 40 damage)
        if (d < (f.boss ? 100 : 50) && heroOut()) {
          DIEBY = "burster";
          DIET = T;
          hurt(f.boss ? 40 : 10);
        }
        if (f.boss) {
          f.m.scale.setScalar(f.bsc);
          f.fz = 0;
          f.wd = 0;
          f.hp = Math.max(1, f.hp - 40); // the boss's own explosion costs it 40 HP but never kills it
        } else {
          f.dead = 10;
          swCount(f);
          warKill(f);
          f.m.visible = false;
          return;
        }
      }
    } else if (d < (f.boss ? 50 : 20) && !INF && !DRIVE && (f.boss || T - BURSTT > 1.6)) {
      // the fuse starts 20 m from the hero (boss 50 m); bursters take turns like the brutes: after one lights its
      // fuse the others wait 1.6 s, so the blasts come one after another (the boss keeps its own rhythm)
      f.fz = 1.4;
      f.wd = 1.4;
      if (!f.boss) BURSTT = T;
    }
  } else if (f.type == "brute") {
    f.sl = (f.sl || 0) - dt;
    if (f.wd > 0) {
      f.wd -= dt;
      if (f.wd <= 0) {
        f.sl = 4.5;
        slam(f);
      }
    } else if (f.sl <= 0 && d < (f.boss ? 50 : 25) && !INF && !DRIVE && (f.boss || T - BRUTET > 1.6)) {
      f.wd = 0.9; // slam starts from 25 m (boss 50 m)
      // brutes near the hero take turns: after one starts, the others within 50 m wait 1.6 s (its wind-up and
      // most of its wave); the boss keeps its own rhythm
      if (!f.boss) BRUTET = T;
    }
    f.m.scale.y = (f.bsc || 2.4) * (f.wd > 0 ? 0.75 + 0.25 * Math.abs(Math.sin(T * 30)) : 1);
  }
  let wx = 0,
    wz = 0,
    CH = 0;
  // they notice the hero from 50 m (all kinds), bosses from 100 m
  // no chase when the hero is in another world (inside a building hall / outside) or when it got stuck on something
  const sameW = f.boss || heroOut();
  if (f.stk > 0) f.stk -= dt;
  if (f.boss && !INF && bhGoal(f, d)) {
    // a person near it, or the way to the next place with houses (25zf)
    const gx = f.bx - p.x,
      gz = f.bz - p.z,
      gl = Math.hypot(gx, gz) || 1;
    CH = 1;
    if (!(f.wd > 0)) {
      wx = (gx / gl) * f.spd;
      wz = (gz / gl) * f.spd;
    }
  } else if (sameW && !(f.stk > 0) && d < (cloakOn() ? 0 : f.boss ? 100 : f.ch1 ? 65 : 50)) {
    // (noticed from 50 m, given up at 65 m: at one and the same distance it started and stopped all the time)
    CH = f.ch1 = 1;
    if (f.boss && T - (f.rt || -99) > 25) {
      f.rt = T; // a boss roars when it goes for you (at most every 25 s)
      sfx("roar");
    }
    if (!f.seen && !f.boss) {
      // message when an alien notices the hero (at most one every 4 s)
      f.seen = 1;
      if (T - (window.SEENT || -9) > 4) {
        window.SEENT = T;
        sfx("growl");
        const nm = { crawler: "A crawler", phantom: "A phantom", brute: "A brute", spitter: "A spitter", burster: "A burster" }[f.type] || "An alien";
        say(nm + " has spotted you and is coming! (" + Math.round(d) + " m)");
      }
    }
    const sp = f.wd > 0 ? 0 : f.hold && !f.boss ? (d < f.hold - 1 ? -1.2 : d < f.hold + 1 ? 0 : f.spd) : f.spd || 3.2;
    wx = (dx / d) * sp;
    wz = (dz / d) * sp;
  } else {
    f.ch1 = 0;
    if (d > 45) f.seen = 0; // lost the hero: it may "spot" him again later
    f.wt -= dt;
    if (f.wt <= 0) {
      f.wt = 2 + R() * 2;
      const a = R() * 6.3;
      f.wx = Math.cos(a) * 1.2;
      f.wz = Math.sin(a) * 1.2;
    }
    wx = f.wx || 0;
    wz = f.wz || 0;
    if (f.hT === T) {
      // a person nearby (24-lisne-village.js): not faster than it chases the hero (a brute ran at 3 m/s)
      const hs = Math.min(3, f.spd || 3);
      wx = f.hx * hs;
      wz = f.hz * hs;
    }
  }
  wx *= FOEK;
  wz *= FOEK;
  if (Q.s >= 7) {
    // after the vaccine is sprayed the aliens are 50% faster
    wx *= 1.5;
    wz *= 1.5;
  }
  if (CH && !f.boss && !f.hold && d < (f.reach || 1.4) - 0.05) wx = wz = 0; // got there: it stands and bites
  if (f.hr > 0) wx = wz = 0; // stands for a moment after the first hit
  if (CH && (wx || wz) && !f.boss && typeof FPR != "undefined" && d > 2) {
    // a building between the alien and the hero: run to the corner of the building that leads round it
    f.wpT = (f.wpT || 0) - dt;
    if (f.wpT <= 0) {
      f.wpT = 0.5;
      f.wp = fprWay(p.x, p.z, pl.position.x, pl.position.z);
    }
    if (f.wp) {
      const qx = f.wp[0] - p.x,
        qz = f.wp[1] - p.z,
        L = Math.hypot(qx, qz);
      if (L < 1.2) f.wpT = 0;
      else {
        const sp = Math.hypot(wx, wz);
        wx = (qx / L) * sp;
        wz = (qz / L) * sp;
      }
    }
  }
  if (CH && (wx || wz)) {
    const L = Math.hypot(wx, wz),
      ux = wx / L,
      uz = wz / L;
    const bo = foeAhead(f, p, ux, uz),
      bl = FAH.l;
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
  if (!f.boss) {
    // it speeds up, slows down and turns over ~0.2 s instead of at once (stops for a wind-up or a hit: quicker)
    const k = 1 - Math.exp(-dt * (wx || wz ? 5 : 12));
    f.sx = (f.sx || 0) + (wx - (f.sx || 0)) * k;
    f.sz = (f.sz || 0) + (wz - (f.sz || 0)) * k;
    wx = f.sx;
    wz = f.sz;
    // the gait follows the way it really makes: held up by the hero or a wall it stands (it ran on the spot)
    foeAnim(f, Math.min(Math.hypot(wx, wz), Math.hypot(f.mvx || 0, f.mvz || 0) * 1.15), dt);
  }
  {
    const ox = p.x,
      oz = p.z;
    if (f.kx || f.kz) {
      // pushed back by a hit (foePush): what is left of the way, fast at first. It does not walk meanwhile (a boss does)
      const q = Math.hypot(f.kx, f.kz) < 0.05 ? 1 : 1 - Math.exp(-dt * 12),
        mx = f.kx * q,
        mz = f.kz * q;
      p.x += mx;
      p.z += mz;
      f.kx -= mx;
      f.kz -= mz;
      if (!f.boss) wx = wz = f.sx = f.sz = 0;
    }
    p.x += (wx + f.vx) * dt;
    p.z += (wz + f.vz) * dt;
    if (!dryStep(f, p, ox, oz) && !(f.gh > T)) foeWalls(f, p); // (17e)
  }
  if (!f.boss && typeof FPR != "undefined") foeInB(f, p);
  const lv = Math.pow(f.boss ? 0.9 : 0.935, dt * 60); // the leap dies away (the same at any frame rate)
  f.vx *= lv;
  f.vz *= lv;
  p.y = H(p.x, p.z) + (f.ch ? 0 : 0.8 + Math.abs(Math.sin(T * 6 + f.x)) * 0.3);
  if (CH && d > 3 && !f.boss && !(f.wd > 0) && !f.hold) {
    // chasing but hardly moving for 1.5 s (blocked by a wall or a house): wander off for 3 s, then try again
    const mv2 = Math.hypot(p.x - fx0, p.z - fz0);
    f.stc = mv2 < (f.spd || 3) * dt * 0.25 ? (f.stc || 0) + dt : 0;
    if (f.stc > 1.5) {
      f.stc = 0;
      f.stk = 3;
      f.wt = 3;
      const a = Math.atan2(-dx, -dz) + (R() - 0.5) * 2.4;
      f.wx = Math.sin(a) * 1.6;
      f.wz = Math.cos(a) * 1.6;
    }
  }
  {
    // face where it is going; close to the hero (attacking) or standing still: face the hero. Turning is smooth
    // the movement direction is smoothed over ~0.4 s so steering jitter does not flip the body, and the turn speed is capped
    const ik = Math.min(1, dt * 2.5),
      idt = dt > 0 ? 1 / dt : 0;
    f.mvx = (f.mvx || 0) + ((p.x - fx0) * idt - (f.mvx || 0)) * ik;
    f.mvz = (f.mvz || 0) + ((p.z - fz0) * idt - (f.mvz || 0)) * ik;
    // it faces the way it wants to go, not the way a shot pushes it: hit, it used to turn its back on the hero, always
    // round the same side. One that keeps its distance looks at the hero while it backs off
    f.fcx = (f.fcx || 0) + (wx - (f.fcx || 0)) * ik;
    f.fcz = (f.fcz || 0) + (wz - (f.fcz || 0)) * ik;
    const mv = f.fcx * f.fcx + f.fcz * f.fcz > 0.25 && d > 4 && !(f.hr > 0) && !(CH && f.hold && d < f.hold + 2),
      ty = mv ? Math.atan2(f.fcx, f.fcz) : Math.atan2(dx, dz);
    if (f.tw) {
      // a hit jerks it round to the left or to the right (foePush), then it turns back
      f.m.rotation.y += f.tw * dt;
      f.tw *= Math.exp(-dt * 9);
      if (Math.abs(f.tw) < 0.05) f.tw = 0;
    }
    let da = ty - f.m.rotation.y;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    const st = Math.min(Math.abs(da) * Math.min(1, dt * 4), (f.boss ? 2 : 3.5) * dt);
    f.m.rotation.y += Math.sign(da) * st;
  }
  // not closer than FOEMIN to the hero: closer, a helmet filled the whole screen (or the camera was inside it)
  const fmin = FOEMIN * Math.max(1, f.m.scale.x / 1.5 || 1);
  if (!f.boss && !DRIVE && d < fmin && d > 0.01) {
    const k = (fmin - d) / d;
    p.x -= dx * k;
    p.z -= dz * k;
  }
  if (
    !INF &&
    !DRIVE &&
    d < (f.reach || 1.4) &&
    inv_t <= 0 &&
    heroOut()
  ) {
    DIEBY = f.type;
    DIET = T;
    inv_t = 1;
    if (!f.boss && !(f.hr > 0) && bossPlay(f, "attack-melee-right", 1, 1)) f.jp = 0.45;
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
function hudUpd(dt) {
  if (msgT > 0) {
    msgT -= dt;
    if (msgT <= 0) $("msg").style.opacity = 0;
  }
  hpBar();
  setCl($("bar"), "low", hp > 0 && hp / MAXHP < 0.25);
  lowEdge(hp > 0 && hp < MAXHP * 0.3 && !DYING && !MENUON); // (25s)
}
function camUpd(dt, dtRaw) {
  if (FLYING) flyCam();
  else flyFxOff();
  if (FLYING);
  else if (DRIVE) {
    runView(dt, false); // (back to 70 if he got in while running)
    driveCam(dt);
  }
  else {
    cam.position.set(pl.position.x, pl.position.y + 1.7 - deathSink() + stepBob(), pl.position.z);
    runView(dt, EN > 0 && BOB.a > 0.01); // (25a)
    cam.rotation.set(pitch + (SHK > 0 ? (R() - 0.5) * SHK : 0), yaw + (SHK > 0 ? (R() - 0.5) * SHK : 0), deathRoll());
    wakeUpd(dtRaw); // the beginning of a new game (25t)
    wakeLog();
  }
}
// what is not drawn in flight
function flyHide() {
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
function wsNums(dt, dtRaw) {
  jerkUpd(dt, dtRaw); // jerks of the view: car, plane, on foot (25e-profile.js)
  WS.u = performance.now() - WS.t0;
  WS.ua = (WS.ua || 0) * 0.95 + WS.u * 0.05;
  (WS.uh || (WS.uh = [])).push(WS.u);
  if (WS.uh.length > 120) WS.uh.shift();
  WS.st = (WS.st || 0) * 0.9 + (WS.stA || 0) * 0.1;
  WS.fx = (WS.fx || 0) * 0.9 + (WS.fxA || 0) * 0.1;
  WS.gc = (WS.gc || 0) * 0.95 + (WS.gcA || 0) * 0.05;
  WS.gn = (WS.gn || 0) * 0.95 + (WS.gcN || 0) * 0.05;
  WS.dc = (WS.dc || 0) * 0.95 + (WS.dcA || 0) * 0.05;
  WS.gt = (WS.gt || 0) * 0.95 + (WS.gtA || 0) * 0.05;
  for (const k of ["gs", "gn", "gp", "gd"]) WS[k] = (WS[k] || 0) * 0.95 + (WS[k + "A"] || 0) * 0.05;
  WS.stA = WS.fxA = WS.gcA = WS.gcN = WS.dcA = WS.gtA = WS.gsA = WS.gnA = WS.gpA = WS.gdA = 0;
  profFrame();
}
function drawAll(dt, l) {
  ren.info.reset();
  hillCam(dt); // the hills and the camera on them (17d); back with hillEnd
  if (FLYING) {
    // camera place and light for the flight ground shader (25j-flight-ground.js)
    cam.updateMatrixWorld();
    safe(fgUpd);
  }
  safe(fldUpd); // the fields around the hero (17b-fields.js)
  if (JT.on && JT.freeze) {
    hillEnd();
    return true; // jerk test: the picture is not drawn
  }
  safe(dzUpd, dt); // a killed alien squashes into the ground instead of vanishing (25a)
  UMWS = !UMWOFF;
  try {
    scene.updateMatrixWorld();
  } finally {
    UMWS = false;
  }
  safe(pbUpd, dt); // the people's pieces into their batches (25u)
  safe(tbUpd); // the trees (25ub)
  safe(tshUpd); // their shadows (25uc)
  safe(ybUpd); // fences, planters, garden paths (25ua)
  safe(bitDraw); // the sparks and chips (09)
  safe(roomWarm); // (25g)
  safe(chunkWarm); // (25g)
  safe(lakeFar); // the lakes seen from afar (17e)
  safe(cabUpd); // the cabin of the car: nothing of the world is drawn under its panel (25zb)
  gpuBegin(); // (25e)
  const fp = safe(farPass);
  if (fp === undefined) drawReset();
  if (fp) {
    // the far places are drawn already (25x): the near world goes over them without clearing the picture
    // (a colour background makes three clear the picture even then: it is taken away for this pass)
    const bg = scene.background;
    scene.background = null;
    ren.autoClear = false;
    cam.layers.enable(4); // the far pictures within the near reach, depth-tested against the near ground (25x farLay)
    ren.render(scene, cam);
    cam.layers.disable(4);
    ren.autoClear = true;
    scene.background = bg;
    farEnd();
  } else ren.render(scene, cam);
  hillEnd();
  if (CAB.on) ren.setScissorTest(false);
  if (ROOMW.l.length) roomWarmEnd();
  if (JT.on && JT.step) ren.getContext().readPixels(0, 0, 1, 1, 6408, 5121, JTPX); // jerk test: wait until the GPU is done
  safe(heldDraw, dt, l > 0.1 && !DRIVE && !FLYING, EN > 0); // the thing in the hands (25za) or the cabin of the car (25zb)
  safe(stickDraw); // (25q)
  gpuEnd();
  return true;
}
// an error in the middle of the drawing: what a pass sets for itself is put back, so the next frame is drawn as usual
function drawReset() {
  ren.autoClear = true;
  ren.setScissorTest(false);
  ren.setRenderTarget(null);
  cam.layers.set(0);
  if (!scene.background) scene.background = SKYBG;
  if (FAR.fz) farEnd();
  if (HILL.c || HUN.uHC.value.z) hillEnd();
  UMWS = false;
}

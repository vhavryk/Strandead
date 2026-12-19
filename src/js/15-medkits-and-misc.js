// ---- hearts heal +3 ----
const HEARTS = [];
function mkHeart(x, z, parent) {
  return;
  if (!kmodels.heart) return;
  const g = kc("heart", 0.9);
  g.position.set(x, 1.1, z);
  parent.add(g);
  HEARTS.push({ m: g, x, z, t: R() * 6 });
}
function addHearts(ch) {
  return;
  if (ch.hr || !kmodels.heart) return;
  ch.hr = 1;
  const r = rng(ch.seed ^ 0x1234567);
  if (r() < 0.35) {
    const x = ch.cx * CS + 4 + r() * (CS - 8),
      z = ch.cz * CS + 4 + r() * (CS - 8);
    if (!inPoi(x, z) && !onRoad(x, z)) mkHeart(x, z, ch.grp);
  }
}
const MEDS = [],
  MEDTAKEN = {},
  MEDPOS = {
    cryoin: [
      [-6, 0.6],
      [3, -4],
      [8, 6],
    ],
    hospitalin: [
      [10, 7],
      [2, 7],
      [11, -7],
    ],
    biolabin: [
      [-12, 8],
      [12, 8],
      [0, 7],
    ],
    workshopin: [
      [6, 0],
      [-8, 2.5],
      [12, 8],
    ],
    armoryin: [
      [-14, -8],
      [14, -8],
      [13, 0],
    ],
  };
// pickup boxes: the first aid kit (Quaternius), 0.95 m wide, and the ammo canister (Stephen Yoshimura), 1 m wide.
// The materials of a model (c: colour by name) become vertex colours of one mesh shared by all boxes of the kind
const MKG = {
    n: "ic-medkit", w: 0.95, g: null, m: null,
    c: { White: 0xf4f4f4, Red: 0xd1292f, LightGrey: 0xaab0ba, Grey: 0x4a505c },
  },
  AMG = {
    n: "ic-ammobox", w: 1, g: null, m: null,
    c: { mat9: 0x6b8a34, mat15: 0xc4ccd2, mat23: 0x22252a, mat10: 0x3c5a24, mat21: 0xf4f4f4 },
  },
  // the crate with the detonation magazine in the headquarters (Nick Slough), 1.3 m
  CRG = {
    n: "ic-crate", w: 1.3, g: null, m: null,
    c: { mat17: 0x34424c, mat16: 0x647885, mat12: 0xffd24a, mat24: 0x9fd8d2 },
  },
  // the barrel (Poly by Google), 0.95 m wide, 1.29 m high: red with a yellow belt for explosives, yellow with a black belt for the biolab
  BRR = {
    n: "ic-barrel", w: 0.95, g: null, m: null,
    c: { body: 0xc9241e, band: 0xf7c62f, hoop: 0x8f1713, rim: 0x43464f, valve: 0xb4bac4 },
  },
  BRY = {
    n: "ic-barrel", w: 0.95, g: null, m: null,
    c: { body: 0xf2bd22, band: 0x24262b, hoop: 0xc08f10, rim: 0x43464f, valve: 0xb4bac4 },
  };
function barrel(g, K, x, z) {
  const o = boxMesh(K) || A(G(), Cy(0.5, 0.5, 1.29, 10), K.c.body, 0, 0, 0);
  o.position.set(x, 0.645, z);
  o.rotation.y = x * 3 + z * 5;
  g.add(o);
}
function boxMesh(K) {
  if (!K.g) boxGeo(K);
  return K.g ? new THREE.Mesh(K.g, K.m) : null;
}
function boxGeo(K) {
  const src = kmodels[K.n];
  if (!src) return;
  const P = [],
    N = [],
    C = [],
    v = new THREE.Vector3(),
    n3 = new THREE.Matrix3();
  src.updateMatrixWorld(true);
  src.traverse((o) => {
    if (!o.isMesh) return;
    const a = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry).attributes,
      c = new THREE.Color(K.c[o.material.name] || 0xf4f4f4);
    n3.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld);
      P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(a.normal, i).applyMatrix3(n3).normalize();
      N.push(v.x, v.y, v.z);
      C.push(c.r, c.g, c.b);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  g.center();
  g.computeBoundingBox();
  const k = K.w / (g.boundingBox.max.x - g.boundingBox.min.x);
  g.scale(k, k, k);
  K.m = new THREE.MeshLambertMaterial({ vertexColors: true });
  K.g = g;
}
function mkMedkit() {
  const o = G(),
    w = G();
  const bm = A(o, Cy(1, 1, 6, 16), 0x6aff9a, 0, 2, 0, 0x20c060);
  o.userData.bm = bm;
  bm.material.transparent = true;
  bm.material.opacity = 0.28;
  // medkits: 40% of the usual beam brightness and a softer green (they are everywhere, the beams were glaring)
  bm.material.color.setHex(0x58c886);
  beamify(bm, 0.4); // fades out upwards, with a ring of light on the ground
  const bx = boxMesh(MKG);
  if (bx) w.add(bx);
  else A(w, Bx(0.9, 0.6, 0.33), 0xf4f4f4, 0, 0, 0); // (the models are still loading)
  o.add(w);
  o.userData.w = w;
  return o;
}
const MEDHB = {
  cryoin: [12, 8],
  hospitalin: [14, 10],
  biolabin: [14, 10],
  workshopin: [14, 9],
  armoryin: [16, 10],
};
function medSpot(g, id, p, used) {
  const hb = MEDHB[id],
    gx = g.position.x,
    gz = g.position.z;
  let best = null,
    bd = 1e9;
  for (let dx = -9; dx <= 9; dx += 0.75)
    for (let dz = -9; dz <= 9; dz += 0.75) {
      const x = p[0] + dx,
        z = p[1] + dz;
      if (Math.abs(x) > hb[0] - 2.5 || Math.abs(z) > hb[1] - 2.5) continue;
      let ok = true;
      for (const o of obstacles) {
        if (o.c !== "poi:" + id) continue;
        if (Math.hypot(gx + x - o.x, gz + z - o.z) < o.r + 0.9) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      for (const u of used)
        if (Math.hypot(u[0] - x, u[1] - z) < 3) {
          ok = false;
          break;
        }
      if (!ok) continue;
      const d = dx * dx + dz * dz;
      if (d < bd) {
        bd = d;
        best = [x, z];
      }
    }
  return best || p;
}
function addMeds(g) {
  const id = g.userData.id,
    L = MEDPOS[id];
  if (!L || g.userData.med || !g.userData.fu) return;
  g.userData.med = 1;
  const used = [];
  L.forEach((p0, i) => {
    const k = id + i;
    const p = medSpot(g, id, p0, used);
    used.push(p);
    if (MEDTAKEN[k]) return;
    const m = mkMedkit();
    m.position.set(p[0], 1, p[1]);
    g.add(m);
    MEDS.push({ m, k, x: g.position.x + p[0], z: g.position.z + p[1], t: i });
  });
}
let medMsgT = 0;
const CUBES = [],
  CUBEN = {
    medkit: "Medkit (2 crystals)",
    collector: "Crystal collector",
    magcharge: "Magnet charge",
    shield: "Shield",
    energy: "Energy drink",
    bomb: "Bomb",
    cloak: "Invisibility cloak",
  },
  CDROP = [];
var COLT = 0;
function dropCollector() {
  const f = pl.position,
    x = f.x - Math.sin(yaw) * 3.6 + Math.cos(yaw) * ((MEDCR % 3) - 1) * 1.3,
    z = f.z - Math.cos(yaw) * 3.6 - Math.sin(yaw) * ((MEDCR % 3) - 1) * 1.3,
    by = inInt(f.x, f.z) ? UG : H(x, z),
    o = G();
  let mdl;
  if (kmodels["pk-lgun"]) mdl = kc("pk-lgun", 1.3);
  else if (kmodels["fa-hopper-round"]) mdl = kc("fa-hopper-round", 0.9);
  else {
    mdl = G();
    A(mdl, Cy(0.45, 0.2, 0.7, 10), 0xffd24a, 0, 0.35, 0);
  }
  o.add(mdl);
  const bm = A(o, Cy(1, 1, 6, 16), 0xffd24a, 0, 3, 0, 0xc09010);
  bm.material.transparent = true;
  bm.material.opacity = 0.26;
  beamify(bm);
  o.userData.mdl = mdl;
  o.position.set(x, by + 7, z);
  scene.add(o);
  CDROP.push({ o, x, z, by, fy: 6, vy: 0, t: 0 });
}
function rktNear() {
  return !!(
    RKTB &&
    RKTB.o.parent &&
    RKTB.r.visible &&
    VAC.aid &&
    !window.UNL.rktTaken &&
    inInt(pl.position.x, pl.position.z) &&
    Math.hypot(RKTB.x - pl.position.x, RKTB.z - pl.position.z) < 3.2
  );
}
function rktTake() {
  cd = 0.5;
  if (inv.crystal < 100) {
    window.UNL.t_rocket = 1;
    ui();
    talkLines("Armorer Aid", [
      "The rocket launcher costs 100 crystals. You have " + inv.crystal + ".",
      "Bring them and take it from the table.",
    ]);
    return;
  }
  inv.crystal -= 100;
  window.UNL.rktTaken = 1;
  gear.launcher = 1;
  inv.rkt = (inv.rkt || 0) + 3;
  unlock("rocket", "Rocket");
  refTool();
  ui();
}
var AUTOC = 0;
function autoCraft(dt) {
  AUTOC -= dt;
  if (AUTOC > 0 || DYING || DRIVE || FLYING) return;
  const w = GUN.cur,
    id =
      w == "pistol" && GUN.ammo <= 0
        ? "ammo"
        : w == "shotgun" && GUN.shells <= 0
          ? "shells"
          : w == "rifle" && GUN.rammo <= 0
            ? "rammo"
            : w == "rocket" && gear.launcher && !(inv.rkt > 0)
              ? "rocket"
              : w == "magnet" && MAGT <= 0 && !(inv.magc > 0)
                ? "magcharge"
                : null;
  if (!id || !window.UNL[id]) return;
  const r = rec.find((q) => q.id == id);
  if (!r || !armHave(r.c)) return;
  AUTOC = 0.5;
  const b = $("craft").children[rec.indexOf(r)];
  if (b) b.onclick();
}
function cdropUpd(dt) {
  autoCraft(dt);
  if (RKTB && RKTB.o.parent) {
    const U = window.UNL,
      show = VAC.aid && !U.rktTaken;
    RKTB.r.visible = !!show;
    if (show) {
      RKTB.r.rotation.y += dt * 1.2;
    }
  }
  for (const [w, id, n] of [
    ["pistol", "ammo", "Pistol ammo"],
    ["shotgun", "shells", "Shotgun shells"],
    ["rifle", "rammo", "Rifle ammo"],
  ])
    if (GUN[w] && !window.UNL[id]) unlock(id, n);
  if (gear.collector && !window.UNL.magcharge) unlock("magcharge", "Magnet charge");
  for (let i = CDROP.length - 1; i >= 0; i--) {
    const q = CDROP[i];
    q.t += dt;
    if (q.fy !== undefined) {
      q.vy -= 16 * dt;
      q.fy += q.vy * dt;
      if (q.fy <= 0) {
        q.fy = 0;
        if (q.vy < -4) {
          q.vy = -q.vy * 0.35;
          sparks(q.x, q.by + 0.4, q.z, 0xffd24a, 6);
        } else {
          q.fy = undefined;
          q.vy = 0;
        }
      }
    }
    const bb = q.fy !== undefined ? 0 : Math.sin(q.t * 2) * 0.12;
    q.o.position.y = q.by + 0.3 + bb + (q.fy || 0);
    q.o.userData.mdl.rotation.y = q.t * 1.5;
    if (q.fy === undefined && Math.hypot(q.x - pl.position.x, q.z - pl.position.z) < 2.4) {
      gear.collector = 1;
      COLCR = 0;
      scene.remove(q.o);
      CDROP.splice(i, 1);
      inv.magc = (inv.magc || 0) + 1;
      GUN.cur = "magnet";
      refTool();
      say("Crystal collector ready: it is in your weapon slot. Press Use to start it for 90 s");
      ui();
    }
  }
}
var MINES = [];
function bombHurt(x, z) {
  if (DYING) return;
  const d = Math.hypot(pl.position.x - x, pl.position.z - z),
    dm = d < 25 ? 300 : d < 50 ? 200 : d < 100 ? 100 : 0;
  if (!dm) return;
  let dm2 = dm;
  if (gear.shield > 0) {
    gear.shield = 0;
    dm2 = Math.round(dm / 2);
    try {
      shFx();
    } catch (e) {}
  }
  DIEBY = "bomb";
  DIET = T;
  hp -= dm2;
  bleed = true;
  say(
    dm2 < dm
      ? "The blast destroyed your shield: -" + dm2 + " health"
      : "The blast hit you: -" + dm2 + " health",
  );
  ui();
  if (hp <= 0) die();
}
function hasMine() {
  return gear.bomb > 0 || MINES.length > 0;
}
function mineLeft() {
  let t = 99;
  for (const m of MINES) t = Math.min(t, m.t);
  return Math.ceil(t);
}
function mineLabel() {
  if (MINES.length) return mineLeft() + "s";
  if (gear.bomb > 0) return "Mine" + (gear.bomb > 1 ? " x" + gear.bomb : "");
  return "Empty";
}
function useMine() {
  if (!(gear.bomb > 0)) {
    cd = 0.3;
    return;
  }
  if (inInt(pl.position.x, pl.position.z) || inWater(pl.position.x, pl.position.z)) {
    cd = 0.3;
    say("Cannot plant a mine here");
    return;
  }
  gear.bomb--;
  cd = 0.5;
  swing = 1;
  const b = mkBombM();
  let tx = pl.position.x - Math.sin(yaw) * 3,
    tz = pl.position.z - Math.cos(yaw) * 3;
  if (inWater(tx, tz) || inInt(tx, tz)) {
    tx = pl.position.x;
    tz = pl.position.z;
  }
  const sx = pl.position.x,
    sz = pl.position.z,
    sy = pl.position.y + 1.3;
  b.position.set(sx, sy, sz);
  scene.add(b);
  MINES.push({ x: tx, z: tz, t: 60, b, th: 0, sx, sy, sz });
  refTool();
  ui();
  say("Mine planted! RUN! 60 seconds");
}
function mineUpd(dt) {
  for (let i = MINES.length - 1; i >= 0; i--) {
    const m = MINES[i];
    m.t -= dt;
    if (m.th < 1) {
      m.th = Math.min(1, m.th + dt / 0.45);
      const k = m.th,
        gy = H(m.x, m.z);
      m.b.position.set(
        m.sx + (m.x - m.sx) * k,
        gy + (m.sy - gy) * (1 - k) + Math.sin(k * Math.PI) * 1.6,
        m.sz + (m.z - m.sz) * k,
      );
      m.b.rotation.y = k * 6;
    }
    const e = m.b.children[1];
    if (e) e.material.emissive.setHex(Math.sin(T * (m.t < 10 ? 22 : 8)) > 0 ? 0xffffff : 0xc02a10);
    if (m.t <= 0) {
      MINES.splice(i, 1);
      scene.remove(m.b);
      boom(m.x, m.z, 0xffa21c, 11);
      for (let k = 0; k < 6; k++)
        setTimeout(
          () =>
            sparks(
              m.x + (Math.random() - 0.5) * 14,
              1 + Math.random() * 4,
              m.z + (Math.random() - 0.5) * 14,
              [0xffd24a, 0xff7a2a, 0xffffff][k % 3],
              10,
            ),
          k * 120,
        );
      for (const f of foes) {
        if (f.dead) continue;
        const dx = f.m.position.x - m.x,
          dz = f.m.position.z - m.z;
        if (dx * dx + dz * dz < 100 * 100) {
          {
            const dd = Math.sqrt(dx * dx + dz * dz);
            f.hp -= f.boss ? (dd < 25 ? 300 : dd < 50 ? 200 : 100) : 99;
          }
          if (f.hp <= 0) {
            f.dead = 10;
            f.m.visible = false;
            if (f.boss) bossDown(f);
            else {
              dropFor(f);
            }
            KILLP.push([f.m.position.x, f.m.position.z]);
            if (KILLP.length > 40) KILLP.shift();
          }
        }
      }
      for (const n of NESTS) if (n.alive && !n.hatched && Math.hypot(n.x - m.x, n.z - m.z) < 100) nestBoom(n);
      if (!inInt(pl.position.x, pl.position.z)) bombHurt(m.x, m.z);
      refTool();
      ui();
    }
  }
}
var MAGON = false,
  MAGT = 0,
  MAGC = 0,
  MAGF = [],
  MAGGM = null,
  MAGMM = null;
// the classes mg and mo of #hit only say that a tool or a mine is at work: 25s-buttons.js draws the ring
function magLabel() {
  return MAGT > 0 && MAGON ? Math.ceil(MAGT) + "s" : MAGT > 0 || inv.magc > 0 ? "Use" : "Empty";
}
function useMagnet() {
  if (MAGT > 0) {
    cd = 0.3;
    MAGON = !MAGON;
    MAGC = 0;
    ui();
    say(MAGON ? "Crystal collector on" : "Crystal collector stopped. " + Math.ceil(MAGT) + " s left");
    return;
  }
  if (!gear.collector) return;
  if (!(inv.magc > 0)) {
    cd = 0.25;
    cwOpen("c");
    return;
  }
  inv.magc--;
  MAGT = 90;
  MAGON = true;
  MAGC = 0;
  cd = 0.4;
  refTool();
  ui();
  say("Crystal collector on for 90 s");
}
var MAGW = -1,
  MAGDM = null;
function magPaint() {
  const w = MAGON ? 1 : 0;
  if (w === MAGW || !kmodels["pk-lgun"]) return;
  MAGW = w;
  if (!MAGDM) {
    MAGDM = [];
    kmodels["pk-lgun"].traverse((o) => {
      if (o.isMesh)
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          if (m.name == "Detail" && !MAGDM.some((q) => q.m === m))
            MAGDM.push({ m, c: m.color.clone(), e: m.emissive ? m.emissive.clone() : null });
    });
  }
  for (const q of MAGDM) {
    if (w) {
      q.m.color.setHex(0x7088d8);
      if (q.m.emissive) q.m.emissive.setHex(0x1a2a60);
    } else {
      q.m.color.copy(q.c);
      if (q.e && q.m.emissive) q.m.emissive.copy(q.e);
    }
  }
}
function magnetUpd(dt) {
  if (GUN.cur != "magnet") MAGON = false;
  magPaint();
  if (MAGT > 0 && MAGON) {
    MAGT -= dt;
    if (MAGT <= 0) {
      MAGT = 0;
      MAGON = false;
      refTool();
      ui();
    }
  }
  const px = pl.position.x,
    pz = pl.position.z;
  for (let i = MAGF.length - 1; i >= 0; i--) {
    const f = MAGF[i];
    f.t += dt;
    const k = Math.min(1, f.t / f.d),
      e = k * k * (3 - 2 * k);
    f.m.position.set(
      f.x + (px - f.x) * e,
      f.y + (pl.position.y + 1.1 - f.y) * e + Math.sin(k * Math.PI) * 0.9,
      f.z + (pz - f.z) * e,
    );
    f.m.rotation.y += dt * 9;
    f.m.scale.setScalar(1 - 0.5 * k);
    if (k >= 1) {
      scene.remove(f.m);
      MAGF.splice(i, 1);
      inv.crystal += f.g;
      sparks(px, pl.position.y + 1.1, pz, 0x6affff, 6);
      ui();
    }
  }
  if (MAGT <= 0 || !MAGON || DRIVE || FLYING) return;
  MAGC -= dt;
  if (MAGC > 0) return;
  MAGC = 0.2;
  for (const n of nodes) {
    if (n.type != "crystal" || n.t > 0 || !n.m.visible) continue;
    const dx = n.x - px,
      dz = n.z - pz,
      d2 = dx * dx + dz * dz;
    if (d2 > 1225) continue;
    n.m.visible = false;
    nodeTaken(n);
    n.hp = n.max;
    if (!MAGGM) {
      MAGGM = new THREE.OctahedronGeometry(0.4, 0);
      MAGMM = new THREE.MeshBasicMaterial({ color: 0x6affff });
    }
    const m = new THREE.Mesh(MAGGM, MAGMM);
    m.scale.y = 1.7;
    const y = H(n.x, n.z) + 1;
    m.position.set(n.x, y, n.z);
    scene.add(m);
    MAGF.push({ m, x: n.x, y, z: n.z, t: 0, d: 0.35 + Math.sqrt(d2) / 45, g: n.gain });
    sparks(n.x, 1, n.z, 0x6affff, 6);
  }
}
function colUpd(dt) {
  if (1) return;
  COLT -= dt;
  if (COLT > 0) return;
  COLT = 0.15;
  const px = pl.position.x,
    pz = pl.position.z;
  for (const n of nodes) {
    if (n.type != "crystal" || n.t > 0 || !n.m.visible) continue;
    const dx = n.x - px,
      dz = n.z - pz;
    if (dx * dx + dz * dz > 16) continue;
    inv.crystal += n.gain;
    n.m.visible = false;
    nodeTaken(n);
    n.hp = n.max;
    sparks(n.x, 1, n.z, 0x6affff, 8);
    say("+" + n.gain + " crystal");
    ui();
  }
}
// the cloak on Tess's table is taken like the chainsaw: for 10 crystals, 10 spores, 10 glands and 10 tissue samples.
// Not tied to the story stages; without enough material it simply stays on the table
const CLKN = { crystal: 10, spore: 10, gland: 10, sample: 10 };
function cloakWait() {
  if (Object.keys(CLKN).some((k) => (inv[k] || 0) < CLKN[k])) return true;
  for (const k in CLKN) inv[k] -= CLKN[k];
  gear.cloak = (gear.cloak || 0) + 3;
  ui();
  return false; // take it
}
function storyCube(poi, x, z, id, col, when) {
  if (!when || (window.UNL || {})[id] || CUBES.some((c) => c.id == id)) return;
  const p = POIS.find((q) => q.id == poi);
  if (p && p.g) mkCube(p.g, x, 0, z, id, col);
}
function mkCube(g, x, y, z, id, col) {
  if ((window.UNL || {})[id]) return;
  const root = G(),
    sp = G(),
    c = G(),
    bx = (s) => new THREE.BoxGeometry(s, s, s);
  c.add(new THREE.Mesh(bx(0.32), new THREE.MeshBasicMaterial({ color: 0xffffff })));
  c.add(
    new THREE.Mesh(
      bx(0.6),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false }),
    ),
  );
  c.add(
    new THREE.LineSegments(new THREE.EdgesGeometry(bx(0.6)), new THREE.LineBasicMaterial({ color: col })),
  );
  c.rotation.set(0.62, 0, 0.78);
  sp.add(c);
  sp.position.y = 0.75;
  root.add(sp);
  const rg = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.03, 6, 28),
    new THREE.MeshBasicMaterial({ color: col }),
  );
  rg.rotation.x = Math.PI / 2;
  rg.position.y = 0.08;
  root.add(rg);
  const bm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 5, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  bm.position.y = 2.5;
  root.add(bm);
  root.position.set(x, y, z);
  g.add(root);
  CUBES.push({ id, root, sp, rg, t: Math.random() * 6 });
}
// 3D icons of the real weapons / medkit, rendered once to PNG (cached; failures are not cached)
var WICN = {};
function wIcon(id) {
  if (WICN[id]) return WICN[id];
  // the shield: the very picture that stands for the health while you have one (shUI)
  if (id == "shield")
    return (WICN.shield =
      "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='128' height='128' viewBox='-1 0 22 22'><defs><linearGradient id='g' x2='0' y2='1'><stop stop-color='%236cc4ff'/><stop offset='1' stop-color='%232f86e0'/></linearGradient></defs><path fill='url(%23g)' d='M10 1L18 4V11C18 16 14 19.5 10 21C6 19.5 2 16 2 11V4Z'/></svg>");
  try {
    const MK = {
      ammo: kmodels["ic-ammo"] ? "ic-ammo" : "pk-pistol",
      pistol: "pk-pistol",
      shells: kmodels["ic-shells"] ? "ic-shells" : "pk-shotgun",
      shotgun: "pk-shotgun",
      rammo: kmodels["ic-rammo"] ? "ic-rammo" : "pk-rifle",
      rifle: "pk-rifle",
      rocket: kmodels["ic-rocket"] ? "ic-rocket" : "pk-rocket",
      medkit: "medkit",
      canister: "canister",
      cloak: "ic-cloak",
      bomb: "pk-bomb",
      collector: "pk-lgun",
      magcharge: "pk-lgun",
      batt: "batt",
      fuel: "fuel",
      energy: "energy",
    };
    const k = MK[id];
    if (!k) return "";
    let m;
    if (k == "canister") {
      // spray canister: blue tank, yellow band, silver shoulder, red nozzle
      m = G();
      A(m, Cy(0.5, 0.5, 1.3, 14), 0x2f8fd0, 0, 0.65, 0);
      A(m, Cy(0.52, 0.52, 0.3, 14), 0xffd24a, 0, 0.62, 0);
      A(m, Cy(0.35, 0.5, 0.25, 14), 0xcfd6dd, 0, 1.42, 0);
      A(m, Cy(0.14, 0.14, 0.3, 8), 0xe34a3a, 0, 1.69, 0);
      A(m, Bx(0.38, 0.1, 0.12), 0xe34a3a, 0.14, 1.86, 0);
      m.rotation.set(0.15, -0.5, 0);
    } else if (k == "batt") {
      // the harvester's battery: a dark block with a green band, two poles and a bolt
      m = G();
      A(m, Bx(1.5, 1, 0.8), 0x3b4150, 0, 0.5, 0);
      A(m, Bx(1.54, 0.4, 0.84), 0x4fbf6a, 0, 0.45, 0);
      A(m, Cy(0.13, 0.13, 0.22, 10), 0xe34a3a, -0.45, 1.1, 0);
      A(m, Cy(0.13, 0.13, 0.22, 10), 0xcfd6dd, 0.45, 1.1, 0);
      A(m, Bx(0.14, 0.42, 0.06), 0xffe14a, 0.07, 0.6, 0.43).rotation.z = -0.45;
      A(m, Bx(0.14, 0.42, 0.06), 0xffe14a, -0.07, 0.32, 0.43).rotation.z = -0.45;
      A(m, Bx(0.3, 0.1, 0.06), 0xffe14a, 0, 0.46, 0.43);
      m.rotation.set(0.3, -0.45, 0);
    } else if (k == "fuel") {
      // a red petrol can with its handle and a black spout
      m = G();
      A(m, Bx(1.15, 1.35, 0.55), 0xd8352c, 0, 0.68, 0);
      A(m, Bx(0.8, 0.12, 0.6), 0xf0675c, 0, 0.68, 0).rotation.z = 0.8;
      A(m, Bx(0.8, 0.12, 0.6), 0xf0675c, 0, 0.68, 0).rotation.z = -0.8;
      for (const x of [-0.38, 0.12]) A(m, Bx(0.12, 0.28, 0.16), 0xa8241d, x, 1.46, 0);
      A(m, Bx(0.66, 0.13, 0.16), 0xa8241d, -0.13, 1.62, 0);
      A(m, Cy(0.1, 0.14, 0.5, 8), 0x2a2d33, 0.52, 1.5, 0).rotation.z = -0.6;
      m.rotation.set(0.2, -0.5, 0);
    } else if (k == "energy") {
      // a can of energy drink: yellow with a dark bolt
      m = G();
      A(m, Cy(0.45, 0.45, 1.25, 16), 0xffd21f, 0, 0.75, 0);
      A(m, Cy(0.36, 0.45, 0.12, 16), 0xcfd6dd, 0, 1.43, 0);
      A(m, Cy(0.45, 0.36, 0.12, 16), 0xcfd6dd, 0, 0.07, 0);
      A(m, Bx(0.17, 0.5, 0.1), 0x2b2350, 0.09, 0.96, 0.43).rotation.z = -0.4;
      A(m, Bx(0.17, 0.5, 0.1), 0x2b2350, -0.09, 0.58, 0.43).rotation.z = -0.4;
      A(m, Bx(0.4, 0.13, 0.1), 0x2b2350, 0, 0.77, 0.43);
      m.rotation.set(0.2, -0.3, 0);
    } else if (k == "medkit") {
      m = mkMedkit();
      if (!MKG.g) return ""; // the model is still loading: no picture yet
      if (m.userData.bm) m.remove(m.userData.bm); // the tall glow cylinder would shrink the icon
      m.rotation.set(0.35, -0.5, 0);
    } else if (k == "ic-cloak") {
      m = cloakFig(1);
      if (!m) return "";
      m.rotation.y = 0.5;
    } else {
      if (!kmodels[k]) return "";
      m = kmodels[k].clone(true);
      const OR = id == "rammo" ? new THREE.MeshLambertMaterial({ color: 0xf28a1e, flatShading: true }) : null;
      m.traverse((o) => {
        o.visible = true;
        if (OR && o.isMesh) o.material = OR; // rifle ammo: one orange colour
      });
    }
    const wrap = new THREE.Group();
    wrap.add(m);
    wrap.updateMatrixWorld(true);
    let b = new THREE.Box3().setFromObject(wrap),
      s = b.getSize(new THREE.Vector3());
    if (!/^(medkit|canister|ic-cloak|batt|fuel|energy)$/.test(k) && s.z > s.x * 1.2) {
      m.rotation.y = Math.PI / 2;
      wrap.updateMatrixWorld(true);
      b = new THREE.Box3().setFromObject(wrap);
      s = b.getSize(new THREE.Vector3());
    }
    const c = b.getCenter(new THREE.Vector3());
    m.position.sub(c);
    const sc = 2 / Math.max(s.x, s.y, s.z, 0.01);
    wrap.scale.setScalar(sc);
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const rd = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
    rd.setSize(128, 128, false);
    rd.setClearColor(0x000000, 0);
    const sn = new THREE.Scene();
    sn.add(new THREE.HemisphereLight(0xffffff, 0x778090, 1));
    const dl = new THREE.DirectionalLight(0xffffff, 0.8);
    dl.position.set(2, 3, 4);
    sn.add(dl);
    sn.add(wrap);
    const cm = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    cm.position.set(0, 0.5, 5.4);
    cm.lookAt(0, 0, 0);
    rd.render(sn, cm);
    WICN[id] = cv.toDataURL("image/png");
    rd.dispose();
    if (rd.forceContextLoss) rd.forceContextLoss();
  } catch (e) {
    return "";
  }
  return WICN[id] || "";
}
// html for an icon: the real picture when we have one, else the emoji
function wI(id, em) {
  const u = wIcon(id);
  return u ? '<img class="wi" src="' + u + '">' : em || "";
}
const RDESC = {
    rocket: ["\u{1F680}", "One more rocket for the launcher. Each rocket deals 50 damage to the monster."],
    ammo: ["\u{1F52B}", "12 rounds for the pistol. Craft more when you run low."],
    shells: ["\u{1F4A5}", "6 shells for the shotgun. Craft more when you run low."],
    rammo: ["\u{1F52B}", "30 rounds for the assault rifle. Craft more when you run low."],
    canister: [
      "\u{1F9EA}",
      "A refill of spray for the plane. When the spray runs out in flight, the plane takes one canister from your supplies.",
    ],
    energy: ["\u{26A1}", "Drink it to run twice as fast as walking for 90 seconds. Press the button again to pause, the seconds left are kept."],
    medkit: ["\u{1FA79}", "Stops bleeding or restores 20% of your health. You can carry one at a time."],
    fuel: [
      "\u26FD",
      "Fuel for the chainsaw: 60 s of running time. While it runs it fells every tree you run into and cuts enemies right in front of you. Press Use again to pause.",
    ],
    batt: [
      "\u{1F50B}",
      "A battery for the rock harvester: 45 s of running time. It takes every stone you walk over and drills hard rock (3 s a boulder). Press Use again to pause.",
    ],
    magcharge: [
      "\u{1F50B}",
      "A charge for the crystal collector. One charge runs the magnet for 90 seconds. Craft more when it runs out.",
    ],
    cloak: ["\u{1F9E5}", "Makes you invisible to the ship guards and monsters for 45 seconds. Press the cloak button on the screen to put it on, press it again to pause."],
    shield: ["\u{1F6E1}", "Each shield you craft blocks 5 more hits; you can stack up to 20. Costs 4 wood, 4 stone, 1 crystal."],
    collector: [
      "\u{1F9F2}",
      "A magnet in your weapon slot (Swap). Press Use: it pulls every crystal within 35 m to you for 90 s of running time. Swap or pressing the timer pauses it.",
    ],
  },
  RIC = {
    wood: "\u{1FAB5}",
    stone: "\u{1FAA8}",
    crystal: "\u{1F48E}",
    gland: "\u{1F9EA}",
    spore: "\u{1F344}",
    sample: "\u{1F9EC}",
  },
  RNM = {
    wood: "Wood",
    stone: "Stone",
    crystal: "Crystal",
    gland: "Brute gland",
    spore: "Spores",
    sample: "Tissue sample",
  };
function showRecipe(id) {
  const r = rec.find((q) => q.id == id);
  if (!r) return;
  const d = RDESC[id] || ["\u{1F4A0}", ""];
  MENUON = true;
  $("rc-i").innerHTML = wI(id, d[0]);
  $("rc-n").textContent = r.n;
  $("rc-d").textContent = d[1];
  $("rc").style.display = "flex";
  const c = $("rc-card");
  c.style.animation = "none";
  void c.offsetWidth;
  c.style.animation = "";
}
function rcClose() {
  $("rc").style.display = "none";
  MENUON = false;
}
function cubeUpd(dt) {
  for (let i = CUBES.length - 1; i >= 0; i--) {
    const c = CUBES[i];
    if (!inScene(c.root)) {
      CUBES.splice(i, 1);
      continue;
    }
    if ((window.UNL || {})[c.id]) {
      c.root.parent.remove(c.root);
      CUBES.splice(i, 1);
      continue;
    }
    if (c.id == "energy" || c.id == "bomb" || c.id == "cloak") {
      // bomb recipe: Bohdan lays it out once he has built the bomb; cloak recipe: at Tess once she is vaccinated
      c.root.visible = c.id == "energy" ? window.UNL.t_drone == 2 : c.id == "bomb" ? Q.s >= 11 : false; // (the cloak is a turning cloak now, not a cube)
      if (!c.root.visible) continue;
    }
    c.t += dt;
    c.sp.rotation.y = c.t * 1.4;
    c.sp.position.y = 0.75 + Math.sin(c.t * 2) * 0.08;
    c.rg.scale.setScalar(1 + Math.sin(c.t * 3) * 0.1);
    c.root.getWorldPosition(WV);
    if (
      Math.hypot(WV.x - pl.position.x, WV.z - pl.position.z) < 2.8 &&
      Math.abs(WV.y - 1 - pl.position.y) < 3 &&
      c.id != "cloak"
    ) {
      sparks(WV.x, WV.y + 0.8, WV.z, 0x5affc8, 18);
      unlock(c.id, CUBEN[c.id] || c.id);
      showRecipe(c.id);
      c.root.parent.remove(c.root);
      CUBES.splice(i, 1);
    }
  }
}
function dropMed() {
  const f = pl.position,
    x = f.x - Math.sin(yaw) * 3.6 + Math.cos(yaw) * ((MEDCR % 3) - 1) * 1.3,
    z = f.z - Math.cos(yaw) * 3.6 - Math.sin(yaw) * ((MEDCR % 3) - 1) * 1.3,
    by = inInt(f.x, f.z) ? UG : H(x, z),
    m = mkMedkit();
  m.position.set(x, by + 7, z);
  scene.add(m);
  MEDS.push({ m, k: "craft", craft: 1, x, z, t: 0, by, fy: 6, vy: 0 });
}
function takeMed(q, i) {
  if (q.craft && MEDCR > 0) MEDCR--;
  MED = Math.min(3, MED + 1);
  MEDTAKEN[q.k] = 1;
  q.m.parent.remove(q.m);
  MEDS.splice(i, 1);
  say("Medkit picked up. Press the Heal button (H)");
  ui();
}
function medNear() {
  for (let i = 0; i < MEDS.length; i++) {
    const q = MEDS[i];
    if (inScene(q.m) && MED < 3 && Math.hypot(q.x - pl.position.x, q.z - pl.position.z) < 3.2) return [q, i];
  }
  return null;
}
function medUpd(dt) {
  medMsgT -= dt;
  for (const p of POIS) if (p.g && MEDPOS[p.id] && !p.g.userData.med && p.g.userData.fu) addMeds(p.g);
  const px = pl.position.x,
    pz = pl.position.z;
  for (let i = MEDS.length - 1; i >= 0; i--) {
    const q = MEDS[i];
    if (!inScene(q.m)) {
      MEDS.splice(i, 1);
      continue;
    }
    q.t += dt;
    q.m.userData.w.rotation.y = q.t * 1.5;
    if (q.fy !== undefined) {
      q.vy -= 16 * dt;
      q.fy += q.vy * dt;
      if (q.fy <= 0) {
        q.fy = 0;
        if (q.vy < -4) {
          q.vy = -q.vy * 0.35;
          sparks(q.x, q.by + 0.4, q.z, 0x6aff9a, 6);
        } else {
          q.fy = undefined;
          q.vy = 0;
        }
      }
    }
    {
      const bb = q.fy !== undefined ? 0 : Math.sin(q.t * 2) * 0.12;
      q.m.position.y = (q.by || 0) + 1 + bb + (q.fy || 0);
      q.m.userData.bm.position.y = 2 - bb;
    }
    if (q.fy === undefined && Math.hypot(q.x - px, q.z - pz) < 2.6) {
      if (MED < 3) {
        takeMed(q, i);
      } else if (medMsgT <= 0) {
        say("You can carry at most 3 medkits");
        medMsgT = 3;
      }
    }
  }
  $("med").style.display = "block"; // always (the user, 19.12.2026), also in the car and the plane
  setTx($("med"), "Heal x" + MED);
  $("exv").style.display = DRIVE || FLYING ? "block" : "none";
  setTx($("exv"), FLYING ? (FLY.home ? "User" : "Home") : "Exit");
}
// restock a consumable straight into the pack when its recipe is unlocked and the resources are there
function canMake(id) {
  const r = rec.find((q) => q.id == id);
  return !!(r && (window.UNL || {})[id] && !Object.keys(r.c).some((k) => (inv[k] || 0) < r.c[k]));
}
function autoMake(id) {
  if (!canMake(id)) return false;
  const r = rec.find((q) => q.id == id);
  Object.keys(r.c).forEach((k) => (inv[k] -= r.c[k]));
  if (id == "medkit") MED = Math.min(3, MED + 1);
  else inv.drink = (inv.drink || 0) + 1;
  return true;
}
function useMed() {
  if (MED < 1 && autoMake("medkit")) say("Medkit crafted automatically");
  if (MED < 1) {
    // like the other things that have run out: without the resources the Craft tab opens
    if ((window.UNL || {}).medkit) {
      say("Not enough resources for: Medkit");
      cwOpen("c");
    } else say("No medkit");
    return;
  }
  if (bleed) {
    bleed = false;
    MED--;
    if (MED < 1 && autoMake("medkit")) say("Bleeding stopped. A new medkit was crafted");
    else say("Bleeding stopped");
  } else if (hp >= MAXHP) {
    say("Health is full");
    return;
  } else {
    hp = Math.min(MAXHP, hp + MAXHP * 0.2);
    MED--;
    if (MED < 1 && autoMake("medkit")) say("+20% health. A new medkit was crafted");
    else say("+20% health");
  }
  ui();
}
addEventListener("keydown", (e) => {
  if (e.code == "KeyH") useMed();
});
$("med").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  useMed();
});
$("land").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  goLand();
});
$("exv").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (FLYING) homeBtn();
  else if (DRIVE) exitVan();
});
addEventListener("keydown", (e) => {
  if (e.code == "KeyX") {
    if (FLYING) homeBtn();
    else if (DRIVE) exitVan();
  }
});
function heartsUpd(dt) {
  medUpd(dt);
  const px = pl.position.x,
    pz = pl.position.z;
  for (let i = HEARTS.length - 1; i >= 0; i--) {
    const h = HEARTS[i];
    if (h.m.parent !== scene && (!h.m.parent || !h.m.parent.parent)) {
      HEARTS.splice(i, 1);
      continue;
    }
    h.t += dt;
    h.m.rotation.y = h.t * 2;
    h.m.position.y = 1.1 + Math.sin(h.t * 3) * 0.15;
    if (hp < 10 && Math.hypot(h.x - px, h.z - pz) < 1.8) {
      hp = Math.min(10, hp + 3);
      h.m.parent.remove(h.m);
      HEARTS.splice(i, 1);
      ui();
      say("+3 health");
    }
  }
}

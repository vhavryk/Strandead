// ---- towns: buildings (Kenney City Kits) with parked cars and sick people ----
// resource trees (17c-trees.js): leafy (NG, the first 3 are also used by buildTown), conifers (NC), NA: where the land is yellow
const NG = ["pf-oak", "pf-birch", "pf-spruce", "pf-oak", "pf-birch", "pf-oak"],
  NC = ["pf-spruce", "pf-pine", "pf-pine2", "pf-spruce2"],
  NA = ["pf-birch", "pf-birch", "pf-oak", "pf-pine"];
const TW = (nm) => PFW[nm] || 3.4;
const TINTS = [
    0xffffff, 0xffe0bd, 0xcfe8ff, 0xdcf5c8, 0xffcfd8, 0xe8d6ff, 0xfff0a0, 0xb8c8e0, 0xf0c8a0, 0xc8f0e8,
  ],
  TMC = new Map();
function tintMat(mt, c) {
  const k = mt.uuid + "_" + c;
  let q = TMC.get(k);
  if (!q) {
    q = mt.clone();
    q.color = mt.color ? mt.color.clone().multiply(new THREE.Color(c)) : new THREE.Color(c);
    TMC.set(k, q);
  }
  return q;
}
function tintModel(m, c) {
  if (c == 0xffffff) return;
  m.traverse((o) => {
    if (o.isMesh && o.material)
      o.material = Array.isArray(o.material) ? o.material.map((x) => tintMat(x, c)) : tintMat(o.material, c);
  });
}
// ordinary houses are 1..2 times bigger, picked from their position (the same every run)
function szH(x, z) {
  const v = Math.sin(x * 3.1416 + z * 17.2791 + 5.37) * 24634.6345;
  return 1 + (v - Math.floor(v));
}
// Kenney "Variation A" colours for about 40% of the commercial buildings (picked from the position, the same every run)
const COMVM = new Map();
function comVar(m, x, z, force) {
  const v = Math.sin(x * 12.9898 + z * 78.233 + 1.7) * 43758.5453;
  if (!force && v - Math.floor(v) >= 0.4) return;
  if (!KTX.coma) return;
  m.traverse((o) => {
    if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
    let n = COMVM.get(o.material.uuid);
    if (!n) {
      n = o.material.clone();
      n.map = KTX.coma;
      n.needsUpdate = true;
      COMVM.set(o.material.uuid, n);
    }
    o.material = n;
  });
}
// building footprints: { g, lx, lz, hx, hz, id }
var FPR = [];
function bld(g, name, lx, lz, face, fp, col) {
  if (!kmodels[name]) return null;
  const m = kmodels[name].clone(true);
  if (name.startsWith("sub-") && !EXT[g.userData.id])
    tintModel(
      m,
      TINTS[
        (((Math.round(g.position.x + lx) * 73856093) ^ (Math.round(g.position.z + lz) * 19349663)) >>> 0) %
          TINTS.length
      ],
    );
  if (name.startsWith("com-") && !EXT[g.userData.id]) comVar(m, g.position.x + lx, g.position.z + lz);
  m.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(m),
    s = b.getSize(new THREE.Vector3()),
    c = b.getCenter(new THREE.Vector3()),
    k = fp / Math.max(s.x, s.z, 0.01);
  m.position.set(-c.x, -b.min.y, -c.z);
  const w = new THREE.Group();
  w.add(m);
  w.scale.setScalar(k);
  const o = lodMake(w, s.x * k, s.y * k, s.z * k, 50 + fp * 0.9, 115 + fp * 0.7);
  o.position.set(lx, 0, lz);
  o.rotation.y =
    Math.atan2(face[0], face[1]) + (name.startsWith("com-") && !EXT[g.userData.id] ? Math.PI : 0);
  g.add(o);
  if (col !== 0) {
    const id = g.userData.id;
    {
      // footprint rectangle of the building (for pulling the hero out if he ends up inside the model)
      const hx = ((face[0] ? s.z : s.x) * k) / 2,
        hz = ((face[0] ? s.x : s.z) * k) / 2;
      FPR.push({ g, lx, lz, hx, hz, id });
    }
    if (EXT[id]) {
      const hxw = ((face[0] ? s.z : s.x) * k) / 2,
        hzw = ((face[0] ? s.x : s.z) * k) / 2,
        st = 2.2,
        pt = (x, z) => (ob(g, lx + x, lz + z, 1.4, id), (obstacles[obstacles.length - 1].bld = 1)); // a building wall (the car takes 30%)
      for (let x = -hxw + 1.2; x <= hxw - 1.2 + 0.01; x += st) {
        pt(x, -hzw + 1.2);
        pt(x, hzw - 1.2);
      }
      for (let z = -hzw + 1.2 + st; z < hzw - 1.2 - 0.01; z += st) {
        pt(-hxw + 1.2, z);
        pt(hxw - 1.2, z);
      }
    } else {
      const hxw = ((face[0] ? s.z : s.x) * k) / 2,
        hzw = ((face[0] ? s.x : s.z) * k) / 2,
        st = 2.2,
        pt = (x, z) => (ob(g, lx + x, lz + z, 1.4, id), (obstacles[obstacles.length - 1].bld = 1)); // a building wall (the car takes 30%)
      for (let x = -hxw + 1.2; x <= hxw - 1.2 + 0.01; x += st) {
        pt(x, -hzw + 1.2);
        pt(x, hzw - 1.2);
      }
      for (let z = -hzw + 1.2 + st; z < hzw - 1.2 - 0.01; z += st) {
        pt(-hxw + 1.2, z);
        pt(hxw - 1.2, z);
      }
      ob(g, lx, lz, Math.max(1.5, Math.min(hxw, hzw) * 0.55), id);
      obstacles[obstacles.length - 1].bld = 1;
    }
  }
  return { wd: (s.x * k) / 2, dp: (s.z * k) / 2, nm: name };
}
// yard pieces (fences, paths, planters) are hidden in the car and the plane, so there they are only noted and
// made later by ypFlush (from hideDecor / hideSmall when the small decor shows again): a village drove past costs less.
// Their collision (ob) is added by the callers as before
const YPQ = [];
function yp(g, name, x, z, yaw, sc) {
  if (!kmodels[name]) return null;
  if (FLYING || SMH) {
    ypLater(g, () => ypMake(g, name, x, z, yaw, sc));
    return null;
  }
  return ypMake(g, name, x, z, yaw, sc);
}
// notes a piece to make later in group g (also used by the parks' small items)
function ypLater(g, f) {
  if (!g.userData.ypQ) {
    g.userData.ypQ = [];
    YPQ.push(g);
  }
  g.userData.ypQ.push(f);
}
// pieces to make, spread over frames (ypPump, called from streamIn): at most ~1.5 ms a frame
const YPF = [];
function ypFlush() {
  if (!YPQ.length) return;
  for (const g of YPQ.splice(0)) {
    const q = g.userData.ypQ;
    g.userData.ypQ = null;
    if (q) for (const f of q) YPF.push([g, f]);
  }
}
function ypPump() {
  if (!YPF.length) return;
  WS.tg.push("pieces");
  const t0 = performance.now();
  while (YPF.length && performance.now() - t0 < 1.5) {
    const [g, f] = YPF.shift();
    if (inScene(g)) f();
  }
}
function ypMake(g, name, x, z, yaw, sc) {
  const o = kmodels[name].clone(true),
    w = new THREE.Group();
  w.add(o);
  w.scale.setScalar(sc);
  w.position.set(x, 0, z);
  w.rotation.y = yaw;
  w.userData.small = 1;
  w.visible = !FLYING && !SMH;
  g.add(w);
  return w;
}
// front yard: fence with a gate, side fences, path from the door to the gate, flower beds
function yard(g, id, lx, lz, face, inf, lat, rnd) {
  if (!inf || !kmodels["sub-fence"]) return;
  const fx = face[0],
    fz = face[1],
    rx = fz,
    rz = -fx,
    P = (a, b) => [lx + fx * a + rx * b, lz + fz * a + rz * b];
  const af = inf.dp,
    af2 = lat - 15.5,
    L = 2.4,
    wd = inf.wd + 1.4,
    yr = Math.atan2(-rz, rx),
    yf = Math.atan2(-fz, fx),
    n = Math.ceil(wd / L);
  for (let j = -n; j < n; j++) {
    const bc = (j + 0.5) * L;
    if (Math.abs(bc) < 2) continue;
    const [x, z] = P(af2, bc);
    yp(g, "sub-fence", x, z, yr, 5);
    ob(g, x, z, 0.9, id), (obstacles[obstacles.length - 1].sm = 1); // sm: hidden in the car, so a car passes
  }
  for (const sd of [-1, 1])
    for (let a = af2 - L / 2; a > af - 0.8; a -= L) {
      const [x, z] = P(a, sd * wd);
      yp(g, "sub-fence", x, z, yf, 5);
      ob(g, x, z, 0.9, id), (obstacles[obstacles.length - 1].sm = 1); // sm: hidden in the car, so a car passes
    }
  const stones = rnd() < 0.5,
    pk = stones ? "sub-path-stones-long" : "sub-path-long",
    pl = stones ? 4.4 : 3.2,
    ps = stones ? 11 : 8,
    py = Math.atan2(fx, fz);
  for (let a = af2 - pl / 2 + 0.3; a > af - pl / 2; a -= pl) {
    const [x, z] = P(a, 0);
    yp(g, pk, x, z, py, ps);
  }
  for (const sd of [-1, 1]) {
    let q = P(af + 1.3, sd * 3.4);
    yp(g, "sub-planter", q[0], q[1], yr, 5.5);
    q = P(af2 - 1.6, sd * (wd - 1.8));
    yp(g, "sub-planter", q[0], q[1], yr, 5.5);
  }
}
function sickAt(g, lx, lz) {
  if (REC) return;
  const x = g.position.x + lx,
    z = g.position.z + lz;
  // half of the sick people at the houses (fixed per spot, so it is the same every time the place is built)
  if (((Math.floor(x) * 73856093) ^ (Math.floor(z) * 19349663)) & 1) return;
  const m = human(0x7aa87a, true);
  m.position.set(x, 0, z);
  scene.add(m);
  const s = {
    m,
    hx: x,
    hz: z,
    tx: x,
    tz: z,
    t: 0,
    eat: 0,
    c: "poi:" + g.userData.id,
    sit: Math.random() < 0.4,
  };
  SURV.push(s);
  skinSurv(s);
}

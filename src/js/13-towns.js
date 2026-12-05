// ---- towns: buildings (Kenney City Kits) with parked cars and sick people ----
const NG = ["nat-g0", "nat-g1", "nat-g2"],
  NC = ["nat-c0", "nat-c1"],
  NA = ["nat-a0", "nat-a1", "nat-a2"];
const NXW = {
  "nat-y8": 3.6,
  "nat-y10": 2.2,
  "nat-y18": 3.3,
  "nat-y20": 3.6,
  "nat-y22": 3.6,
  "nat-y26": 3.5,
  "nat-y28": 3.5,
  "nat-y30": 3.5,
  "nat-y32": 3.3,
  "nat-y34": 3.3,
  "nat-y36": 3.3,
  "nat-y38": 2.9,
  "nat-y42": 5.9,
  "nat-y44": 2.9,
  "nat-y46": 2.2,
  "nat-y48": 5.9,
  "nat-y52": 2.2,
  "nat-y56": 3.5,
  "nat-y58": 5.6,
  "nat-y60": 3.5,
  "nat-y62": 5.6,
  "nat-y66": 5.6,
  "nat-y70": 3.5,
  "nat-y74": 3.5,
  "nat-y76": 2.4,
  "nat-y78": 2.2,
  "nat-y80": 5.9,
  "nat-y82": 5.9,
  "nat-y84": 5.9,
  "nat-y92": 3.5,
  "nat-y96": 2.2,
  "nat-y98": 3.5,
  "nat-y114": 3.5,
  "nat-y116": 3.5,
  "nat-y120": 2.3,
  "nat-y160": 6,
  "nat-y168": 3.5,
  "nat-y170": 5.9,
  "nat-y172": 3.6,
  "nat-y174": 3.5,
  "nat-y176": 3.5,
  "nat-y178": 2.2,
  "nat-y180": 3.5,
};
const NX = ["nat-x0", "nat-x1", "nat-x2", "nat-x3", "nat-x4", "nat-x5", "nat-x6", ...Object.keys(NXW)];
const TW = (nm) => (nm.startsWith("nat-c") ? 2.4 : 3.4);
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
    if (EXT[id]) {
      const hxw = ((face[0] ? s.z : s.x) * k) / 2,
        hzw = ((face[0] ? s.x : s.z) * k) / 2,
        st = 2.2,
        pt = (x, z) => ob(g, lx + x, lz + z, 1.4, id);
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
        pt = (x, z) => ob(g, lx + x, lz + z, 1.4, id);
      for (let x = -hxw + 1.2; x <= hxw - 1.2 + 0.01; x += st) {
        pt(x, -hzw + 1.2);
        pt(x, hzw - 1.2);
      }
      for (let z = -hzw + 1.2 + st; z < hzw - 1.2 - 0.01; z += st) {
        pt(-hxw + 1.2, z);
        pt(hxw - 1.2, z);
      }
      ob(g, lx, lz, Math.max(1.5, Math.min(hxw, hzw) * 0.55), id);
    }
  }
  return { wd: (s.x * k) / 2, dp: (s.z * k) / 2 };
}
function yp(g, name, x, z, yaw, sc) {
  if (!kmodels[name]) return null;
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
    ob(g, x, z, 1.3, id);
  }
  for (const sd of [-1, 1])
    for (let a = af2 - L / 2; a > af - 0.8; a -= L) {
      const [x, z] = P(a, sd * wd);
      yp(g, "sub-fence", x, z, yf, 5);
      ob(g, x, z, 1.3, id);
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
    z = g.position.z + lz,
    m = human(0x7aa87a, true);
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

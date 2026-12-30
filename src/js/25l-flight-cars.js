// ---- cars seen from the plane ----
// A real car is ~17 objects, far too many in flight. Nearer than 170 m each kind of car is one mesh drawn for all its cars at
// once (instances: at most 12 draw calls); from there to 700 m they are pictures (IMV, 25i-impostors.js), all in one draw call.
const FCR = { I: null, far: null, sig: "", M: 40, n: 0, nf: 0 };
// a car model as one geometry, 1 unit long, standing on y = 0
function fcGeo(name) {
  const m = kmodels[name].clone(true),
    P = [],
    N = [],
    U = [],
    v = new THREE.Vector3(),
    nm = new THREE.Matrix3();
  let mat = null;
  m.updateMatrixWorld(true);
  const z = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()).z;
  m.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
      p = g.attributes.position,
      n = g.attributes.normal,
      u = g.attributes.uv;
    mat = mat || o.material;
    nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      P.push(v.x / z, v.y / z, v.z / z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      N.push(v.x, v.y, v.z);
      U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  return [g, mat];
}
// made on the loading screen (25g-shader-warmup.js), so no flight pays for it
function fcInit() {
  if (FCR.I) return;
  FCR.I = new Map();
  for (const n in CARLEN) {
    if (!kmodels[n]) continue;
    const [g, mat] = fcGeo(n),
      m = new THREE.InstancedMesh(g, mat, FCR.M);
    m.count = 0;
    m.frustumCulled = false;
    m.visible = false;
    FCR.I.set(n, m);
    scene.add(m);
  }
}
const _fcm = new THREE.Matrix4(),
  _fcq = new THREE.Quaternion(),
  _fcp = new THREE.Vector3(),
  _fcs = new THREE.Vector3(),
  _fcy = new THREE.Vector3(0, 1, 0);
// once a frame in flight
function fcUpd() {
  if (!FLYING || !IMV.n) return;
  fcInit();
  for (const m of FCR.I.values()) {
    m.count = 0;
    if (m.__fl !== 0) m.layers.set((m.__fl = 0));
  }
  const cx = cam.position.x,
    cz = cam.position.z;
  FCR.n = 0;
  for (const v of VEH) {
    const dx = v.x - cx,
      dz = v.z - cz;
    if (dx * dx + dz * dz >= IMV.near * IMV.near) continue;
    const m = FCR.I.get(v.name);
    if (!m || m.count >= FCR.M) continue;
    _fcm.compose(_fcp.set(v.x, 0.05, v.z), _fcq.setFromAxisAngle(_fcy, v.th), _fcs.setScalar(v.len));
    m.setMatrixAt(m.count++, _fcm);
    FCR.n++;
  }
  for (const m of FCR.I.values()) {
    m.visible = m.count > 0;
    if (m.count) m.instanceMatrix.needsUpdate = true;
  }
  if (FCR.far) FCR.far.visible = true;
  // the pictures: made anew only when cars were added or taken away with a place
  if (FRN % 10 != 7) return;
  const L = [];
  let sig = VEH.length + ":";
  for (const v of VEH) {
    const e = IMV.e.get(v.name + "0");
    if (!e) continue;
    sig += Math.round(v.x) + "," + Math.round(v.z) + ";";
    const t = v.th / (2 * Math.PI);
    L.push([v.x, v.z, e.k * v.len, e.first + Math.min(0.998, t - Math.floor(t)), 0xffffff]);
  }
  if (sig === FCR.sig) return;
  FCR.sig = sig;
  if (FCR.far) {
    scene.remove(FCR.far);
    FCR.far.geometry.dispose();
  }
  FCR.far = impMesh(L, IMV);
  FCR.nf = L.length;
  if (FCR.far) {
    FCR.far.frustumCulled = false;
    scene.add(FCR.far);
  }
}
// on foot and in the car (the user, 26.12.2026: the cars jumped out while driving): the real cars are drawn to the camera's reach
// (120 / 165 m); past it the same instanced models stand in the far pass (25x, layer 2) at the same places, so a car is there from
// the moment its place is built. Called in farPass, each frame; only the cars in view
function fcFar() {
  if (FLYING || !FCR.I) return;
  for (const m of FCR.I.values()) m.count = 0;
  const c = cam.position,
    R0 = cam.far - 8,
    fx = -Math.sin(yaw),
    fz = -Math.cos(yaw);
  FCR.n = 0;
  for (const v of VEH) {
    if (v === VAN && DRIVE) continue;
    const dx = v.x - c.x,
      dz = v.z - c.z,
      d2 = dx * dx + dz * dz;
    if (d2 < R0 * R0 || d2 > 360000 || dx * fx + dz * fz < 0.45 * Math.sqrt(d2)) continue;
    const m = FCR.I.get(v.name);
    if (!m || m.count >= FCR.M) continue;
    _fcm.compose(_fcp.set(v.x, 0, v.z), _fcq.setFromAxisAngle(_fcy, v.th), _fcs.setScalar(v.len));
    m.setMatrixAt(m.count++, _fcm);
    FCR.n++;
  }
  for (const m of FCR.I.values()) {
    if (m.count) m.instanceMatrix.needsUpdate = true;
    if (m.__fl !== 2) m.layers.set((m.__fl = 2));
    m.visible = m.count > 0;
  }
}
// not on the ground outside: none of them
function fcHide() {
  if (FCR.I && !farOk()) for (const m of FCR.I.values()) m.visible = false;
  if (FCR.far) FCR.far.visible = false;
}

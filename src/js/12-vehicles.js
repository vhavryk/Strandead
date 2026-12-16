// ---- vehicles: every car in the world can be driven ----
const CARLEN = {
  ambulance: 5.4,
  police: 4.8,
  taxi: 4.6,
  sedan: 4.6,
  suv: 4.8,
  "hatchback-sports": 4.4,
  delivery: 6,
  truck: 6.4,
  "garbage-truck": 6.4,
  firetruck: 7,
  "tractor-shovel": 5.5,
  van: 5,
};
const CNAMES = ["sedan", "taxi", "suv", "hatchback-sports", "truck", "firetruck", "police"];
var USEDK = {},
  SPK = null;
function spawnCar(name, x, z, yaw, len, tag) {
  if (!kmodels[name]) return null;
  const vkey = SPK || (tag || "") + "|" + Math.round(x) + "|" + Math.round(z);
  if (!SPK && USEDK[vkey]) return null;
  len = len || CARLEN[name] || 5;
  const m = kmodels[name].clone(true),
    wh = [];
  m.traverse((o) => {
    if (o.name && o.name.indexOf("wheel") == 0) wh.push(o);
  });
  m.updateMatrixWorld(true);
  const sz = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()).z,
    k = len / Math.max(sz, 0.1),
    wl = [];
  for (const w of wh) {
    const p = new THREE.Group(),
      sp = new THREE.Group();
    p.position.copy(w.position);
    w.position.set(0, 0, 0);
    w.parent.add(p);
    p.add(sp);
    sp.add(w);
    wl.push({ p, sp, front: w.name.indexOf("front") >= 0 });
  }
  const g = new THREE.Group(),
    wrap = new THREE.Group();
  wrap.add(m);
  wrap.scale.setScalar(k);
  g.add(wrap);
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  scene.add(g);
  {
    // a new car beyond the show distance starts hidden (else it flashes until the next cull pass)
    const ddx = x - pl.position.x,
      ddz = z - pl.position.z;
    if (ddx * ddx + ddz * ddz >= (DRIVE ? 32400 : 4900)) {
      g.visible = false;
      g._far0 = 1;
    }
  }
  const v = {
    g,
    x,
    z,
    th: yaw,
    v: 0,
    wl,
    len,
    k,
    max: 50,
    c: tag,
    _far: g._far0 ? 1 : 0,
    used: 0,
    key: vkey,
    name,
    ob: { x, z, r: len / 2.3, c: tag },
  };
  v.ob.vh = v; // a car's own obstacle: the car you drive collides with its real shape (see driveUpd)
  obstacles.push(v.ob);
  VEH.push(v);
  return v;
}
// parked cars of a place just built: push each one off lamps, benches, fences, trees, houses and other cars it overlaps
function carsClear(tag) {
  for (const v of VEH) {
    if (v.c != tag || v.used) continue;
    for (let it = 0; it < 4; it++) {
      let moved = false;
      for (const o of obstacles) {
        if (o === v.ob || (o.n && o.n.t > 0)) continue;
        const dx = v.x - o.x,
          dz = v.z - o.z;
        if (Math.abs(dx) > 30 || Math.abs(dz) > 30) continue;
        const d = Math.hypot(dx, dz) || 0.01,
          mm = o.r + v.len * 0.42 + 0.2;
        if (d >= mm) continue;
        v.x = o.x + (dx / d) * mm;
        v.z = o.z + (dz / d) * mm;
        moved = true;
      }
      if (!moved) break;
    }
    v.g.position.set(v.x, 0, v.z);
    v.ob.x = v.x;
    v.ob.z = v.z;
  }
}
function carAt(g, name, lx, lz, yaw) {
  // police cars only in the centre (downtown), at the police station and the military base; elsewhere a sedan
  if (name == "police" && !/^(downtown|military|base)$/.test(g.userData.id)) name = "sedan";
  return spawnCar(name, g.position.x + lx, g.position.z + lz, yaw, 0, "poi:" + g.userData.id);
}
function startCars() {
  if (!VEH.some((v) => v.c == "start")) spawnCar("van", -978, 9, Math.PI / 2, 5, "start");
}
function placeTrucks() {
  if (VEH.some((v) => v.c == "trk")) return;
  const r = rng(777123);
  for (const nm of ["garbage-truck", "delivery"]) {
    let n = 0,
      tr = 0;
    while (n < 20 && tr++ < 600) {
      const sg = ROADS[Math.floor(r() * ROADS.length)],
        t = r(),
        x = sg[0] + (sg[2] - sg[0]) * t,
        z = sg[1] + (sg[3] - sg[1]) * t,
        hz = Math.abs(sg[2] - sg[0]) >= Math.abs(sg[3] - sg[1]),
        sd = r() < 0.5 ? -1 : 1,
        ox = hz ? 0 : sd * 3,
        oz = hz ? sd * 3 : 0,
        px = x + ox,
        pz = z + oz;
      if (
        (Math.abs(px) < 40 && Math.abs(pz) < 40) ||
        POIS.some((q) => Math.hypot(px - q.x, pz - q.z) < q.r) ||
        riverDist(px, pz) < RHW + 6
      )
        continue;
      if (spawnCar(nm, px, pz, hz ? (Math.PI / 2) * (sd > 0 ? 1 : 3) : sd > 0 ? 0 : Math.PI, 0, "trk")) n++;
    }
  }
}

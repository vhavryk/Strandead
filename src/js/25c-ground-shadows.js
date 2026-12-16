// ---- soft round shadows on the ground under trees, rocks, crystals, enemies, people and cars ----
// One instanced mesh for all of them (one draw call): a dark radial blob drawn flat just above the ground.
// Static things are re-collected every few frames, moving ones every frame; nothing beyond 90 m (inside the fog).
const GSH = { m: null, n: 0, t: 0, k: 0, MAX: 400, R2: 60 * 60 };
function gshInit() {
  if (GSH.m) return;
  const S = 64,
    cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d"),
    g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(0,0,0,0.6)");
  g.addColorStop(0.45, "rgba(0,0,0,0.42)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, S, S);
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(cv),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
    fog: true,
  });
  GSH.m = new THREE.InstancedMesh(geo, mat, GSH.MAX);
  GSH.m.frustumCulled = false;
  GSH.m.renderOrder = 1;
  GSH.m.count = 0;
  scene.add(GSH.m);
  GSH.d = new THREE.Object3D();
}
// is the object (and its parent) shown?
function gshShown(o) {
  return !!o && o.visible && (!o.parent || o.parent.visible);
}
function gshPut(x, y, z, w, l, a) {
  if (GSH.n >= GSH.MAX) return;
  const d = GSH.d;
  d.position.set(x, y + 0.12, z); // high enough over the ground (and roads) not to flicker into it from afar
  d.rotation.set(0, a || 0, 0);
  d.scale.set(w, 1, l);
  d.updateMatrix();
  GSH.m.setMatrixAt(GSH.n++, d.matrix);
}
function gshUpd() {
  gshInit();
  if (FLYING || QLOW) { // (none in the plane, none in Low quality)
    GSH.m.visible = false;
    return;
  }
  GSH.m.visible = true;
  if (GSH.k++ % 3 && !DRIVE) return; // every third frame on foot; every frame in the car (cars move too far in between)
  GSH.n = 0;
  const px = pl.position.x,
    pz = pl.position.z,
    near = (x, z) => (x - px) * (x - px) + (z - pz) * (z - pz) < GSH.R2;
  // trees, rocks and crystals: on foot only, within 45 m (from the car, at speed, the far ones shimmered against the
  // ground and made the trees look as if they twitched)
  if (!DRIVE)
  for (const n of nodes) {
    if (!n.m || (n.x - px) * (n.x - px) + (n.z - pz) * (n.z - pz) > 2025 || !gshShown(n.m)) continue;
    const k = n.bs || 1,
      r = n.type == "wood" ? 2.4 * k : n.type == "stone" ? 1.8 * k : 1.2;
    gshPut(n.x, n.m.position.y, n.z, r * 2, r * 2);
  }
  // enemies
  for (const f of foes) {
    if (f.dead || !f.m || !gshShown(f.m)) continue;
    const p = f.m.position;
    if (!near(p.x, p.z)) continue;
    const r = 0.9 * Math.max(1, f.m.scale.x);
    gshPut(p.x, p.y, p.z, r * 2, r * 2);
  }
  // survivors and story characters
  for (const L of [SURV, NPCS])
    for (const q of L) {
      if (!q.m || !gshShown(q.m)) continue;
      const p = q.m.position;
      if (near(p.x, p.z)) gshPut(p.x, p.y, p.z, 1.4, 1.4);
    }
  // cars: a long soft oval along the car
  for (const v of VEH) {
    if (!v.g || !gshShown(v.g)) continue;
    const p = v.g.position,
      L = v.len || 4.5;
    if (near(p.x, p.z)) gshPut(p.x, p.y, p.z, L * 0.62, L * 1.12, v.g.rotation.y);
  }
  GSH.m.count = GSH.n;
  GSH.m.instanceMatrix.needsUpdate = true;
}

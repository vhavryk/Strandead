// ---- the real trees in batches (31.12.2026, with the woods of polya-flight): all trees of one kind are one InstancedMesh, one draw call;
// before, each tree in view was one. The trees stay in the scene as they were (they lean, fall, sink), but their meshes are on layer 31,
// which the camera does not draw; right before drawing the places of those in view are copied into the batches ----
const TB = { M: new Map(), n: 0 };
// a tree's mesh leaves the ordinary drawing (kskin, 02)
function tbAdd(n) {
  n.tb = [];
  n.m.traverse((o) => {
    if (!o.isMesh) return;
    o.layers.set(31);
    n.tb.push(o);
  });
}
function tbUpd() {
  const M = TB.M;
  for (const b of M.values()) b.n = 0;
  TB.n = 0;
  if (!FLYING && cam.position.y > -100) {
    // the view from above: a tree is left out when it is wholly beside it, behind it or past the camera's reach. Looking up or down
    // the corners of the picture reach further to the side
    const a = cam.rotation.y,
      fx = -Math.sin(a),
      fz = -Math.cos(a),
      p = Math.abs(cam.rotation.x) + 0.35, // (+ the slope of a hill, hillCam)
      th = Math.tan((cam.fov * Math.PI) / 360),
      dn = Math.cos(p) - th * Math.sin(p),
      h = dn > 0.15 ? Math.atan((th * cam.aspect) / dn) : 0,
      ch = Math.cos(h),
      sh = Math.sin(h),
      lim = farOk() ? cam.far : cam.far * 1.5, // (no pictures: to the corners of the view)
      cx = cam.position.x,
      cz = cam.position.z;
    for (const n of nodes) {
      if (!n.tb || !n.m.visible) continue;
      const dx = n.x - cx,
        dz = n.z - cz,
        R = 3.2 * (n.bs || 1) + 1,
        f = dx * fx + dz * fz;
      if (dx * dx + dz * dz > (lim + R) * (lim + R)) continue; // (past it its picture stands there, 25x)
      if (h && (f < -R || Math.abs(dx * fz - dz * fx) * ch - f * sh > R)) continue;
      let q = n.m,
        vis = true;
      while (q.parent) {
        q = q.parent;
        if (!q.visible) vis = false;
      }
      if (!vis || q !== scene) continue;
      TB.n++;
      for (const o of n.tb) {
        const k = o.geometry.id * 65536 + o.material.id;
        let b = M.get(k);
        if (!b || b.n >= b.cap) {
          const cap = b ? b.cap * 2 : 64,
            m = new THREE.InstancedMesh(o.geometry, o.material, cap);
          m.frustumCulled = false;
          m.matrixAutoUpdate = false;
          m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          if (b) {
            m.instanceMatrix.array.set(b.m.instanceMatrix.array.subarray(0, b.n * 16));
            scene.remove(b.m);
            b.m.dispose();
          }
          scene.add(m);
          b = { m, cap, n: b ? b.n : 0 };
          M.set(k, b);
        }
        b.m.instanceMatrix.array.set(o.matrixWorld.elements, b.n * 16);
        b.n++;
      }
    }
  }
  for (const b of M.values()) {
    b.m.count = b.n;
    b.m.visible = b.n > 0;
    if (b.n) b.m.instanceMatrix.needsUpdate = true;
  }
}

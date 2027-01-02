// ---- the real trees in batches (31.12.2026, with the woods of polya-flight): all trees of one kind are one InstancedMesh, one draw call;
// before, each tree in view was one. The trees stay in the scene as they were (they lean, fall, sink), but their meshes are on layer 31,
// which the camera does not draw; right before drawing the places of those in view are copied into the batches ----
const TB = { M: new Map(), N: new Map(), n: 0, d: new THREE.Vector3(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), o: new THREE.Matrix4(), w: new THREE.Matrix4() };
// ---- a simpler copy of a tree further off (the user's own LODs of the trees of polya-flight, 1.1.2027; pf-*_1, tools/tree_lods.py): the tree
// itself to TL.A metres from the eye, then the copy, then its picture (25x, 25i). One gives way to the other pixel by pixel in TL.T seconds,
// never both in one pixel; in flight over 20 m. (First at 25 and 60 m, with a third shape, in 0.35 s: from the car one saw the trees change) ----
const TL = { A: 70, T: 1, M: new Map(), f: 0, t: 0 };
// the two shapes of the tree with this geometry; all in the same measure, so one matrix does for all
function tlGeo(geo) {
  let L = TL.M.get(geo);
  if (L) return L;
  const one = (nm) => {
    let g = null;
    if (kmodels[nm]) kmodels[nm].traverse((o) => o.isMesh && (g = o.geometry));
    return g;
  };
  for (const nm in PFW)
    if (one(nm) === geo) {
      L = [geo, one(nm + "_1")];
      if (L[1]) TL.M.set(geo, L); // (else: not loaded yet)
      else L = null;
      break;
    }
  return L || [geo, geo];
}
// a tree's mesh leaves the ordinary drawing (kskin, 02)
function tbAdd(n) {
  n.tb = [];
  n.m.traverse((o) => {
    if (!o.isMesh) return;
    o.layers.set(31);
    n.tb.push(o);
  });
}
// one more tree into its batch: el = its place, 16 numbers
// fd < 1: it is just taking the place of its picture or of another copy; below 0: it is giving way, -fd of it is gone
// far: into the far pass on the ground (25x)
function tbPut(geo, mat, el, fd, far = 0) {
  if (fd < 1) mat = pfMat(1);
  const k = (geo.id * 65536 + mat.id) * 2 + far;
  let b = TB.M.get(k);
  if (!b || b.n >= b.cap) {
    const cap = b ? b.cap * 2 : 64,
      m = new THREE.InstancedMesh(geo, mat, cap);
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    if (far) m.layers.set(2);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (fd < 1) (m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3)).setUsage(THREE.DynamicDrawUsage);
    if (b) {
      if (fd < 1) m.instanceColor.array.set(b.m.instanceColor.array.subarray(0, b.n * 3));
      m.instanceMatrix.array.set(b.m.instanceMatrix.array.subarray(0, b.n * 16));
      scene.remove(b.m);
      b.m.dispose();
    }
    scene.add(m);
    b = { m, cap, n: b ? b.n : 0 };
    TB.M.set(k, b);
  }
  b.m.instanceMatrix.array.set(el, b.n * 16);
  if (fd < 1) b.m.instanceColor.array[b.n * 3] = fd;
  b.n++;
}
const tbKey = (x, z) => Math.round(x * 5) * 4e6 + Math.round(z * 5);
function tbUpd() {
  const M = TB.M;
  for (const b of M.values()) b.n = 0;
  TB.n = 0;
  const now = performance.now() / 1000,
    lst = Math.min(0.1, now - TL.t) / TL.T;
  TL.t = now;
  // where the pictures begin: 200 m in flight, 180 in the car (past the reach of its near view), 130 on foot (200 for all before, the user's dump of
  // 2.1.2027: the far pass had 126 000 triangles instead of 53 000 and a frame on foot was a third longer). It moves there, 60 m a second
  const nt = FLYING ? 200 : DRIVE ? 180 : 130;
  IMT.near += Math.max(-1, Math.min(1, nt - IMT.near));
  TL.f++;
  if (cam.position.y > -100) {
    // the view from above: a tree is left out when it is wholly beside it, behind it or past the reach. Looking up or down
    // the corners of the picture reach further to the side
    const d = TB.d.set(0, 0, -1).applyQuaternion(cam.quaternion),
      l = Math.hypot(d.x, d.z) || 1,
      fx = d.x / l,
      fz = d.z / l,
      p = Math.abs(Math.asin(Math.max(-1, Math.min(1, d.y)))) + 0.35, // (+ the slope of a hill, hillCam)
      th = Math.tan((cam.fov * Math.PI) / 360),
      dn = Math.cos(p) - th * Math.sin(p),
      h = dn > 0.15 ? Math.atan((th * cam.aspect) / dn) : 0,
      ch = Math.cos(h),
      sh = Math.sin(h),
      // the real trees (nodes) to the camera's reach; past it, or where none stands yet, the same models straight from the list of the
      // fields and the parks, to IMT.near + BT metres, where they dissolve into their pictures (25i)
      NR = cam.far,
      FR = IMT.near + IMT.BT,
      cx = cam.position.x,
      cz = cam.position.z,
      out = (x, z, R, lim) => {
        const dx = x - cx,
          dz = z - cz,
          f = dx * fx + dz * fz,
          D = lim + R;
        return dx * dx + dz * dz > D * D || (h && (f < -R || Math.abs(dx * fz - dz * fx) * ch - f * sh > R));
      };
    // how much of a tree d metres off is there against its picture
    const share = (d) => Math.min(1, (FR - d) / IMT.BT);
    if (FLYING) {
      // (there are no nodes in flight)
      if (IMT.n)
        treesRound(cx, cz, FR, (x, z, nm, s, q) => {
          if (out(x, z, 3.2 * s + 4, FR)) return;
          const d = Math.hypot(x - cx, z - cz),
            fd = share(d);
          if (fd <= 0) return;
          TB.n++;
          TB.o.compose(TB.p.set(x, 0, z), TB.q.setFromAxisAngle(YB.up, (q * Math.PI) / 2), TB.s.setScalar(s));
          const u = Math.max(0, Math.min(1, (Math.hypot(d, cam.position.y) - TL.A + 10) / 20));
          for (const [geo, mat, t] of ybParts(nm, treeW(nm))) {
            const L = tlGeo(geo),
              el = TB.w.multiplyMatrices(TB.o, t).elements;
            if (u < 1) tbPut(L[0], mat, el, u > 0 ? -u : fd);
            if (u > 0) tbPut(L[1], mat, el, u < 1 ? u : fd);
          }
        });
    } else {
      const N = TB.N; // the real trees by place
      N.clear();
      for (const n of nodes) {
        if (!n.tb) continue;
        if (n.kd) N.set(tbKey(n.x, n.z), n);
        n.dr = 0;
        if (!n.m.visible || out(n.x, n.z, 3.2 * (n.bs || 1) + 1, NR)) continue;
        let q = n.m,
          vis = true;
        while (q.parent) {
          q = q.parent;
          if (!q.visible) vis = false;
        }
        if (!vis || q !== scene) continue;
        n.dr = 1;
        TB.n++;
        // the tree or its copy: 5 m nearer before it goes back. Just come into view or half a picture: at once
        const lo = n.lo || 0,
          w = Math.hypot(n.x - cx, n.z - cz) > TL.A - lo * 5 ? 1 : 0;
        if (n.lf !== TL.f - 1) (n.lo = w), (n.lt = 1);
        else if (n.lt < 1) n.lt += lst;
        else if (w !== lo) (n.lp = lo), (n.lo = w), (n.lt = 0.001);
        n.lf = TL.f;
        for (const o of n.tb) {
          const L = tlGeo(o.geometry),
            el = o.matrixWorld.elements;
          if (n.lt < 1) tbPut(L[n.lp], o.material, el, -n.lt), tbPut(L[n.lo], o.material, el, n.lt);
          else tbPut(L[n.lo], o.material, el, 1);
        }
      }
      if (IMT.n && farOk())
        treesRound(cx, cz, FR, (x, z, nm, s, q) => {
          const R = 3.2 * s + 1;
          if (out(x, z, R, FR)) return;
          const d = Math.hypot(x - cx, z - cz),
            fd = share(d);
          if (fd <= 0) return;
          // (a tree on the border of the two passes is in both: the near one ends at the camera's reach, hard)
          const far = d + R > NR - 3,
            n = d - R < NR + 60 ? N.get(tbKey(x, z)) : null;
          if (n && n.t > 0) return; // (cut down)
          const near = d - R < NR && !(n && n.dr);
          if (!far && !near) return;
          TB.n++;
          TB.o.compose(TB.p.set(x, 0, z), TB.q.setFromAxisAngle(YB.up, (q * Math.PI) / 2), TB.s.setScalar(s));
          for (const [geo, mat, t] of ybParts(nm, treeW(nm))) {
            const g = tlGeo(geo)[d > TL.A ? 1 : 0],
              el = TB.w.multiplyMatrices(TB.o, t).elements;
            if (far) tbPut(g, mat, el, fd, 1);
            if (near) tbPut(g, mat, el, fd);
          }
        });
    }
  }
  for (const b of M.values()) {
    b.m.count = b.n;
    b.m.visible = b.n > 0;
    if (b.n) b.m.instanceMatrix.needsUpdate = true;
    if (b.n && b.m.instanceColor) b.m.instanceColor.needsUpdate = true;
  }
}

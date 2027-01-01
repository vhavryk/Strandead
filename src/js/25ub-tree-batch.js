// ---- the real trees in batches (31.12.2026, with the woods of polya-flight): all trees of one kind are one InstancedMesh, one draw call;
// before, each tree in view was one. The trees stay in the scene as they were (they lean, fall, sink), but their meshes are on layer 31,
// which the camera does not draw; right before drawing the places of those in view are copied into the batches ----
const TB = { M: new Map(), n: 0, d: new THREE.Vector3(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), o: new THREE.Matrix4(), w: new THREE.Matrix4() };
// ---- simpler copies of a tree further off (the user's own LODs of the trees of polya-flight, 1.1.2027; pf-*_1 and _2, tools/tree_lods.py): the
// tree itself to TL.A metres from the eye, its first copy to TL.B, then the second, then its picture (25x, 25i). One gives way to the other
// pixel by pixel in TL.T seconds, never both in one pixel; in flight over 6 m ----
const TL = { A: 25, B: 60, T: 0.35, M: new Map(), f: 0, t: 0 };
// the three shapes of the tree with this geometry; all in the same measure, so one matrix does for all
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
      L = [geo, one(nm + "_1"), one(nm + "_2")];
      if (L[1] && L[2]) TL.M.set(geo, L); // (else: not loaded yet)
      else L = null;
      break;
    }
  return L || [geo, geo, geo];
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
function tbPut(geo, mat, el, fd) {
  if (fd < 1) mat = pfMat(1);
  const k = geo.id * 65536 + mat.id;
  let b = TB.M.get(k);
  if (!b || b.n >= b.cap) {
    const cap = b ? b.cap * 2 : 64,
      m = new THREE.InstancedMesh(geo, mat, cap);
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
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
function tbUpd() {
  const M = TB.M;
  for (const b of M.values()) b.n = 0;
  TB.n = 0;
  const now = performance.now() / 1000,
    lst = Math.min(0.1, now - TL.t) / TL.T;
  TL.t = now;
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
      // on the ground: past it stands its picture (25x); no pictures: to the corners of the view. In flight: as near as the pictures
      // give way (IMT.near, 25i), 8 m overlap
      lim = FLYING ? IMT.near + 8 : farOk() ? cam.far : cam.far * 1.5,
      fo = farOk() && !!IMT.n,
      cx = cam.position.x,
      cz = cam.position.z,
      out = (x, z, R) => {
        const dx = x - cx,
          dz = z - cz,
          f = dx * fx + dz * fz,
          D = lim + (FLYING ? 0 : R);
        return dx * dx + dz * dz > D * D || (h && (f < -R || Math.abs(dx * fz - dz * fx) * ch - f * sh > R));
      };
    if (FLYING) {
      // the trees near the plane are real ones (the user, 31.12.2026: "the trees jump": a picture has only 8 sides, and flying past at
      // 25 m one saw them change). There are no nodes in flight: straight from the list of the fields and the parks
      if (IMT.n)
        treesRound(cx, cz, lim, (x, z, nm, s, q) => {
          if (out(x, z, 3.2 * s + 4)) return;
          TB.n++;
          // (where it takes the picture's place it is 2 % smaller, as the pictures come out, and grows to its size over 40 m)
          TB.o.compose(TB.p.set(x, 0, z), TB.q.setFromAxisAngle(YB.up, (q * Math.PI) / 2), TB.s.setScalar(s * (1 - 0.02 * Math.max(0, Math.min(1, (Math.hypot(x - cx, z - cz) - 80) / 40)))));
          const fd = Math.min(1, (IMT.near + 8 - Math.hypot(x - cx, z - cz)) / 16),
            d3 = Math.hypot(x - cx, z - cz, cam.position.y),
            l = d3 < (TL.A + TL.B) / 2 ? 0 : 1, // which of the two borders is the nearer one
            u = Math.max(0, Math.min(1, (d3 - (l ? TL.B : TL.A) + 3) / 6));
          for (const [geo, mat, t] of ybParts(nm, treeW(nm))) {
            const L = tlGeo(geo),
              el = TB.w.multiplyMatrices(TB.o, t).elements;
            if (u < 1) tbPut(L[l], mat, el, u > 0 ? -u : fd);
            if (u > 0) tbPut(L[l + 1], mat, el, u < 1 ? u : fd);
          }
        });
    } else
      for (const n of nodes) {
        if (!n.tb || !n.m.visible || out(n.x, n.z, 3.2 * (n.bs || 1) + 1)) continue;
        // its share against its picture (farHide, 25x). Not known: its picture still stands there; or there is none: shown after 2 s
        let fd = 1;
        if (fo && n.kd) {
          if (n.fd === undefined && Math.hypot(n.x - cx, n.z - cz) < lim - 25) n.fc = (n.fc || 0) + 1;
          fd = n.fd === undefined ? (n.fc > 120 ? 1 : 0) : n.fd;
          if (!fd) continue;
        }
        let q = n.m,
          vis = true;
        while (q.parent) {
          q = q.parent;
          if (!q.visible) vis = false;
        }
        if (!vis || q !== scene) continue;
        TB.n++;
        // which copy: 2 m further before it goes back. Just come into view or half a picture: at once
        const d = Math.hypot(n.x - cx, n.z - cz),
          lo = n.lo || 0,
          w = d > TL.B + (lo > 1 ? -2 : 0) ? 2 : d > TL.A + (lo > 0 ? -2 : 0) ? 1 : 0;
        if (n.lf !== TL.f - 1 || fd < 1) (n.lo = w), (n.lt = 1);
        else if (n.lt < 1) n.lt += lst;
        else if (w !== lo) (n.lp = lo), (n.lo = w), (n.lt = 0.001);
        n.lf = TL.f;
        for (const o of n.tb) {
          const L = tlGeo(o.geometry),
            el = o.matrixWorld.elements;
          if (n.lt < 1) tbPut(L[n.lp], o.material, el, -n.lt), tbPut(L[n.lo], o.material, el, n.lt);
          else tbPut(L[n.lo], o.material, el, fd);
        }
      }
  }
  for (const b of M.values()) {
    b.m.count = b.n;
    b.m.visible = b.n > 0;
    if (b.n) b.m.instanceMatrix.needsUpdate = true;
    if (b.n && b.m.instanceColor) b.m.instanceColor.needsUpdate = true;
  }
}

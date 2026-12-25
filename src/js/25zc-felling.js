// ---- a felled tree falls, a stone breaks into pieces (the user, 25.12.2026; before, they got smaller with each blow and were
// gone in one frame after the last one) ----
// The tree goes over away from the axe (or the way the car drives), slowly at first, hits the ground with leaves and dust,
// lies a moment and sinks, as the killed aliens do. It is taken at once (nodeTaken): nobody bumps into a falling tree
const FELL = { l: [], T: 1, CAR: 0.5, LIE: 0.5, SINK: 0.9, LEAN: 0.035, c: new Map(), st: [], sg: null, q: new THREE.Quaternion(), a: new THREE.Vector3(), b: null };
// the way the tree goes over: the axis for the direction dx, dz
function fellAxis(o, dx, dz) {
  const l = Math.hypot(dx, dz) || 1;
  return o.set(dz / l, 0, -dx / l);
}
function treeFell(n, dx, dz, car) {
  const m = n.m;
  if (!n.q0) n.q0 = m.quaternion.clone();
  n.wob = 0;
  // how wide the crown is: so deep it has to sink
  const b = FELL.b || (FELL.b = new THREE.Box3());
  b.setFromObject(m);
  const f = { n, t: 0, ax: fellAxis(new THREE.Vector3(), dx, dz), dx, dz, p0: m.position.clone(), w: new THREE.Vector3(), y: m.position.y, T: car ? FELL.CAR : FELL.T, h: b.max.y - b.min.y, r: Math.min(b.max.x - b.min.x, b.max.z - b.min.z) / 2, a0: n.ln || 0, hit: false, s: null };
  // it turns round the foot of its trunk, which is not always where the model has its zero
  const L = treeLook(n);
  if (L.c)
    m.traverse((o) => {
      if (o.isMesh && o.material.map) o.localToWorld(f.w.copy(L.c)).sub(m.position);
    });
  FELL.l.push(f);
  n.ln = 0;
  if (car) return;
  f.s = stumpPut(f);
  sfx("timber");
}
// what a kind of tree looks like, worked out at the first one felled: the colours of its leaves and its bark (from the palette
// picture) and how thick the trunk is at the ground, as a part of the height
function treeLook(n) {
  let L = FELL.c.get(n.kd);
  if (!L) {
    L = { lf: 0x5f8f3a, bk: 0x7a5434, r: 0.03, c: null };
    try {
      n.m.traverse((o) => {
        const im = o.isMesh && o.material.map && o.material.map.image;
        if (!im) return;
        const p = o.geometry.attributes.position,
          u = o.geometry.attributes.uv;
        let hi = 0,
          lo = 0,
          r = 0;
        for (let i = 1; i < p.count; i++) {
          if (p.getY(i) > p.getY(hi)) hi = i;
          if (p.getY(i) < p.getY(lo)) lo = i;
        }
        const y0 = p.getY(lo),
          h = p.getY(hi) - y0;
        // the foot of the trunk: its middle (not always where the model has its zero) and how wide it is
        let cx = 0,
          cz = 0,
          c = 0;
        const foot = (f) => {
          for (let i = 0; i < p.count; i++) if (p.getY(i) < y0 + h * 0.02) f(p.getX(i), p.getZ(i));
        };
        foot((x, z) => ((cx += x), (cz += z), c++));
        cx /= c || 1;
        cz /= c || 1;
        foot((x, z) => (r = Math.max(r, Math.hypot(x - cx, z - cz))));
        L.c = new THREE.Vector3(cx, y0, cz);
        const cv = document.createElement("canvas"),
          x = cv.getContext("2d"),
          at = (k) => {
            x.drawImage(im, Math.floor(u.getX(k) * im.width), Math.floor(u.getY(k) * im.height), 1, 1, 0, 0, 1, 1);
            const d = x.getImageData(0, 0, 1, 1).data;
            return (d[0] << 16) | (d[1] << 8) | d[2];
          };
        cv.width = cv.height = 1;
        L.lf = at(hi);
        // the bark: the mean colour of the corners of the trunk a little over the ground (dark at the foot, lighter further up),
        // without the green ones: on some trees the lowest leaves hang as low
        const V = [];
        for (let i = 0; i < p.count; i++) {
          const y = (p.getY(i) - y0) / h;
          if (y > 0.015 && y < 0.25 && Math.hypot(p.getX(i) - cx, p.getZ(i) - cz) <= r * 1.6) V.push(i);
        }
        const Q = [],
          st = Math.max(1, Math.floor(V.length / 40)),
          red = (q) => ((q >> 16) & 255) > ((q >> 8) & 255);
        for (let i = 0; i < V.length; i += st) Q.push(at(V[i]));
        const B = Q.some(red) ? Q.filter(red) : [at(lo)],
          ch = (k) => Math.round(B.reduce((a, q) => a + ((q >> k) & 255), 0) / B.length);
        L.bk = (ch(16) << 16) | (ch(8) << 8) | ch(0);
        if (r > 0) L.r = Math.min(0.08, r / h);
      });
    } catch (e) {}
    FELL.c.set(n.kd, L);
  }
  return L;
}
// the tint of the place on that colour, k times as bright
function fellTint(n, c, k) {
  let t = null;
  n.m.traverse((o) => {
    if (o.isMesh && o.material.map) t = o.material.color;
  });
  return new THREE.Color(c).multiply(t || new THREE.Color(1, 1, 1)).multiplyScalar(k);
}
// the stump: it stands while the tree lies (the trunk of the model has no end: one looked into it)
function stumpPut(f) {
  let m = FELL.st.find((q) => !q.visible);
  if (!m) {
    if (FELL.st.length >= 6) return null;
    if (!FELL.sg) {
      const g = new THREE.CylinderGeometry(0.98, 1.12, 1, 8).toNonIndexed(),
        n = g.attributes.normal,
        C = [];
      g.computeVertexNormals();
      for (let i = 0; i < n.count; i++) C.push(...(n.getY(i) > 0.9 ? [1.5, 1.75, 2.1] : [1, 1, 1])); // the cut is lighter
      g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
      FELL.sg = g;
    }
    m = new THREE.Mesh(FELL.sg, new THREE.MeshLambertMaterial({ vertexColors: true }));
    scene.add(m);
    FELL.st.push(m);
  }
  const L = treeLook(f.n),
    r = L.r * f.h * 1.04;
  m.material.color.copy(fellTint(f.n, L.bk, 1));
  m.scale.set(r, r * 1.5, r);
  m.position.set(f.p0.x + f.w.x, f.y + r * 0.75, f.p0.z + f.w.z);
  m.visible = true;
  return m;
}
function fellUpd(dt) {
  const F = FELL;
  for (let i = F.l.length - 1; i >= 0; i--) {
    const f = F.l[i],
      m = f.n.m;
    f.t += dt;
    const k = Math.min(1, f.t / f.T),
      q = f.t - f.T;
    let a = f.a0 + (1.53 - f.a0) * Math.pow(k, 2.6); // slowly at first
    if (q > 0 && q < 0.22) a -= 0.06 * Math.sin((q / 0.22) * Math.PI); // it springs up once
    F.q.setFromAxisAngle(f.ax, a);
    m.quaternion.copy(F.q).multiply(f.n.q0);
    m.position.copy(f.p0).add(f.w).sub(F.a.copy(f.w).applyQuaternion(F.q));
    if (q >= 0 && !f.hit) {
      f.hit = true;
      fellHit(f);
    }
    const s = (q - F.LIE) / F.SINK;
    if (s > 0) {
      m.position.y -= (f.r + 0.4) * s * s;
      if (f.s) f.s.position.y = f.y + f.s.scale.x * 0.75 - f.s.scale.y * s * s;
    }
    if (s >= 1) {
      if (f.s) f.s.visible = false;
      m.visible = false;
      m.position.copy(f.p0);
      m.quaternion.copy(f.n.q0);
      F.l.splice(i, 1);
    }
  }
}
// the crown hits the ground: leaves, dust, a thud and a short shake
function fellHit(f) {
  const l = Math.hypot(f.dx, f.dz) || 1,
    ux = f.dx / l,
    uz = f.dz / l,
    lf = fellTint(f.n, treeLook(f.n).lf, 0.5).getHex(), // (a bit glows by itself about twice as bright as its colour: 09)
    d = Math.hypot(f.n.x - pl.position.x, f.n.z - pl.position.z);
  if (d > 60) return;
  for (let i = 0; i < 26; i++) {
    const a = f.h * (0.25 + 0.75 * Math.random()),
      b = (Math.random() - 0.5) * 2 * f.r * (a > f.h * 0.45 ? 1 : 0.2),
      leaf = i < 18;
    bit(f.n.x + ux * a - uz * b, 0.3 + (leaf ? Math.random() * f.r * 0.8 : 0), f.n.z + uz * a + ux * b, (Math.random() - 0.5) * 5, 1.5 + Math.random() * 3.5, (Math.random() - 0.5) * 5, 0.5 + Math.random() * 0.4, leaf ? 2.4 : 3.2, leaf ? lf : 0x5c5038, leaf ? 7 : 5, 1.2, 0.35);
  }
  sfx("thud");
  if (d < 25) {
    SHK = Math.max(SHK, 0.03 * (1 - d / 25));
    vib(20);
  }
}
// ---- pieces of a stone or a crystal: they fly apart, bounce once, lie and shrink away; one instanced mesh, drawn only while there
// are any ----
const CHK = { MAX: 60, n: 0, m: null, p: [], q: new THREE.Quaternion(), M: new THREE.Matrix4(), P: new THREE.Vector3(), S: new THREE.Vector3(), a: new THREE.Vector3(), C: { stone: [0x7a7f95, 0x8b8ea0, 0x6a6c80], crystal: [0x6a86e6, 0x5a66d2, 0x86a4f2] } };
function chkInit() {
  if (CHK.m) return;
  // a lump with flat faces: a ball of 20 faces, its corners pushed in and out
  const g = new THREE.IcosahedronGeometry(1, 0),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      k = 0.78 + 0.3 * Math.abs(Math.sin(x * 12.9 + y * 7.3 + z * 4.1));
    p.setXYZ(i, x * k, y * k * 0.85, z * k);
  }
  g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), CHK.MAX);
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CHK.MAX * 3), 3);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.count = 0;
  m.visible = false;
  scene.add(m);
  CHK.m = m;
  for (let i = 0; i < CHK.MAX; i++) CHK.p.push({ t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, sy: 1, r: 0, w: 0, ax: new THREE.Vector3(0, 1, 0), c: new THREE.Color() });
}
// num pieces of node n, away from the hero and to the sides (not into his face); v: how fast they go
function stoneBits(n, num, v) {
  if (!CHK.m) chkInit();
  const k = n.bs || 1,
    cr = n.type == "crystal",
    C = CHK.C[cr ? "crystal" : "stone"],
    a0 = Math.atan2(n.z - pl.position.z, n.x - pl.position.x);
  for (let i = 0; i < num && CHK.n < CHK.MAX; i++) {
    const q = CHK.p[CHK.n++],
      a = a0 + ((i + Math.random()) / num - 0.5) * 3.9;
    q.t = 1.1 + Math.random() * 0.25;
    q.x = n.x + Math.cos(a) * 0.5 * k;
    q.z = n.z + Math.sin(a) * 0.5 * k;
    q.y = n.m.position.y + (0.4 + Math.random() * 0.6) * k;
    q.vx = Math.cos(a) * v * (0.7 + Math.random() * 0.6);
    q.vz = Math.sin(a) * v * (0.7 + Math.random() * 0.6);
    q.vy = v * (0.9 + Math.random() * 0.6);
    q.s = (cr ? 0.22 : 0.34) * k * (num > 3 ? 1 + Math.random() * 0.35 : 0.55);
    q.sy = cr ? 1.9 : 1;
    q.r = Math.random() * 6;
    q.w = (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 6);
    q.ax.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    q.c.setHex(C[(Math.random() * 3) | 0]);
  }
}
function stoneUpd(dt) {
  const C = CHK;
  if (!C.m || (!C.n && !C.m.visible)) return;
  for (let i = 0; i < C.n; i++) {
    const q = C.p[i];
    q.t -= dt;
    if (q.t <= 0) {
      C.p[i] = C.p[--C.n]; // gone: the last one takes its place
      C.p[C.n] = q;
      i--;
      continue;
    }
    q.vy -= 15 * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.z += q.vz * dt;
    q.r += q.w * dt;
    const fl = q.s * 0.7;
    if (q.y < fl) {
      q.y = fl;
      q.vy = q.vy < -2 ? -q.vy * 0.35 : 0;
      q.vx *= 0.55;
      q.vz *= 0.55;
      q.w *= 0.4;
    }
    const s = q.s * Math.min(1, q.t / 0.3);
    C.M.compose(C.P.set(q.x, q.y, q.z), C.q.setFromAxisAngle(q.ax, q.r), C.S.set(s, s * q.sy, s));
    C.M.toArray(C.m.instanceMatrix.array, i * 16);
    q.c.toArray(C.m.instanceColor.array, i * 3);
  }
  C.m.count = C.n;
  C.m.visible = C.n > 0;
  C.m.instanceMatrix.needsUpdate = C.m.instanceColor.needsUpdate = true;
}

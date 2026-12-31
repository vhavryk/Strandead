// ---- alien ship ----
let shipCore = null,
  SHIPFOES = 0,
  SHIPPREV = false;
// the 6 capsules with people in every nest (key = nest index * 6 + i), used by the endgame rescue
var NPODM = new Map();
// the capsule of the nests: "Scifi Pod" by Quaternius (CC0), 5.8 m high, in the colours of the nest: the shell, the glass and
// the glowing parts as three geometries, shared by all capsules
const NPODS = { k: 1.6, y: 1.04, g: null, m: null, on: null, off: null };
function nestPod() {
  if (NPODS.g || !kmodels["nest-pod"]) return NPODS.g;
  const C = { Main: 0x6a5488, DarkGrey: 0x35264a, DarkAccent: 0x41206a },
    Q = { sh: stPile(), gl: stPile(), lit: stPile() },
    v = new THREE.Vector3(),
    n3 = new THREE.Matrix3();
  kmodels["nest-pod"].updateMatrixWorld(true);
  kmodels["nest-pod"].traverse((o) => {
    if (!o.isMesh) return;
    const n = o.material.name,
      q = n == "Glass" ? Q.gl : n == "Accent" ? Q.lit : Q.sh,
      c = stRGB(C[n] || 0xffffff, 1),
      e = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
      P = e.attributes.position,
      N = e.attributes.normal;
    n3.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).multiplyScalar(NPODS.k);
      q.P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize();
      q.N.push(v.x, v.y, v.z);
      q.C.push(c[0], c[1], c[2]);
    }
  });
  // a disc of light under the person and one over him
  for (const [y, s] of [[NPODS.y - 0.02, 1], [4.72, -1]])
    for (let i = 0; i < 14; i++) {
      const p = (j) => [Math.cos((j * 6.2832) / 14) * 0.96, y, Math.sin((j * 6.2832) / 14) * s * 0.96];
      stTri(Q.lit, [0, y, 0], p(i + 1), p(i), [1, 1, 1]);
    }
  // two posts at the back: they carry the top when the glass is broken
  for (const s of [-1, 1]) stBx(Q.sh, 0.16, 4, 0.16, s * 0.72, 2.88, -0.52, C.DarkGrey);
  const geo = (q) => {
    const e = new THREE.BufferGeometry();
    e.setAttribute("position", new THREE.Float32BufferAttribute(q.P, 3));
    e.setAttribute("normal", new THREE.Float32BufferAttribute(q.N, 3));
    e.setAttribute("color", new THREE.Float32BufferAttribute(q.C, 3));
    return e;
  };
  NPODS.m = new THREE.MeshLambertMaterial({ vertexColors: true });
  NPODS.on = new THREE.MeshBasicMaterial({ color: 0x7aff9a });
  NPODS.off = new THREE.MeshBasicMaterial({ color: 0x3a2a4a });
  return (NPODS.g = { sh: geo(Q.sh), gl: geo(Q.gl), lit: geo(Q.lit) });
}
// a broken capsule: no glass, nobody in it, its light is out
function podOpen(pm) {
  pm.gl.visible = pm.hm.visible = false;
  if (NPODS.g) pm.rod.material = NPODS.off;
}
// the heart of a nest: a cat's eye (Poly by Google), 6.4 m, that looks to +z. Its turns: eyeUpd
const EYEM = {
  ball: new THREE.MeshPhongMaterial({ color: 0x241530, emissive: 0x0c0414, flatShading: true, shininess: 30 }),
  iris: new THREE.MeshPhongMaterial({ color: 0xffb020, emissive: 0xb05a00, flatShading: true, shininess: 60 }),
  // its stand and the columns
  column: new THREE.MeshPhongMaterial({ color: 0x5c3478, emissive: 0x24093a, flatShading: true, shininess: 30 }),
  metal: new THREE.MeshPhongMaterial({ color: 0x3c2f4e, emissive: 0x0c0414, flatShading: true, shininess: 30 }),
  glow: new THREE.MeshPhongMaterial({ color: 0xff7a24, emissive: 0x8a3408, flatShading: true, shininess: 30 }),
};
function eyeCore() {
  const o = G();
  if (!kmodels["ic-eye"]) {
    A(o, Ic(3.2), 0xff4a2a, 0, 0, 0, 0xc02a10); // (the models are still loading)
    return o;
  }
  const e = kmodels["ic-eye"].clone(true);
  e.traverse((m) => {
    if (m.isMesh) m.material = EYEM[m.material.name] || EYEM.ball;
  });
  e.scale.setScalar(3.2 / 98);
  o.add(e);
  o.rotation.order = "YXZ";
  return o;
}
// the 8 columns round the eye (Kenney's column-thin, 1.1 m wide), h metres high, as two meshes: the feet and the shafts.
// Only the shaft is stretched
function nestCols(g, h) {
  if (!kmodels["ic-column"]) return;
  const K = 2.75;
  kmodels["ic-column"].updateMatrixWorld(true);
  kmodels["ic-column"].traverse((m) => {
    if (!m.isMesh) return;
    const shaft = m.material.name == "column",
      q = m.geometry.toNonIndexed().attributes,
      n = q.position.count,
      P = new Float32Array(n * 24),
      N = new Float32Array(n * 24),
      y0 = 0.4 * K;
    for (let i = 0, o = 0; i < 8; i++) {
      const a = (i / 8) * 6.283,
        c = Math.cos(a),
        s = Math.sin(a);
      for (let e = 0; e < n; e++, o += 3) {
        const x = q.position.getX(e) * K,
          y = q.position.getY(e),
          z = q.position.getZ(e) * K,
          nx = q.normal.getX(e),
          nz = q.normal.getZ(e);
        P[o] = (6.5 + x) * c - z * s;
        P[o + 1] = shaft ? y0 + y * (h - y0) : y * K;
        P[o + 2] = (6.5 + x) * s + z * c;
        N[o] = nx * c - nz * s;
        N[o + 1] = q.normal.getY(e);
        N[o + 2] = nx * s + nz * c;
      }
    }
    const b = new THREE.BufferGeometry();
    b.setAttribute("position", new THREE.BufferAttribute(P, 3));
    b.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    g.add(new THREE.Mesh(b, shaft ? EYEM.column : EYEM.metal));
  });
}
// it follows the hero who is under the dome; alone it looks round slowly
function eyeUpd(o, dt) {
  o.getWorldPosition(_wv);
  const dx = pl.position.x - _wv.x,
    dz = pl.position.z - _wv.z,
    d = Math.hypot(dx, dz),
    see = !FLYING && !INSIDE && d < o.userData.r + 3,
    ty = see ? Math.atan2(dx, dz) : 0.9 * Math.sin(T * 0.35) + T * 0.05,
    tx = see ? Math.atan2(_wv.y - pl.position.y - 1.5, Math.max(d, 4)) : 0.12 * Math.sin(T * 0.5);
  let a = ty - o.rotation.y;
  a = Math.atan2(Math.sin(a), Math.cos(a));
  const q = 1 - Math.exp(-dt * (see ? 5 : 1)),
    mx = (see ? 3 : 0.6) * dt; // at most 3 radians a second: half a turn takes about a second
  o.rotation.y += Math.max(-mx, Math.min(mx, a * q));
  o.rotation.x += (tx - o.rotation.x) * q;
}
function domeNest(g, id, S, SH) {
  S = S || 1;
  SH = SH || 1;
  let core;
  const R0 = 34 * S,
    gap = -0.6;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.283;
    let da = Math.atan2(Math.sin(a - gap), Math.cos(a - gap));
    if (Math.abs(da) < 0.3) continue;
    const x = Math.cos(a) * R0,
      z = Math.sin(a) * R0,
      w = A(g, Bx(11 * S, 7 * SH, 2 * S), 0x2a1d38, x, 3.5 * SH, z, 0x1a0a28);
    w.rotation.y = -(a + Math.PI / 2);
    // close along the 2 m thick wall (two big circles stopped everybody 2.5-4 m before it)
    for (let o = -4.8; o < 5; o += 1.6)
      ob(g, x + Math.cos(a + Math.PI / 2) * o * S, z + Math.sin(a + Math.PI / 2) * o * S, 1.25 * S, id);
  }
  const roof = new THREE.Mesh(
    new THREE.SphereGeometry(34 * S, 18, 8, 0, 6.283, 0, 1.5708),
    M(0x3a2a4a, 0x180a28),
  );
  roof.material = roof.material.clone();
  roof.material.side = THREE.DoubleSide; // seen from inside too (the sky showed through)
  roof.material.fog = false; // from inside the roof is 40-60 m away: the light fog made it look like open sky
  roof.scale.y = 0.32 * SH;
  roof.position.y = 7 * SH;
  g.add(roof);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(34 * S, 1, 6, 28), M(0x9a4aff, 0x6a1aff));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 7 * SH;
  g.add(rim);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.3,
      x = Math.cos(a) * 19 * S,
      z = Math.sin(a) * 19 * S;
    const yw = Math.PI / 2 - a + Math.PI, // the front looks to the core
      PM = nestPod();
    const gl = new THREE.Mesh(
      PM ? PM.gl : Cy(1, 1, 3.9, 10),
      new THREE.MeshPhongMaterial({
        color: 0x7aff9a,
        transparent: true,
        opacity: 0.3,
        flatShading: true,
        emissive: 0x1a6a3a,
        depthWrite: false,
      }),
    );
    gl.position.set(x, PM ? 0 : 2.9, z);
    gl.rotation.y = yw;
    g.add(gl);
    let hm = null;
    try {
      const ks = SMODELS.filter((k) => kmodels[k]);
      if (ks.length) {
        hm = hum(ks[i % ks.length], Math.min(1.92, survH(x, z)), "idle", 0.6);
        hm.position.set(x, NPODS.y, z);
        hm.rotation.y = yw;
      }
    } catch (e) {
      hm = null;
    }
    if (!hm) {
      hm = human(0xc9d6a8, true);
      hm.scale.setScalar(0.85);
      hm.position.set(x, NPODS.y, z);
      hm.rotation.z = 0.1;
    }
    g.add(hm);
    // rod: the green strips and the light over and under the person
    const rod = PM ? new THREE.Mesh(PM.lit, NPODS.on) : A(g, Cy(1.2, 1.4, 0.9, 10), 0x2a1d38, x, 0.45, z);
    if (PM) {
      const sh = new THREE.Mesh(PM.sh, NPODS.m);
      for (const m of [sh, rod]) {
        m.position.set(x, 0, z);
        m.rotation.y = yw;
        g.add(m);
      }
      sh.castShadow = true;
    }
    ob(g, x, z, 1.4, id);
    {
      const ni = NESTS.findIndex((q) => q.id == id),
        key = ni * 6 + i;
      if (ni >= 0) {
        NPODM.set(key, { gl, hm, rod });
        if (window.POD && POD.freed[key]) podOpen(NPODM.get(key)); // already freed
      }
    }
  }
  // the stand: a landing pad (Kay Lousberg, tools/nest_base.py), 10.4 m wide, 2.1 m high
  const bs = kmodels["ic-eyebase"];
  if (bs) {
    const o = bs.clone(true);
    o.traverse((m) => {
      if (m.isMesh) m.material = EYEM[m.material.name] || EYEM.metal;
    });
    g.add(o);
  } else A(g, Cy(5, 5.2, 2.1, 12), 0x2a1d38, 0, 1.05, 0); // (the models are still loading)
  core = eyeCore();
  core.position.set(0, 5.2, 0);
  core.userData.r = R0; // the eye sees a hero who comes into the dome
  g.add(core);
  ob(g, 0, 0, 4.8, id);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283;
    if (!kmodels["ic-column"]) A(g, Cy(0.5, 0.5, 8, 6), 0x4a2a5a, Math.cos(a) * 6.5, 4, Math.sin(a) * 6.5, 0x2a0a3a);
    ob(g, Math.cos(a) * 6.5, Math.sin(a) * 6.5, 0.6, id);
  }
  // the columns go up to the dome (its roof is made of flat pieces: the first ring lies at 11.25 degrees from the top)
  nestCols(g, 7 * SH + 0.32 * SH * R0 * (1 - 0.0192 * Math.min(1, 6.5 / (0.195 * R0))));
  return core;
}
function buildShip(g) {
  const n = NESTS.find((q) => q.id == "ship");
  if (n && !n.alive && Q.s >= 16) {
    nestRuins(g, 1);
    return;
  }
  shipCore = domeNest(g, "ship");
}
// a blown-up nest: crater and broken wall blocks lying around the ring
function nestRuins(g, S) {
  A(g, Cy(30 * S, 32 * S, 0.4, 18), 0x1c1a20, 0, 0.2, 0);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.283 + Math.sin(i * 7.3) * 0.08,
      R0 = 34 * S + Math.sin(i * 3.1) * 3 * S,
      w = A(g, Bx(5 * S + Math.abs(Math.sin(i * 5.7)) * 4 * S, 1.2 * S, 2 * S), 0x2a1d38, Math.cos(a) * R0, 0.6 * S, Math.sin(a) * R0, 0x1a0a28);
    w.rotation.set(Math.sin(i * 2.3) * 0.25, -(a + Math.PI / 2) + Math.sin(i * 4.1) * 0.5, Math.sin(i * 1.7) * 0.3);
  }
}

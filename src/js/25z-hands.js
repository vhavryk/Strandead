// ---- hands: every weapon and tool is held by one or two hands (the user, 25.12.2026) ----
// A hand is made here from numbers, no model: a palm in a fingerless glove, four fingers and a thumb that bend by
// themselves round a bar of radius r (a grip, a handle, a barrel), flat faces, colours in the corners. HNDS says for each
// held thing where that bar is, which way it runs and on which side of it the palm lies. Both hands of a thing are one
// mesh. The sleeves are apart (HND.arm): each frame they go from the wrist to an elbow that keeps its place under the
// camera, so the arms bend when the axe swings or a gun kicks (hndUpd, before the weapon is drawn, 01)
const HND = { M: {}, arm: [], mat: null, SKIN: 0x9e806a, GLOVE: 0x4c4037, CUFF: 0x222936, SLEEVE: 0x3a475e };
// in the space of the tool group: x to the LEFT on the screen, y up, z forward.
// h: 1 right hand, -1 left; c: the middle of the bar in the hand; t: along the bar towards the thumb; n: from the palm to the bar;
// r: radius of the bar; s: size (width of the palm); z: how far along the palm the bar lies (0 wrist .. 1 knuckles);
// y: the hand turned on the bar by so many degrees, the fingers more forward along it (a rifle lies across the palm);
// tf: the thumb lies along the bar (1) or goes round it (0); f: the first finger's three angles (a trigger);
// e: the elbow in the space of the camera (x right, y up, z back);
// st: a straight wrist: the sleeve goes on in the line of the hand and turns from it to the elbow by at most so many degrees
// (without it the sleeve always points to the elbow: right for the hands under a barrel, but the axe turns 110 degrees in a chop)
const HNDS = {
  rifle: [{ h: -1, c: [-0.5, -0.25, 1.5], t: [0, 0, 1], n: [-0.7, 0.7, 0], y: 50, r: 0.2, s: 0.56, tf: 0.25, e: [0.1, -1.4, -0.7] }],
  shotgun: [
    { h: -1, c: [-0.83, -0.31, 2.05], t: [-0.176, 0, 0.984], n: [-0.7, 0.7, 0], y: 50, r: 0.24, s: 0.66, tf: 0.25, e: [0.15, -1.6, -0.8] },
    { h: 1, c: [-0.63, -0.36, 0.78], t: [-0.17, 0.3, 0.94], n: [0.8, -0.6, 0], y: 55, r: 0.2, s: 0.48, e: [1.2, -1.0, 0.2] },
  ],
  pistol: [
    { h: 1, c: [0.74, -1.25, 4.5], t: [0.15, 1, 0.1], n: [1, 0, 0.3], r: 0.34, s: 1.4, e: [0.42, -1.9, -1.5] },
    { h: -1, c: [0.78, -1.4, 4.65], t: [-0.15, 1, 0.1], n: [-1, 0, 0.3], r: 0.56, s: 1.4, e: [-0.42, -1.9, -1.5] },
  ],
  // the palm on the right, the fingers round the handle to the left, the thumb up along it; the handle lies aslant in the hand (y),
  // so the wrist stays nearly straight, and the palm is turned 40 degrees to the eye (user, 30.12.2026); its elbow moves with the chop (25zd)
  axe: [{ h: 1, c: [-0.27, 0.27, 1.35], t: [0, 0, 1], n: [0.087, 0.996, 0], y: 55, r: 0.12, s: 0.5, st: 26, e: [1.15, -1.25, 0] }],
  magnet: [
    { h: 1, c: [0, -0.02, 0.5], t: [0, 0.85, 0.5], n: [1, 0, 0], r: 0.07, s: 0.27, e: [0.8, -0.9, 0.1] },
    { h: -1, c: [0, -0.05, 1.12], t: [0, 0, 1], n: [-0.6, 0.8, 0], y: 50, r: 0.1, s: 0.34, tf: 0.3, e: [0.0, -1.2, -0.3] },
  ],
  mine: [
    { h: 1, c: [0.5, 0.17, 0.62], t: [-1, 0, 0], n: [0, 1, 0], r: 0.17, s: 0.38, e: [0.5, -1.1, 0] },
    { h: -1, c: [1.01, 0.17, 0.62], t: [1, 0, 0], n: [0, 1, 0], r: 0.17, s: 0.38, e: [-0.5, -1.1, 0] },
  ],
  rocket: [{ h: -1, c: [-0.76, 0.15, 1.6], t: [-0.05, 0, 1], n: [-0.45, 0.9, 0], y: 65, r: 0.46, s: 0.85, tf: 0.1, e: [-0.1, -1.2, 0.1] }],
  harv: [{ h: 1, c: [-0.07, 0.1, 0.3], t: [0, 0, 1], n: [0.4, 0.9, 0], y: 30, r: 0.125, s: 0.4, e: [1.1, -1.0, 0.2] }],
  saw: [{ h: -1, c: [0.19, 0.2, -0.05], t: [0, 1, 0], n: [-1, 0, 0.1], r: 0.028, s: 0.2, e: [-0.1, -1.0, 0.1] }], // (on the bow handle, sawFix in 08)
  melee: [{ h: 1, c: [0, 0, 0.3], t: [0, 0, 1], n: [0.25, 0.95, 0], y: 40, r: 0.08, s: 0.36, e: [0.9, -1.0, 0.1] }], // (old saves: a sword, a spear)
};
const HNV = (a) => new THREE.Vector3(a[0], a[1], a[2]);
// a ring of 8 corners (a box with cut corners) round c, half as wide as w along u, half as high as h along v
function hndRing(c, u, v, w, h) {
  const b = 0.38 * Math.min(w, h),
    p = (x, y) => c.clone().addScaledVector(u, x).addScaledVector(v, y);
  return [p(w, b - h), p(w, h - b), p(w - b, h), p(b - w, h), p(-w, h - b), p(-w, b - h), p(b - w, -h), p(w - b, -h)];
}
// faces between rings; col[i]: the colour from ring i to the next; the ends are closed
function hndTube(out, R, col) {
  const tri = (a, b, c, k) => {
    out.P.push(a, b, c);
    out.C.push(k);
  };
  for (let i = 0; i < R.length - 1; i++)
    for (let j = 0; j < 8; j++) {
      const a = R[i][j],
        b = R[i][(j + 1) % 8],
        c = R[i + 1][(j + 1) % 8],
        d = R[i + 1][j];
      tri(a, b, c, col[i]);
      tri(a, c, d, col[i]);
    }
  for (let j = 1; j < 7; j++) {
    tri(R[0][0], R[0][j + 1], R[0][j], col[0]);
    const e = R[R.length - 1];
    tri(e[0], e[j], e[j + 1], col[R.length - 2]);
  }
}
// a finger through the points J (4 of them), half as wide as w and half as high as h: two rings at each joint, so a bend is
// round; up(i): which way its back looks on piece i; the glove ends at the part g of the first piece
function hndFinger(out, J, w, h, up, g) {
  const D = [];
  for (let i = 0; i < 3; i++) D.push(J[i + 1].clone().sub(J[i]).normalize());
  const at = (p, i, kw, kh) => {
      const v = up(i),
        q = v.clone().addScaledVector(D[i], -v.dot(D[i])).normalize();
      return hndRing(p, new THREE.Vector3().crossVectors(q, D[i]), q, w * kw, h * kh);
    },
    R = [],
    col = [],
    put = (r, c) => (R.push(r), col.push(c)),
    L = J[1].distanceTo(J[0]);
  put(at(J[0].clone().addScaledVector(D[0], -0.14), 0, 1.1, 1.12), HND.GLOVE);
  put(at(J[0].clone().addScaledVector(D[0], L * g), 0, 1.13, 1.16), HND.GLOVE);
  put(at(J[0].clone().addScaledVector(D[0], L * g + 0.01), 0, 0.96, 0.96), HND.SKIN);
  for (let i = 1; i < 3; i++) {
    const a = Math.min(0.11, 0.035 + h * Math.tan(Math.min(1.2, Math.acos(Math.max(-1, Math.min(1, D[i - 1].dot(D[i])))) / 2)) * 0.75),
      k = i == 1 ? 1 : 0.94;
    put(at(J[i].clone().addScaledVector(D[i - 1], -a), i - 1, k, k), HND.SKIN);
    put(at(J[i].clone().addScaledVector(D[i], a), i, k, k), HND.SKIN);
  }
  put(at(J[3].clone().addScaledVector(D[2], -0.07), 2, 0.86, 0.84), HND.SKIN);
  put(at(J[3], 2, 0.6, 0.5), HND.SKIN);
  hndTube(out, R, col);
}
// one hand into out, in the space of the tool group; notes in q where its wrist is (w), which way its back looks (b) and
// where a forearm in line with the hand goes (k)
function hndMake(out, q) {
  const X0 = new THREE.Vector3(1, 0, 0),
    r = q.r / q.s,
    PT = 0.2, // half the thickness of the palm
    zh = q.z === undefined ? 0.74 : q.z,
    hy = -(PT + r), // the bar in the hand's own space: x to the thumb, y out of the back of the hand, z to the fingers
    o = { P: [], C: [] },
    GL = HND.GLOVE,
    Y0 = new THREE.Vector3(0, 1, 0),
    pr = (x, y, z, w, h) => hndRing(new THREE.Vector3(x, y, z), X0, Y0, w, h);
  hndTube(
    o,
    [
      pr(0, 0, -0.27, 0.13, 0.1), // the bare wrist, it ends inside the cuff
      pr(0, 0, -0.2, 0.235, 0.17),
      pr(0, 0, -0.04, 0.3, 0.2),
      pr(0, 0, -0.05, 0.345, 0.235), // the glove
      pr(0, 0, 0.08, 0.36, 0.23),
      pr(0.03, 0, 0.4, 0.46, 0.215),
      pr(0.01, 0.01, 0.82, 0.505, 0.195),
      pr(0, 0.012, 1.04, 0.49, 0.155),
    ],
    [HND.SKIN, HND.SKIN, GL, GL, GL, GL, GL],
  );
  // a piece of a finger from point p touches the bar on its far side: which way it goes (angle from z towards y).
  // In a turned hand (y) the bar lies aslant: at the first finger it is nearer the fingertips than at the little one
  const zx = (x) => zh + x * Math.tan(((q.y || 0) * Math.PI) / 180),
    way = ({ x, y, z }, R, sg) => {
      const c = zx(x) - z,
        a = Math.atan2(hy - y, c),
        d = Math.hypot(hy - y, c);
      return a + sg * Math.asin(Math.min(1, R / d));
    },
    lim = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
  [
    [0.375, 0.99, 0.118, 0.115, [0.47, 0.3, 0.22]],
    [0.125, 1.03, 0.122, 0.12, [0.51, 0.33, 0.23]],
    [-0.125, 1.0, 0.118, 0.115, [0.48, 0.31, 0.22]],
    [-0.367, 0.93, 0.106, 0.1, [0.39, 0.24, 0.2]],
  ].forEach(([x, z, w, h, L], n) => {
    const J = [new THREE.Vector3(x, 0.01, z)];
    let a = 0;
    for (let i = 0; i < 3; i++) {
      const p = J[i];
      if (n == 0 && q.f) a = (q.f[i] * Math.PI) / 180;
      else {
        let b = way(p, r + h + 0.01, 1);
        if (b > a + 1.2) b -= 2 * Math.PI; // (past the back of the bar the angle starts again from the other end)
        a = lim(b, a - [1.5, 1.85, 1.25][i], i ? a : 0.15);
      }
      J.push(new THREE.Vector3(x, p.y + Math.sin(a) * L[i], p.z + Math.cos(a) * L[i]));
    }
    hndFinger(o, J, w, h, (i) => new THREE.Vector3().crossVectors(J[i + 1].clone().sub(J[i]), X0), 0.62);
  });
  {
    // the thumb: its root is in the palm; round the bar the other way than the fingers, or along it (tf)
    const J = [new THREE.Vector3(0.2, -0.05, 0.12)],
      tf = q.tf || 0;
    let a = 0;
    for (let i = 0; i < 3; i++) {
      const p = J[i];
      a = way(p, r + 0.135, -1);
      if (!i) a = lim(a, -1.3, -0.3);
      const d = new THREE.Vector3([0.75, 0.25, -0.2][i], Math.sin(a), Math.cos(a)).normalize();
      if (i) d.multiplyScalar(1 - tf).add(new THREE.Vector3(tf, 0, 0)).normalize();
      J.push(p.clone().addScaledVector(d, [0.5, 0.41, 0.31][i]));
    }
    hndFinger(
      o,
      J,
      0.135,
      0.125,
      (i) => {
        const m = J[i].clone().add(J[i + 1]).multiplyScalar(0.5);
        return new THREE.Vector3(i ? 0 : 0.8, m.y - hy, m.z - zx(m.x));
      },
      0.98,
    );
  }
  const T = HNV(q.t).normalize(),
    N = HNV(q.n);
  N.addScaledVector(T, -N.dot(T)).normalize();
  if (q.y) {
    const F = new THREE.Vector3().crossVectors(N, T).multiplyScalar(q.h),
      a = (q.y * Math.PI) / 180;
    T.multiplyScalar(Math.cos(a)).addScaledVector(F, -Math.sin(a));
  }
  const X = T.clone().multiplyScalar(q.h),
    Y = N.clone().negate(),
    Z = new THREE.Vector3().crossVectors(X, Y),
    c = HNV(q.c),
    go = (p) =>
      c
        .clone()
        .addScaledVector(X, p.x * q.h * q.s)
        .addScaledVector(Y, (p.y - hy) * q.s)
        .addScaledVector(Z, (p.z - zh) * q.s);
  for (let i = 0; i < o.P.length; i += 3) {
    const t = [go(o.P[i]), go(o.P[i + 1]), go(o.P[i + 2])];
    if (q.h < 0) t.reverse(); // the left hand is the right one in a mirror
    out.P.push(...t);
    out.C.push(o.C[i / 3]);
  }
  q.w = go(new THREE.Vector3(0, 0, -0.2));
  q.b = Y;
  q.k = Z.clone().negate();
}
function hndMesh(o) {
  const n = o.P.length,
    p = new Float32Array(n * 3),
    k = new Float32Array(n * 3),
    c = new THREE.Color();
  o.P.forEach((v, i) => {
    v.toArray(p, i * 3);
    c.setHex(o.C[(i / 3) | 0]).toArray(k, i * 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  g.setAttribute("color", new THREE.BufferAttribute(k, 3));
  g.computeVertexNormals(); // (no shared corners: each face has its own light)
  HND.mat = HND.mat || new THREE.MeshLambertMaterial({ vertexColors: true });
  const m = new THREE.Mesh(g, HND.mat);
  m.frustumCulled = false;
  return m;
}
// the sleeve: from the wrist (0) along z to the elbow and past it, in palm widths; a cuff, then the cloth, wider and wider
function hndArm() {
  const X = new THREE.Vector3(1, 0, 0),
    Y = new THREE.Vector3(0, 1, 0),
    R = [
      [-0.13, 0.365, 0.285],
      [0.32, 0.38, 0.3],
      [0.33, 0.405, 0.325],
      [0.6, 0.44, 0.37],
      [1.5, 0.47, 0.4],
      [3, 0.54, 0.47],
      [8, 0.66, 0.58],
    ].map(([z, w, h]) => hndRing(new THREE.Vector3(0, 0, z), X, Y, w, h)),
    o = { P: [], C: [] };
  hndTube(o, R, [HND.CUFF, HND.CUFF, HND.SLEEVE, HND.SLEEVE, HND.SLEEVE, HND.SLEEVE]);
  return hndMesh(o);
}
// the hands of a thing (made once), under the tool group: they move with it
function hndOf(k) {
  if (HND.M[k] || !HNDS[k]) return HND.M[k];
  const o = { P: [], C: [] };
  for (const q of HNDS[k]) {
    q.v0 = o.P.length; // this hand's corners in the mesh
    hndMake(o, q);
    q.v1 = o.P.length;
  }
  tool.add((HND.M[k] = hndMesh(o)));
  while (HND.arm.length < 2) {
    const a = hndArm();
    a.matrixAutoUpdate = false;
    a.visible = false;
    WSC.add(a);
    HND.arm.push(a);
  }
  return HND.M[k];
}
const HNA = [0, 1, 2, 3].map(() => new THREE.Vector3());
// sleeve i to the hand q, which stands in the space of the matrix M (s: how much that space is scaled; dy: the elbow so much lower)
function hndSleeve(i, q, M, s, dy) {
  const a = HND.arm[i],
    w = HNA[0],
    d = HNA[1],
    x = HNA[2],
    y = HNA[3];
  if (!a) return;
  a.visible = true;
  w.copy(q.w).applyMatrix4(M);
  d.set(q.e[0], q.e[1] - (dy || 0), q.e[2]).sub(w).normalize();
  if (q.st !== undefined) {
    x.copy(q.k).transformDirection(M);
    const b = Math.acos(Math.max(-1, Math.min(1, d.dot(x)))),
      m = (q.st * Math.PI) / 180;
    if (b > m) d.multiplyScalar(Math.sin(m)).addScaledVector(x, Math.sin(b - m)).normalize();
  }
  y.copy(q.b).transformDirection(M);
  x.crossVectors(y, d).normalize();
  y.crossVectors(d, x);
  s *= q.s;
  a.matrix.makeBasis(x, y, d);
  a.matrix.scale(y.set(s, s, s)).setPosition(w);
  a.matrixWorldNeedsUpdate = true;
}
// each frame, right before the held thing is drawn: which hands show, and the sleeves from the wrists to the elbows
function hndUpd() {
  const cur = tool.visible ? heldKey() : null,
    m = cur && hndOf(cur),
    us = HM.g && HM.g.visible; // the left hand has the medkit or the can (25za)
  let n = 0;
  for (const k in HND.M) HND.M[k].visible = HND.M[k] === m;
  if (m) {
    const L = HNDS[cur];
    let r = null;
    tool.updateMatrix(); // (the held things' scene has no transform of its own: this is its place in the world too)
    for (let i = 0; i < L.length; i++) {
      if (us && L[i].h < 0) continue;
      r = L[i];
      hndSleeve(n++, r, tool.matrix, tool.scale.x, HM.dy);
    }
    m.visible = !!r;
    if (us && r) m.geometry.setDrawRange(r.v0, r.v1 - r.v0);
    else m.geometry.setDrawRange(0, Infinity);
  }
  if (us) hndSleeve(n++, HNDU[HM.use], HM.g.matrix, 1);
  for (let i = 0; i < HM.F.length; i++) if (HM.F[i].visible) hndSleeve(n++, HNDF[i], HM.F[i].matrix, 1);
  if (CAB.on) for (let i = 0; i < 2; i++) hndSleeve(n++, HNDW[i], CAB.wh.matrix, 1); // the hands on the wheel (25zb)
  for (; n < HND.arm.length; n++) HND.arm[n].visible = false;
}

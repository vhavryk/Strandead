// ---- the axe: held upright on the right, chops in turn from the right, from the left and from above (the user, 25.12.2026,
// after a picture of another game). The damage still lands at swing = 0.6, so speed and strength are as they were ----
// A pose: g = where the hand is, h = along the handle to the head, b = where the edge looks (all in the space of the camera:
// x right, y up, z back). The hand turns round the handle by itself: the palm looks to the left while the axe is upright (P) and
// up while it lies forward (U), so the arm always comes from the lower right, whichever way the edge looks
const AXE = {
  n: 2, // the chop now: 0 from the right, 1 from the left, 2 from above
  p: 1, // how far it was in the last frame
  P: new THREE.Vector3(-0.8, 0.45, 0.4),
  U: new THREE.Vector3(0.2, 1, 0.1),
  R: new THREE.Matrix4(), // the hand's turn round the handle
  REST: { g: [0.86, -0.46, -1.2], h: [0.02, 1, -0.1], b: [-0.6, 0, -0.8] },
  // up: drawn back; hit: the blow; end: where it runs out
  CHOP: [
    {
      up: { g: [0.85, -0.32, -1.0], h: [0.8, 0.62, 0.05], b: [-0.45, 0.6, -0.65] },
      hit: { g: [0.36, -0.36, -1.15], h: [-0.3, 0.36, -0.88], b: [-0.92, -0.2, 0.25] },
      end: { g: [-0.12, -0.42, -1.05], h: [-0.93, 0.2, -0.3], b: [-0.3, -0.1, 0.95] },
    },
    {
      up: { g: [0.1, -0.36, -1.0], h: [-0.8, 0.6, -0.1], b: [0.45, 0.6, -0.65] },
      hit: { g: [0.3, -0.36, -1.15], h: [-0.3, 0.38, -0.87], b: [0.95, -0.15, -0.35] },
      end: { g: [0.72, -0.4, -1.05], h: [0.66, 0.3, -0.68], b: [0.7, -0.1, 0.7] },
    },
    {
      up: { g: [0.55, -0.08, -1.0], h: [0.12, 0.86, 0.5], b: [-0.1, 0.5, -0.86] },
      hit: { g: [0.34, -0.36, -1.15], h: [-0.26, 0.36, -0.9], b: [-0.1, -0.98, -0.2] },
      end: { g: [0.34, -0.5, -1.12], h: [-0.24, -0.06, -0.97], b: [-0.05, -0.99, 0.06] },
    },
  ],
};
const AXV = [0, 1, 2, 3].map(() => new THREE.Vector3()),
  AXM = new THREE.Matrix4(),
  AXQ = new THREE.Quaternion();
// the turn of the tool group for a pose: in its own space the handle runs along z and the edge looks to (1, -1, 0)
function axeQ(k) {
  if (k.q) return k.q;
  const z = new THREE.Vector3(...k.h).normalize(),
    b = new THREE.Vector3(...k.b),
    o = Math.SQRT1_2;
  b.addScaledVector(z, -b.dot(z)).normalize();
  const c = new THREE.Vector3().crossVectors(z, b);
  AXM.makeBasis(b.clone().multiplyScalar(o).addScaledVector(c, o), b.clone().multiplyScalar(-o).addScaledVector(c, o), z);
  return (k.q = new THREE.Quaternion().setFromRotationMatrix(AXM));
}
function axeAnim(p) {
  const A = AXE,
    q = HNDS.axe[0];
  if (p < A.p - 0.3) A.n = (A.n + 1) % 3;
  A.p = p;
  const C = A.CHOP[A.n],
    oc = (t) => 1 - Math.pow(1 - t, 3),
    ss = (t) => t * t * (3 - 2 * t);
  let a = A.REST,
    b = A.REST,
    t = 0;
  if (p < 0.26) (b = C.up), (t = ss(p / 0.26));
  else if (p < 0.3) a = b = C.up;
  else if (p < 0.4) (a = C.up), (b = C.hit), (t = Math.pow((p - 0.3) / 0.1, 2));
  else if (p < 0.54) (a = C.hit), (b = C.end), (t = oc((p - 0.4) / 0.14));
  else if (p < 1) (a = C.end), (t = ss((p - 0.54) / 0.46));
  AXQ.copy(axeQ(a)).slerp(axeQ(b), t);
  tool.quaternion.copy(AXQ);
  const c = AXV[0].set(q.c[0], q.c[1], q.c[2]).multiplyScalar(tool.scale.x).applyQuaternion(AXQ);
  tool.position.set(a.g[0] + (b.g[0] - a.g[0]) * t, a.g[1] + (b.g[1] - a.g[1]) * t, a.g[2] + (b.g[2] - a.g[2]) * t).sub(c);
  // the palm's side seen from the axe, and the hand turned round the handle to it
  const up = Math.max(0, Math.min(1, (AXV[1].set(0, 0, 1).applyQuaternion(AXQ).y - 0.3) / 0.5)),
    w = AXV[1].copy(A.U).lerp(A.P, up).applyQuaternion(AXQ.conjugate()),
    r = Math.atan2(w.y, w.x) - Math.atan2(q.n[1], q.n[0]);
  A.R.makeRotationZ(r);
  A.R.setPosition(AXV[2].set(q.c[0], q.c[1], 0).sub(AXV[3].set(q.c[0], q.c[1], 0).applyMatrix4(A.R)));
}
// the hand's own place under the tool group (hndUpd): returns the matrix from the hand to the camera, for the sleeve
function axeHand(m) {
  m.matrixAutoUpdate = false;
  m.matrix.copy(AXE.R);
  m.matrixWorldNeedsUpdate = true;
  return AXM.multiplyMatrices(tool.matrix, AXE.R);
}

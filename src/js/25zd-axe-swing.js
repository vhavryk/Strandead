// ---- the axe: held upright on the right (after the user's picture, 25.12.2026), chops in turn from the right, from the left and
// from above, as a real arm does it (user: "as in real life"). The hand never turns on the handle: the edge looks where the
// knuckles look. A chop lies in one plane: the elbow leads, the axe lags behind the forearm (l), and the wrist brings it round at
// the end. In wood or stone the edge stays stuck for a moment. The damage still lands at swing = 0.6 ----
// All in the space of the camera (x right, y up, z back). M: where the edge goes at the blow, F: straight out from the arm;
// e: the elbow, a: the forearm's angle back from F, l: the handle's angle back from the forearm (degrees)
const AXE = {
  n: 2, // the chop now: 0 from the right, 1 from the left, 2 from above
  p: 1, // how far it was in the last frame
  stuck: false, // the blow hit a tree or a stone (nodeHitFx, 25a)
  ARM: 0.9, // elbow to hand
  REST: { e: [0.68, -0.55, -0.16], a: -8, l: 26 },
  CHOP: [
    { M: [-0.93, -0.36, 0], F: [0, 0.26, -1], up: { e: [0.5, -0.45, -0.25], a: 50, l: 62 }, hit: { e: [0.52, -0.42, -0.25], a: -34, l: 40 }, end: { e: [0.34, -0.45, -0.35], a: -62, l: 24 } },
    { M: [0.93, -0.36, 0], F: [0, 0.26, -1], up: { e: [0.44, -0.48, -0.35], a: 56, l: 62 }, hit: { e: [0.2, -0.46, -0.3], a: -20, l: 40 }, end: { e: [0.36, -0.5, -0.35], a: -46, l: 24 } },
    // (its lower end, the user, 30.12.2026: it stopped half way, handle towards the eye; now the blow meets the wood with the handle level
    // and a miss runs on down to the ground)
    { M: [-0.3, -1, 0], F: [-0.2, 0.06, -1], up: { e: [0.62, -0.42, -0.45], a: 76, l: 62 }, hit: { e: [0.56, -0.44, -0.3], a: -12, l: 20 }, end: { e: [0.52, -0.52, -0.4], a: -27, l: 4 } },
  ],
};
const AXV = [0, 1, 2, 3].map(() => new THREE.Vector3()),
  AXM = new THREE.Matrix4(),
  AXQ = new THREE.Quaternion(),
  AXO = { q: new THREE.Quaternion(), g: new THREE.Vector3(), e: new THREE.Vector3() }, // the pose now
  AXS = { q: new THREE.Quaternion(), g: new THREE.Vector3(), e: new THREE.Vector3() };
// the turn of the tool group: in its own space the handle runs along z and the edge looks to (1, -1, 0)
function axeQ(z, b, out) {
  const o = Math.SQRT1_2,
    c = AXV[2].crossVectors(z, b);
  AXM.makeBasis(AXV[3].copy(b).addScaledVector(c, 1).multiplyScalar(o), b.multiplyScalar(-1).add(c).multiplyScalar(o), z);
  return out.setFromRotationMatrix(AXM);
}
// at rest it is held low, nearly as it stands at the end of the chop from above into a tree (the user's choice from a picture,
// 30.12.2026; then: the wrist was bent too far, the arm straighter; the hand lower on the handle, the thumb on top: REST, and c, y, n, st in HNDS)
function axeRest(P) {
  axeArc(AXE.CHOP[2], AXE.REST, AXE.REST, 0, 0, P);
}
// between two poses A and B of the chop C: the arm by t, the wrist by w
function axeArc(C, A, B, t, w, P) {
  const D = Math.PI / 180,
    F = C.f || (C.f = new THREE.Vector3(...C.F).normalize()),
    M = C.m || (C.m = ((m) => m.addScaledVector(F, -m.dot(F)).normalize())(new THREE.Vector3(...C.M))),
    a = (A.a + (B.a - A.a) * t) * D,
    h = a + (A.l + (B.l - A.l) * w) * D;
  P.e.set(A.e[0] + (B.e[0] - A.e[0]) * t, A.e[1] + (B.e[1] - A.e[1]) * t, A.e[2] + (B.e[2] - A.e[2]) * t);
  P.g.copy(P.e).addScaledVector(F, Math.cos(a) * AXE.ARM).addScaledVector(M, -Math.sin(a) * AXE.ARM);
  axeQ(
    AXV[0].copy(F).multiplyScalar(Math.cos(h)).addScaledVector(M, -Math.sin(h)),
    AXV[1].copy(M).multiplyScalar(Math.cos(h)).addScaledVector(F, Math.sin(h)),
    P.q,
  );
}
function axeMix(P, S, t) {
  P.q.slerp(S.q, t);
  P.g.lerp(S.g, t);
  P.e.lerp(S.e, t);
}
function axeAnim(p) {
  const A = AXE,
    q = HNDS.axe[0],
    P = AXO,
    ss = (t) => t * t * (3 - 2 * t);
  if (p < A.p - 0.3) {
    A.n = (A.n + 1) % 3;
    A.stuck = false;
  }
  if (A.p < 0.17 && p >= 0.17) sfx(A.n == 2 ? "whoosh2" : "whoosh"); // the whistle of the blow (25b)
  A.p = p;
  const C = A.CHOP[A.n],
    STOP = A.stuck ? 0.54 : 0.52; // stuck: it stands in the wood till then; a miss runs on to the end of the arc
  if (p < 0.27) {
    axeRest(P);
    axeArc(C, C.up, C.up, 0, 0, AXS);
    axeMix(P, AXS, ss(p / 0.27));
  } else if (p < 0.4) {
    const t = (p - 0.27) / 0.13;
    axeArc(C, C.up, C.hit, Math.pow(t, 1.5), Math.pow(t, 3), P);
  } else {
    const t = Math.min(1, (p - 0.4) / (STOP - 0.4)),
      o = A.stuck ? 0.12 * Math.exp(-t * 5) * Math.sin(t * 20) : 1 - Math.pow(1 - t, 2.4); // (stuck: it only trembles)
    axeArc(C, C.hit, C.end, o, o, P);
    if (p > STOP) {
      axeRest(AXS);
      axeMix(P, AXS, ss(Math.min(1, (p - STOP) / (1 - STOP))));
    }
  }
  tool.quaternion.copy(P.q);
  tool.position.copy(P.g).sub(AXV[0].set(q.c[0], q.c[1], q.c[2]).multiplyScalar(tool.scale.x).applyQuaternion(P.q));
  P.e.toArray(q.e); // the sleeve goes to this elbow (hndUpd, 25z)
}

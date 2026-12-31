// ---- fences, planters and garden paths in batches (the user, 31.12.2026): all pieces of one kind of a place are one InstancedMesh, one
// draw call. Before, each was a model of its own: 92 of 259 draw calls in a village. The pieces never move, so their matrices are
// written once, when the place is built. The start park's fence and hedge the same way (ybPark) ----
const YB = {
  q: new Set(), // places with new pieces
  A: [], // [group, its meshes, x, z, how far its pieces go]
  T: new Map(), // the parts of a model: [geometry, material, place in the model]
  m: new THREE.Matrix4(),
  p: new THREE.Vector3(),
  r: new THREE.Quaternion(),
  s: new THREE.Vector3(),
  up: new THREE.Vector3(0, 1, 0),
};
// w: the width the model gets (kc); none: its own size
function ybParts(name, w) {
  const key = name + "|" + (w || "");
  let P = YB.T.get(key);
  if (!P) {
    const o = w ? kc(name, w) : kmodels[name].clone(true);
    P = [];
    o.updateMatrixWorld(true);
    o.traverse((q) => q.isMesh && P.push([q.geometry, q.material, q.matrixWorld.clone()]));
    YB.T.set(key, P);
  }
  return P;
}
// L: [model, x, z, turn, scale, width]; the meshes go into g
function ybMake(g, L) {
  const K = new Map(),
    I = [];
  let R = 0;
  for (const e of L) {
    R = Math.max(R, Math.hypot(e[1], e[2]) + 3);
    for (const part of ybParts(e[0], e[5])) {
      if (!K.has(part)) K.set(part, []);
      K.get(part).push(e);
    }
  }
  for (const [[geo, mat, t], E] of K) {
    const im = new THREE.InstancedMesh(geo, mat, E.length);
    E.forEach(([, x, z, ry, sc], i) => {
      YB.m.compose(YB.p.set(x, 0, z), YB.r.setFromAxisAngle(YB.up, ry), YB.s.setScalar(sc)).multiply(t);
      im.setMatrixAt(i, YB.m);
    });
    im.frustumCulled = false; // (ybUpd leaves out what is far or behind)
    im.visible = false;
    g.add(im);
    im.updateWorldMatrix(true, false);
    I.push(im);
  }
  YB.A.push([g, I, g === scene ? 0 : g.position.x, g === scene ? 0 : g.position.z, R]);
}
// the same model many times in the world, for good. L: [x, z, turn]
function ybPark(name, w, L) {
  if (kmodels[name]) ybMake(scene, L.map(([x, z, ry]) => [name, x, z, ry, 1, w]));
}
// each frame before drawing: new places; hidden in the car and the plane, past the camera's reach and behind the back
function ybUpd() {
  const off = FLYING || SMH;
  if (YB.q.size)
    for (const g of YB.q) {
      if (off && g.parent) continue;
      YB.q.delete(g);
      if (!g.parent) continue; // (flown past)
      const k = YB.A.findIndex((a) => a[0] === g); // (more pieces came later: made anew)
      if (k >= 0) ybDrop(k);
      ybMake(g, g.userData.yb);
    }
  const e = cam.matrixWorld.elements;
  for (let k = YB.A.length - 1; k >= 0; k--) {
    const [g, I, x, z, R] = YB.A[k];
    if (g !== scene && !g.parent) {
      ybDrop(k); // the place was unloaded
      continue;
    }
    const dx = x - e[12],
      dz = z - e[14],
      v = !off && Math.hypot(dx, dz) < R + 125 && -dx * e[8] - dz * e[10] > -R - 5;
    for (const im of I) im.visible = v;
  }
}
function ybDrop(k) {
  const [g, I] = YB.A[k];
  for (const im of I) {
    g.remove(im);
    im.dispose(); // (its matrices only: the model is shared)
  }
  YB.A.splice(k, 1);
}

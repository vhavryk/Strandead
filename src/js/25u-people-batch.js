// ---- people in batches: the same piece (one geometry and material: a left leg, a head...) of all people is one InstancedMesh,
// one draw call. In the car 276 of ~400 draw calls were the 6 pieces of 46 people. The pieces stay in the scene and keep
// their animation, but on layer 31, which the camera does not draw; right before drawing (after scene.updateMatrixWorld,
// 01) their world matrices are copied into the batches. A piece out of the scene for 10 s is given back to normal drawing
// and forgotten (if it comes back later it is simply drawn on its own) ----
function pbUpd(dt) {
  const L = PB.L,
    M = PB.M;
  for (const b of M.values()) b.n = 0;
  let w = 0;
  for (let i = 0; i < L.length; i++) {
    const o = L[i];
    let p = o,
      vis = true;
    while (p.parent) {
      if (!p.visible) vis = false;
      p = p.parent;
    }
    if (p !== scene) {
      if ((o.__pb += dt) > 10) {
        o.layers.set(0);
        continue; // (dropped from the list)
      }
      L[w++] = o;
      continue;
    }
    o.__pb = 0;
    L[w++] = o;
    if (!vis) continue;
    const k = o.geometry.id * 65536 + o.material.id;
    let b = M.get(k);
    if (!b || b.n >= b.cap) {
      const cap = b ? b.cap * 2 : 32,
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
  L.length = w;
  for (const b of M.values()) {
    b.m.count = b.n;
    b.m.visible = b.n > 0;
    if (b.n) b.m.instanceMatrix.needsUpdate = true;
  }
}

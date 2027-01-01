// ---- far houses that are exactly the real ones (the user, 24.12.2026: "the picture is not the size of the model") ----
// A house picture (25i) is one of 16 photos, up to 11 degrees off: 110-155 m away it was 8 % narrower to 20 % wider than the
// real house and up to 10 % taller, so the house changed when the real one took over. Nearer than HCP.R metres a house is
// therefore not a picture but a copy: the same model at the same place, size, turn and tint as the real one, so nothing on
// the screen changes when the real place comes. At HCP.R itself a house is ~18 px and its picture has the right size (25i: IMPE).
// All copies of one model are one InstancedMesh, two of them: those past the near reach go to the far pass (layer 2), those
// within it to the near pass (layer 4), a house on the border to both (25x). Which houses: farHide; what is seen: hcDraw
// In flight too (user, 1.1.2027: "the real houses are a little bigger than the pictures and of another colour"): to RF metres, in one set
// for the plane's single pass; the real place, there from 500 m on, looks the same
const HCP = { R: 500, RF: 750, B: 25, CAP: 32, K: new Map(), L: [], fresh: 0, n: 0, tri: 0, white: null };
// one model: its pieces as InstancedMeshes (v: the other colours of the commercial buildings); null: not loaded yet
function hcKind(name, v) {
  const key = name + (v ? "+" : "");
  let k = HCP.K.get(key);
  if (k) return k;
  if (!kmodels[name]) return null;
  const m = kmodels[name].clone(true),
    w = new THREE.Group(),
    P = [];
  if (v) comVar(m, 0, 0, 1);
  m.updateMatrixWorld(true);
  // (placed in its group as bld does it, 13-towns)
  const b = new THREE.Box3().setFromObject(m),
    s = b.getSize(new THREE.Vector3()),
    c = b.getCenter(new THREE.Vector3());
  m.position.set(-c.x, -b.min.y, -c.z);
  w.add(m);
  w.updateMatrixWorld(true);
  let tri = 0;
  m.traverse((o) => {
    if (!o.isMesh || !o.geometry || Array.isArray(o.material)) return;
    tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    const q = isPf(name) ? pfMat() : o.material.clone(); // (a tree behind the houses keeps its own light, 17c: a clone would lose it)
    const sub = SUBM.includes(name) && subCopyMat(o.material); // (one material for all houses of the kit Suburban: 13b)
    if (sub) return P.push({ g: o.geometry, m: sub, t: o.matrixWorld.clone(), sub: 1 });
    // a piece without a texture gets a white one: then all copies share one shader program (built in the warm-up, 25g)
    if (q.isMeshPhongMaterial && !q.map) {
      if (!HCP.white) (HCP.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat)).needsUpdate = true;
      q.map = HCP.white;
    }
    if (q.isMeshPhongMaterial) q.side = THREE.DoubleSide;
    P.push({ g: o.geometry, m: q, t: o.matrixWorld.clone() });
  });
  const u = 1 / Math.max(s.x, s.z, 0.01);
  k = { P, u, r: (Math.hypot(s.x, s.z) / 2) * u, tri, on: 0, set: [null, null] };
  HCP.K.set(key, k);
  return k;
}
// the two sets of a model: 0 = far pass, 1 = near pass
function hcSet(k, near, cap) {
  const o = k.set[near];
  if (o && o.cap >= cap) return o;
  const n = { cap: Math.max(cap, HCP.CAP), H: [], n: 0, ch: true, I: [] };
  for (const p of k.P) {
    let ge = p.g;
    if (p.sub) {
      // the same points, and the colours of each copy
      ge = new THREE.BufferGeometry();
      for (const k in p.g.attributes) ge.setAttribute(k, p.g.attributes[k]);
      ge.setIndex(p.g.index);
      ge.setAttribute("aSc", new THREE.InstancedBufferAttribute(new Float32Array(n.cap * 2), 2).setUsage(THREE.DynamicDrawUsage));
    }
    const im = new THREE.InstancedMesh(ge, p.m, n.cap);
    // (not for the trees: they have no tint, and their material is shared with the batches of the real trees (25ub), which have none
    // either. three.js r128 keeps one program a material and does not look whether a mesh has colours: the batches got the program
    // with colours and every frame broke off there: no ground, no weapon, no stick; the user's picture, 1.1.2027)
    if (p.m !== pfMat() && !p.sub) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n.cap * 3).fill(1), 3);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false; // (hcDraw leaves out what is not seen)
    im.matrixAutoUpdate = false;
    im.layers.set(near ? 4 : FLYING ? 0 : 2);
    im.count = 0;
    im.visible = false;
    scene.add(im);
    n.I.push(im);
  }
  if (o)
    for (const im of o.I) {
      scene.remove(im);
      im.dispose();
    }
  return (k.set[near] = n);
}
// a house of a place's mockup (im.userData.hl) as its copy: where it stands, how wide it is round, its matrices
const HCM = new THREE.Matrix4(),
  HCQ = new THREE.Quaternion(),
  HCU = new THREE.Vector3(0, 1, 0),
  HCD = new THREE.Vector3();
function hcHouse(h, ox, oz) {
  const [x, z, , q] = h,
    k = q && hcKind(q.nm, q.v);
  if (!k || !k.P.length) return null;
  const s = k.u * q.fp;
  HCM.compose(new THREE.Vector3(x + ox, 0, z + oz), HCQ.setFromAxisAngle(HCU, q.ry), new THREE.Vector3(s, s, s));
  return { k, x: x + ox, z: z + oz, r: k.r * q.fp, sc: [q.sc >> 3, q.sc & 7], M: k.P.map((p) => HCM.clone().multiply(p.t)) };
}
function hcOff() {
  for (const k of HCP.K.values())
    for (const o of k.set)
      if (o && o.n) {
        for (const im of o.I) im.visible = false;
        o.n = 0;
      }
  HCP.n = HCP.tri = 0;
}
// right before the picture is drawn (farPass, 25x): the copies in view go into their sets. The view is taken a little wider
function hcDraw() {
  const cp = cam.position,
    R = cam.far;
  HCD.set(0, 0, -1).applyQuaternion(cam.quaternion);
  const up = Math.abs(HCD.y),
    l = Math.hypot(HCD.x, HCD.z) || 1e-3,
    fx = HCD.x / l,
    fz = HCD.z / l,
    tv = Math.tan((cam.fov * Math.PI) / 360),
    dn = l - up * tv, // looking up or down the view is wider at the horizon
    sl = dn > 0.15 ? ((tv * cam.aspect) / dn) * 1.08 : 1e9;
  for (const k of HCP.K.values()) for (const o of k.set) if (o) o.j = 0;
  if (HCP.fl !== FLYING) {
    HCP.fl = FLYING;
    for (const k of HCP.K.values()) if (k.set[0]) for (const im of k.set[0].I) im.layers.set(FLYING ? 0 : 2);
  }
  let n = 0,
    tri = 0;
  for (const h of HCP.L) {
    const dx = h.x - cp.x,
      dz = h.z - cp.z,
      al = dx * fx + dz * fz;
    if (al < -h.r || Math.abs(dx * fz - dz * fx) > Math.max(al, 0) * sl + h.r * 1.5 + 2) continue;
    const d = Math.hypot(dx, dz);
    n++;
    for (let near = 0; near < 2; near++) {
      if (FLYING ? near : near ? d - h.r > R : d + h.r < R - 3) continue;
      let o = h.k.set[near];
      if (!o || o.j >= o.cap) {
        const j = o ? o.j : 0,
          H = o ? o.H : null;
        o = hcSet(h.k, near, o ? o.cap * 2 : HCP.CAP);
        o.j = j;
        // (grown: what is already in goes over)
        for (let i = 0; i < j; i++) hcPut(o, i, H[i]);
      }
      if (o.H[o.j] !== h) hcPut(o, o.j, h);
      o.j++;
      tri += h.k.tri;
    }
  }
  for (const k of HCP.K.values())
    for (const o of k.set) {
      if (!o) continue;
      if (o.n !== o.j) {
        o.n = o.j;
        for (const im of o.I) {
          im.count = o.n;
          im.visible = o.n > 0;
        }
      }
      if (o.ch && o.n) {
        o.ch = false;
        for (const im of o.I) {
          im.instanceMatrix.needsUpdate = true;
          if (im.instanceColor) im.instanceColor.needsUpdate = true;
          if (im.geometry.attributes.aSc) im.geometry.attributes.aSc.needsUpdate = true;
        }
      }
    }
  HCP.n = n;
  HCP.tri = tri;
}
function hcPut(o, j, h) {
  o.H[j] = h;
  o.ch = true;
  o.I.forEach((im, i) => {
    h.M[i].toArray(im.instanceMatrix.array, j * 16);
    const a = im.geometry.attributes.aSc;
    if (a) a.array.set(h.sc, j * 2);
  });
}

// ---- weapon pickup, sick people everywhere ----
const PICK = { x: -980, z: -4 };
const WV = new THREE.Vector3(),
  PKUP = [];
const inScene = (o) => {
  while (o) {
    if (o === scene) return true;
    o = o.parent;
  }
  return false;
};
function axeProc() {
  const o = G();
  A(o, Cy(0.05, 0.05, 1.3, 5), 0x6b4a3a, 0, 0, 0.65).rotation.x = Math.PI / 2;
  A(o, Bx(0.5, 0.12, 0.35), 0x9aa0b5, -0.18, 0, 1.2);
  return o;
}
function pistolProc() {
  const o = G();
  A(o, Bx(0.16, 0.2, 0.8), 0x3a3a44, 0, 0, 0.6);
  A(o, Bx(0.14, 0.4, 0.18), 0x6b4a3a, 0, -0.28, 0.25);
  return o;
}
function shotgunProc() {
  const o = G();
  A(o, Bx(0.12, 0.12, 1.7), 0x2e2e38, 0, 0.04, 1.05);
  A(o, Bx(0.14, 0.14, 0.55), 0x6b4a3a, 0, -0.1, 1.0);
  A(o, Bx(0.16, 0.3, 0.8), 0x6b4a3a, 0, -0.08, 0.1).rotation.x = 0.15;
  return o;
}
function mineProc() {
  const o = G();
  A(o, Bx(0.34, 0.2, 0.34), 0x2a2d33, 0, 0, 0.45);
  A(o, Bx(0.12, 0.08, 0.12), 0xff3a2a, 0, 0.14, 0.45, 0xff2010);
  o.scale.setScalar(1.2);
  return o;
}
function mineFix() {
  const o = TOOLX.mine;
  if (o._m || !kmodels["pk-bomb"]) return;
  o._m = 1;
  while (o.children.length) o.remove(o.children[0]);
  o.scale.setScalar(1);
  const m = kc("pk-bomb", 1),
    pv = new THREE.Group();
  m.rotation.y = Math.PI;
  pv.add(m);
  pv.position.set(-0.1, 0.0, 0.6);
  o.add(pv);
}
function mkBombM() {
  const b = G();
  let h = 1,
    bx = 0;
  if (kmodels["pk-bomb"]) {
    const g = kc("pk-bomb", 1.8);
    g.rotation.x = -Math.PI / 2;
    g.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(g);
    g.position.y = -bb.min.y;
    h = bb.max.y - bb.min.y + 0.12;
    bx = 0;
    b.add(g);
  } else A(b, Bx(1.4, 1, 1), 0x2a2d33, 0, 0.5, 0);
  A(b, Bx(0.2, 0.14, 0.2), 0xff3a2a, bx, kmodels["pk-bomb"] ? h - 0.04 : 1.1, 0, 0xff2010).visible = false;
  return b;
}
function magFix() {
  const o = TOOLX.magnet;
  if (o._m || !kmodels["pk-lgun"]) return;
  o._m = 1;
  while (o.children.length) o.remove(o.children[0]);
  o.scale.setScalar(1);
  const c = kmodels["pk-lgun"].clone(true);
  c.scale.setScalar(0.28);
  c.rotation.y = Math.PI;
  c.position.set(0, -0.18, 0.46);
  o.add(c);
}
function magnetProc() {
  const o = G();
  A(o, Bx(0.3, 0.17, 0.17), 0xd63a3a, -0.15, 0, 0.1);
  A(o, Bx(0.3, 0.17, 0.17), 0x2f6fe0, 0.15, 0, 0.1);
  A(o, Bx(0.17, 0.17, 0.75), 0xd63a3a, -0.235, 0, 0.55);
  A(o, Bx(0.17, 0.17, 0.75), 0x2f6fe0, 0.235, 0, 0.55);
  A(o, Bx(0.18, 0.18, 0.22), 0xe8edf2, -0.235, 0, 1.03);
  A(o, Bx(0.18, 0.18, 0.22), 0xe8edf2, 0.235, 0, 1.03);
  o.scale.setScalar(1.15);
  return o;
}
const TOOLX = {
  axe: axeProc(),
  pistol: pistolProc(),
  shotgun: shotgunProc(),
  rifle: shotgunProc(),
  magnet: magnetProc(),
  mine: mineProc(),
};
for (const k in TOOLX) {
  TOOLX[k].visible = false;
  tool.add(TOOLX[k]);
}
function mkArms() {
  const src = kmodels["pk-hands"];
  if (!src || !THREE.SkeletonUtils) return null;
  const c = THREE.SkeletonUtils.clone(src);
  c.traverse((o) => {
    if (o.isMesh) {
      o.frustumCulled = false;
      if (o.material) {
        o.material = o.material.clone();
        o.material.map = null;
        o.material.color.setHex(0xd9a77b);
        o.material.needsUpdate = true;
      }
    }
  });
  const g = G();
  g.add(c);
  g.updateMatrixWorld(true);
  const B = (n) => {
      const b = c.getObjectByName(n);
      if (!b) throw new Error("no bone " + n);
      return b;
    },
    Zw = new THREE.Vector3(0, 0, 1);
  const curl = (b, th) => {
    const pq = new THREE.Quaternion();
    b.parent.getWorldQuaternion(pq);
    const r = new THREE.Quaternion().setFromAxisAngle(Zw, -th);
    b.quaternion.premultiply(pq).premultiply(r).premultiply(pq.clone().invert());
    c.updateMatrixWorld(true);
  };
  const fb = [];
  c.traverse((o) => {
    if (o.isBone) {
      const m = /^[lr]_(index|middle|pinky|little)([123])_\d+$/.exec(o.name);
      if (m) fb.push([o, +m[2]]);
    }
  });
  fb.sort((x, y) => x[1] - y[1]);
  for (const [o, k] of fb) curl(o, k == 1 ? 1.15 : k == 2 ? 1.25 : 0.9);
  const roll = (b, an) => {
    const pq = new THREE.Quaternion();
    b.parent.getWorldQuaternion(pq);
    const r = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), an);
    b.quaternion.premultiply(pq).premultiply(r).premultiply(pq.clone().invert());
    c.updateMatrixWorld(true);
  };
  roll(B("l_lowerarm_16"), -Math.PI / 2);
  roll(B("r_lowerarm_34"), Math.PI / 2);
  const P = (n) => B(n).getWorldPosition(new THREE.Vector3());
  const hl = P("l_hand_15"),
    hr = P("r_hand_33"),
    ll = P("l_lowerarm_16"),
    lr = P("r_lowerarm_34");
  const fw = hl.clone().sub(ll).add(hr.clone().sub(lr)).normalize(),
    q1 = new THREE.Quaternion().setFromUnitVectors(fw, new THREE.Vector3(0, 0, 1));
  const lat = hl.clone().sub(hr).applyQuaternion(q1),
    q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.atan2(lat.y, lat.x));
  g.quaternion.copy(q2.multiply(q1));
  g.scale.setScalar(3.2);
  g.updateMatrixWorld(true);
  const L = B("l_upperarm_17"),
    h1 = P("l_hand_15"),
    h2 = P("r_hand_33"),
    dl = h2
      .clone()
      .add(new THREE.Vector3(0.5, -0.1, 0))
      .sub(h1);
  const pw = L.getWorldPosition(new THREE.Vector3()).add(dl);
  L.parent.updateMatrixWorld(true);
  L.position.copy(L.parent.worldToLocal(pw));
  g.updateMatrixWorld(true);
  const m = P("l_hand_15").add(P("r_hand_33")).multiplyScalar(0.5);
  g.position.sub(m);
  g.updateMatrixWorld(true);
  const h = G();
  h.add(g);
  return h;
}
function fitInHand(name, len, kind) {
  const c = kmodels[name].clone(true);
  c.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(c),
    s = b.getSize(new THREE.Vector3()),
    ct = b.getCenter(new THREE.Vector3()),
    pre = G();
  pre.add(c);
  if (kind == "axe") {
    c.position.set(-ct.x, -b.min.y, -ct.z);
    pre.rotation.x = Math.PI / 2;
    pre.scale.setScalar(len / s.y);
  } else {
    c.position.set(-b.min.x, -ct.y, -ct.z);
    pre.rotation.y = -Math.PI / 2;
    pre.scale.setScalar(len / s.x);
  }
  if (kind == "axe") {
    const w = G();
    w.add(pre);
    w.rotation.z = Math.PI * 0.75;
    w.position.z = -len * 0.22;
    return w;
  }
  return pre;
}
function fitWorld(name, len, kind) {
  const c = kmodels[name].clone(true);
  c.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(c),
    s = b.getSize(new THREE.Vector3()),
    ct = b.getCenter(new THREE.Vector3()),
    g = G();
  g.add(c);
  c.position.set(-ct.x, -ct.y, -ct.z);
  g.scale.setScalar(len / (kind == "axe" ? s.y : s.x));
  if (kind == "axe") g.rotation.z = 1.3;
  return g;
}
const MZY = { pistol: 0.24, shotgun: 0.065, rifle: 0.35 };
const GMOD = {
  pistol: ["pk-pistol", 2.4, 0.9],
  shotgun: ["pk-shotgun", 6.8, 2.5],
  rifle: ["pk-rifle", 6.8, 4.8],
};
function dressPick() {
  for (const p of POIS)
    if (p.g) {
      furnish(p.g);
      dressExt(p.g);
    }
  if (kmodels["pk-axe"]) {
    const o = TOOLX.axe;
    while (o.children.length) o.remove(o.children[0]);
    o.add(fitInHand("pk-axe", 2.34, "axe"));
    if (PICK.m) {
      while (PICK.h.children.length) PICK.h.remove(PICK.h.children[0]);
      const w = fitWorld("pk-axe", 1.5, "axe");
      w.position.y = 0.6;
      PICK.h.add(w);
    }
  }
  for (const id in GMOD) {
    const [n, lh, lw] = GMOD[id];
    if (!kmodels[n]) continue;
    const o = TOOLX[id];
    while (o.children.length) o.remove(o.children[0]);
    o.add(fitInHand(n, lh, "gun"));
    o.userData.mzL = lh;
    if (id == "pistol") {
      let hd = null;
      try {
        hd = mkArms();
      } catch (e) {
        kerr = "arms: " + e.message;
      }
      if (!hd) {
        hd = G();
        const mk = (w, h, d, c, x, y, z, rx) => {
          const m = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            new THREE.MeshLambertMaterial({ color: c }),
          );
          m.position.set(x, y, z);
          if (rx) m.rotation.x = rx;
          hd.add(m);
        };
        mk(0.46, 0.5, 0.5, 0xd9a77b, 0, 0, 0);
        mk(0.14, 0.14, 0.4, 0xd9a77b, 0.2, 0.22, 0.05);
        mk(0.4, 0.1, 0.12, 0xc4936a, 0, 0.12, 0.28);
        mk(0.4, 0.44, 1.5, 0x3b4a66, 0, -0.3, -0.95, 0.45);
      }
      hd.traverse((q) => {
        if (q.isMesh) q.renderOrder = 110;
      });
      const w = G();
      w.add(hd);
      w.scale.set(0.5, 1 / 1.5, 2);
      w.position.set(0, -0.12, 0.6);
      o.add(w);
    }
    if (id == "rifle") {
      o.position.set(-0.5, -1.2, -0.2);
      o.scale.set(2, 1.5, 0.5);
    }
    if (id == "shotgun") {
      o.position.set(-0.45, -0.4, -0.3);
      o.scale.set(2, 1.5, 0.75);
    }
    if (id == "pistol") {
      o.position.set(0.75, -1.04, 4.28);
      o.scale.set(2, 1.5, 0.5);
    }
    {
      o.rotation.order = "YXZ";
      o.rotation.set(0, 0, 0);
      cam.updateMatrixWorld(true);
      const mz = o.localToWorld(new THREE.Vector3(0, MZY[id], lh)),
        dc = new THREE.Vector3(-mz.x, -mz.y, -15 - mz.z).normalize();
      o.rotation.set(-Math.asin(dc.y), Math.atan2(-dc.x, -dc.z) - 0.1745, 0);
      if (id == "pistol") o.rotation.set(0, 0, 0);
      if (id == "rifle") {
        o.rotation.y = 0;
        o.rotation.x -= 0.087;
      }
    }
    for (const k of PKUP)
      if (k.id == id && k.h) {
        while (k.h.children.length) k.h.remove(k.h.children[0]);
        const w = fitWorld(n, lw, "gun");
        w.position.y = 0.2;
        if (id == "rifle") w.scale.x = 2;
        k.h.add(w);
      }
  }
}
(function () {
  const o = G(),
    h2 = G();
  o.add(h2);
  PICK.h = h2;
  A(h2, Cy(0.05, 0.05, 1.3, 5), 0x6b4a3a, 0, 0.5, 0).rotation.z = 1.3;
  A(h2, Bx(0.5, 0.12, 0.35), 0x9aa0b5, 0.5, 0.8, 0);
  const b = A(o, Cy(1.9, 1.9, 6.14, 20), 0xffe36a, 0, 3.07, 0, 0xffd24a);
  b.material.transparent = true;
  b.material.opacity = 0.45;
  o.position.set(PICK.x, 0, PICK.z);
  scene.add(o);
  PICK.m = o;
})();

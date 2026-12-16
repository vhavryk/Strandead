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
  pv.position.set(0.75, 0.0, 0.6);
  o.add(pv);
  o.add(freeHands(0.75, 0.6, 0.62));
}
function freeHands(cx, cz, gap) {
  const h = G(),
    skin = new THREE.MeshLambertMaterial({ color: 0xd9a77b }),
    sleeve = new THREE.MeshLambertMaterial({ color: 0x3b4a66 });
  for (const sd of [-1, 1]) {
    const x = cx + sd * gap,
      arm = new THREE.Group();
    const fa = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 1.1), sleeve);
    fa.position.set(0, -0.12, -0.55);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.34), skin);
    palm.position.set(0, -0.08, 0.1);
    const th = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.26), skin);
    th.position.set(-sd * 0.15, 0.04, 0.12);
    arm.add(fa, palm, th);
    arm.position.set(x, -0.1, cz - 0.1);
    arm.rotation.set(0.28, -sd * 0.14, 0);
    h.add(arm);
  }
  h.traverse((q) => {
    if (q.isMesh) q.renderOrder = 110;
  });
  return h;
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
  c.scale.setScalar(0.34);
  c.rotation.y = Math.PI;
  c.position.set(0, -0.04, 0.5);
  o.add(c);
}
// a cutting disc in brushed steel, drawn once: fine circular scratches, a bright sheen on one side (so the spin shows),
// a darker rim and the hub with its nut
let STEELTX = null;
function steelDiscTex() {
  if (STEELTX) return STEELTX;
  const S = 256,
    cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const x = cv.getContext("2d"),
    c = S / 2;
  x.fillStyle = "#9aa1a8";
  x.fillRect(0, 0, S, S);
  const g = x.createRadialGradient(c, c, 10, c, c, c);
  g.addColorStop(0, "#c9ced3");
  g.addColorStop(0.7, "#a4abb2");
  g.addColorStop(1, "#7d848b");
  x.fillStyle = g;
  x.beginPath();
  x.arc(c, c, c, 0, Math.PI * 2);
  x.fill();
  // circular brush marks
  for (let i = 0; i < 260; i++) {
    const r = 14 + Math.random() * (c - 16),
      a = Math.random() * Math.PI * 2,
      l = 0.3 + Math.random() * 1.6,
      v = Math.random() < 0.5 ? 255 : 60;
    x.strokeStyle = "rgba(" + v + "," + v + "," + (v + 5 > 255 ? 255 : v + 5) + "," + (0.06 + Math.random() * 0.12) + ")";
    x.lineWidth = 0.6 + Math.random();
    x.beginPath();
    x.arc(c, c, r, a, a + l);
    x.stroke();
  }
  // sheen: two opposite bright wedges, fading out
  for (const a0 of [-0.5, Math.PI - 0.5]) {
    for (let k = 0; k < 12; k++) {
      x.fillStyle = "rgba(255,255,255," + 0.035 * (12 - k) / 12 + ")";
      x.beginPath();
      x.moveTo(c, c);
      x.arc(c, c, c - 6, a0 - 0.05 * k, a0 + 0.35 + 0.05 * k);
      x.closePath();
      x.fill();
    }
  }
  // rim
  x.strokeStyle = "rgba(40,44,48,0.55)";
  x.lineWidth = 7;
  x.beginPath();
  x.arc(c, c, c - 4, 0, Math.PI * 2);
  x.stroke();
  // hub and nut
  x.fillStyle = "#6c737a";
  x.beginPath();
  x.arc(c, c, 26, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = "#3d4247";
  x.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    x[i ? "lineTo" : "moveTo"](c + Math.cos(a) * 14, c + Math.sin(a) * 14);
  }
  x.closePath();
  x.fill();
  x.fillStyle = "#1e2124";
  x.beginPath();
  x.arc(c, c, 5, 0, Math.PI * 2);
  x.fill();
  STEELTX = new THREE.CanvasTexture(cv);
  STEELTX.anisotropy = Math.min(4, ren.capabilities.getMaxAnisotropy());
  return STEELTX;
}
// the rock harvester in hand: the low-poly angle grinder (Low_Poly.blend) once its model has loaded
function harvFix() {
  const o = TOOLX.harv;
  if (o._m || !kmodels["lp-grinder"]) return;
  o._m = 1;
  while (o.children.length) o.remove(o.children[0]);
  const c = kmodels["lp-grinder"].clone(true);
  // exactly like the crystal collector: same start (0.07 behind the hand) and end (1.56 ahead), centred on the same
  // line
  c.scale.setScalar(3.26);
  c.position.set(0.16, 0.1, 1.16);
  c.rotation.set(0, 0, 0); // straight forward, like the crystal collector
  // body and head: a soft shine and dark edge lines, so the faces read instead of one flat colour
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x14161c, transparent: true, opacity: 0.55 }),
    bodyParts = [];
  c.traverse((m) => {
    if (!m.isMesh || !m.material) return;
    const n = m.material.name;
    if (n != "cortadorademetal" && n != "cortadorademetal.001" && n != "head" && n != "guard") return;
    bodyParts.push(m);
  });
  const headParts = bodyParts.filter((m) => m.material.name == "head" || m.material.name == "guard");
  for (const m of bodyParts) {
    m.material = new THREE.MeshPhongMaterial({ color: m.material.color.clone(), specular: 0x3a3f4a, shininess: 35 });
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 25), edgeMat));
  }
  // no side handle in hand, so it does not hide the view
  const disc = [];
  c.traverse((m) => {
    if (!m.isMesh || !m.material) return;
    if (m.material.name == "sidehandle") m.visible = false;
    else if (m.material.name == "disc" || m.material.name == "disc2") disc.push(m);
  });
  // the disc: brushed-steel texture (mapped flat across the disc) with a shine; it turns about the model's x axis,
  // which runs through its centre
  let dg = null;
  if (disc.length) {
    dg = new THREE.Group();
    // the disc and the gear head with its guard are turned together 10 degrees counter-clockwise (seen from above)
    // about the centre of the disc; the grip stays straight
    const pv = new THREE.Group();
    pv.position.set(0.0205, 0, 0);
    pv.rotation.y = 0.1745;
    dg.position.set(-0.0205, 0, 0);
    pv.add(dg);
    disc[0].parent.add(pv);
    for (const m of headParts) {
      const hg = new THREE.Group();
      hg.position.set(-0.0205, 0, 0);
      pv.add(hg);
      hg.add(m);
    }
    const mat = new THREE.MeshPhongMaterial({ map: steelDiscTex(), color: 0xffffff, specular: 0x9a9a9a, shininess: 60 });
    for (const m of disc) {
      const g = m.geometry,
        p = g.attributes.position;
      if (!g.attributes.uv) {
        const uv = new Float32Array(p.count * 2);
        for (let i = 0; i < p.count; i++) {
          uv[i * 2] = 0.5 + p.getY(i) / 0.317;
          uv[i * 2 + 1] = 0.5 + p.getZ(i) / 0.317;
        }
        g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      }
      m.material = mat;
      dg.add(m);
    }
  }
  o.add(c);
  o.userData.drum = dg;
}
// the chainsaw in hand: ChainSaw by milkyduhan (Blend Swap, CC-0), converted with the bar along -z, 4.74 units long
function sawModel(len) {
  const c = kmodels["lp-saw"].clone(true);
  c.scale.setScalar(len / 4.74);
  c.rotation.y = Math.PI; // bar forward
  return c;
}
function sawFix() {
  const o = TOOLX.saw;
  if (o._m || !kmodels["lp-saw"]) return;
  o._m = 1;
  while (o.children.length) o.remove(o.children[0]);
  // bigger, and at the hand like the other weapons (the tool group is turned round: +x here is towards the centre)
  // placed like the rock harvester: straight forward, the bar tip where the disc is, the body running off the
  // bottom-right corner like its grip, centred on the same line
  const c = sawModel(1.85);
  c.position.set(0.04, 0.14, 0.09);
  c.scale.y *= 0.8; // the whole saw a little lower
  c.rotation.y = Math.PI; // straight forward
  o.add(c);
  // the chain is two meshes (top and bottom run): they slide along the bar while the saw runs
  const top = [],
    bot = [];
  c.traverse((m) => {
    if (!m.isMesh || !m.material) return;
    if (m.material.name == "chainTop") top.push(m);
    else if (m.material.name == "chainBot") bot.push(m);
  });
  o.userData.chain = top.length || bot.length ? { top, bot } : null;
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
function rocketProc() {
  const o = G();
  A(o, Cy(0.15, 0.15, 1.5, 8), 0x4a5a3a, 0.4, -0.05, 0.8).rotation.x = Math.PI / 2;
  A(o, Cy(0.22, 0.15, 0.3, 8), 0x2a2d33, 0.4, -0.05, 1.65).rotation.x = Math.PI / 2;
  A(o, Cy(0.2, 0.2, 0.2, 8), 0x2a2d33, 0.4, -0.05, 0.05).rotation.x = Math.PI / 2;
  A(o, Bx(0.14, 0.2, 0.14), 0x6b4a3a, 0.4, -0.3, 0.7);
  A(o, Bx(0.1, 0.08, 0.1), 0xff4a2a, 0.4, 0.14, 0.45, 0xff2010);
  return o;
}
// rock harvester: a handheld power cutter - yellow body, black rubber grip on top, a round steel blade
// in a half guard at the front and a steel shoe under it
function harvProc() {
  const o = G(),
    X = 0.35,
    Y = 0.12,
    Z = 0.6;
  A(o, Bx(0.2, 0.2, 0.62), 0xf2b51d, X, -0.12 + Y, 0.0 + Z); // body
  A(o, Bx(0.21, 0.08, 0.5), 0x1e1f22, X, 0.0 + Y, -0.04 + Z); // black grip on top
  A(o, Bx(0.18, 0.06, 0.34), 0x1e1f22, X, -0.24 + Y, -0.08 + Z); // grip underside
  A(o, Bx(0.16, 0.14, 0.12), 0xf2b51d, X, -0.12 + Y, -0.36 + Z); // rear end
  const head = A(o, Cy(0.17, 0.17, 0.22, 14), 0xf2b51d, X, -0.2 + Y, 0.32 + Z); // rounded nose
  head.rotation.z = Math.PI / 2;
  const gd = A(o, new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16, 1, false, 0, Math.PI), 0xc9ced4, X + 0.13, -0.26 + Y, 0.36 + Z); // half guard
  gd.rotation.z = Math.PI / 2;
  const bl = A(o, Cy(0.16, 0.16, 0.03, 12), 0x9aa1aa, X + 0.16, -0.3 + Y, 0.38 + Z); // blade
  bl.rotation.z = Math.PI / 2;
  const hub = A(o, Cy(0.05, 0.05, 0.05, 8), 0xe8edf2, X + 0.18, -0.3 + Y, 0.38 + Z);
  hub.rotation.z = Math.PI / 2;
  A(o, Bx(0.05, 0.03, 0.42), 0xd5dade, X + 0.15, -0.45 + Y, 0.4 + Z).rotation.x = -0.15; // steel shoe
  A(o, Bx(0.05, 0.05, 0.05), 0x40ff70, X - 0.105, 0.02 + Y, 0.18 + Z, 0x20c040); // power light
  o.userData.drum = bl;
  return o;
}
// chainsaw: orange motor body with a handle, a long grey bar with a dark chain
function sawProc() {
  const o = G(),
    X = 0.35,
    Y = 0.05,
    Z = 0.45;
  A(o, Bx(0.24, 0.26, 0.42), 0xff7a1a, X, -0.12 + Y, Z);
  A(o, Bx(0.26, 0.06, 0.3), 0x22252a, X, 0.04 + Y, Z - 0.02);
  const hd = A(o, Bx(0.04, 0.2, 0.22), 0x22252a, X, 0.06 + Y, Z + 0.08);
  hd.rotation.x = 0.3;
  const bar = A(o, Bx(0.05, 0.12, 0.8), 0xa8aeb6, X, -0.16 + Y, Z + 0.6);
  const ch = A(o, Bx(0.07, 0.15, 0.84), 0x2a2d33, X, -0.16 + Y, Z + 0.6);
  ch.scale.y = 1;
  bar.renderOrder = 1;
  o.userData.chain = ch;
  return o;
}
const TOOLX = {
  saw: sawProc(),
  harv: harvProc(),
  rocket: rocketProc(),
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
        o.material.color.setHex(0xa8754f); // darker: under the bright held-item lights it read as pale yellow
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
function fitRocket(len, centered) {
  const c = kmodels["pk-rocket"].clone(true);
  c.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(c),
    ct = b.getCenter(new THREE.Vector3()),
    w = G(),
    sg = G(),
    g = G();
  c.position.set(-ct.x, -ct.y, -ct.z);
  w.add(c);
  w.rotation.y = Math.PI;
  sg.add(w);
  sg.scale.setScalar(len / (b.max.z - b.min.z));
  g.add(sg);
  if (!centered) g.position.z = len / 2;
  const o = G();
  o.add(g);
  return o;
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
    o.add(fitInHand("pk-axe", 5.27, "axe"));
    if (PICK.m) {
      while (PICK.h.children.length) PICK.h.remove(PICK.h.children[0]);
      const w = fitWorld("pk-axe", 1.5, "axe");
      w.position.y = 0.6;
      PICK.h.add(w);
    }
  }
  if (kmodels["pk-rocket"]) {
    const o = TOOLX.rocket;
    while (o.children.length) o.remove(o.children[0]);
    o.add(fitRocket(7.2));
    o.scale.set(1.5, 1.5, 1);
    o.position.set(-0.75, 0.7, -0.2);
    o.rotation.order = "YXZ";
    o.rotation.set(0, 0, 0);
    cam.updateMatrixWorld(true);
    {
      const mz = o.localToWorld(new THREE.Vector3(0, 0, 7.2)),
        dc = new THREE.Vector3(0.45 - mz.x, -mz.y, -15 - mz.z).normalize();
      o.rotation.set(-Math.asin(dc.y), Math.atan2(-dc.x, -dc.z), 0);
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
    // rifle and shotgun 20% smaller (they reached far under the buttons); they shrink towards the stock, so the
    // grip stays in the corner and the muzzle comes back a little, like the crystal collector
    if (id == "rifle") {
      o.position.set(-0.5, -1.05, -0.2);
      o.scale.set(1.6, 1.2, 0.4);
    }
    if (id == "shotgun") {
      o.position.set(-0.45, -0.55, -0.3);
      o.scale.set(1.6, 1.6, 0.6);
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
      if (id == "rifle") o.rotation.set(-0.035, 0, 0); // muzzle 2 degrees up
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
  beamify(b); // fades out upwards, with a ring of light on the ground
  o.position.set(PICK.x, 0, PICK.z);
  scene.add(o);
  PICK.m = o;
})();

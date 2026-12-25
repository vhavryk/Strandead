// ---- the held things in motion (the user, 25.12.2026): the kick of a gun, the swap, bare fists before the axe, the medkit and
// the can in the left hand. Only the picture moves: damage, reach and times of the weapons are as they were ----
const HM = {
  k: null, // the thing in the hands (a key of TOOLX, "melee" = sword or spear, null = nothing)
  o: null, // the one before it, on its way down
  t: 0, // seconds left of the swap: the old one goes down in DOWN, the new one comes up in UP
  DOWN: 0.1,
  UP: 0.15,
  a: 0, // the kick of a gun: how far the muzzle is up (radians)
  z: 0, // and how far the gun is back
  BACK: 11, // it dies away in about 0.25 s
  KICK: { shotgun: [10, 0.12], pistol: [5, 0.06], rifle: [2, 0.03], rocket: [8, 0.16] }, // degrees up, back
  sw: 0, // a blow with the thing in the hands (a capsule broken, a bomb planted), not a shot
  use: null, // "medkit" or "energy" in the left hand
  ut: 0, // seconds left of it
  USE: 0.6,
  g: null, // the left hand with it
  U: {},
  F: [], // the two fists
  ft: 0, // seconds they stay up
  fr: 0, // how far they are up, 0..1
  fj: 0, // seconds left of the punch
  FJ: 0.28,
  fs: 0, // which hand punches
  dy: 0, // how far the swap has it down
  tv: false,
};
const HMQ = new THREE.Quaternion(),
  HMX = new THREE.Vector3(1, 0, 0);
function heldKey() {
  if (th.visible) return "melee";
  for (const k in TOOLX) if (TOOLX[k].visible) return k;
  return null;
}
function heldVis(k, v) {
  if (k == "melee") th.visible = tb.visible = v;
  else if (k) TOOLX[k].visible = v;
}
// a shot: the muzzle jumps up and the gun back; a swap still going on ends at once
function heldKick(k) {
  const q = HM.KICK[k];
  if (!q) return;
  HM.t = 0;
  HM.a = Math.min(q[0] * 1.3, (HM.a * 180) / Math.PI + q[0]) * (Math.PI / 180);
  HM.z = Math.min(q[1] * 1.3, HM.z + q[1]);
}
// once a frame, right before they are drawn (01: earlier, the new weapon stood in its place for a frame before the swap began)
function heldUpd(dt, moving, run) {
  const k = tool.visible && !INSIDE ? heldKey() : null;
  if (k !== HM.k) {
    const two = k && HM.k;
    HM.o = HM.k;
    HM.k = k;
    HM.a = HM.z = 0;
    HM.t = k ? HM.UP + (two ? HM.DOWN : 0) : 0;
    if (two) sfx("swap");
  }
  if (swing > 0.3) {
    HM.sw = 1;
    HM.t = 0;
  } else if (swing <= 0) HM.sw = 0;
  const s = HM.t > HM.UP ? HM.o : k;
  if (s == "axe") axeAnim(s == k ? 1 - swing : 1);
  else {
    const g = HM.KICK[s];
    tool.rotation.set(s == "saw" ? 0 : g && !HM.sw ? HM.a : s == k ? -swing * 1.6 : 0, Math.PI, 0); // (the saw does not jerk up and down)
    tool.position.set(0.45, -0.4, -0.5 + (g ? HM.z : 0));
  }
  const q = Math.exp(-dt * HM.BACK);
  HM.a *= q;
  HM.z *= q;
  bobApply(dt, moving, run); // the held item sways while walking, breathes when standing
  HM.dy = 0;
  if (HM.t > 0) {
    const e = HM.t > HM.UP ? 1 - (HM.t - HM.UP) / HM.DOWN : HM.t / HM.UP; // 0 in place .. 1 under the edge of the screen
    HM.dy = (s == "axe" ? 2 : 0.85) * e * e; // (the axe stands upright: further to go)
    tool.position.y -= HM.dy;
    tool.quaternion.premultiply(HMQ.setFromAxisAngle(HMX, -0.6 * e * e));
    HM.t = Math.max(0, HM.t - dt);
  }
  if (HM.ut > 0) useUpd(dt);
  if (HM.ft > 0 || HM.fr > 0) fistUpd(dt);
}
// ---- the medkit or the can in the left hand: up, held, down, 0.6 s; the weapon stays in the right one ----
// Where the hand holds them (the fields are those of HNDS, 25z; here in the space of the thing itself)
const HNDU = {
  medkit: { h: -1, c: [-0.2, -0.01, 0], t: [0, 1, 0], n: [1, 0, 0.1], r: 0.075, s: 0.2, tf: 0.2, e: [-0.55, -1.5, -0.2] },
  energy: { h: -1, c: [0, 0, 0], t: [0, 1, 0], n: [1, 0, 0.25], r: 0.078, s: 0.2, e: [-0.5, -1.4, -0.1] },
};
function useInit() {
  if (HM.g) return;
  HM.g = new THREE.Group();
  HM.g.visible = false;
  HM.g.matrixAutoUpdate = false;
  WSC.add(HM.g);
  for (const k in HNDU) {
    const o = { P: [], C: [] };
    hndMake(o, HNDU[k]);
    if (k == "medkit") {
      if (!MKG.g) boxGeo(MKG); // (the box that lies in the houses, 15)
      if (MKG.g) {
        const p = MKG.g.attributes.position,
          c = MKG.g.attributes.color,
          col = new THREE.Color();
        for (let i = 0; i < p.count; i++) {
          o.P.push(new THREE.Vector3().fromBufferAttribute(p, i).multiplyScalar(0.44));
          if (i % 3 == 0) o.C.push(col.fromBufferAttribute(c, i).getHex());
        }
      }
    } else {
      // the can of the Craft tab: yellow with a dark bolt
      const put = (g, c, x, y, z, rz) => {
        const m = new THREE.Matrix4().makeRotationZ(rz || 0).setPosition(x, y, z).premultiply(new THREE.Matrix4().makeScale(0.17, 0.17, 0.17));
        const p = g.toNonIndexed().attributes.position;
        for (let i = 0; i < p.count; i++) {
          o.P.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m));
          if (i % 3 == 0) o.C.push(c);
        }
      };
      put(Cy(0.45, 0.45, 1.25, 12), 0xffd21f, 0, 0, 0);
      put(Cy(0.36, 0.45, 0.12, 12), 0xcfd6dd, 0, 0.68, 0);
      put(Cy(0.45, 0.36, 0.12, 12), 0xcfd6dd, 0, -0.68, 0);
      put(Bx(0.2, 0.03, 0.2), 0x2b2350, 0, 0.75, 0.14); // it is open
      put(Bx(0.17, 0.5, 0.1), 0x2b2350, 0.09, 0.21, 0.43, -0.4);
      put(Bx(0.17, 0.5, 0.1), 0x2b2350, -0.09, -0.17, 0.43, -0.4);
      put(Bx(0.4, 0.13, 0.1), 0x2b2350, 0, 0.02, 0.43);
    }
    const m = (HM.U[k] = hndMesh(o));
    m.visible = false;
    HM.g.add(m);
  }
}
function useShow(k) {
  sfx(k == "medkit" ? "heal" : "drink");
  if (DRIVE || FLYING) return; // (both hands are on the wheel)
  HM.use = k;
  HM.ut = HM.USE;
}
const HME = new THREE.Euler();
function useUpd(dt) {
  HM.ut = Math.max(0, HM.ut - dt);
  if (!HM.g) return;
  const u = 1 - HM.ut / HM.USE,
    sm = (x) => {
      x = Math.max(0, Math.min(1, x));
      return x * x * (3 - 2 * x);
    },
    k = sm(u / 0.25) * (1 - sm((u - 0.76) / 0.24)), // how far it is up
    d = HM.use == "energy" ? sm((u - 0.22) / 0.25) * (1 - sm((u - 0.7) / 0.15)) : 0, // the can to the mouth
    w = HM.use == "medkit" ? Math.sin(u * 22) * 0.06 * k : 0; // the medkit is shaken a little
  HME.set(0.12 + d * 0.95, 0.3 - d * 0.25, w - 0.06);
  HM.g.matrix.makeRotationFromEuler(HME).setPosition(-0.3 + d * 0.16, -1.1 + 0.8 * k + d * 0.12, -0.86 + d * 0.16);
  HM.g.matrixWorldNeedsUpdate = true;
}
// ---- bare fists: before the axe is found Hit punches; they come up with the first blow and go down 1.2 s after the last one ----
const HNDF = [
  { h: 1, c: [0, 0, 0], t: [-1, 0.1, 0], n: [0, -1, 0], r: 0.018, s: 0.2, e: [0.62, -1.15, 0.3] },
  { h: -1, c: [0, 0, 0], t: [1, 0.1, 0], n: [0, -1, 0], r: 0.018, s: 0.2, e: [-0.62, -1.15, 0.3] },
];
function fistInit() {
  if (HM.F.length) return;
  for (const q of HNDF) {
    const o = { P: [], C: [] };
    hndMake(o, q);
    const m = hndMesh(o);
    m.visible = false;
    m.matrixAutoUpdate = false;
    WSC.add(m);
    HM.F.push(m);
  }
}
// Hit with nothing in the hands (01)
function fistHit() {
  if (tool.visible || INSIDE) return;
  HM.ft = 1.2;
  HM.fj = HM.FJ;
  HM.fs = 1 - HM.fs;
}
function fistUpd(dt) {
  HM.ft = tool.visible || INSIDE || DRIVE || FLYING ? 0 : Math.max(0, HM.ft - dt);
  HM.fr = HM.ft > 0 ? Math.min(1, HM.fr + dt / 0.1) : Math.max(0, HM.fr - dt / 0.2);
  HM.fj = Math.max(0, HM.fj - dt);
  const u = 1 - HM.fj / HM.FJ,
    j = u < 0.3 ? 1 - (1 - u / 0.3) ** 2 : (1 - (u - 0.3) / 0.7) ** 2, // out in 0.08 s, back in 0.2 s
    dn = (1 - HM.fr) * (1 - HM.fr) * 0.7;
  for (let i = 0; i < 2; i++) {
    const sd = i ? -1 : 1,
      p = i == HM.fs && HM.fj > 0 ? j : 0,
      m = HM.F[i];
    if (!m) return;
    HME.set(0.35 - 0.3 * p, sd * (0.3 - 0.12 * p), sd * -0.35 * (1 - p));
    m.matrix.makeRotationFromEuler(HME).setPosition(sd * (0.25 - 0.18 * p), -0.36 + 0.2 * p - dn, -0.66 - 0.3 * p);
    m.matrixWorldNeedsUpdate = true;
  }
}
// ---- what the pass of the held things draws this frame (01); false = nothing, no pass ----
function heldOn() {
  const tl = tool.visible && !INSIDE,
    us = HM.ut > 0 && !DRIVE && !FLYING && !!HM.g,
    fi = HM.fr > 0 && HM.F.length > 0;
  if (!tl && !us && !fi) return false;
  HM.tv = tool.visible;
  tool.visible = tl;
  if (HM.t > HM.UP && HM.o) {
    heldVis(HM.k, false); // the old one is still on its way down
    heldVis(HM.o, true);
  }
  if (HM.g) {
    HM.g.visible = us;
    for (const k in HM.U) HM.U[k].visible = k == HM.use;
  }
  for (let i = 0; i < HM.F.length; i++) HM.F[i].visible = fi && !(us && i);
  return true;
}
function heldOff() {
  if (HM.t > HM.UP && HM.o) {
    heldVis(HM.o, false);
    heldVis(HM.k, true);
  }
  tool.visible = HM.tv;
}
// the pass of the held things, over the finished picture of the world (from loop, 01)
function heldDraw(dt, moving, run) {
  heldUpd(dt, moving, run);
  const cb = CAB.on;
  if (!cb && !heldOn()) return;
  if (cb) cabShow(true);
  ren.clearDepth();
  WCAM.fov = cam.fov + 16; // held item ~25% smaller on screen
  WCAM.aspect = cam.aspect;
  // ... and a bit lower; the cabin slides with the look
  const W = 1000,
    h = Math.round(W / cam.aspect);
  WCAM.setViewOffset(W, h, cb ? Math.round(-CAB.sx * W) : 0, -Math.round(h * (0.07 + (cb ? CAB.sy : 0))), W, h);
  hndUpd(); // the hands and the sleeves (25z)
  WCAM.near = 0.02;
  WCAM.far = 50;
  WCAM.updateProjectionMatrix();
  ren.autoClear = false;
  ren.render(WSC, WCAM);
  ren.autoClear = true;
  if (cb) cabShow(false);
  else heldOff();
}
// ---- the pieces of a held thing as one mesh ----
// A model comes as 4 to 20 pieces that differ only by their colour: 5 draw calls for the rifle, 20 for the launcher. The
// colours go into the corners and all of it is one mesh, the same to look at (flat faces, no shine). Left apart: the
// chain of the saw, the disc of the harvester (they move), the flash of a shot
const HELDM = {};
function heldMerge(k) {
  const o = TOOLX[k];
  if (o._mg) return;
  const ap = new Set(),
    F = new Map(), // flat pieces by their glow
    S = [], // the shiny ones of the harvester
    E = [], // its dark edge lines
    away = [],
    un = (m) => m && m.traverse && m.traverse((q) => ap.add(q));
  un(o.userData.fl);
  un(o.userData.drum);
  if (o.userData.chain && o.userData.chain.top) for (const m of [...o.userData.chain.top, ...o.userData.chain.bot]) ap.add(m);
  o.updateMatrixWorld(true);
  const inv = o.matrixWorld.clone().invert(),
    see = (m) => {
      for (let p = m; p && p !== o; p = p.parent) if (!p.visible) return false;
      return true;
    };
  o.traverse((m) => {
    if (ap.has(m) || !(m.isMesh || m.isLineSegments) || Array.isArray(m.material)) return;
    const t = m.material;
    if (!see(m)) return void away.push(m);
    if (m.isLineSegments) E.push(m);
    else if (t.map || t.transparent || t.side != THREE.FrontSide) return;
    else if (t.flatShading) {
      const e = t.emissive.getHex();
      if (!F.has(e)) F.set(e, []);
      F.get(e).push(m);
    } else S.push(m);
  });
  const M4 = new THREE.Matrix4(),
    N3 = new THREE.Matrix3(),
    v = new THREE.Vector3(),
    bake = (L, smooth) => {
      const P = [],
        N = [],
        C = [];
      for (const m of L) {
        const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry,
          p = g.attributes.position,
          n = g.attributes.normal,
          c = m.material.color;
        M4.multiplyMatrices(inv, m.matrixWorld);
        N3.getNormalMatrix(M4);
        const flip = !m.isLineSegments && M4.determinant() < 0;
        for (let i = 0; i < p.count; i++) {
          const j = flip ? i - (i % 3) + (2 - (i % 3)) : i; // (a mirrored piece: its corners the other way round)
          v.fromBufferAttribute(p, j).applyMatrix4(M4);
          P.push(v.x, v.y, v.z);
          if (smooth) {
            v.fromBufferAttribute(n, j).applyMatrix3(N3).normalize();
            N.push(v.x, v.y, v.z);
          }
          if (!m.isLineSegments) C.push(c.r, c.g, c.b);
        }
        away.push(m);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      if (C.length) g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
      if (smooth) g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
      else if (C.length) g.computeVertexNormals(); // (no shared corners: each face has its own light)
      return g;
    },
    put = (g, m, line) => {
      const q = line ? new THREE.LineSegments(g, m) : new THREE.Mesh(g, m);
      q.frustumCulled = false;
      add.push(q);
    },
    add = [];
  for (const [e, L] of F) put(bake(L), HELDM[e] || (HELDM[e] = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: e })));
  if (S.length) {
    const t = S[0].material;
    put(bake(S, true), new THREE.MeshPhongMaterial({ vertexColors: true, specular: t.specular.clone(), shininess: t.shininess }));
  }
  if (E.length) put(bake(E), E[0].material, true);
  // the two halves of the harvester's disc turn together and have one material
  const D = [];
  if (o.userData.drum && o.userData.drum.isGroup) for (const m of o.userData.drum.children) if (m.isMesh) D.push(m);
  if (D.length > 1) {
    const P = [],
      N = [],
      U = [];
    for (const m of D) {
      m.updateMatrix();
      const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix);
      P.push(...g.attributes.position.array);
      N.push(...g.attributes.normal.array);
      U.push(...g.attributes.uv.array);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    const q = new THREE.Mesh(g, D[0].material);
    for (const m of D) o.userData.drum.remove(m);
    o.userData.drum.add(q);
  }
  for (const m of away) if (m.parent) m.parent.remove(m);
  for (const q of add) o.add(q);
  o._mg = add.length;
}

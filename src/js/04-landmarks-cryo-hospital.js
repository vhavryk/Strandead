// ---- big landmarks on the east-west road: cryo centre (-1000,0) - park (0,0) - hospital (1000,0) ----
const ROADG = new THREE.BoxGeometry(40, 0.08, 5),
  ROADG2 = new THREE.BoxGeometry(5, 0.08, 40),
  ROADM = (() => {
    const q = M(0x737991);
    q.polygonOffset = true;
    q.polygonOffsetFactor = -2;
    q.polygonOffsetUnits = -2;
    return q;
  })();
function wall(g, x1, z1, x2, z2, id) {
  const h = 4,
    L = Math.hypot(x2 - x1, z2 - z1),
    a = Math.atan2(z2 - z1, x2 - x1);
  const m = A(g, Bx(L, h, 0.5), intLook(id).w, (x1 + x2) / 2, h / 2, (z1 + z2) / 2);
  m.rotation.y = -a;
  // a little self-light: without it the sky's purple light turns every wall lilac
  if (m.material.emissive) {
    m.material.color.multiplyScalar(0.7);
    m.material.emissive.setHex(intLook(id).w).multiplyScalar(0.3);
  }
  intWallTrim(g, id, L, a, (x1 + x2) / 2, (z1 + z2) / 2); // lower panel + skirting
  for (let t = 0; t <= L; t += 1.2) ob(g, x1 + ((x2 - x1) * t) / L, z1 + ((z2 - z1) * t) / L, 0.9, id);
}
function hall(g, id, hx, hz, door) {
  const w = door > 0 ? -hx : hx,
    d = door > 0 ? hx : -hx;
  wall(g, -hx, -hz, hx, -hz, id);
  wall(g, -hx, hz, hx, hz, id);
  wall(g, w, -hz, w, hz, id);
  wall(g, d, -hz, d, -3, id);
  wall(g, d, 3, d, hz, id);
  intCeiling(g, id, hx, hz); // ceiling, lamps and their glows (03z-interior-look.js)
  intFloor(g, id, hx, hz);
  intPosters(g, id, hx, hz);
}
function rectPad(p, ax, x, z, W, arr) {
  p.geometry.dispose();
  p.geometry = new THREE.BoxGeometry(ax == "x" ? 0.4 : W, 2, ax == "x" ? W : 0.4);
  p.position.set(x, 1, z);
  p.visible = false;
  const u = p.userData;
  u.rect = W;
  u.ax = ax;
  u.arr = arr;
  if (u.ring) u.ring.visible = false;
  return p;
}
function padD(pad, px, pz) {
  pad.getWorldPosition(WV);
  const u = pad.userData;
  if (!u.rect) return Math.hypot(WV.x - px, WV.z - pz);
  return u.ax == "x"
    ? Math.hypot(WV.x - px, Math.max(0, Math.abs(WV.z - pz) - u.rect / 2))
    : Math.hypot(WV.z - pz, Math.max(0, Math.abs(WV.x - px) - u.rect / 2));
}
function arrive(pad) {
  pad.getWorldPosition(WV);
  const u = pad.userData;
  pl.position.x = WV.x + (u.ax == "x" ? u.arr || 0 : 0);
  pl.position.z = WV.z + (u.ax == "z" ? u.arr || 0 : 0);
}
function mkPad(g, x, z) {
  // the floor's top is at 0.1: the pad stands 8 cm above it and the ring 4 cm (2 cm flickered), drawn in front
  const p = A(g, Cy(1.5, 1.5, 0.18, 16), 0x2a4a5a, x, 0.09, z, 0x0a2a3a);
  p.userData.ring = A(g, Cy(1.9, 1.9, 0.14, 16), 0x1a2a3a, x, 0.07, z);
  for (const m of [p.material, p.userData.ring.material]) {
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -2;
  }
  return p;
}
function buildCryoIn(g) {
  hall(g, "cryoin", 12, 8, 1);
  for (const x of [-9, -6, -3, 0]) {
    mkPod(g, x, -4.5, x == -9);
    mkPod(g, x, 4.5, false);
  }
  for (const z of [-6, 6]) {
    A(g, Bx(1.2, 1.2, 0.6), 0x2a2e3a, 8, 0.6, z);
    A(g, Bx(1, 0.6, 0.05), 0x6aff9a, 8, 1.1, z + (z < 0 ? 0.31 : -0.31), 0x2aff6a);
    ob(g, 8, z, 0.9, "cryoin");
  }
  A(g, Bx(0.3, 1.2, 6), 0x2a6fd1, 12.4, 5.2, 0, 0x1a4a9a);
  solidDoor(g, "x", 12, "cryoin");
  for (const z of [-2.4, -1.2, 0, 1.2, 2.4]) ob(g, 12, z, 0.9, "cryoin");
  (TP.cryo = TP.cryo || {}).in = rectPad(mkPad(g, 9.6, 0), "x", 11.7, 0, 16, -1.6);
}
const TP = {};
const EXT = {
  cryo: { m: "com-sky-a", fp: 20 },
  hospital: { m: "com-n", fp: 24, cross: 1, face: [1, 0] },
  biolab: { m: "com-sky-c", fp: 18, face: [0, 1] },
  workshop: { m: "ind-building-c", fp: 22 },
  armory: { m: "com-h", fp: 18, face: [0, 1] },
  demo: { m: "com-sky-c", fp: 18, face: [0, -1] },
  military: { m: "com-e", fp: 22, face: [0, -1], flip: 1 },
  hq: { m: "com-a", fp: 18, face: [0, -1] }, // Captain John's headquarters at the military base, door to the south
};
const INTC = {
  cryo: [-1000, -70],
  hospital: [1000, -70],
  biolab: [70, 1016],
  workshop: [-80, -110],
  armory: [560, -30],
  demo: [-540, 1858],
  market: [2000, -300],
  military: [-496, -120],
  hq: [-400, -5200],
};
const YAWIN = {
  cryo: Math.PI / 2,
  hospital: -Math.PI / 2,
  workshop: Math.PI / 2,
  biolab: Math.PI,
  armory: Math.PI,
  demo: Math.PI,
  market: Math.PI,
  military: Math.PI,
  hq: Math.PI,
};
const NPCIN = {
  hospital: "mira",
  biolab: "oleg",
  workshop: "tess",
  armory: "aid",
  demo: "sapper",
  military: "rex",
  hq: "john",
};
function solidDoor(g, axis, pos, id) {
  const P = (w, h, d, c, t, y, s) =>
    axis == "x" ? A(g, Bx(d, h, w), c, pos + s, y, t) : A(g, Bx(w, h, d), c, t, y, pos + s);
  const LK = intLook(id || "cryoin"),
    W = LK.w,
    D = 0x7a4a2a,
    F = 0x3a3f46;
  // single door, a bit taller; the wall above it reaches the ceiling so no sky shows through
  P(1.8, 4.2, 0.3, W, -2.1, 2.1, 0);
  P(1.8, 4.2, 0.3, W, 2.1, 2.1, 0);
  P(2.4, 1.4, 0.3, W, 0, 3.5, 0);
  // the surround in the hall's wall colour (lit like the walls), with the lower panel and skirting either side
  // (depths spread 6-11 cm apart: 1-3 cm apart they flickered against each other on phones, little depth precision)
  // the lower panel and skirting stop at the door frame (from 1.34 m out): they used to run under the frame with the
  // same front face, and that strip flickered as the hero moved
  for (const s of [-2.17, 2.17]) {
    P(1.66, 1.1, 0.42, LK.p, s, 0.55, 0);
    P(1.66, 0.16, 0.52, 0x2c2a30, s, 0.08, 0);
  }
  g.children.slice(-7).forEach((m) => {
    if (m.material && m.material.emissive && m.material.color.getHex() == W) {
      m.material.color.multiplyScalar(0.7);
      m.material.emissive.setHex(W).multiplyScalar(0.3);
    }
  });
  P(2.44, 2.76, 0.18, D, 0, 1.38, 0); // its edges go into the frame: no light gap at the sides
  // the frame stands 6-8 cm out of the wall and the panels (thicker than both), so no face of it shares a plane
  // and 5-6 cm into the opening, past the wall's edges (1.2 m aside, 2.8 m up): level with them, the inside of the
  // frame flickered white
  P(0.2, 2.8, 0.6, F, -1.25, 1.4, 0);
  P(0.2, 2.8, 0.6, F, 1.25, 1.4, 0);
  P(2.7, 0.22, 0.6, F, 0, 2.85, 0);
  P(0.12, 0.12, 0.34, 0xd8c27a, 0.8, 1.2, 0);
}
function doorGlass(g, id, axis, pos) {
  solidDoor(g, axis, pos, id);
  for (const t of [-2.4, -1.2, 0, 1.2, 2.4]) axis == "x" ? ob(g, pos, t, 0.9, id) : ob(g, t, pos, 0.9, id);
}
const APP = { cryo: [1, 0, 12.9], hospital: [-1, 0, 14.9], biolab: [0, -1, 11.9] };
function approach(g, ux, uz, dd) {
  const al = (len, wid, hh, c, off, lat, y) =>
    A(
      g,
      ux ? Bx(len, hh, wid) : Bx(wid, hh, len),
      c,
      ux * off + (uz ? lat : 0),
      y,
      uz * off + (ux ? lat : 0),
    );
  al(16 - (dd - 3), 9, 0.04, 0x3b3b42, (dd - 3 + 16) / 2, 0, 0.01);
}
// mockup (placeholder box) dimensions [w,h,d] of every exterior model after scaling/rotation; used until the model loads. Recheck after ANY change to EXT/models.
const EXTD = {
  cryo: [20, 42.4, 20],
  hospital: [18.8, 25.7, 24],
  biolab: [16.6, 52.9, 18],
  workshop: [22, 13, 19.6],
  armory: [15.8, 23.1, 18],
  demo: [16.6, 52.9, 18],
  military: [22, 12, 13.5],
  hq: [18, 12, 12],
};
function extDims(key) {
  const e = EXT[key];
  if (kmodels[e.m]) {
    const m = kmodels[e.m].clone(true);
    m.updateMatrixWorld(true);
    const s = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()),
      k = e.fp / Math.max(s.x, s.z, 0.01),
      f = e.face || [-1, 0];
    return f[0] ? [s.z * k, s.y * k, s.x * k] : [s.x * k, s.y * k, s.z * k];
  }
  return EXTD[key] || [e.fp * 0.9, 9, e.fp * 0.7];
}
function buildExt(g, key) {
  const e = EXT[key],
    t = (TP[key] = TP[key] || {});
  const XD = extDims(key);
  g.userData.bph = A(g, Bx(XD[0], XD[1], XD[2]), 0xcfd3da, 0, XD[1] / 2, 0);
  if (key == "cryo") {
    const fl = G();
    fl.position.set(0, 12, 0);
    g.add(fl);
    for (let j = 0; j < 6; j++) {
      const s = G();
      s.rotation.x = (j * Math.PI) / 3;
      fl.add(s);
      A(s, Bx(0.3, 3, 0.3), 0xaaf0ff, 0, 1.5, 0, 0x3ac8ff);
      for (const q of [-1, 1]) {
        const b = A(s, Bx(0.22, 1.4, 0.22), 0xaaf0ff, 0, 2, 0, 0x3ac8ff);
        b.rotation.x = q * 1.0;
      }
    }
    A(fl, Ic(0.45), 0xffffff, 0, 0, 0, 0x7ae0ff);
    t.f = fl;
    g.userData.fl = fl;
  }
  t.out = mkPad(g, 16, 0);
  if (APP[key]) {
    approach(g, APP[key][0], APP[key][1], APP[key][2]);
  }
  if (key == "hospital") {
    if (kmodels.ambulance) carAt(g, "ambulance", 13, 14, Math.PI);
  }
  if (key == "biolab")
    for (const [x, z] of [
      [12, -10],
      [13.3, -10.8],
      [12.2, -12],
    ]) {
      A(g, Cy(0.5, 0.5, 1, 8), 0xf2c230, x, 0.5, z);
      ob(g, x, z, 0.7, "biolab");
    }
  if (key == "workshop" && kmodels["tractor-shovel"]) carAt(g, "tractor-shovel", 14, 14, 2.4);
  if (key == "military") {
    carAt(g, "police", -13, 15, Math.PI - 0.3);
    carAt(g, "police", 13, 14, Math.PI + 0.3);
    for (const x of [-5, 5]) A(g, Bx(1.2, 1.2, 1.2), 0x4a5a3a, x, 0.6, 14.5);
  }
  if (key == "demo") {
    const sg = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 2.2),
      new THREE.MeshBasicMaterial({ map: signTex("DEMOLITION", 512, 100, "#ff9a30", "#222222") }),
    );
    const FS = e.face[1] > 0 ? -1 : 1;
    sg.position.set(0, 6.6, FS * (XD[2] / 2 + 0.45));
    sg.rotation.y = FS < 0 ? Math.PI : 0;
    g.add(sg);
    g.userData.dsg = [sg, A(g, Bx(11.4, 2.6, 0.3), 0x2a2d33, 0, 6.6, FS * (XD[2] / 2 + 0.25))];
    for (const [x, z] of [
      [-7, 11],
      [-5.6, 11.6],
      [7, 11],
    ]) {
      A(g, Cy(0.5, 0.5, 1, 8), 0xd1292f, x, 0.5, z);
      ob(g, x, z, 0.7, "demo");
    }
  }
}
const DOORL = { hospital: 3.5, workshop: 4.4 };
function dressExt(g) {
  const key = g.userData.id,
    e = EXT[key];
  if (!e || g.userData.bd || !kmodels[e.m]) return;
  g.userData.bd = 1;
  const r = bld(g, e.m, 0, 0, e.face || [-1, 0], e.fp, 1);
  if (!r) return;
  const o = g.children[g.children.length - 1];
  if (e.flip) o.rotation.y += Math.PI;
  if (g.userData.bph) {
    g.remove(g.userData.bph);
    g.userData.bph = null;
  }
  g.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(o);
  const pd = TP[key] && TP[key].out;
  if (pd) {
    const fc = e.face || [-1, 0],
      dx = -fc[0],
      dz = -fc[1],
      gx = g.position.x,
      gz = g.position.z,
      DL = DOORL[key] || 0,
      px =
        (dx ? (dx > 0 ? bb.max.x - gx : bb.min.x - gx) + dx * 1.6 : (bb.min.x + bb.max.x) / 2 - gx) +
        fc[1] * DL,
      pz =
        (dz ? (dz > 0 ? bb.max.z - gz : bb.min.z - gz) + dz * 1.6 : (bb.min.z + bb.max.z) / 2 - gz) -
        fc[0] * DL;
    pd.userData.oy = Math.atan2(-dx, -dz);
    pd.position.x = px;
    pd.position.z = pz;
    if (pd.userData.ring) {
      pd.userData.ring.position.x = px;
      pd.userData.ring.position.z = pz;
    }
    {
      const W = dx ? bb.max.z - bb.min.z : bb.max.x - bb.min.x,
        lat = dx ? (bb.min.z + bb.max.z) / 2 - gz : (bb.min.x + bb.max.x) / 2 - gx;
      if (dx) rectPad(pd, "x", (dx > 0 ? bb.max.x : bb.min.x) - gx + dx * 0.1, lat, W, dx * 1.6);
      else rectPad(pd, "z", lat, (dz > 0 ? bb.max.z : bb.min.z) - gz + dz * 0.1, W, dz * 1.6);
    }
  }
  if (key == "armory" || key == "biolab" || key == "military") {
    const fc = e.face || [-1, 0],
      dx = -fc[0],
      dz = -fc[1],
      gx = g.position.x,
      gz = g.position.z,
      sx = dx ? (dx > 0 ? bb.max.x - gx + 0.25 : bb.min.x - gx - 0.25) : (bb.min.x + bb.max.x) / 2 - gx,
      sz = dz ? (dz > 0 ? bb.max.z - gz + 0.25 : bb.min.z - gz - 0.25) : (bb.min.z + bb.max.z) / 2 - gz;
    const sg = G();
    sg.position.set(sx, key == "armory" ? 5.2 : 6.2, sz);
    sg.rotation.y = Math.atan2(dx, dz);
    g.add(sg);
    const disc = (r, hh, c, x, y, z, em) => {
      const m = A(sg, Cy(r, r, hh, 20), c, x, y, z, em);
      m.rotation.x = Math.PI / 2;
      return m;
    };
    if (key == "armory") {
      A(sg, Bx(2.8, 2.8, 0.25), 0xd1493a, 0, 0, 0, 0x801810);
      disc(1.05, 0.3, 0xffffff, 0, 0, 0.05, 0x555555);
      disc(0.78, 0.34, 0xd1493a, 0, 0, 0.06, 0x801810);
      A(sg, Bx(2.3, 0.16, 0.36), 0xffffff, 0, 0, 0.06, 0x555555);
      A(sg, Bx(0.16, 2.3, 0.36), 0xffffff, 0, 0, 0.06, 0x555555);
    } else if (key == "military") {
      A(sg, Bx(8, 1.7, 0.3), 0x0e2a5e, 0, 0, 0);
      const pm = new THREE.Mesh(
        new THREE.PlaneGeometry(7.4, 1.4),
        new THREE.MeshBasicMaterial({ map: signTex("POLICE", 512, 100, "#1d4fa8", "#ffffff") }),
      );
      pm.position.z = 0.17;
      sg.add(pm);
      {
        const ex = -dx,
          ez = -dz,
          sx2 = ex ? (ex > 0 ? bb.max.x - gx + 0.25 : bb.min.x - gx - 0.25) : (bb.min.x + bb.max.x) / 2 - gx,
          sz2 = ez ? (ez > 0 ? bb.max.z - gz + 0.25 : bb.min.z - gz - 0.25) : (bb.min.z + bb.max.z) / 2 - gz,
          s2 = G();
        s2.position.set(sx2, 6.2, sz2);
        s2.rotation.y = Math.atan2(ex, ez);
        g.add(s2);
        A(s2, Bx(8, 1.7, 0.3), 0x0e2a5e, 0, 0, 0);
        const p2 = new THREE.Mesh(
          new THREE.PlaneGeometry(7.4, 1.4),
          new THREE.MeshBasicMaterial({ map: pm.material.map }),
        );
        p2.position.z = 0.17;
        s2.add(p2);
      }
    } else {
      disc(1.6, 0.25, 0xf2c230, 0, 0, 0, 0x806010);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.094 + 1.57,
          x = Math.cos(a) * 0.78,
          y = Math.sin(a) * 0.78;
        disc(0.5, 0.3, 0x1a1a1a, x, y, 0.04);
        disc(0.3, 0.34, 0xf2c230, x, y, 0.05, 0x806010);
      }
      disc(0.22, 0.34, 0x1a1a1a, 0, 0, 0.06);
    }
  }
  if (key == "demo" && g.userData.dsg) {
    const fs = (e.face || [0, 1])[1] > 0 ? -1 : 1,
      fz = (fs < 0 ? bb.min.z : bb.max.z) - g.position.z,
      [s1, p1] = g.userData.dsg;
    p1.position.z = fz + fs * 0.2;
    s1.position.z = fz + fs * 0.4;
  }
  if (g.userData.fl) {
    const f = g.userData.fl,
      fx = bb.max.x - g.position.x + 0.4,
      fz = (bb.min.z + bb.max.z) / 2 - g.position.z;
    f.position.set(fx, 6.6, fz);
    f.scale.setScalar(0.7);
  }
  if (e.cross) {
    const c = G();
    c.position.set(0, bb.max.y + 2.2, 0);
    g.add(c);
    A(c, Bx(0.6, 3, 1), 0xd1292f, 0, 0, 0, 0x801010);
    A(c, Bx(0.6, 1, 3), 0xd1292f, 0, 0, 0, 0x801010);
  }
}
function buildHospital(g) {
  hall(g, "hospitalin", 14, 10, -1);
  for (let i = 0; i < 6; i++) {
    const x = -10 + i * 3.6;
    ph(g, A(g, Bx(1, 0.5, 2), 0xf4f4f4, x, 0.45, -8));
    ph(g, A(g, Bx(0.8, 0.18, 0.5), 0xdfe9ff, x, 0.8, -8.7));
    ob(g, x, -8, 1, "hospitalin");
  }
  A(g, Bx(4, 1, 1.2), 0x9a6b44, 6, 0.5, 5);
  ob(g, 5, 5, 1.2, "hospitalin");
  ob(g, 7, 5, 1.2, "hospitalin");
  ph(g, A(g, Bx(0.8, 2.2, 2.5), 0xdfe9ff, 13, 1.1, -3));
  ob(g, 13, -3, 1.4, "hospitalin");
  A(g, Bx(0.3, 3, 1), 0xd1292f, -14.4, 5.8, 0, 0x801010);
  A(g, Bx(0.3, 1, 3), 0xd1292f, -14.4, 5.8, 0, 0x801010);
  doorGlass(g, "hospitalin", "x", -14);
  (TP.hospital = TP.hospital || {}).in = rectPad(mkPad(g, -11.6, 0), "x", -13.7, 0, 20, 1.6);
}

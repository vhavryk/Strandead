// ---- endless open world: streamed chunks ----
const CS = 40,
  chunks = new Map();
let CR = 2,
  FVIS = 0,
  FVIS0 = 0,
  SMH = 0,
  SM0 = 0;
function rng(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function kskin(n) {
  let nm;
  if (n.type == "wood") {
    nm = pickTree(n.x, n.z);
  } else nm = n.type == "stone" ? (R() < 0.5 ? "rocks" : "stones") : "jewel";
  if (!kmodels[nm]) return;
  while (n.m.children.length) n.m.remove(n.m.children[0]);
  const mo = kc(nm, n.type == "wood" ? TW(nm) : n.type == "stone" ? 2.2 : 1.6);
  if (n.type == "wood") tintObj(mo, n.x, n.z);
  n.m.add(mo);
}
const WT = [];
function mkTurbine(s) {
  const nm = Math.random() < 0.35 ? "ind-windmill-low" : "ind-windmill";
  if (kmodels[nm]) {
    const g = G(),
      c = kmodels[nm].clone(true);
    c.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(c),
      k = (20 * s) / 2.17,
      w = G();
    w.add(c);
    c.position.y = -b.min.y;
    w.scale.setScalar(k);
    w.rotation.y = Math.PI / 2;
    g.add(w);
    const bl = c.getObjectByName("blades");
    if (bl) {
      g.userData.rot = bl;
      g.userData.ax = "x";
      g.userData.sp = 0.9 + Math.random() * 0.6;
      WT.push(g);
    }
    return g;
  }
  const g = G(),
    H = 20 * s;
  A(g, Cy(0.45 * s, 0.8 * s, H, 8), 0xe8e8ea, 0, H / 2, 0);
  A(g, Cy(1.0 * s, 1.0 * s, 0.5 * s, 8), 0x9a9aa0, 0, 0.25 * s, 0);
  const nc = A(g, Bx(1.3 * s, 1.3 * s, 3.2 * s), 0xf2f2f4, 0, H + 0.4 * s, 0.2 * s);
  const rot = G();
  rot.position.set(0, H + 0.4 * s, 1.95 * s);
  g.add(rot);
  A(rot, Co(0.65 * s, 1.2 * s, 10), 0xd1493a, 0, 0, 0.5 * s).rotation.x = Math.PI / 2;
  for (let k = 0; k < 3; k++) {
    const b = G();
    b.rotation.z = k * 2.094;
    const bl = A(b, Bx(0.5 * s, 8.5 * s, 0.12 * s), 0xf5f5f5, 0, 4.9 * s, 0);
    bl.rotation.y = 0.18;
    A(b, Bx(0.56 * s, 1.2 * s, 0.2 * s), 0xd1493a, 0, 8.6 * s, 0);
    rot.add(b);
  }
  g.userData.rot = rot;
  g.userData.sp = 0.9 + Math.random() * 0.6;
  WT.push(g);
  return g;
}
function mkWaterTower() {
  const g = G(),
    m = 0x8a8f96;
  for (const [x, z] of [
    [-2.2, -2.2],
    [2.2, -2.2],
    [2.2, 2.2],
    [-2.2, 2.2],
  ]) {
    A(g, Cy(0.22, 0.28, 13, 6), m, x, 6.5, z);
  }
  for (const y of [4, 8.5])
    for (const [x, z, l, ry] of [
      [0, -2.2, 4.6, 0],
      [0, 2.2, 4.6, 0],
      [-2.2, 0, 4.6, 1],
      [2.2, 0, 4.6, 1],
    ]) {
      const b = A(g, Bx(l, 0.2, 0.2), m, x, y, z);
      if (ry) b.rotation.y = Math.PI / 2;
    }
  for (const y of [2.2, 6.3, 10.7])
    for (const sg of [1, -1]) {
      const b = A(g, Bx(6.2, 0.14, 0.14), m, 0, y, 0);
      b.rotation.y = sg * 0.785;
      b.position.y = y;
      b.rotation.z = sg * 0.0;
    }
  A(g, Cy(3.4, 3.4, 0.4, 16), 0x5b6068, 0, 13.2, 0);
  A(g, Cy(3.5, 3.5, 4.2, 16), 0xc9573f, 0, 15.5, 0);
  A(g, Cy(3.55, 3.55, 0.3, 16), 0x5b6068, 0, 15.5, 0);
  A(g, Co(3.7, 2.2, 16), 0x5b6068, 0, 18.7, 0);
  A(g, Cy(0.12, 0.12, 1.6, 6), m, 0, 20.5, 0);
  A(g, Bx(0.15, 12, 0.15), 0xcfcfd4, 2.55, 6.5, 2.9);
  A(g, Bx(0.15, 12, 0.15), 0xcfcfd4, 2.95, 6.5, 2.9);
  for (let y = 1; y < 12; y += 1.2) A(g, Bx(0.5, 0.08, 0.08), 0xcfcfd4, 2.75, y, 2.9);
  return g;
}
function nearRoad(x, z, m) {
  m = m || 2;
  if (onRoad(x, z)) return true;
  for (let a = 0; a < 8; a++) {
    const q = a * 0.7854;
    if (
      onRoad(x + Math.cos(q) * m, z + Math.sin(q) * m) ||
      onRoad(x + Math.cos(q) * m * 0.55, z + Math.sin(q) * m * 0.55)
    )
      return true;
  }
  const i0 = Math.round(x / RC),
    j0 = Math.round(z / RC);
  for (let i = i0 - 1; i <= i0 + 1; i++)
    for (let j = j0 - 1; j <= j0 + 1; j++) {
      if (!rcHas(i, j)) continue;
      if (
        rcHas(i - 1, j) + rcHas(i + 1, j) + rcHas(i, j - 1) + rcHas(i, j + 1) >= 3 &&
        Math.hypot(x - i * RC, z - j * RC) < 21
      )
        return true;
    }
  return false;
}
function cleanArea(x, z, r) {
  for (const ch of chunks.values()) {
    ch.objs = ch.objs.filter((o) => {
      if (Math.hypot(o.position.x - x, o.position.z - z) < r) {
        scene.remove(o);
        return false;
      }
      return true;
    });
  }
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    if (Math.hypot(n.x - x, n.z - z) < r) {
      scene.remove(n.m);
      nodes.splice(i, 1);
      for (let k = obstacles.length - 1; k >= 0; k--) if (obstacles[k].n === n) obstacles.splice(k, 1);
    }
  }
}
function treeNodeFor(o, ch) {
  const x = o.position.x,
    z = o.position.z,
    wr = G();
  wr.position.set(x, H(x, z), z);
  scene.remove(o);
  o.position.set(0, 0, 0);
  wr.add(o);
  wr.visible = !FLYING;
  scene.add(wr);
  const n = { m: wr, type: "wood", hp: 3, max: 3, x, z, t: 0, gain: 2, c: ch.key };
  nodes.push(n);
  obstacles.push({ x, z, r: 0.7, n, c: ch.key });
  const i = ch.objs.indexOf(o);
  if (i >= 0) ch.objs.splice(i, 1);
}
function deco(ch) {
  if (ch.d || !kmodels.grass) return;
  ch.d = 1;
  const r = rng(ch.seed ^ 0x9e3779b9),
    x0 = ch.cx * CS,
    z0 = ch.cz * CS;
  const put = (n, w) => {
    const x = x0 + r() * CS,
      z = z0 + r() * CS;
    if (
      (Math.abs(x) < 34 && Math.abs(z) < 34) ||
      nearPoi(x, z) ||
      SURV.some((q) => q.sit && Math.abs(q.hx - x) < 3.5 && Math.abs(q.hz - z) < 3.5) ||
      nearRoad(x, z, Math.max(2.2, (w || 1) * 0.5 + 1.4))
    )
      return;
    const o = kput(n, x, z, r() * 6, w);
    if (o) {
      if (n == "grass") tintObj(o, x, z);
      ch.objs.push(o);
    }
    return o;
  };
  for (let i = 0; i < 7; i++) put("grass", 1.1);
  for (let k = 0; k < 4; k++) {
    const z = z0 + r() * CS,
      x = RX(z) + (r() < 0.5 ? -1 : 1) * (RHW + 3.5 + r() * 4);
    if (x >= x0 && x < x0 + CS) {
      const o = kput("plant", x, z, r() * 6, 1.3);
      if (o) ch.objs.push(o);
    }
  }
  const pl3 = ["flowers", "flowers-tall", "plant", "mushrooms"];
  for (let i = 0; i < 3; i++) put(pl3[Math.floor(r() * 4)], 1.3);

  for (let q = 0; q < 2; q++)
    if (r() < 0.35) {
      const nm = NX[Math.floor(r() * NX.length)];
      {
        const to = put(nm, NXW[nm] || (nm == "nat-x4" || nm == "nat-x6" ? 2.6 : nm == "nat-x5" ? 2.4 : 5.5));
        if (to && nm != "nat-y160") treeNodeFor(to, ch);
      }
    }
}
function genChunk(cx, cz) {
  const key = cx + "," + cz,
    seed = (cx * 73856093) ^ (cz * 19349663),
    rnd = rng(seed),
    x0 = cx * CS,
    z0 = cz * CS,
    grp = new THREE.Group();
  const LT =
      FLYING &&
      Math.max(Math.abs(cx - Math.floor(pl.position.x / CS)), Math.abs(cz - Math.floor(pl.position.z / CS))) >
        2,
    SG = LT ? 3 : 20;
  let g = new THREE.PlaneGeometry(CS, CS, SG, SG);
  g.rotateX(-Math.PI / 2);
  g = g.toNonIndexed();
  const p = g.attributes.position,
    cl = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    const j = LT ? 0.97 + rnd() * 0.06 : 0.92 + rnd() * 0.16;
    for (let k = 0; k < 3; k++) {
      const wx = p.getX(i + k) + x0 + CS / 2,
        wz = p.getZ(i + k) + z0 + CS / 2,
        dp = riverDepth(wx, wz),
        c = floorCol(wx, wz, LT);
      if (dp > 0) {
        p.setY(i + k, -dp);
        if (dp < 1.04) c.lerp(SANDC, Math.min(0.85, dp * 0.8 + 0.2));
        else c.copy(SANDC).lerp(BEDC, Math.min(1, (dp - 1.04) / 0.4));
      }
      c.multiplyScalar(j).toArray(cl, (i + k) * 3);
    }
    if (LT)
      for (let q = 0; q < 3; q++) {
        const av = (cl[i * 3 + q] + cl[i * 3 + 3 + q] + cl[i * 3 + 6 + q]) / 3;
        cl[i * 3 + q] = cl[i * 3 + 3 + q] = cl[i * 3 + 6 + q] = av;
      }
  }
  g.setAttribute("color", new THREE.BufferAttribute(cl, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, GMAT);
  m.position.set(x0 + CS / 2, 0, z0 + CS / 2);
  grp.add(m);
  scene.add(grp);
  const ch = { key, seed, cx, cz, grp, objs: [], tm: m };
  chunks.set(key, ch);
  buildRoads(ch);
  buildRiver(ch);
  const lite =
    FLYING &&
    Math.max(Math.abs(cx - Math.floor(pl.position.x / CS)), Math.abs(cz - Math.floor(pl.position.z / CS))) >
      2;
  if (lite) ch.lite = 1;
  const add = (t, n) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + rnd() * CS,
        z = z0 + rnd() * CS;
      if (
        (Math.abs(x) < 34 && Math.abs(z) < 34) ||
        Math.hypot(x + 42, z + 38) < 14 ||
        nearPoi(x, z) ||
        nearRoad(x, z, 3.2)
      )
        continue;
      addNode(t, x, z);
      const nd = nodes[nodes.length - 1];
      nd.c = key;
      obstacles[obstacles.length - 1].c = key;
      if (kmodels["nat-g0"]) kskin(nd);
    }
  };
  if (lite) {
    add("wood", 1);
    const nd = nodes[nodes.length - 1];
    if (nd && nd.c == key) {
      nd.lt = 1;
      if (FLYING && nd.m) nd.m.visible = false;
    }
    freezeCh(ch);
    return;
  }
  add("wood", Math.round((2 + Math.floor(rnd() * 3)) / 2));
  add("stone", Math.round((2 + Math.floor(rnd() * 3)) / 2));
  if (rnd() < 0.45) add("crystal", 1);
  sickSpawn(ch, rnd);
  addHearts(ch);
  deco(ch);
  freezeCh(ch);
  if (FLYING) hideSmall(1);
  else if (SMH) hideDecor(1);
}
function freezeCh(ch) {
  try {
    ch.grp.updateMatrixWorld(true);
    ch.grp.traverse((o) => {
      o.matrixAutoUpdate = false;
    });
  } catch (e) {}
}
function hidePpl() {
  for (const f of foes)
    if (f.m.visible) {
      f.m.visible = false;
      f._h = 1;
    }
  for (const s of SURV)
    if (s.m && s.m.visible) {
      s.m.visible = false;
      s._h = 1;
    }
  for (const q of HN)
    if (q.m && q.m.visible) {
      q.m.visible = false;
      q._h = 1;
    }
}
function showPpl() {
  for (const f of foes)
    if (f._h) {
      f._h = 0;
      f.m.visible = !(f.dead > 0);
    }
  for (const s of SURV)
    if (s._h) {
      s._h = 0;
      s.m.visible = true;
    }
  for (const q of HN)
    if (q._h) {
      q._h = 0;
      q.m.visible = true;
    }
}
function hideDecor(on) {
  for (const ch of chunks.values()) for (const o of ch.objs) o.visible = !on;
  for (const p of POIS)
    if (p.g) for (const o of p.g.children) if (o.userData && o.userData.small) o.visible = !on;
}
function hideSmall(on) {
  for (const ch of chunks.values()) for (const o of ch.objs) o.visible = !on;
  for (const n of nodes) {
    if (!n.m) continue;
    if (n.type != "wood") n.m.visible = !on && !(n.t > 0);
    else n.m.visible = !on && !(n.t > 0);
  }
  for (const p of POIS)
    if (p.g) for (const o of p.g.children) if (o.userData && o.userData.small) o.visible = !on;
}
function dropChunk(ch) {
  for (let i = SURV.length - 1; i >= 0; i--)
    if (SURV[i].c == ch.key) {
      const s = SURV[i];
      scene.remove(s.m);
      if (s.mx) {
        s.mx.stopAllAction();
        const j = kmix.indexOf(s.mx);
        if (j >= 0) kmix.splice(j, 1);
      }
      SURV.splice(i, 1);
    }
  scene.remove(ch.grp);
  ch.grp.children[0].geometry.dispose();
  if (ch.rd) for (const o of ch.rd) if (o.userData && o.userData.merged) o.geometry.dispose();
  if (ch.wg) ch.wg.dispose();
  for (const o of ch.objs) scene.remove(o);
  for (let i = nodes.length - 1; i >= 0; i--)
    if (nodes[i].c == ch.key) {
      scene.remove(nodes[i].m);
      nodes.splice(i, 1);
    }
  for (let i = obstacles.length - 1; i >= 0; i--) if (obstacles[i].c == ch.key) obstacles.splice(i, 1);
  chunks.delete(ch.key);
}
const _av = new THREE.Vector3();
function animNear(mx) {
  const r = mx.getRoot();
  r.getWorldPosition(_av);
  const dx = _av.x - pl.position.x,
    dz = _av.z - pl.position.z;
  return dx * dx + dz * dz < 4900;
}
let DCT = 0,
  FOGM = 0,
  MOVC = false;
const _wv = new THREE.Vector3();
function decoCull() {
  const n = performance.now();
  if (n - DCT < 250) return;
  DCT = n;
  const px = pl.position.x,
    pz = pl.position.z,
    lim = DRIVE ? 10000 : 4900,
    lp = DRIVE ? 10000 : 4900;
  {
    const ff = scene.fog.far + 45,
      f2 = ff * ff,
      cd = cam.getWorldDirection(new THREE.Vector3()),
      fl = Math.hypot(cd.x, cd.z) || 1,
      fwx = cd.x / fl,
      fwz = cd.z / fl;
    for (const ch of chunks.values()) {
      const dx = (ch.cx + 0.5) * CS - px,
        dz = (ch.cz + 0.5) * CS - pz,
        v = !FLYING || (dx * dx + dz * dz < f2 && (dx * fwx + dz * fwz > -90 || dx * dx + dz * dz < 22500));
      if (ch.grp.visible !== v) ch.grp.visible = v;
    }
  }
  if (FLYING) return;
  for (const ch of chunks.values())
    for (const o of ch.objs) {
      const dx = o.position.x - px,
        dz = o.position.z - pz,
        v = !SMH && dx * dx + dz * dz < lim;
      if (o.visible !== v) o.visible = v;
    }
  const cull = (o, m, skip, x, z, L) => {
    L = L || lp;
    const dx = (x === undefined ? m.position.x : x) - px,
      dz = (z === undefined ? m.position.z : z) - pz;
    if (dx * dx + dz * dz < L) {
      if (o._far) {
        o._far = 0;
        if (!skip) m.visible = true;
      }
    } else if (m.visible) {
      o._far = 1;
      m.visible = false;
    }
  };
  for (const f of foes) cull(f, f.m, f.dead > 0 || (f.ship && !SHIPACT) || (f.gn && !f.gn.act));
  for (const s of SURV) if (s.m) cull(s, s.m, REC);
  for (const q of HN) if (q.m) cull(q, q.m, false, q.x, q.z);
  for (const n of nodes)
    if (n.m) {
      if (DRIVE && n.type != "wood") {
        n.m.visible = false;
        n._far = 1;
        continue;
      }
      cull(n, n.m, n.t > 0, n.x, n.z, n.type == "wood" ? (DRIVE ? 14400 : 10000) : lp);
    }
  for (const p of POIS)
    if (p.g && p.g.parent)
      for (const o of p.g.children)
        if (o.userData && o.userData.small)
          cull(o, o, false, p.g.position.x + o.position.x, p.g.position.z + o.position.z, lp);
  for (const v of VEH) if (!v.used && v.c) cull(v, v.g, false, v.x, v.z, lp);
}
let FRN = 0,
  PBF = 0;
var PENDC = null;
function restoreCars() {
  const P = PENDC;
  if (!P) return;
  let ok = true;
  const vs = [];
  for (const c of P.cars) {
    let v = VEH.find((q) => q.key == c.k);
    if (!v) {
      SPK = c.k;
      try {
        v = spawnCar(c.n, c.x, c.z, c.th, c.len, null);
      } catch (e) {
        v = null;
      } finally {
        SPK = null;
      }
    }
    if (v) {
      if (!c._ok) {
        c._ok = 1;
        v.x = c.x;
        v.z = c.z;
        v.th = c.th;
        v.used = 1;
        v.c = null;
        v.ob.c = null;
        v.v = 0;
        v.g.position.set(c.x, 0, c.z);
        v.g.rotation.y = c.th;
        v.ob.x = c.x;
        v.ob.z = c.z;
      }
    } else ok = false;
    vs.push(v);
  }
  if (!ok) return;
  PENDC = null;
  if (P.drive >= 0 && vs[P.drive] && !DRIVE) {
    NEARV = vs[P.drive];
    enterVan();
  }
}
const STK = { k: "", l: [] };
function stream() {
  signQUpd();
  decoCull();
  FRN++;
  if (PENDC && FRN % 15 == 0) restoreCars();
  const cx = Math.floor(pl.position.x / CS),
    cz = Math.floor(pl.position.z / CS);
  let made = 0;
  const fv = FLYING ? 1 : 0;
  if (fv !== FVIS) {
    FVIS = fv;
    signQ(fv);
    for (const o of KP) o.visible = !fv;
    ren.setPixelRatio(AQS * (fv || QLOW ? 1 : Math.min(devicePixelRatio, 2)));
    ren.setSize(innerWidth, innerHeight);
  }
  if (FLYING) {
    VEHH = 1;
    for (const v of VEH) if (v.g && v.g.visible) v.g.visible = false;
    if (FRN % 20 == 1) {
      const K = new Set([pl, FLY.m, DR.m, PLANE.g, PARKED && PARKED.m, BOMBM]);
      for (const c of chunks.values()) K.add(c.grp);
      for (const o of FSC.values()) K.add(o.grp);
      for (const q of POIS) K.add(q.g);
      for (const v of VEH) K.add(v.g);
      for (const f of foes) K.add(f.m);
      for (const q of SURV) K.add(q.m);
      for (const q of NPCS) K.add(q.m);
      for (const f of foes) if (f.m) f.m.visible = false;
      for (const c of chunks.values()) for (const o of c.objs) if (o.visible) o.visible = false;
      for (const q of nodes)
        if (q.m && q.m.visible) {
          q.m.visible = false;
          PHID.push([q.m, 0]);
        }
      for (const q of SURV)
        if (q.m && q.m.visible) {
          q.m.visible = false;
          PHID.push([q.m, 1]);
        }
      for (const q of NPCS)
        if (q.m && q.m.visible) {
          q.m.visible = false;
          PHID.push([q.m, 0]);
        }
      for (const q of nodes) K.add(q.m);
      for (const o of scene.children)
        if (o.type == "Group" && o.visible && !K.has(o) && o.position.y < 5) {
          o.visible = false;
          FHID.push(o);
        }
    }
  } else if (VEHH) {
    VEHH = 0;
    for (const v of VEH) if (v.g) v.g.visible = true;
    for (const o of FHID) o.visible = true;
    FHID.length = 0;
    for (const [o, sv] of PHID) if (!(sv && REC)) o.visible = true;
    PHID.length = 0;
  }
  SMH = DRIVE ? 1 : 0;
  if (SMH !== SM0) {
    SM0 = SMH;
    if (!fv) hideDecor(SMH);
  }
  WTU.value = performance.now() / 1000;
  WHU.value = RHW + 2.5;
  if (FARG && FLYING) FARG.position.set(pl.position.x, -2.2, pl.position.z);
  if (FLYING && FRN % 10 == 3) signLod();
  if (FLYING && FRN % 4 == 3) fscUpd();
  if (FARR && FLYING && Math.hypot(pl.position.x - FARX, pl.position.z - FARZ) > 150) farRoads();
  const fm = FLYING ? 2 : DRIVE ? 1 : 0;
  FOGM = fm;
  {
    const F = [
        [30, 100, 105],
        [45, 120, 125],
        [1940, 2210, 2310],
      ][fm],
      k = 0.03,
      fg = scene.fog;
    if (Math.abs(fg.far - F[1]) > 0.5 || Math.abs(cam.far - F[2]) > 0.5) {
      fg.near += (F[0] - fg.near) * k;
      fg.far += (F[1] - fg.far) * k;
      cam.far += (F[2] - cam.far) * k;
      cam.updateProjectionMatrix();
    } else if (fg.far !== F[1] || cam.far !== F[2]) {
      fg.near = F[0];
      fg.far = F[1];
      cam.far = F[2];
      cam.updateProjectionMatrix();
    }
  }
  if (fv !== FVIS0) {
    FVIS0 = fv;
    GFU.value = fv;
    for (const p of POIS)
      if (p.g)
        for (const o of p.g.children)
          if (o.userData.fpad) {
            o.position.y = o.userData.by + (fv ? 0.5 : 0);
            o.updateMatrix();
          }
    for (const ch of chunks.values())
      if (ch.wm) {
        ch.wm.material = fv ? WATERF : WATERM;
        ch.wm.position.y = fv ? 0.6 : 0;
      }
    if (!fv) farShow();
    if (!fv) blkAll();
    if (!fv) {
      SGMK = "";
      if (SGMB) SGMB.visible = SGMP.visible = false;
    }
    if (!fv) for (const o of [...FSC.values()]) fscDrop(o);
    for (const ch of chunks.values())
      if (ch.rd)
        for (const o of ch.rd)
          if (o.children)
            for (const c of o.children) {
              if (c.userData.sgm) c.visible = !fv;
              else if (c.userData.sgp) c.visible = !!fv;
              else if (c.userData.sgt) c.visible = true;
              else if (c.userData.sgl) c.visible = false;
            }
    if (fv && !FARR) farRoads();
    if (FARR) FARR.visible = !!fv;
    if (fv && !FARG) {
      const gg = new THREE.PlaneGeometry(6000, 6000);
      gg.rotateX(-Math.PI / 2);
      gg.setAttribute(
        "color",
        new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count * 3).fill(0.4), 3),
      );
      FARG = new THREE.Mesh(gg, GMAT);
      FARG.frustumCulled = false;
      scene.add(FARG);
    }
    if (FARG) FARG.visible = !!fv;
    hideSmall(fv);
    if (!fv) showPpl();
  }
  if (fv) hidePpl();
  CR = FLYING ? 14 : DRIVE ? 4 : 3;
  for (const ch of chunks.values())
    if (ch.sgPend && KSOK()) {
      ch.sgPend = 0;
      buildRoads(ch);
    }
  if (!FLYING) for (const ch of [...chunks.values()]) if (ch.lite) dropChunk(ch);
  if (FLYING && FLY.m) {
    const k = cx + "," + cz;
    if (k !== STK.k || FRN % 20 == 0) {
      STK.k = k;
      const fx = Math.sin(FLY.h) * 5,
        fz = Math.cos(FLY.h) * 5,
        L = [];
      for (let i = -CR; i <= CR; i++)
        for (let j = -CR; j <= CR; j++)
          if (!chunks.has(cx + i + "," + (cz + j))) L.push([i, j, Math.hypot(i - fx, j - fz)]);
      L.sort((a, b) => a[2] - b[2]);
      STK.l = L;
    }
    const t0 = performance.now();
    while (STK.l.length && made < 4 && (made == 0 || performance.now() - t0 < 3.5)) {
      const c = STK.l.shift();
      if (!chunks.has(cx + c[0] + "," + (cz + c[1]))) {
        genChunk(cx + c[0], cz + c[1]);
        made++;
      }
    }
  } else {
    STK.k = "";
    const MK = 1;
    for (let d = 0; d <= CR && made < MK; d++)
      for (let i = -d; i <= d && made < MK; i++)
        for (let j = -d; j <= d && made < MK; j++) {
          if (Math.max(Math.abs(i), Math.abs(j)) != d) continue;
          if (!chunks.has(cx + i + "," + (cz + j))) {
            if (DRIVE && d >= 3 && FRN % 3) continue;
            genChunk(cx + i, cz + j);
            made++;
          }
        }
  }
  for (const ch of [...chunks.values()])
    if (Math.abs(ch.cx - cx) > CR + 1 || Math.abs(ch.cz - cz) > CR + 1) dropChunk(ch);
}
function cmpUpd() {
  if (1) {
    const c = $("cmp");
    if (c && c.innerHTML && !window.WS_DBG) c.innerHTML = "";
    return;
  }
  const sx = -42 - pl.position.x,
    sz = -38 - pl.position.z,
    ff = -sx * Math.sin(yaw) - sz * Math.cos(yaw),
    rr = sx * Math.cos(yaw) - sz * Math.sin(yaw);
  $("cmp").innerHTML =
    '<span style="display:inline-block;transform:rotate(' +
    Math.atan2(rr, ff) +
    'rad)">↑</span> Nest ' +
    Math.round(Math.hypot(sx, sz)) +
    " m";
}

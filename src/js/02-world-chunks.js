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
// deterministic size factor 0.5..1.5 from a position, so the world stays the same between runs
function szk(x, z) {
  const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return 0.5 + (v - Math.floor(v));
}
function sizeNode(n) {
  const k = szk(n.x, n.z);
  n.bs = k;
  n.m.scale.setScalar(k);
  for (const o of obstacles) if (o.n === n) o.r *= k;
}
function kskin(n) {
  let nm;
  if (n.type == "wood") {
    nm = pickTree(n.x, n.z);
  } else nm = n.type == "stone" ? (R() < 0.5 ? "rocks" : "rocks") : "jewel"; // only the boulders (the flat "stones" pile is not used); R() kept so the random sequence stays the same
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
  sizeNode(n);
  const i = ch.objs.indexOf(o);
  if (i >= 0) ch.objs.splice(i, 1);
}
function deco(ch) {
  if (ch.d || !kmodels.grass) return;
  ch.d = 1;
  const r = rng(ch.seed ^ 0x9e3779b9),
    x0 = ch.cx * CS,
    z0 = ch.cz * CS;
  // in the car the small decor is hidden: it is only noted (same random sequence) and made by decoFlush later
  const later = !!SMH,
    mk = (n, x, z, ry, w) => {
      const o = kput(n, x, z, ry, w);
      if (o) {
        if (n == "grass") tintObj(o, x, z);
        if (SMH) o.visible = false;
        ch.objs.push(o);
      }
      return o;
    };
  const put = (n, w, big) => {
    const x = x0 + r() * CS,
      z = z0 + r() * CS,
      szf = n == "flowers" || n == "flowers-tall" || n == "mushrooms" ? szk(x, z) : 1;
    if (
      (Math.abs(x) < 34 && Math.abs(z) < 34) ||
      nearPoi(x, z) ||
      SURV.some((q) => q.sit && Math.abs(q.hx - x) < 3.5 && Math.abs(q.hz - z) < 3.5) ||
      nearRoad(x, z, Math.max(2.2, (w || 1) * szf * 0.5 + 1.4))
    )
      return;
    const ry = r() * 6;
    if (big) return kput(n, x, z, ry, w * szf); // a big tree: not small decor, never hidden in the car
    if (later) {
      (ch.dq || (ch.dq = [])).push([n, x, z, ry, w * szf]);
      return;
    }
    return mk(n, x, z, ry, w * szf);
  };
  ch.dmk = mk;
  for (let i = 0; i < 7; i++) put("grass", 1.1);
  for (let k = 0; k < 4; k++) {
    const z = z0 + r() * CS,
      x = RX(z) + (r() < 0.5 ? -1 : 1) * (RHW + 3.5 + r() * 4);
    if (x >= x0 && x < x0 + CS) {
      const ry = r() * 6;
      if (later) (ch.dq || (ch.dq = [])).push(["plant", x, z, ry, 1.3]);
      else mk("plant", x, z, ry, 1.3);
    }
  }
  const pl3 = ["flowers", "flowers-tall", "plant", "mushrooms"];
  for (let i = 0; i < 3; i++) put(pl3[Math.floor(r() * 4)], 1.3);

  for (let q = 0; q < 2; q++)
    if (r() < 0.35) {
      const nm = NX[Math.floor(r() * NX.length)];
      {
        const to = put(nm, NXW[nm] || (nm == "nat-x4" || nm == "nat-x6" ? 2.6 : nm == "nat-x5" ? 2.4 : 5.5), 1);
        if (to && nm != "nat-y160") treeNodeFor(to, ch);
        else if (to) (ch.big || (ch.big = [])).push(to); // removed with the chunk (dropChunk)
      }
    }
}
// smooth value noise (about 9 m blobs): shade the ground in soft patches instead of per triangle
function gnz(x, z) {
  const hh = (a, b) => {
    const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  x /= 9;
  z /= 9;
  const ix = Math.floor(x),
    iz = Math.floor(z);
  let fx = x - ix,
    fz = z - iz;
  fx = fx * fx * (3 - 2 * fx);
  fz = fz * fz * (3 - 2 * fz);
  const a = hh(ix, iz),
    b = hh(ix + 1, iz),
    c = hh(ix, iz + 1),
    d = hh(ix + 1, iz + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}
function genChunk(cx, cz, defer) {
  const tg0 = performance.now();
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
    cl = new Float32Array(p.count * 3),
    // each grid point is shared by up to 6 triangle corners: its depth and colour are worked out once
    // (was ~2400 floorCol calls per chunk, now 441; the result is identical)
    GN = SG + 1,
    GS = CS / SG,
    gD = new Float32Array(GN * GN).fill(-1),
    gC = new Float32Array(GN * GN * 3);
  for (let i = 0; i < p.count; i += 3) {
    rnd(); // keeps the random sequence (trees, rocks...) exactly as before
    for (let k = 0; k < 3; k++) {
      const lx = p.getX(i + k),
        lz = p.getZ(i + k),
        gi = Math.round((lx + CS / 2) / GS) * GN + Math.round((lz + CS / 2) / GS);
      if (gD[gi] < 0) {
        const wx = lx + x0 + CS / 2,
          wz = lz + z0 + CS / 2,
          dp = riverDepth(wx, wz),
          c = floorCol(wx, wz, LT);
        // far (lite) chunks have a coarse 13 m grid: carving the river bed there gave olive blotches along the banks,
        // so they stay flat; the flat water strip covers the river anyway
        if (dp > 0 && !LT) {
          if (dp < 1.04) c.lerp(SANDC, Math.min(0.85, dp * 0.8 + 0.2));
          else c.copy(SANDC).lerp(BEDC, Math.min(1, (dp - 1.04) / 0.4));
        }
        c.multiplyScalar(LT ? 1 : 0.93 + gnz(wx, wz) * 0.14).toArray(gC, gi * 3);
        gD[gi] = dp > 0 && !LT ? dp : 0;
      }
      if (gD[gi] > 0) p.setY(i + k, -gD[gi]);
      const o = (i + k) * 3;
      cl[o] = gC[gi * 3];
      cl[o + 1] = gC[gi * 3 + 1];
      cl[o + 2] = gC[gi * 3 + 2];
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
  // in flight the big flat ground (FARG) shows the very same fields, so the chunks' own ground is not drawn: it was
  // the heavy field shader twice over for most of the screen (over half of the graphics chip's work)
  m.visible = !FLYING;
  m.renderOrder = GORD;
  m.position.set(x0 + CS / 2, 0, z0 + CS / 2);
  grp.add(m);
  scene.add(grp);
  const ch = { key, seed, cx, cz, grp, objs: [], tm: m };
  chunks.set(key, ch);
  buildRoads(ch, defer);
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
      if (t == "wood" || t == "stone") sizeNode(nd);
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
  // second half: trees, rocks, crystals, people, decor. On the ground it runs on a later frame (chunkScan),
  // so one chunk never costs a whole frame; the random sequence is the same either way
  // three steps (trees+rocks, sick people, grass+flowers; addHearts is switched off), each timed for the Debug dump; on the ground each step may land on its own frame
  const step = (k, f) => () => {
    const t0 = performance.now();
    f();
    WS[k] = (WS[k] || 0) + performance.now() - t0;
  };
  const fill = [
    step("gsA", () => {
      if (SIGNS)
        try {
          signsForChunk(ch);
        } catch (e) {
          (window.ERRL = window.ERRL || []).push("signs: " + e.message);
        }
    }),
    step("gnA", () => {
      add("wood", Math.round((2 + Math.floor(rnd() * 3)) / 2));
      add("stone", Math.round((2 + Math.floor(rnd() * 3)) / 2));
      if (rnd() < 0.45) add("crystal", 1);
    }),
    step("gpA", () => {
      // on the ground (queued chunk) each person becomes a step of its own, right after this one
      const L = ch.fill ? [] : null;
      sickSpawn(ch, rnd, L);
      if (L && L.length) ch.fill.unshift(...L.map((f) => step("gpA", f)));
      addHearts(ch);
    }),
    step("gdA", () => {
      deco(ch);
      freezeCh(ch);
      if (FLYING) hideSmall(1);
      else if (SMH) hideDecor(1);
    }),
  ];
  WS.gtA = (WS.gtA || 0) + performance.now() - tg0;
  if (defer) {
    ch.fill = fill;
    CHQ.push(ch);
  } else for (const f of fill) f();
}
// chunks whose second half is still to be built (see genChunk)
const CHQ = [];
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
// small decor noted in the car (deco): the chunks around the hero are made at once, the rest one per frame
// through the chunk queue (chunkScan); beyond ~70 m it is not shown on foot anyway
function decoFlush() {
  const px = pl.position.x,
    pz = pl.position.z,
    L = [];
  for (const ch of chunks.values()) {
    if (!ch.dq) continue;
    const dx = (ch.cx + 0.5) * CS - px,
      dz = (ch.cz + 0.5) * CS - pz;
    L.push([dx * dx + dz * dz, ch]);
  }
  // nothing is made in this frame (getting out of the car made ~9 chunks of decor at once: a 50 ms frame);
  // the chunks go to the front of the chunk queue, nearest first, one per frame
  L.sort((a, b) => b[0] - a[0]);
  for (const [, ch] of L) {
    const run = () => {
      const q = ch.dq;
      ch.dq = null;
      if (q && chunks.get(ch.key) === ch) for (const a of q) ch.dmk(...a);
    };
    (ch.fill || (ch.fill = [])).unshift(run);
    const i = CHQ.indexOf(ch);
    if (i >= 0) CHQ.splice(i, 1);
    CHQ.unshift(ch);
  }
}
function hideDecor(on) {
  if (!on) {
    ypFlush();
    decoFlush();
  }
  for (const ch of chunks.values()) for (const o of ch.objs) o.visible = !on;
  for (const p of POIS)
    if (p.g) for (const o of p.g.children) if (o.userData && o.userData.small) o.visible = !on;
}
function hideSmall(on) {
  if (!on) {
    ypFlush();
    decoFlush();
  }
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
  ch.fill = null; // a half-built chunk that is dropped never gets its trees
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
  if (ch.rd) for (const o of ch.rd) if (o.userData && (o.userData.merged || o.userData.txm)) o.geometry.dispose();
  if (ch.wg) ch.wg.dispose();
  for (const o of ch.objs) scene.remove(o);
  if (ch.big) for (const o of ch.big) scene.remove(o);
  ch.dq = null;
  arrDrop(nodes, (n) => {
    if (n.c != ch.key) return false;
    scene.remove(n.m);
    return true;
  });
  arrDrop(obstacles, (o) => o.c == ch.key);
  chunks.delete(ch.key);
}
const _av = new THREE.Vector3();
function animNear(mx) {
  const r = mx.getRoot();
  r.getWorldPosition(_av);
  const dx = _av.x - pl.position.x,
    dz = _av.z - pl.position.z;
  return mx._boss || dx * dx + dz * dz < 4900; // the boss is always animated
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
    // in the car things appear at 155 m, where the fog (58-160 m) is almost solid: at 100-120 m they popped out of it
    lp = DRIVE ? 24025 : 4900;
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
        d2 = dx * dx + dz * dz,
        v = !SMH && d2 < lim && d2 > 4; // small decor closer than 2 m to the player is hidden (it poked into the camera)
      if (o.visible !== v) o.visible = v;
    }
  // det: far away the object also leaves the scene (cars, people: ~1400 objects that were only hidden);
  // its state stays in VEH / SURV, and it is put back when the hero comes near
  const cull = (o, m, skip, x, z, L, det) => {
    L = L || lp;
    const dx = (x === undefined ? m.position.x : x) - px,
      dz = (z === undefined ? m.position.z : z) - pz;
    if (dx * dx + dz * dz < L) {
      if (o._far) {
        o._far = 0;
        if (o._det) {
          o._det = 0;
          if (!m.parent) scene.add(m);
        }
        if (!skip) m.visible = true;
      }
    } else if (m.visible || (det && o._far && !o._det && m.parent === scene)) {
      o._far = 1;
      m.visible = false;
      if (det && m.parent === scene) {
        scene.remove(m);
        o._det = 1;
      }
    }
  };
  for (const f of foes)
    cull(f, f.m, f.dead > 0 || (f.ship && !SHIPACT) || (f.gn && !f.gn.act), undefined, undefined, f.boss ? 250000 : undefined);
  for (const s of SURV) if (s.m) cull(s, s.m, REC, undefined, undefined, DRIVE ? 24025 : 9500, 1); // people fade out inside the fog, no pop-in
  for (const q of HN) if (q.m) cull(q, q.m, false, q.x, q.z);
  // in the car stones and crystals stay hidden until the sweep after the ship is done (only bosses left)
  const ndShow = true; // stones and crystals are shown from the car too
  for (const n of nodes)
    if (n.m) {
      if (DRIVE && n.type != "wood" && !ndShow) {
        n.m.visible = false;
        n._far = 1;
        continue;
      }
      cull(n, n.m, n.t > 0, n.x, n.z, n.type == "wood" ? (DRIVE ? 24025 : 10000) : lp);
    }
  for (const p of POIS)
    if (p.g && p.g.parent)
      for (const o of p.g.children)
        if (o.userData && o.userData.small)
          cull(o, o, false, p.g.position.x + o.position.x, p.g.position.z + o.position.z, lp);
  // parked cars, and cars you drove and left somewhere (not the one you are in)
  for (const v of VEH) if ((!v.used && v.c) || (v.used && v !== VAN)) cull(v, v.g, false, v.x, v.z, DRIVE ? 32400 : lp, 1);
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
// timed for the Debug dump (it runs up to three times a frame in the car)
function stream() {
  const t0 = performance.now();
  streamIn();
  WS.stA = (WS.stA || 0) + performance.now() - t0;
}
// the extra passes in the car (06-enemies-and-recipes.js): only build missing chunks, skip the rest of streamIn()
function streamMore() {
  if (FLYING) return;
  const t0 = performance.now();
  chunkScan(Math.floor(pl.position.x / CS), Math.floor(pl.position.z / CS));
  WS.stA = (WS.stA || 0) + performance.now() - t0;
}
// one chunk per call, nearest first; in the car chunks 3+ rings out are built at most once per frame
let CHF = -1;
// is a chunk within r rings of (cx, cz) missing
function nearMiss(cx, cz, r) {
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (!chunks.has(cx + i + "," + (cz + j))) return true;
  return false;
}
function chunkScan(cx, cz) {
  // finish a half-built chunk first; in the car this shares the once-per-frame budget of the far rings
  // in the car: the first piece of work each frame always runs, more only while this frame's streaming is under 1.2 ms
  const busy = DRIVE && CHF === WS.t0 && (WS.stA || 0) > 1.2;
  while (CHQ.length && !(CHQ[0].fill && CHQ[0].fill.length)) CHQ.shift();
  // missing ground within 2 rings comes first (after leaving a building or landing, white sky showed where the land
  // was not built yet while trees and grass of the chunks already started were being finished)
  if (CHQ.length && !busy && !nearMiss(cx, cz, 2)) {
    const ch = CHQ[0],
      f = ch.fill.shift();
    if (!ch.fill.length) {
      ch.fill = null;
      CHQ.shift();
    }
    if (DRIVE) CHF = WS.t0;
    const t1 = performance.now();
    f();
    WS.gcA = (WS.gcA || 0) + performance.now() - t1;
    return 1;
  }
  for (let d = 0; d <= CR; d++)
    for (let i = -d; i <= d; i++)
      for (let j = -d; j <= d; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) != d) continue;
        if (!chunks.has(cx + i + "," + (cz + j))) {
          if (DRIVE && d >= 3) {
            if (busy) continue;
            CHF = WS.t0;
          }
          const t1 = performance.now();
          genChunk(cx + i, cz + j, 1);
          WS.gcA = (WS.gcA || 0) + performance.now() - t1;
          WS.gcN = (WS.gcN || 0) + 1;
          return 1;
        }
      }
  return 0;
}
function streamIn() {
  ypPump();
  const t1 = performance.now();
  decoCull();
  WS.dcA = (WS.dcA || 0) + performance.now() - t1;
  FRN++;
  if (PENDC && FRN % 15 == 0) restoreCars();
  const cx = Math.floor(pl.position.x / CS),
    cz = Math.floor(pl.position.z / CS);
  let made = 0;
  const fv = FLYING ? 1 : 0;
  if (fv !== FVIS) {
    FVIS = fv;
    for (const o of KP) o.visible = !fv;
    ren.setPixelRatio(pxRatio(fv));
    WS.rsz = (WS.rsz || 0) + 1;
    lampsFly(fv);
    ren.setSize(innerWidth, innerHeight);
  }
  if (FLYING) {
    VEHH = 1;
    // in the plane cars leave the scene altogether (~17 objects each); after landing decoCull puts back the near ones
    for (const v of VEH)
      if (v.g && v.g.parent === scene) {
        scene.remove(v.g);
        v.g.visible = false;
        v._det = 1;
        v._far = 1;
      }
    if (FRN % 20 == 1) {
      const K = new Set([pl, FLY.m, DR.m, PLANE.g, PARKED && PARKED.m, BOMBM]);
      for (const c of chunks.values()) K.add(c.grp);
      for (const o of FSC.values()) K.add(o.grp);
      for (const q of POIS) {
        K.add(q.g);
        K.add(q.fp); // far mockups: were hidden every 20th frame -> fast flicker
      }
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
    for (const v of VEH)
      if (v.g) {
        // landed: cars taken out of the scene in flight come back at once if near (the rest via decoCull)
        if (v._det && Math.hypot(v.x - pl.position.x, v.z - pl.position.z) < 180) {
          if (!v.g.parent) scene.add(v.g);
          v._det = 0;
          v._far = 0;
        }
        v.g.visible = !v._det;
      }
    for (const o of FHID) o.visible = true;
    FHID.length = 0;
    for (const [o, sv] of PHID) if (!(sv && REC)) o.visible = true;
    PHID.length = 0;
  }
  // in a car the small decor (grass, stones, crystals) is always hidden for speed
  SMH = DRIVE ? 1 : 0;
  if (SMH !== SM0) {
    SM0 = SMH;
    if (!fv) hideDecor(SMH);
  }
  WTU.value = performance.now() / 1000;
  WHU.value = RHW + 2.5;
  if (FARG && FLYING) FARG.position.set(Math.round(pl.position.x / 100) * 100, -0.3, Math.round(pl.position.z / 100) * 100);
  if (FLYING && SIGNFLY && FRN % 10 == 3) signLod();
  if (FLYING && SIGNFLY && FRN % 2 == 1) fscUpd();
  // rebuilt every chunk (40 m), so the mockup always ends where the real road tiles begin
  if (FARR && FLYING && Math.max(Math.abs(pl.position.x - FARX), Math.abs(pl.position.z - FARZ)) >= CS) {
    FARX = pl.position.x;
    FARZ = pl.position.z;
    FARS = 0;
  }
  if (FARR && FLYING && FARS < FARN && !(JT.on && JT.still)) farRoads(FARS++);
  const fm = FLYING ? 2 : DRIVE ? 1 : 0;
  FOGM = fm;
  {
    const F = [
        [30, 100, 105],
        [58, 160, 165],
        [1750, 2250, 2310], // flight: fog only at the very edge; the ground shader lightens the far land itself
      ][fm],
      k = 0.03,
      fg = scene.fog;
    // a living monster is seen from afar: its materials ignore the fog, so the camera only has to reach it
    if (fm < 2 && BOSSES.length && F[2] < 480) F[2] = 480;
    // rain (25d-time-and-rain.js) brings the haze up to ~22% closer on foot and in the car; the camera reach stays
    const rk = fm < 2 && typeof ENV != "undefined" ? ENV.fogK || 0 : 0;
    if (rk > 0.001) {
      F[0] *= 1 - 0.27 * rk; // (F is a fresh array each call)
      F[1] *= 1 - 0.22 * rk;
    }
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
    for (const ch of chunks.values()) {
      if (ch.wm) {
        ch.wm.material = fv ? WATERF : WATERM;
        ch.wm.position.y = fv ? 0.6 : 0;
      }
      if (ch.rd)
        for (const o of ch.rd)
          if (o.userData && o.userData.br) {
            o.position.y = fv ? 1.5 : 0;
            o.updateMatrix();
          }
    }
    if (!fv) farShow();
    if (!fv) blkAll();
    if (!fv) {
      SGMK = "";
      if (SGMB) SGMB.visible = SGMP.visible = false;
    }
    if (!fv) for (const o of [...FSC.values()]) fscDrop(o);
    for (const ch of chunks.values()) if (ch.rd) for (const o of ch.rd) if (o.userData && (o.userData.merged || o.userData.tile)) roadFlyMat(o, !!fv);
    for (const ch of chunks.values())
      if (ch.rd)
        for (const o of ch.rd)
          if (o.userData && o.userData.sign && !SIGNFLY) o.visible = !fv;
          else if (o.children)
            for (const c of o.children) {
              if (c.userData.sgm) c.visible = !fv;
              else if (c.userData.sgp) c.visible = !!fv;
              else if (c.userData.sgt) c.visible = true;
              else if (c.userData.sgl) c.visible = false;
            }
    if (fv && !FARR) for (let i = 0; i < FARN; i++) farRoads(i);
    if (FARR) FARR.visible = !!fv;
    if (fv && !FARG) {
      // split into 100 m tiles: one giant 6 km triangle pair interpolates the world position too coarsely,
      // so the field pattern on the far ground slid and changed colour while flying
      const gg = new THREE.PlaneGeometry(6000, 6000, 60, 60);
      gg.rotateX(-Math.PI / 2);
      gg.setAttribute(
        "color",
        new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count * 3).fill(0.4), 3),
      );
      FARG = new THREE.Mesh(gg, GMAT);
      FARG.frustumCulled = false;
      FARG.renderOrder = GORD;
      scene.add(FARG);
    }
    if (FARG) FARG.visible = !!fv;
    for (const ch of chunks.values()) if (ch.tm) ch.tm.visible = !fv; // (see genChunk)
    hideSmall(fv);
    if (!fv) showPpl();
  }
  if (fv) hidePpl();
  CR = FLYING ? 10 : DRIVE ? 5 : 3;
  for (const ch of chunks.values())
    if (ch.sgPend && KSOK()) {
      ch.sgPend = 0;
      buildRoads(ch);
    }
  if (!FLYING) for (const ch of [...chunks.values()]) if (ch.lite) dropChunk(ch);
  if (FLYING && CHQ.length)
    for (const ch of CHQ.splice(0))
      if (ch.fill) {
        const L = ch.fill;
        ch.fill = null;
        for (const f of L) f();
      }
  if (JT.on && JT.still) return; // jerk test: the world is not loaded or unloaded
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
    while (STK.l.length && made < 2 && (made == 0 || performance.now() - t0 < 3.5)) {
      const c = STK.l.shift();
      if (!chunks.has(cx + c[0] + "," + (cz + c[1]))) {
        genChunk(cx + c[0], cz + c[1]);
        made++;
      }
    }
    if (made) WS.tg.push("ground x" + made);
  } else {
    STK.k = "";
    made += chunkScan(cx, cz);
    // catching up (after a teleport out of a building or a landing): more ground this frame, up to 6 ms in all,
    // while chunks within 3 rings are missing
    if (!DRIVE && nearMiss(cx, cz, 3)) {
      const t0 = performance.now();
      while (performance.now() - t0 < 6 && nearMiss(cx, cz, 3) && chunkScan(cx, cz));
    }
  }
  // in flight a whole row (21+ chunks, ~100 graphics buffers) falls behind at once: 3 chunks a frame, so no jerk
  let dr = FLYING ? 3 : 1e9;
  for (const ch of [...chunks.values()])
    if (Math.abs(ch.cx - cx) > CR + 1 || Math.abs(ch.cz - cz) > CR + 1) {
      dropChunk(ch);
      if (--dr <= 0) break;
    }
  if (FLYING && dr < 3) WS.tg.push("ground dropped x" + (3 - dr));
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

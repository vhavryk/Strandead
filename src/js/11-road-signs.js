// ---- road signs at junctions ----
const DEST = [
  ["Cryo center", -1000, 0],
  ["Hospital", 1000, 0],
  ["Workshop", -80, -40],
  ["Armory", 496, 48],
  ["Police station", -496, -48],
  ["Biolab", 0, 1016],
  ["Supermarket", 2000, -40],
  ["Demolition shop", -540, 1928],
  ["Military base", -400, -5040],
];
const ARR = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"],
  SGT = new Map();
function destTex(line) {
  const c = SGT.get(line);
  if (c) return c;
  const W = 1024,
    Hh = 120,
    cv = document.createElement("canvas");
  cv.width = W;
  cv.height = Hh;
  const x = cv.getContext("2d");
  x.fillStyle = "#1d5a3a";
  x.fillRect(0, 0, W, Hh);
  x.strokeStyle = "#ffffff";
  x.lineWidth = 8;
  x.strokeRect(5, 5, W - 10, Hh - 10);
  x.fillStyle = "#ffffff";
  x.font = "bold 66px sans-serif";
  x.textBaseline = "middle";
  x.textAlign = "left";
  x.fillText(line, 30, Hh / 2 + 4);
  const t = new THREE.CanvasTexture(cv);
  SGT.set(line, t);
  return t;
}
const SGSP = 200, // metres between two large signs (user, 31.12.2026: 200; before 100)
  SGN = 6,
  SGL = 0,
  SEGC = new Map(),
  SGT2 = new Map();
function destTexN(lines) {
  const k = lines.join("|"),
    c = SGT2.get(k);
  if (c) return c;
  const W = 1024,
    L = 110,
    Hh = L * lines.length + 28,
    cv = document.createElement("canvas");
  cv.width = W;
  cv.height = Hh;
  const x = cv.getContext("2d");
  x.fillStyle = "#1d5a3a";
  x.fillRect(0, 0, W, Hh);
  x.strokeStyle = "#ffffff";
  x.lineWidth = 8;
  x.strokeRect(5, 5, W - 10, Hh - 10);
  x.fillStyle = "#ffffff";
  x.font = "bold 70px sans-serif";
  x.textBaseline = "middle";
  x.textAlign = "left";
  lines.forEach((l, i) => x.fillText(l, 30, 14 + L / 2 + i * L + 4));
  const t = new THREE.CanvasTexture(cv);
  SGT2.set(k, t);
  return t;
}
function segInfo(i, j, k) {
  const key = i + "," + j + "," + k,
    c = SEGC.get(key);
  if (c) return c;
  const d = DIRS[k];
  let s = 1,
    end = 0,
    B = null;
  for (; s < 80; s++) {
    const ci = i + d[0] * s,
      cj = j + d[1] * s;
    if (!rcHas(ci, cj)) {
      s--;
      break;
    }
    const n4 = [rcHas(ci, cj - 1), rcHas(ci + 1, cj), rcHas(ci, cj + 1), rcHas(ci - 1, cj)];
    if (n4[0] + n4[1] + n4[2] + n4[3] >= 3) {
      B = [ci, cj];
      break;
    }
    const fwd = rcHas(ci + d[0], cj + d[1]),
      lat = d[0] ? rcHas(ci, cj - 1) || rcHas(ci, cj + 1) : rcHas(ci - 1, cj) || rcHas(ci + 1, cj);
    if (!fwd || lat) break;
  }
  const owner = !B || i < B[0] || (i == B[0] && j < B[1]),
    r = { L: s * RC, owner };
  SEGC.set(key, r);
  return r;
}
function poiHit(x, z) {
  for (const p of POIS) if (Math.hypot(x - p.x, z - p.z) < p.r) return true;
  // villages sit on two fixed 992 m lattices but join POIS only when the player comes near;
  // test the lattice directly so far signs (and their mockups) never land inside a village
  for (const o of [0, 496]) {
    const vx = Math.round((x - o) / 992) * 992 + o,
      vz = Math.round((z - o) / 992) * 992 + o;
    if (!(Math.abs(vx) < 400 && Math.abs(vz) < 400) && Math.hypot(x - vx, z - vz) < 62) return true;
  }
  return false;
}
function signList(P, hx, hz, ref) {
  let all = DEST.map((d) => {
    const vx = d[1] - P[0],
      vz = d[2] - P[1];
    return { n: d[0], vx, vz, dist: Math.hypot(vx, vz), rd: Math.hypot(d[1] - ref[0], d[2] - ref[1]) };
  }).filter((d) => d.dist > 80);
  const ah = all.filter((d) => d.vx * hx + d.vz * hz > 0.2 * d.dist);
  if (ah.length) all = ah;
  all.sort((p, q) => p.rd - q.rd);
  const PIN = ["Hospital", "Supermarket", "Biolab", "Demolition shop", "Military base"];
  return all.length
    ? [
        all[0],
        ...all.filter((d) => d !== all[0] && PIN.includes(d.n)),
        ...all.filter((d) => d !== all[0] && !PIN.includes(d.n)),
      ]
    : [];
}
function signLines(P, hx, hz, ref, n) {
  const rx = -hz,
    rz = hx;
  let ls = signList(P, hx, hz, ref);
  if (ls.length < n) {
    const have = new Set(ls.map((d) => d.n));
    for (const d of DEST) {
      if (have.has(d[0])) continue;
      const vx = d[1] - P[0],
        vz = d[2] - P[1];
      ls.push({ n: d[0], vx, vz, dist: Math.hypot(vx, vz) });
    }
  }
  return ls.slice(0, n).map((d) => {
    const th = Math.atan2(d.vx * rx + d.vz * rz, d.vx * hx + d.vz * hz);
    return (
      ARR[((Math.round(th / 0.7854) % 8) + 8) % 8] +
      " " +
      d.n +
      "  " +
      (d.dist < 1000 ? (Math.round(d.dist / 50) * 50 || 50) + " m" : (d.dist / 1000).toFixed(1) + " km")
    );
  });
}
function signLine(P, hx, hz, rank, ref) {
  const rx = -hz,
    rz = hx,
    ls = signList(P, hx, hz, ref),
    d = ls[Math.max(0, Math.min(rank, ls.length - 1))];
  if (!d) return null;
  const th = Math.atan2(d.vx * rx + d.vz * rz, d.vx * hx + d.vz * hz);
  return (
    ARR[((Math.round(th / 0.7854) % 8) + 8) % 8] +
    " " +
    d.n +
    "  " +
    (d.dist < 1000 ? (Math.round(d.dist / 50) * 50 || 50) + " m" : (d.dist / 1000).toFixed(1) + " km")
  );
}
const KSOK = () => !!(kmodels["ks-hw"] && kmodels["ks-stop"]);
// (sign texts come from the shared letter atlas, 11b-sign-text.js; the per-text canvas textures are gone)
// road sign gantries: 1.5x wider and raised to 13.2 m (the far mockups use the same constants)
const SGW = 1.5,
  SGH = 13.2;
const SGLB = new THREE.BoxGeometry(1, 1, 1),
  SGLM = new THREE.MeshBasicMaterial({ color: 0x1d5a3a, side: THREE.DoubleSide }),
  SGPB = new THREE.BoxGeometry(0.5, SGH, 0.5),
  SGPM = new THREE.MeshLambertMaterial({ color: 0x6a6f78 });
// road signs while flying: off for now (real signs, far mockups and the merged far mesh)
var SIGNFLY = false;
function sgApply(o) {
  const dd = Math.hypot(o.position.x - pl.position.x, o.position.z - pl.position.z);
  const was = o.userData.nr;
  if (dd < 300) o.userData.nr = 1;
  else if (dd > 370) o.userData.nr = 0;
  else if (o.userData.nr === undefined) o.userData.nr = 0;
  if (was !== undefined && was !== o.userData.nr) o.userData.chg = FRN;
  const far = FLYING && !o.userData.nr,
    // swap without a gap: for ~25 frames after a switch both the real sign and the merged far one are shown
    hold = FLYING && o.userData.chg !== undefined && FRN - o.userData.chg < 25,
    real = !far || hold;
  for (const c of o.children) {
    const u = c.userData;
    if (u.sgp) c.visible = !!FLYING && real;
    else if (u.sgt) c.visible = real;
    else if (u.sgl) c.visible = false;
  }
  return far || hold;
}
let SGMB = null,
  SGMP = null,
  SGMK = "";
function sgMerge(L) {
  const B = [],
    P = [],
    v = new THREE.Vector3(),
    add = (A, geo, mw) => {
      const p = geo.attributes.position,
        ix = geo.index;
      const n = ix ? ix.count : p.count;
      for (let k = 0; k < n; k++) {
        v.fromBufferAttribute(p, ix ? ix.getX(k) : k).applyMatrix4(mw);
        A.push(v.x, v.y, v.z);
      }
    };
  for (const o of L) {
    o.updateWorldMatrix(true, true);
    for (const c of o.children) {
      const u = c.userData;
      if (u.sgl) add(B, c.geometry, c.matrixWorld);
      else if (u.sgp) for (const m of c.children) add(P, m.geometry, m.matrixWorld);
    }
  }
  const mk = (A, mat, old, nrm) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(A), 3));
    if (nrm) g.computeVertexNormals();
    if (old) {
      old.geometry.dispose();
      old.geometry = g;
      return old;
    }
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  SGMB = mk(B, SGLM, SGMB, 0);
  SGMP = mk(P, SGPM, SGMP, 1);
  SGMB.visible = SGMP.visible = true;
}
function farCull() {
  const px = pl.position.x,
    pz = pl.position.z;
  for (const ch of chunks.values()) {
    const d = Math.hypot(ch.cx * CS + CS / 2 - px, ch.cz * CS + CS / 2 - pz);
    if (d > 560) ch.fh = 1;
    else if (d < 500) ch.fh = 0;
    const v = !ch.fh;
    if (ch.tm) ch.tm.visible = v;
    if (ch.rd) for (const o of ch.rd) if (o.userData && (o.userData.merged || o.userData.tile)) o.visible = v;
  }
}
function farShow() {
  for (const ch of chunks.values()) {
    ch.fh = 0;
    if (ch.tm) ch.tm.visible = true;
    if (ch.rd)
      for (const o of ch.rd) if (o.userData && (o.userData.merged || o.userData.tile)) o.visible = true;
  }
}
function signLod() {
  const L = [];
  let h = 0;
  for (const ch of [...chunks.values(), ...FSC.values()])
    if (ch.rd)
      for (const o of ch.rd) {
        if (!o.userData || !o.userData.sg) continue;
        if (sgApply(o)) {
          L.push(o);
          h = (h * 31 + Math.round(o.position.x * 3 + o.position.z * 7)) % 1e9;
        }
      }
  const k = L.length + ":" + h;
  if (k !== SGMK) {
    SGMK = k;
    sgMerge(L);
  }
}
function ksBoard(g, line, wid, bottom, back) {
  const n = Array.isArray(line) ? line.length : 1,
    sx = wid / 0.925,
    sy = sx * n,
    pw = wid * 0.92,
    ph = (pw * 240 * n) / 1024,
    yb = bottom - 0.4876 * sy;
  const m = kmodels["ks-hw"].clone(true);
  m.scale.set(sx, sy, sx);
  m.position.y = yb;
  m.userData.sgm = 1;
  m.visible = !FLYING;
  g.add(m);
  {
    const px = new THREE.Group();
    for (const q of [-1, 1]) {
      const b = new THREE.Mesh(SGPB, SGPM);
      b.position.set(0, SGH / 2, q * 0.54 * wid);
      px.add(b);
    }
    px.userData.sgp = 1;
    px.visible = !!FLYING;
    g.add(px);
  }
  const yc = yb + 0.5875 * sy;
  const f = txtFace(line, pw, ph); // text from the shared letter atlas (11b-sign-text.js)
  f.position.set(-0.055 * sx, yc, 0);
  f.rotation.y = -Math.PI / 2;
  f.userData.sgt = 1;
  g.add(f);
  {
    const lb = new THREE.Mesh(SGLB, SGLM);
    lb.scale.set(0.3, ph, pw);
    lb.position.set(0, yc, 0);
    lb.userData.sgl = 1;
    lb.visible = false;
    g.add(lb);
  }
  g.userData.sg = 1;
  if (back) {
    const nb = Array.isArray(back) ? back.length : 1,
      k = txtFace(back, pw, (pw * 240 * nb) / 1024);
    k.position.set(0.045 * sx, yc, 0);
    k.rotation.y = Math.PI / 2;
    k.userData.sgt = 1;
    g.add(k);
  }
}
var SIGNC = { large: 0, turn: 0 },
  SIGDBG = null,
  PINN = ["Hospital", "Supermarket", "Biolab", "Demolition shop", "Military base"];
// Sign placement algorithm. Road graph = junction cells (>=3 neighbours) joined by straight segments (segInfo: length L, owner end).
// TURN sign: on every approach to a junction, 60 m before it, over the road; two lines: nearest place to the left / to the right.
// LARGE sign: on every segment (owner end only) with L >= 320: sgCount(L) signs exactly SGSP = 200 m apart, centred on the segment, the
// outer ones at least 100 m from the turn signs: 4 on a road of 992 m (at 196, 396, 596, 796: none falls on the village or park in the
// middle, 62 m round 496; with 3 the middle one did and the others were 400 m apart), 1 on 448 m. Front text is for traffic heading to
// the owner junction (places ahead, nearest first from where they entered), back text for the opposite direction; where fewer places than signs lie ahead
// (the edge of the map) the last one comes again with its smaller distance.
const sgCount = (L) => Math.floor((L - 320) / SGSP) + 1;
const JBC = new Map();
let RCBB = null;
// junction cells of one block. A road cell lies on the 992 m lattice (latCell), in RCELL, or next to them (rcFill),
// so away from RCELL only the rows/columns within 1 cell of a lattice line are tested (was all 1024 cells, ~31 ms
// for a new district at speed). Same cells, same order as the full scan.
function jbScan(i0, j0, B) {
  if (!RCBB) {
    RCBB = [1e9, -1e9, 1e9, -1e9];
    for (const k of RCELL) {
      const c = k.split(","),
        i = +c[0],
        j = +c[1];
      RCBB = [Math.min(RCBB[0], i), Math.max(RCBB[1], i), Math.min(RCBB[2], j), Math.max(RCBB[3], j)];
    }
    RCBB = [RCBB[0] - 2, RCBB[1] + 2, RCBB[2] - 2, RCBB[3] + 2];
  }
  const l = [],
    test = (i, j) => {
      if (!rcHas(i, j)) return;
      if (rcHas(i, j - 1) + rcHas(i + 1, j) + rcHas(i, j + 1) + rcHas(i - 1, j) >= 3) l.push([i, j]);
    },
    i1 = i0 + B,
    j1 = j0 + B;
  if (!(i1 <= RCBB[0] || i0 > RCBB[1] || j1 <= RCBB[2] || j0 > RCBB[3])) {
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) test(i, j);
    return l;
  }
  const near = (m) => m <= 1 || m >= 61,
    rowOk = (j) => near(((j % 62) + 62) % 62),
    colOk = (i) => near((((i - 31) % 62) + 62) % 62);
  for (let j = j0; j < j1; j++) if (rowOk(j)) for (let i = i0; i < i1; i++) test(i, j);
  for (let i = i0; i < i1; i++) if (colOk(i)) for (let j = j0; j < j1; j++) if (!rowOk(j)) test(i, j);
  l.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return l;
}
function junctionsNear(xa, za, xb, zb) {
  const B = 32,
    res = [];
  for (let bi = Math.floor(xa / RC / B); bi <= Math.floor(xb / RC / B); bi++)
    for (let bj = Math.floor(za / RC / B); bj <= Math.floor(zb / RC / B); bj++) {
      const kk = bi + "," + bj;
      let l = JBC.get(kk);
      if (!l) {
        l = jbScan(bi * B, bj * B, B);
        if (RIVOK) JBC.set(kk, l);
      }
      for (const q of l) res.push(q);
    }
  return res;
}
// (wrapped by signsForChunk in 11b-sign-text.js, which merges the texts of the chunk afterwards)
function signsForChunk0(ch) {
  if (!KSOK()) {
    ch.sgPend = 1;
    return;
  }
  ch.sgPend = 0;
  const x0 = ch.cx * CS,
    z0 = ch.cz * CS,
    R0 = 82; // segInfo walks up to 80 cells, so every segment that can reach this chunk is seen
  for (const [i, j] of junctionsNear(x0 - R0 * RC, z0 - R0 * RC, x0 + CS + R0 * RC, z0 + CS + R0 * RC)) {
    const mask = [rcHas(i, j - 1), rcHas(i + 1, j), rcHas(i, j + 1), rcHas(i - 1, j)].map(Number);
    const cx = i * RC,
      cz = j * RC;
    for (let k = 0; k < 4; k++) {
      if (!mask[k]) continue;
      const a = DIRS[k];
      // cheap reject before the segment walk: the road runs along this junction's row or column,
      // so it can only reach the chunk if that row/column crosses it and it heads towards it
      if (a[1] == 0 ? cz < z0 || cz >= z0 + CS || (a[0] > 0 ? x0 + CS <= cx : x0 > cx) : cx < x0 || cx >= x0 + CS || (a[1] > 0 ? z0 + CS <= cz : z0 > cz))
        continue;
      const sg = segInfo(i, j, k),
        L = sg.L,
        rx = a[1],
        rz = -a[0];
      {
        // skip segments that never pass through this chunk (cheap test before the place lookup)
        const ex = cx + a[0] * L,
          ez = cz + a[1] * L;
        if (Math.max(cx, ex) < x0 || Math.min(cx, ex) >= x0 + CS || Math.max(cz, ez) < z0 || Math.min(cz, ez) >= z0 + CS)
          continue;
      }
      const put = (d, line, back, kind, wid) => {
        const px = cx + a[0] * d,
          pz = cz + a[1] * d;
        if (
          px < x0 ||
          px >= x0 + CS ||
          pz < z0 ||
          pz >= z0 + CS ||
          poiHit(px, pz) ||
          riverDist(px, pz) < RHW + 10
        )
          return;
        const g = G();
        ksBoard(g, line, wid || 22.8 * SGW, SGH, back);
        g.rotation.y = Math.atan2(a[1], -a[0]);
        g.position.set(px, 0, pz);
        ch.grp.add(g);
        ch.rd.push(g);
        g.userData.sign = 1;
        if (FLYING && !SIGNFLY) g.visible = false;
        else if (FLYING && sgApply(g)) {
          for (const c of g.children) if (c.userData.sgl) c.visible = true;
          SGMK = "";
        }
        SIGNC[kind]++;
        if (SIGDBG) SIGDBG.push([px, pz, kind]);
        for (const s of [-0.54 * (wid || 22.8 * SGW), 0.54 * (wid || 22.8 * SGW)])
          obstacles.push({ x: px + rx * s, z: pz + rz * s, r: 0.6, c: ch.key, sg: 1 });
      };
      if (TURNS && L >= 170) {
        const hx = -a[0],
          hz = -a[1],
          rxx = -hz,
          rzz = hx,
          E = [];
        const fmt = (d) =>
          d < 1000 ? (Math.round(d / 50) * 50 || 50) + " m" : (d / 1000).toFixed(1) + " km";
        const AR = [];
        for (let q = 0; q < 4; q++) {
          if (q == k || !mask[q]) continue;
          const b = DIRS[q],
            rel = b[0] * rxx + b[1] * rzz,
            fw = b[0] * hx + b[1] * hz;
          AR.push({
            b,
            C: [],
            ar: fw > 0.5 ? "\u2191" : rel > 0 ? "\u2192" : "\u2190",
            pos: fw > 0.5 ? 1 : rel > 0 ? 2 : 0,
            fw,
          });
        }
        for (const d of DEST) {
          const vx = d[1] - cx,
            vz = d[2] - cz,
            dist = Math.hypot(vx, vz);
          if (dist < 60) continue;
          let bi = -1,
            bc = 0.5;
          AR.forEach((r, ix) => {
            const c = (vx * r.b[0] + vz * r.b[1]) / dist;
            if (c > bc) {
              bc = c;
              bi = ix;
            }
          });
          if (bi >= 0) AR[bi].C.push({ n: d[0], dist });
        }
        for (const r of AR) {
          r.C.sort((p, q) => p.dist - q.dist);
          const pin = r.C.filter((d) => PINN.includes(d.n));
          if (r.fw > 0.5 && !pin.length) continue;
          const pick = pin.length ? pin.slice(0, 2) : r.C.slice(0, 1);
          pick.forEach((d, ix) =>
            E.push({
              pos: r.pos,
              pri: ix * 2 + (r.fw > 0.5 ? 0 : 1) * 0.5,
              t: r.ar + " " + d.n + "  " + fmt(d.dist),
            }),
          );
        }
        E.sort((p, r) => p.pri - r.pri);
        const sel = E.slice(0, 3)
          .sort((p, r) => p.pos - r.pos)
          .map((u) => u.t);
        if (sel.length)
          put(
            60,
            sel,
            signLines([cx + a[0] * 60, cz + a[1] * 60], a[0], a[1], [cx, cz], sel.length),
            "turn",
            16 * SGW,
          );
      }
      if (!sg.owner || L < 320) continue;
      const c = sgCount(L),
        st = (L - (c - 1) * SGSP) / 2;
      for (let n = 0; n < c; n++) {
        const d = st + n * SGSP,
          px = cx + a[0] * d,
          pz = cz + a[1] * d;
        const f = signLine([px, pz], -a[0], -a[1], c - 1 - n, [cx + a[0] * L, cz + a[1] * L]),
          b = signLine([px, pz], a[0], a[1], n, [cx, cz]);
        if (!f) continue;
        put(d, f, b, "large");
      }
    }
  }
}
const FSC = new Map();
function fscDrop(o) {
  scene.remove(o.grp);
  arrDrop(obstacles, (b) => b.c == o.key);
  FSC.delete(o.mk);
}
// in flight the far signs stand where no chunk is loaded; on foot (25x) everywhere past the next chunk, because there the
// real signs fade out past 100 m and the far ones (far pass only) stand behind them
function live(key, dx, dz) {
  return FLYING ? chunks.has(key) : Math.max(Math.abs(dx), Math.abs(dz)) <= 1;
}
function fscUpd() {
  if (!KSOK() || !SIGNS) return;
  const R = 15,
    cx0 = Math.floor(pl.position.x / CS),
    cz0 = Math.floor(pl.position.z / CS);
  for (const o of [...FSC.values()])
    if (live(o.mk, o.cx - cx0, o.cz - cz0) || Math.max(Math.abs(o.cx - cx0), Math.abs(o.cz - cz0)) > R + 4) fscDrop(o);
  let n = 0;
  const C = [];
  for (let dx = -R; dx <= R; dx++)
    for (let dz = -R; dz <= R; dz++) {
      const cx = cx0 + dx,
        cz = cz0 + dz,
        key = cx + "," + cz;
      if (!live(key, dx, dz) && !FSC.has(key)) C.push([dx * dx + dz * dz, dx, dz]);
    }
  C.sort((p, q) => p[0] - q[0]);
  for (const [, dx, dz] of C) {
    if (n >= 6) break;
    {
      const cx = cx0 + dx,
        cz = cz0 + dz,
        key = cx + "," + cz;
      if (live(key, dx, dz) || FSC.has(key)) continue;
      const o = { key: "F" + key, mk: key, cx, cz, grp: new THREE.Group(), rd: [] }; // (own key: its obstacles are its own)
      FSC.set(key, o);
      n++;
      try {
        signsForChunk(o);
      } catch (e) {
        (window.ERRL = window.ERRL || []).push("fsc: " + e.message);
      }
      if (o.rd.length) scene.add(o.grp);
    }
  }
}
const BLK = new Map(),
  BS = 8;
function blkMeshes(ch) {
  const out = [];
  const walk = (o) => {
    for (const c of o.children) {
      if (c.userData && c.userData.sg) continue;
      if (c.isMesh && !c.isSkinnedMesh && c.visible && c.geometry && c.geometry.attributes.position) {
        const m = c.material,
          at = Object.keys(c.geometry.attributes);
        if (
          !Array.isArray(m) &&
          !m.map &&
          !m.isShaderMaterial &&
          at.every((a) => a == "position" || a == "normal" || a == "color" || a == "uv")
        )
          out.push(c);
      }
      if (c.children && c.children.length && c.visible) walk(c);
    }
  };
  walk(ch.grp);
  return out;
}
function blkClear(b) {
  for (const m of b.hid) m.visible = true;
  b.hid = [];
  for (const m of b.out) {
    scene.remove(m);
    m.geometry.dispose();
  }
  b.out = [];
}
function blkBuild(b, L) {
  blkClear(b);
  const G2 = new Map(),
    V = new THREE.Vector3(),
    nm = new THREE.Matrix3();
  for (const ch of L) {
    ch.grp.updateMatrixWorld(true);
    for (const m of blkMeshes(ch)) {
      const hc = !!m.geometry.attributes.color,
        k = m.material.uuid + ":" + hc;
      let g = G2.get(k);
      if (!g) {
        g = { mat: m.material, hc, it: [] };
        G2.set(k, g);
      }
      g.it.push(m);
    }
  }
  for (const g of G2.values()) {
    let nv = 0,
      ni = 0;
    for (const m of g.it) {
      const ge = m.geometry;
      nv += ge.attributes.position.count;
      ni += ge.index ? ge.index.count : ge.attributes.position.count;
    }
    const P = new Float32Array(nv * 3),
      N = new Float32Array(nv * 3),
      C = g.hc ? new Float32Array(nv * 3) : null,
      I = new Uint32Array(ni);
    let vo = 0,
      io = 0;
    for (const m of g.it) {
      const ge = m.geometry,
        pa = ge.attributes.position,
        na = ge.attributes.normal,
        ca = ge.attributes.color;
      nm.getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < pa.count; i++) {
        V.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld);
        P[(vo + i) * 3] = V.x;
        P[(vo + i) * 3 + 1] = V.y;
        P[(vo + i) * 3 + 2] = V.z;
        if (na) {
          V.fromBufferAttribute(na, i).applyMatrix3(nm).normalize();
          N[(vo + i) * 3] = V.x;
          N[(vo + i) * 3 + 1] = V.y;
          N[(vo + i) * 3 + 2] = V.z;
        } else N[(vo + i) * 3 + 1] = 1;
        if (C) {
          C[(vo + i) * 3] = ca.getX(i);
          C[(vo + i) * 3 + 1] = ca.getY(i);
          C[(vo + i) * 3 + 2] = ca.getZ(i);
        }
      }
      if (ge.index) {
        for (let i = 0; i < ge.index.count; i++) I[io++] = ge.index.getX(i) + vo;
      } else for (let i = 0; i < pa.count; i++) I[io++] = vo + i;
      vo += pa.count;
      m.visible = false;
      b.hid.push(m);
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute("position", new THREE.BufferAttribute(P, 3));
    bg.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    if (C) bg.setAttribute("color", new THREE.BufferAttribute(C, 3));
    bg.setIndex(new THREE.BufferAttribute(I, 1));
    bg.computeBoundingSphere();
    const mm = new THREE.Mesh(bg, g.mat);
    mm.matrixAutoUpdate = false;
    scene.add(mm);
    b.out.push(mm);
  }
}
function blkUpd() {
  const pcx = Math.floor(pl.position.x / CS),
    pcz = Math.floor(pl.position.z / CS),
    want = new Map();
  for (const ch of chunks.values()) {
    if (Math.max(Math.abs(ch.cx - pcx), Math.abs(ch.cz - pcz)) <= 3) continue;
    const k = Math.floor(ch.cx / BS) + "," + Math.floor(ch.cz / BS);
    let w = want.get(k);
    if (!w) {
      w = [];
      want.set(k, w);
    }
    w.push(ch);
  }
  for (const [k, b] of BLK)
    if (!want.has(k)) {
      blkClear(b);
      BLK.delete(k);
    }
  let n = 0;
  for (const [k, L] of want) {
    const sig = L.map((c) => c.key)
      .sort()
      .join("|");
    let b = BLK.get(k);
    if (!b) {
      b = { sig: "", hid: [], out: [] };
      BLK.set(k, b);
    }
    if (b.sig === sig) continue;
    if (n++ >= 2) break;
    b.sig = sig;
    blkBuild(b, L);
  }
}
function blkAll() {
  for (const b of BLK.values()) blkClear(b);
  BLK.clear();
}
function mergeTiles(ch) {
  const tl = ch.rd.filter((o) => o.userData && o.userData.tile);
  if (tl.length < 2) return;
  ch.grp.updateMatrixWorld(true);
  const G2 = new Map();
  for (const o of tl)
    o.traverse((m) => {
      if (!m.isMesh || m.isSkinnedMesh || !m.geometry.attributes.position) return;
      const mt = m.material,
        k = (mt.name || "") + ":" + mt.color.getHex();
      let g = G2.get(k);
      if (!g) {
        g = { mat: mt, it: [], om: m.userData.om || null }; // om: the tile's own material while it flies with FRM
        G2.set(k, g);
      }
      g.it.push(m);
    });
  const V = new THREE.Vector3(),
    nm = new THREE.Matrix3(),
    out = [];
  for (const g of G2.values()) {
    let nv = 0,
      ni = 0;
    for (const m of g.it) {
      nv += m.geometry.attributes.position.count;
      ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count;
    }
    const P = new Float32Array(nv * 3),
      N = new Float32Array(nv * 3),
      UV = g.it[0].geometry.attributes.uv ? new Float32Array(nv * 2) : null, // textured tiles (City Kit Roads) keep their UVs
      I = new Uint32Array(ni);
    let vo = 0,
      io = 0;
    for (const m of g.it) {
      const ge = m.geometry,
        pa = ge.attributes.position,
        na = ge.attributes.normal;
      nm.getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < pa.count; i++) {
        V.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld);
        P[(vo + i) * 3] = V.x;
        P[(vo + i) * 3 + 1] = V.y;
        P[(vo + i) * 3 + 2] = V.z;
        if (na) {
          V.fromBufferAttribute(na, i).applyMatrix3(nm).normalize();
          N[(vo + i) * 3] = V.x;
          N[(vo + i) * 3 + 1] = V.y;
          N[(vo + i) * 3 + 2] = V.z;
        } else N[(vo + i) * 3 + 1] = 1;
        if (UV && ge.attributes.uv) {
          UV[(vo + i) * 2] = ge.attributes.uv.getX(i);
          UV[(vo + i) * 2 + 1] = ge.attributes.uv.getY(i);
        }
      }
      if (ge.index) {
        for (let i = 0; i < ge.index.count; i++) I[io++] = ge.index.getX(i) + vo;
      } else for (let i = 0; i < pa.count; i++) I[io++] = vo + i;
      vo += pa.count;
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute("position", new THREE.BufferAttribute(P, 3));
    bg.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    if (UV) bg.setAttribute("uv", new THREE.BufferAttribute(UV, 2));
    bg.setIndex(new THREE.BufferAttribute(I, 1));
    bg.computeBoundingSphere();
    const mm = new THREE.Mesh(bg, g.mat);
    mm.userData.merged = 1;
    if (g.om) mm.userData.om = g.om;
    out.push(mm);
  }
  for (const o of tl) {
    ch.grp.remove(o);
    const k = ch.rd.indexOf(o);
    if (k >= 0) ch.rd.splice(k, 1);
  }
  for (const mm of out) {
    ch.grp.add(mm);
    ch.rd.push(mm);
  }
}
function buildRoads(ch, noSigns) {
  if (ch.rd)
    for (const o of ch.rd) {
      ch.grp.remove(o);
      if (o.userData && o.userData.txm) o.geometry.dispose(); // merged sign texts (11b-sign-text.js)
    }
  ch.rd = [];
  const x0 = ch.cx * CS,
    z0 = ch.cz * CS;
  for (let i = Math.ceil(x0 / RC); i < Math.ceil((x0 + CS) / RC); i++)
    for (let j = Math.ceil(z0 / RC); j < Math.ceil((z0 + CS) / RC); j++) {
      if (!rcHas(i, j)) continue;
      const mask = [rcHas(i, j - 1), rcHas(i + 1, j), rcHas(i, j + 1), rcHas(i - 1, j)].map(Number);
      const pk = tilePick(mask);
      let o;
      // the real tiles also on the far chunks in flight (merged per chunk), so every road has the same colour
      if (pk && kmodels[pk[0]]) o = tileCell(pk[0], pk[1]);
      else {
        o = new THREE.Mesh(PHG, ROADM);
        o.position.y = 0.04;
      }
      o.userData.tile = 1;
      o.position.x = i * RC;
      o.position.z = j * RC;
      ch.grp.add(o);
      ch.rd.push(o);
    }
  try {
    mergeTiles(ch);
  } catch (e) {}
  {
    const f = FSC.get(ch.key);
    if (f && FLYING) fscDrop(f); // (on foot the far signs stay: the real ones fade out past 100 m, 25x)
  }
  // noSigns: genChunk builds the signs as a step of their own on a later frame
  if (SIGNS && !noSigns)
    try {
      signsForChunk(ch);
    } catch (e) {
      (window.ERRL = window.ERRL || []).push("signs: " + e.message);
    }
  try {
    let first = 1;
    for (let m = Math.ceil(z0 / 992); m * 992 < z0 + CS; m++) {
      const zb = m * 992;
      // each chunk builds the 16 m pieces of the bridge that stand in it
      for (let k = 0; k < BRN; k++) {
        const bx = RX(zb) + (k - (BRN - 1) / 2) * RC;
        if (bx < x0 || bx >= x0 + CS) continue;
        const b = mkBridge(k);
        b.userData.br = 1;
        b.position.set(bx, 0, zb);
        b.visible = !FLYING; // (from the plane: brFly, 25p)
        ch.grp.add(b);
        ch.rd.push(b);
        // the parapets stop people and cars (br: on a road, but not a forgotten tree)
        if (first) arrDrop(obstacles, (o) => o.br && o.c == ch.key);
        first = 0;
        if (BRP.g) for (let x = -RC / 2; x < RC / 2; x += 1.3) for (const s of [-1, 1]) obstacles.push({ x: bx + x, z: zb + s * 7.75, r: 0.4, c: ch.key, br: 1 });
      }
    }
  } catch (e) {}
}
// a bridge (the road runs along x): 10 pieces of 16 m, all the same geometry, parts of Kenney's City Kit Roads merged once. Each
// piece stands on a pair of piers with a beam; every other one is turned round, so the lamps stand on both sides in turn
const BRP = { g: null, e: null, m: null },
  BRN = 10; // pieces (BRH, 17)
function mkBridge(k) {
  const b = G();
  if (!kmodels["rd-slab"] || !kmodels["rd-lamp"]) {
    A(b, Bx(RC, 1.2, 15), 0x9aa0ab, 0, -0.68, 0); // (the models are still loading: the roads are built again after it)
    return b;
  }
  if (!BRP.g) {
    let P = [],
      N = [],
      U = [];
    const v = new THREE.Vector3(),
      n3 = new THREE.Matrix3(),
      geo = () => {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
        P = [];
        N = [];
        U = [];
        return g;
      },
      // a plain block in the colour of the last thing put
      box = (x, y, z, w, h, d) => {
        const u = U.slice(-2),
          a = new THREE.BoxGeometry(w, h, d).toNonIndexed().attributes;
        for (let i = 0; i < a.position.count; i++) {
          P.push(a.position.getX(i) + x, a.position.getY(i) + y, a.position.getZ(i) + z);
          N.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
          U.push(u[0], u[1]);
        }
      },
      put = (n, x, y, z, ry, sx, sy, sz) => {
        const w = new THREE.Matrix4().compose(
          new THREE.Vector3(x, y, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)),
          new THREE.Vector3(sx, sy, sz),
        );
        kmodels[n].updateMatrixWorld(true);
        kmodels[n].traverse((o) => {
          if (!o.isMesh) return;
          BRP.m = BRP.m || o.material;
          const e = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
            a = e.attributes,
            m = w.clone().multiply(o.matrixWorld);
          n3.getNormalMatrix(m);
          for (let i = 0; i < a.position.count; i++) {
            v.fromBufferAttribute(a.position, i).applyMatrix4(m);
            P.push(v.x, v.y, v.z);
            v.fromBufferAttribute(a.normal, i).applyMatrix3(n3).normalize();
            N.push(v.x, v.y, v.z);
            U.push(a.uv.getX(i), a.uv.getY(i));
          }
        });
      },
      q = Math.PI / 2;
    put("rd-barrier-end", 0, 0, 0, q, RC, RC, RC / 2); // lower and lower towards the bank
    BRP.e = geo();
    put("rd-slab", 0, -1.28, 0, 0, RC, 60, 15.6); // the deck: its top lies below the road tiles, no z-fighting with them
    put("rd-barrier", 0, 0, 0, q, RC, RC, RC); // parapets 1.3 m high over the water
    put("rd-pillar", 0, -1.2, 8.7, 0, 3, 3, 3);
    box(0, -1.7, 0, 2, 0.9, 20); // the beam under the deck, and two piers from the river bed up to the parapets, outside of them
    for (const s of [-1, 1]) {
      box(0, -1.9, s * 8.95, 1.7, 5.6, 1.7);
      box(0, 1.05, s * 8.95, 2.2, 0.4, 2.2);
    }
    put("rd-lamp", 8, -0.1, 8.15, 0, 11, 11, 11);
    BRP.g = geo();
    BRP.m = BRP.m.clone();
    BRP.m.polygonOffset = false;
  }
  const o = G();
  o.rotation.y = k % 2 ? Math.PI : 0;
  o.add(new THREE.Mesh(BRP.g, BRP.m));
  const lg = lampGeo("rd-lamp"), // the glowing glass of the lamp
    w = new THREE.Mesh(lg[2], lg[3]);
  w.position.set(8, -0.11, 8.15);
  w.scale.setScalar(11 / 9);
  o.add(w);
  b.add(o);
  if (k == 0 || k == BRN - 1) {
    const e = new THREE.Mesh(BRP.e, BRP.m);
    e.position.x = k ? 12 : -12;
    e.rotation.y = k ? 0 : Math.PI;
    b.add(e);
  }
  return b;
}

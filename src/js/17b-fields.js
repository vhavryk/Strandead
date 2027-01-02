// ---- farm land: fields of different size with furrows, dirt roads round every few of them, rows of trees ----
// The fields are cut as in polya-flight (user, 1.1.2027: "of different size as there"; before, one field of ~215 m a block of 248 m): lines
// about 496 m apart (moved by up to 45 m; where a real road runs, x = 496 + 992 k and z = 992 k, not moved) make squares with a dirt road
// round them; a square is cut into 2 or 3 strips, each strip again into 2 or 3 fields: 4 to 9 fields a square, 120 to 340 m long and wide,
// with no road between them. The rows of a field run along its longer side (3 of 4). What a square looks like follows from its number; towns
// and other places stand in a round meadow cut out of the fields. FLD.tx holds it all for the ground's shader (fldC: in the plane 25j,
// underfoot GMAT), 32 x 32 squares round the plane, 17 pixels each: 0 = the cuts of the square (255ths of its width) and which way; 1-3 = the
// cuts of each strip; 4-12 = the fields (colour; which picture and which way the rows run); 13-16 = the place by each corner (its meadow).
// FLD.ln: the lines.
const FLD = { S: 496, N: 32, W: 17, R: 2600, J: 45, RF: 560, tx: null, ln: null, uB: { value: null }, uN: { value: null }, id: [], fly: 0, m: new Map() };
// the kinds of trees that stand together, as in polya-flight: conifers, leafy ones (2 oaks to a birch), birches with a pine among them. The birch
// is the user's new model (2.1.2027); the bent pine (pf-pine2) only on slopes, elsewhere the straight one (user, 1.1.2027)
const FIRS = ["pf-spruce", "pf-pine", "pf-pine2", "pf-spruce2"],
  LEAFY = ["pf-oak", "pf-oak", "pf-birch"],
  ORANGE = ["pf-birch", "pf-birch", "pf-pine"];
const treeW = (nm) => TW(nm);
// crops: from the user's own game polya-flight (30.12.2026, "copy the ground and the river"): four kinds (young green, wheat, stubble,
// green), each with its share and five tints; the pictures of the fields are in FLDT
const CROPS = [
  [0.3, 0xdee8c9, 0xebf8ee, 0xf6eea9, 0xdbe8d8, 0xb0cfc7],
  [0.3, 0xfff6e6, 0xf6eebb, 0xf2d285, 0xfcd6b1, 0xffedbf],
  [0.1, 0xfbece9, 0xecd4c3, 0xe7d8c5, 0xffedcb, 0xcecbc3],
  [0.3, 0xeef3bf, 0xbddaef, 0xcef3a5, 0xbecbb5, 0xfaf095],
];
// the two textures of polya-flight. at: 16 pictures of a whole field (4 kinds x 4) with its rows, the edge, the tractor's
// rounds and tracks; nz: soft waves for the water of the river (FLDT: 17-river-and-trees.js)
function fldTex() {
  if (FLDT.at.value) return;
  const { sin, cos, floor, min } = Math,
    rnd = (i, j, seed) => {
      let v = Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(seed || 0, 83492791) ^ 245012;
      return () => {
        v = (v + 0x6d2b79f5) | 0;
        let k = v;
        k = Math.imul(k ^ (k >>> 15), k | 1);
        k ^= k + Math.imul(k ^ (k >>> 7), k | 61);
        return ((k ^ (k >>> 14)) >>> 0) / 4294967296;
      };
    },
    tex = (n, fn) => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = n;
      fn(cv.getContext("2d"), n);
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.flipY = false;
      return t;
    };
  FLDT.nz.value = tex(256, (c, n) => {
    const r = rnd(7, 12),
      g = c.createImageData(n, n),
      p = g.data;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const u = (i * 2 * Math.PI) / n,
          v = (j * 2 * Math.PI) / n,
          o = 4 * (j * n + i),
          a = 0.35 * sin(u * 3 + 0.8 * sin(5 * v)) + 0.26 * cos(2 * v + sin(u * 3)) + 0.21 * cos(4 * u + 3 * v) + 0.1 * cos(6 * v - 5 * u) + 0.05 * sin(13 * v + 6 * u);
        p[o] = 128 + 140 * a;
        p[o + 1] = r() * 255;
        p[o + 2] = 128 + 70 * sin(u * 5 + sin(2 * v)) + 42 * sin(v * 4 + u * 2) + 25 * sin(9 * u - 11 * v);
        p[o + 3] = 255;
      }
    c.putImageData(g, 0, 0);
  });
  // the rows of the 16 fields; w: how many times wider (and fewer) they are
  const rows = (c, N, w) => {
    const n = N / 4,
      z = 512 / n; // (the waves of the rows are counted in pixels of the big picture)
    for (let k = 0; k < 16; k++) {
      const r = rnd(k, 88),
        m = k % 4,
        group = floor(k / 4),
        g = c.createImageData(n, n),
        d = g.data,
        base = [0xb7c348, 0xfab53c, 0xd09951, 0x83aa38][group],
        count = [14 + 2 * m, 34 + m * 6, 54 + m * 7, 22 + 4 * m][group] / w;
      c.save();
      c.translate(m * n, group * n);
      c.beginPath();
      c.rect(0, 0, n, n);
      c.clip();
      for (let y = 0; y < n; y++) {
        const sy = 3 * sin(y * z * 0.009 + 1.3 * k);
        for (let x = 0; x < n; x++) {
          const i = 4 * (x + y * n),
            t = ((x * z + sy + sin((x * 0.03 + y * 0.013) * z) * 0.86) / 512) * count,
            ed = min(x, y, n - 1 - x, n - 1 - y);
          let a = 1;
          if (group === 0) a = (floor(t) % 2 ? 0.936 : 1.043) + (t % 1) * 0.025;
          // (only the rows: no slow waves of light and dark over them, they looked like dark spots; user, 31.12.2026)
          if (group === 1) a = 0.93 + (t % 1) * 0.122;
          if (group === 2) a = 0.91 + 0.135 * (t % 1) + 0.035 * cos(t * 1.5);
          if (group === 3) a = 0.957 + 0.07 * (t % 1);
          a += (r() - 0.5) * 0.098;
          if (ed < 5 + r() * 3) a = ed < 5 ? 0.85 : 0.92;
          else if (ed < 12) a = 0.96;
          const q = ed < 4 ? 0x687c33 : base;
          d[i] = (q >> 16) * a;
          d[i + 1] = ((q >> 8) & 255) * a;
          d[i + 2] = (q & 255) * a;
          d[i + 3] = 255;
        }
      }
      c.putImageData(g, m * n, group * n);
      c.restore();
    }
  };
  // on foot and in the car another picture: a quarter of the stripes (the user, 31.12.2026) and no tractor's tracks, half the size: from
  // close the tracks were only blurred dark spots; fldUpd changes the two over
  FLDT.foot = tex(1024, (c, N) => rows(c, N, 4));
  FLDT.at.value = FLDT.fly = tex(2048, (c, N) => {
    const n = N / 4;
    rows(c, N, 1);
    for (let k = 0; k < 16; k++) {
      const m = k % 4,
        group = floor(k / 4);
      c.save();
      c.translate(m * n, group * n);
      if (m !== 1 || group < 2) {
        c.strokeStyle = group === 1 ? "#91612a69" : "#3e371951";
        c.lineWidth = 2.6;
        for (const j of [15, 21]) {
          const e = n - j,
            R = 35;
          c.beginPath(); // (a rectangle with round corners)
          c.moveTo(j + R, j);
          c.arcTo(e, j, e, e, R);
          c.arcTo(e, e, j, e, R);
          c.arcTo(j, e, j, j, R);
          c.arcTo(j, j, e, j, R);
          c.closePath();
          c.stroke();
        }
        if (m !== 2 || group === 0)
          for (let j = 0; j < 3; j++) {
            const x = 100 + j * 150;
            c.strokeStyle = "#44360d58";
            for (const q of [0, 6]) {
              c.beginPath();
              c.moveTo(x + q, 21);
              c.lineTo(x + q, n - 21);
              c.stroke();
            }
          }
      }
      c.restore();
    }
  });
  for (const t of [FLDT.fly, FLDT.foot]) {
    t.anisotropy = min(4, ren.capabilities ? ren.capabilities.getMaxAnisotropy() : 1);
    ren.initTexture(t); // both on the graphics chip now, not at the first take-off
  }
}
const fmod = (a, n) => ((a % n) + n) % n;
// a real road runs along line k (s: 0 = lines across x, 1 = across z)
const fldRoad = (k, s) => fmod(k, 2) == 1 - s;
// where line k runs
function fldLine(k, s) {
  if (fldRoad(k, s)) return k * FLD.S;
  return k * FLD.S + (Math.round(rng(Math.imul(fmod(k, FLD.N) * 2 + s + 11, 2654435761) | 0)() * 254) / 127 - 1) * FLD.J;
}
// square i,j: { b: its bytes for the shader, F: its fields [x, z, width, height] }
function fldBlock(i, j) {
  const r = rng((Math.imul(i, 374761393) ^ Math.imul(j, 668265263)) | 0),
    x0 = fldLine(i, 0),
    x1 = fldLine(i + 1, 0),
    z0 = fldLine(j, 1),
    z1 = fldLine(j + 1, 1),
    W = x1 - x0,
    H = z1 - z0,
    b = new Uint8Array(FLD.W * 4).fill(255),
    F = [];
  villageEnsure((x0 + x1) / 2, (z0 + z1) / 2); // (some villages are only found when one comes near)
  const FR = (p) => p.fr || (/^park/.test(p.id) ? p.r + 28 : p.r), // (a park: with its ring of houses)
    // (fr: the meadow round a place that is wider than the place, the airfield)
    P = POIS.filter((p) => FR(p) && !p.wt && !/in$/.test(p.id) && Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)) < FR(p) + 12), // (wind turbines stand in the fields)
    green = [],
    m8 = (v) => Math.max(0, Math.min(255, Math.round(v)));
  // the meadow in each quarter of the square. Two places in a quarter far from each other (or one that is too big to note): no meadow, green
  // striped fields up to the houses
  for (let q = 0; q < 4; q++) {
    const a0 = x0 + ((q & 1) * W) / 2,
      c0 = z0 + ((q >> 1) * H) / 2,
      hit = P.filter((p) => Math.hypot(Math.max(a0 - p.x, 0, p.x - a0 - W / 2), Math.max(c0 - p.z, 0, p.z - c0 - H / 2)) < FR(p) + 12),
      p0 = hit.reduce((a, p) => (!a || FR(p) > FR(a) ? p : a), null),
      o = (13 + q) * 4;
    if (hit.some((p) => FR(p) > 480 || Math.hypot(p.x - p0.x, p.z - p0.z) + FR(p) > FR(p0) + 40)) green.push([a0, c0]);
    else if (p0) {
      b.set([m8((p0.x - i * FLD.S) / 6 + 127), m8((p0.z - j * FLD.S) / 6 + 127), m8((FR(p0) + 12) / 2), /^park/.test(p0.id) ? 128 : 255], o); // (128: a park, no dirt road in it either)
      continue;
    }
    b.set([0, 0, 0, 0], o);
  }
  // the cuts, in 24ths as in polya-flight
  const cut = () => (r() < 0.53 ? [0, 9 + Math.floor(r() * 6), 24] : [0, 7 + Math.floor(r() * 3), 15 + Math.floor(r() * 3), 24]),
    put = (o, c) => ((b[o] = c[1] * 10.625), (b[o + 1] = c.length > 3 ? c[2] * 10.625 : 255)),
    K = (v) => (v == 24 ? 1 : Math.floor(v * 10.625) / 255), // (exactly where the shader sees them)
    al = r() < 0.5 ? 1 : 0, // first across z
    A = cut();
  put(0, A);
  b[2] = al;
  b[3] = [13, 14, 15, 16].some((q) => b[q * 4 + 3]) ? 255 : 0; // is there a meadow to look up
  let last = -1;
  for (let s = 0; s < A.length - 1; s++) {
    const C = cut();
    put(4 + s * 4, C);
    for (let t = 0; t < C.length - 1; t++) {
      const u = [K(A[s]), K(A[s + 1]), K(C[t]), K(C[t + 1])],
        [ax, bx, az, bz] = al ? [u[2], u[3], u[0], u[1]] : u,
        f = [x0 + ax * W, z0 + az * H, (bx - ax) * W, (bz - az) * H];
      let c = last;
      while (c == last) {
        let u = r();
        c = 0;
        while (c < CROPS.length - 1 && u > CROPS[c][0]) u -= CROPS[c++][0];
      }
      last = c;
      if (green.some((g) => f[0] < g[0] + W / 2 && f[0] + f[2] > g[0] && f[1] < g[1] + H / 2 && f[1] + f[3] > g[1])) c = (s + t) % 2 ? 3 : 0;
      const q0 = CROPS[c][1 + Math.floor(r() * 5)],
        l = 0.92 + r() * 0.08; // (never over 1: a byte over 255 starts again from 0, yellow fields came out emerald)
      // (the last byte: which of the 16 pictures; 8 = the rows run along x)
      b.set([Math.round((q0 >> 16) * l), Math.round(((q0 >> 8) & 255) * l), Math.round((q0 & 255) * l), (c * 4 + Math.floor(r() * 4)) * 16 + 4 + (f[2] > f[3] != r() < 0.25 ? 8 : 0)], (4 + s * 3 + t) * 4);
      F.push(f);
    }
  }
  return { b, F, x0, x1, z0, z1 };
}
function fldInit() {
  if (FLD.tx) return;
  fldTex();
  const t = (d, w, h) => {
      const q = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
      q.needsUpdate = true; // (nearest pixel, no small copies: the defaults of a data texture)
      return q;
    },
    L = new Uint8Array(FLD.N * 2 * 4);
  for (let s = 0; s < 2; s++)
    for (let k = 0; k < FLD.N; k++)
      for (let q = 0; q < 4; q++) L[(s * FLD.N + k) * 4 + q] = q == 3 ? 255 : Math.round(((fldLine(k + q - 1, s) - (k + q - 1) * FLD.S) / FLD.J + 1) * 127);
  FLD.uN.value = FLD.ln = t(L, FLD.N, 2);
  FLD.uB.value = FLD.tx = t(new Uint8Array(FLD.N * FLD.N * FLD.W * 4), FLD.N * FLD.W, FLD.N);
}
// the squares that came near are written into the texture, 3 at most at a time; all of them when the one under the
// hero is missing (start, a jump to another place) or a flight begins
function fldUpd() {
  fldInit();
  FLDT.at.value = FLYING ? FLDT.fly : FLDT.foot;
  const all =
    (FLYING && !FLD.fly) ||
    FLD.id[fmod(Math.round(pl.position.z / FLD.S), FLD.N) * FLD.N + fmod(Math.round(pl.position.x / FLD.S), FLD.N)] !==
      Math.round(pl.position.x / FLD.S) + "," + Math.round(pl.position.z / FLD.S);
  FLD.fly = FLYING ? 1 : 0;
  if (!all && FRN % 8 != 5) return;
  const S = FLD.S,
    ci = Math.round(pl.position.x / S),
    cj = Math.round(pl.position.z / S),
    n = Math.ceil((FLYING ? FLD.R : FLD.RF) / S);
  let k = 0;
  for (let a = -n; a <= n; a++)
    for (let c = -n; c <= n; c++) {
      const i = ci + a,
        j = cj + c,
        o = fmod(j, FLD.N) * FLD.N + fmod(i, FLD.N),
        id = i + "," + j;
      if (FLD.id[o] === id) continue;
      if (!all && k >= 3) break;
      k++;
      FLD.id[o] = id;
      FLD.tx.image.data.set(fldBlock(i, j).b, o * FLD.W * 4);
    }
  if (k) FLD.tx.needsUpdate = true;
}
// the trees of square i,j: [x, z, kind, size, turn in quarters]. The same trees stand on the ground (genChunk) and are seen from the plane
// (25k). Planted as in polya-flight (the user, 31.12.2026, "make the trees as there"; its treesFor): one loose wavy row at the edge of a
// field, of one sort, dense or with gaps, a small tree beside every fifth; woods of up to 35 trees in the corners of fields; along the river
// belts of 2 to 4 rows. Before: three even rows of mixed trees at each dirt road, no woods
const BELT = { G: 8.5 }; // metres between two trees of a row in the belts between the fields
function fldRows(i, j) {
  const key = i + "," + j;
  let L = FLD.m.get(key);
  if (L) return L;
  if (FLD.m.size > 160) FLD.m.clear();
  FLD.m.set(key, (L = []));
  const B = fldBlock(i, j),
    r = rng((Math.imul(i, 2246822519) ^ Math.imul(j, 3266489917)) | 0),
    pick = (l) => l[Math.floor(r() * l.length)],
    SORT = [LEAFY, FIRS, ORANGE],
    gap = (p, d) => Math.hypot(Math.max(B.x0 - p.x, 0, p.x - B.x1), Math.max(B.z0 - p.z, 0, p.z - B.z1)) < (p.r || 0) + d,
    near = POIS.filter((p) => gap(p, 30)),
    // a tree h metres high; rv: how near the river it may stand
    tree = (x, z, h, sort, rv) => {
      const k = pick(SORT[sort]),
        nm = k == "pf-pine2" && hillSlope(x, z) < 0.1 ? "pf-pine" : k,
        q = Math.floor(r() * pfTurns(nm)); // (so many of its turns are photographed: impAll, 25i)
      if (x < B.x0 || x >= B.x1 || z < B.z0 || z >= B.z1) return;
      if (Math.hypot(x, z) < 60 || waterD(x, z) < rv || near.some((p) => Math.hypot(x - p.x, z - p.z) < (p.r || 0) + (/^park/.test(p.id) ? 30 : 12)) || onApproach(x, z)) return;
      if (onRoad(x, z) || onRoad(x + 4, z) || onRoad(x - 4, z) || onRoad(x, z + 4) || onRoad(x, z - 4)) return; // (4 m from the asphalt)
      if (x - B.x0 < 4.5 || B.x1 - x < 4.5 || z - B.z0 < 4.5 || B.z1 - z < 4.5) return; // (the dirt road)
      if (rv == 18) for (const t of L) if ((t[0] - x) * (t[0] - x) + (t[1] - z) * (t[1] - z) < 9) return; // (not in another tree: where belts and woods meet)
      L.push([x, z, nm, h / 5, q]);
    };
  // the banks of the river: belts of 2 to 4 rows, the inner ones mostly conifers
  if (B.x0 < 540 && B.x1 > 30)
    for (const s of [-1, 1])
      for (let z = B.z0 + r() * 7.5; z < B.z1; z += 7.5) {
        const w = Math.sin(z * 0.028 + s * 2) + Math.sin(z * 0.009),
          rows = w > 0.88 ? 4 : w > -0.73 ? 3 : 2;
        for (let m = 0; m < rows; m++) {
          const x = RX(z) + s * (RHW + 8.1 + m * 7.2 + 3.6 * r()) * Math.sqrt(1 + dRX(z) * dRX(z)),
            h = 8.7 + r() * 8.6 + 1.68 * m,
            sort = r() < (m > 0 ? 0.61 : 0.23) ? 1 : 0;
          if (r() > 0.112 && Math.abs(z - Math.round(z / 992) * 992) > 26) tree(x, z, h, sort, 7.5);
        }
      }
  lakeTrees(B, r, tree); // (17e)
  // between the fields dense belts as along the river and round the lakes (user, 2.1.2027; before, one loose row, and a quarter of the edges had
  // none): 2 or 3 rows right on the edge between two fields, 1 or 2 on each side of a dirt road, one opening of 14 m in each belt to walk or
  // drive through. Along the real roads the loose row stays (the view from the car)
  for (const [fx, fz, w, h] of B.F)
    for (const side of [0, 1]) {
      const len = side ? w : h,
        lo = side ? B.z0 : B.x0,
        hi = side ? B.z1 : B.x1,
        e0 = side ? fz : fx,
        e1 = e0 + (side ? h : w),
        at = (q, a) => (side ? [fx + q, a] : [a, fz + q]), // q along the edge, a = the place across it
        mode = r(),
        sort = pick([0, 0, 0, 0, 1, 2]);
      // (the far edge of the square: its dirt road has a belt on this side too)
      const E = [];
      if (e0 - lo > 1) E.push([e0, 0]);
      else if (!fldRoad(side ? j : i, side)) E.push([e0 + 8, 1]);
      else
        for (let q = 6; q < len - 6; q += mode > 0.64 ? 8 : 13) {
          if (r() < (mode > 0.53 ? 0.15 : 0.48)) continue;
          const [x, z] = at(q + r() * 5, e0 + 14 + r() * 5 + 2 * Math.sin(q * 0.071));
          tree(x, z, 8 + 7 * r(), sort, 18); // (no small trees, none under 8 m: the user, 2.1.2027)
        }
      if (hi - e1 < 1 && !fldRoad((side ? j : i) + 1, side)) E.push([e1 - 8, -1]);
      for (const [a, sd] of E) {
        const ph = r() * 9,
          open = 20 + r() * Math.max(1, len - 54),
          fir = r() < 0.35 ? 0.65 : 0.2; // (a belt mostly of conifers or of oaks)
        for (let q = 4; q < len - 4; q += BELT.G) {
          const wv = Math.sin(q * 0.028 + ph) + Math.sin(q * 0.009 + 2 * ph),
            n = sd ? (wv > 0.3 ? 2 : 1) : wv > 0.5 ? 3 : 2;
          for (let m = 0; m < n; m++) {
            const [x, z] = at(q + 3.5 * r(), a + (sd ? sd * m * 7 : (m - (n - 1) / 2) * 6.5) + 2.6 * (r() - 0.5) + 1.6 * Math.sin(q * 0.07 + ph)),
              hh = 8 + r() * 7.5,
              so = r() < fir ? 1 : 0;
            if (r() < 0.88 && Math.abs(q - open) > 7) tree(x, z, hh, so, 18);
          }
        }
      }
    }
  // two woods in every square, each at the north edge of a field; not by a place
  for (let k = 0; k < 2; k++) {
    const f = pick(B.F),
      gx = f[0] + 25 + r() * 0.64 * f[2],
      gz = f[1] + 13;
    if (POIS.some((p) => Math.hypot(gx - p.x, gz - p.z) < (p.r || 0) + 60)) continue;
    for (let n = 0; n < 35; n++) {
      const dx = r() * 94 - 45,
        dz = r() * 52 - 18;
      if (dx * dx * 0.26 + dz * dz > 680) continue;
      tree(gx + dx, gz + dz, 9 + r() * 11, r() > 0.34 ? 1 : 2, 18);
    }
  }
  return L;
}
// the trees of square i,j as impostors into L: [x, z, size, first picture, tint]
function fldTrees(i, j, L) {
  for (const [x, z, nm, k, q] of fldRows(i, j)) {
    const e = IMT.e.get(nm + q);
    if (e) L.push([x, z, e.kx * treeW(nm) * k, e.first, 0xffffff]);
  }
}
// the trees that stand in the square x0..x0 + w, z0..z0 + w
function fldTreesIn(x0, z0, w) {
  const L = [],
    S = FLD.S,
    J = FLD.J + 1;
  for (let i = Math.floor((x0 - J) / S) - 1; i <= Math.floor((x0 + w + J) / S); i++)
    for (let j = Math.floor((z0 - J) / S) - 1; j <= Math.floor((z0 + w + J) / S); j++)
      for (const t of fldRows(i, j)) if (t[0] >= x0 && t[0] < x0 + w && t[1] >= z0 && t[1] < z0 + w) L.push(t);
  return L;
}
// the parks (18-extra-parks.js): id, x, z, side of the road. Here, because no dirt road may cross them
const PARKS = [
  ["park1", -400, -480, 1],
  ["park2", -400, 352, -1],
  ["park3", -800, 400, -1],
  ["park4", 400, -352, -1],
  ["park5", 400, 480, 1],
  ["park6", 880, -416, 1],
];
// more parks, with a ring of houses round each, to 15 km from the city: about every third place of the village lattice
// (992 m apart along the roads, two lattices) is a park instead of a village. None near the wind farms, the river, the
// city or any other place. [id, x, z, side of the sign, number]; null: a village stands there
const PKM = new Map(),
  PKR = { R: 15000, on: 0 }; // on: all places are known (19)
function parkNode(x, z) {
  if (!PKR.on) return null;
  const key = x + "," + z;
  let p = PKM.get(key);
  if (p !== undefined) return p;
  const d = Math.hypot(x, z),
    h = (Math.imul(x + 50021, 73856093) ^ Math.imul(z + 90007, 19349663)) >>> 4,
    r = rng(h);
  p = null;
  if (
    d > 1200 && d <= PKR.R && r() < 0.36 &&
    riverDist(x, z) > RHW + 110 &&
    !RCELL.has(x / RC + "," + z / RC) &&
    !WFP.some((f) => Math.hypot(f[1] - x, f[2] - z) < 900) &&
    !POIS.some((q) => !q.vg && !q.wt && Math.hypot(q.x - x, q.z - z) < (q.fr || q.r) + 220)
  )
    p = ["park" + (x < 0 ? "m" + -x : x) + "_" + (z < 0 ? "m" + -z : z), x, z, r() < 0.5 ? 1 : -1, 100 + Math.floor(r() * 9000)];
  PKM.set(key, p);
  return p;
}
// the number of a park (its trees, gazebo and houses follow from it)
const parkNo = (P) => (P[4] === undefined ? PARKS.indexOf(P) : P[4]);
// all parks nearer than R to x, z
function parksNear(x, z, R) {
  const L = PARKS.filter((p) => Math.hypot(p[1] - x, p[2] - z) < R);
  for (const o of [0, 496])
    for (let a = Math.ceil((x - R - o) / 992); a <= Math.floor((x + R - o) / 992); a++)
      for (let b = Math.ceil((z - R - o) / 992); b <= Math.floor((z + R - o) / 992); b++) {
        const p = parkNode(992 * a + o, 992 * b + o);
        if (p && Math.hypot(p[1] - x, p[2] - z) < R) L.push(p);
      }
  return L;
}
// the road cell i,j next to a lattice park: the road goes round it in a square of 96 m. undefined: no park here
function parkRoad(i, j) {
  for (const o of [0, 31]) {
    const a = Math.round((i - o) / 62) * 62 + o,
      b = Math.round((j - o) / 62) * 62 + o,
      m = Math.max(Math.abs(i - a), Math.abs(j - b));
    if (m <= 3 && parkNode(a * RC, b * RC)) return m == 3;
  }
}
// the colour of the land at p (before the light); fw: metres a pixel along x and z. Six to eight texture reads
const FLDGL = `
uniform sampler2D uB,uN,uAt,uNz,uSM;uniform float uT;uniform vec4 uSC4,uSE4;
const float S=${FLD.S}.,N=${FLD.N}.;
// the lines on both sides of coordinate v: (low, high, number of the low one)
vec3 ln(float v,float row){float i=floor(v/S+.5);vec3 o=(floor(texture2D(uN,vec2((mod(i,N)+.5)/N,row)).rgb*255.+.5)/127.-1.)*${FLD.J}.+(i+vec3(-1.,0.,1.))*S;
 return v<o.y?vec3(o.x,o.y,i-1.):vec3(o.y,o.z,i);}
// pixel k of square c; by: as bytes
vec4 bk(vec2 c,float k){return texture2D(uB,vec2((mod(c.x,N)*${FLD.W}.+k+.5)/(N*${FLD.W}.),(mod(c.y,N)+.5)/N));}
vec4 by(vec4 q){return floor(q*255.+.5);}
// 1 inside (d > 0), 0 outside, one pixel (f metres) soft
float in1(float d,float f){return clamp(d/f+.5,0.,1.);}
// furrows every w metres, gone when they get finer than the pixels (f = metres a pixel)
float fur(float v,float w,float f){return sin(v*6.2832/w)*(1.-smoothstep(.22,.5,f/w));}
float hs(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
// distance to the middle of the river
${RIVGL}float rvD(vec2 p){return abs(p.x-rvX(p.y))/rvL(p.y);}
vec3 fldC(vec2 p,vec2 fw){
 // (no light and dark patches on the fields: taken out by the user, 31.12.2026; 1.025 = the mean brightness they had)
#ifdef FLYG
 vec2 gX=dFdx(p),gY=dFdy(p);
#endif
 const float pt=1.025;
 vec3 X=ln(p.x,.25),Z=ln(p.y,.75);vec2 c=vec2(X.z,Z.z),a=p-vec2(X.x,Z.x),b=vec2(X.y,Z.y)-p;
 // grass: a lawn, one even green as a stripe of the green fields, with their grain, on foot and from the plane (user, 1.1.2027: "like a green
 // stripe, but only one, like a lawn"; before, a darker green, on foot with soft waves of two greens)
#ifdef FLYG
 float nz=.08*(hs(floor(mod(p,512.)*1.5))-.5)*(1.-smoothstep(.2,.6,max(fw.x,fw.y)));
#else
 float nz=.07*(hs(floor(mod(p,256.)*9.))-.5)*(1.-smoothstep(.03,.15,max(fw.x,fw.y)));
#endif
 vec3 gs=vec3(.415,.575,.165)*(1.+nz),col=gs;
 // the field at p: first the strip of the square, then the field in it. f0, f1: its corners in metres from the square's
 vec2 W=vec2(X.y-X.x,Z.y-Z.x),q=a/W*255.;vec4 A=by(bk(c,0.));float al=A.z,u=mix(q.x,q.y,al),v=mix(q.y,q.x,al);
 float s=u<A.x?0.:u<A.y?1.:2.;vec2 U=s<.5?vec2(0.,A.x):s<1.5?A.xy:vec2(A.y,255.),B=by(bk(c,1.+s)).xy;
 float t=v<B.x?0.:v<B.y?1.:2.;vec2 V=t<.5?vec2(0.,B.x):t<1.5?B:vec2(B.y,255.);
 vec4 k=bk(c,4.+3.*s+t);float kb=floor(k.a*255.+.5),kd=floor(kb/16.),dr=step(7.5,kb-kd*16.);
 vec2 f0=(al>.5?vec2(V.x,U.x):vec2(U.x,V.x))/255.*W,f1=(al>.5?vec2(V.y,U.y):vec2(U.y,V.y))/255.*W,fs=max(f1-f0,1.),fa=a-f0;
 // x: across the rows, y: along them
 vec2 vw=dr>.5?fa.yx:fa.xy,vs=dr>.5?fs.yx:fs,tl=vec2(mod(kd,4.),floor(kd*.25));
 // up to the dirt road itself, the trees stand on the field: no green strips between the fields (the user, 31.12.2026)
 vec2 lo=a-3.2,hi=b-3.2;
 float m=in1(lo.x,fw.x)*in1(hi.x,fw.x)*in1(lo.y,fw.y)*in1(hi.y,fw.y);
 float pk=0.;
 if(A.w>9.){vec4 M=by(bk(c,13.+step(.5*W.x,a.x)+2.*step(.5*W.y,a.y)));if(M.w>9.){float md=M.z*2.-length(p-c*S-(M.xy-127.)*6.);m*=1.-in1(md,max(fw.x,fw.y));if(M.w<200.)pk=smoothstep(8.,16.,md);}}
#ifndef FLYG
 // on foot the picture of the field is read here, for the grass too: inside the branch its slopes were wrong at the field's edge (a dashed
 // line); given slopes cost more, so they are given only right at the edge between two fields
 vec2 uf=(tl+.004+.992*clamp(vw/vs,.03,.97))*.25; // (.03: without the dark rim of the picture)
 vec3 tx=texture2D(uAt,uf).rgb;
 {vec2 e=min(fa,f1-a)-2.5*fw;if(min(e.x,e.y)<0.){vec2 sl=.248/vs*(dr>.5?fw.yx:fw);tx=texture2DGradEXT(uAt,uf,vec2(sl.x,0.),vec2(0.,sl.y)).rgb;}}
#endif
 if(m>0.){
 float f=mix(fw.x,fw.y,dr);
#ifdef FLYG
 // the picture of the whole field, turned along the rows (the slopes of p are given: at the edge of a picture its place jumps)
 vec2 st=.248/vs,uv=(tl+.004+.992*clamp(vw/vs,.012,.988))*.25; // (.012: without the picture's green rim)
 vec3 fc=k.rgb*texture2DGradEXT(uAt,uv,(dr>.5?gX.yx:gX)*st,(dr>.5?gY.yx:gY)*st).rgb*vec3(.881,.922,.929)*pt;
#else
 vec3 fc=k.rgb*tx*vec3(.881,.922,.929)*pt;
 // from close, where the picture is only a blur (2.5 pixels a metre): furrows, grooves with a light rim, a grain
 if(f<.6){float u=fract(vw.x/FURW*2.+.004*sin(vw.y*1.9))*FURW*.5,fu=f+.05,q=1.-smoothstep(.05,.1,f);
 float fr=q*(.07*(in1(u-FURW*.5+.7,fu)-in1(u-FURW*.5+.35,fu))-.12*in1(u-FURW*.5+.35,fu))+.075*fur(vw.x,6.4,f);
 fc*=(1.+fr)*(1.+.07*(hs(floor(mod(p,256.)*9.))-.5)*(1.-smoothstep(.03,.15,f)));}
#endif
 col=mix(col,fc,m);}
 // dirt roads along the lines: two wheel tracks and a grassy middle
 vec2 l=min(a,b);
 if(min(l.x,l.y)<5.5){l+=vec2(sin(p.y*.05),sin(p.x*.05))*.7;vec2 ro=vec2(in1(4.-l.x,fw.x),in1(4.-l.y,fw.y));
 vec2 mid=vec2(in1(.8-l.x,fw.x),in1(.8-l.y,fw.y))*(1.-smoothstep(1.,3.,fw));
 float rd=max(ro.x,ro.y)*(1.-pk);
 col=mix(col,mix(vec3(.63,.565,.42),vec3(.47,.49,.28),.6*max(mid.x*(1.-ro.y),mid.y*(1.-ro.x))),rd);}
 if(abs(p.x-288.)<230.){ // no fields in the river: grass and a sandy edge
  float r=rvD(p),e=max(fw.x,.4);
  col=mix(col,gs,in1(${(RHW + 22).toFixed(1)}-r,e));col=mix(col,vec3(.62,.55,.385),
#ifdef FLYG
  in1(${(RHW + 5).toFixed(1)}-r,e)
#else
  in1(${(RHW + RBK + 1).toFixed(1)}-r,e)
#endif
  );}
#ifdef LAKE
 {float r=vLD+${RHW}.,e=max(fw.x,.4);
  col=mix(col,gs,in1(${(RHW + 22).toFixed(1)}-r,e));col=mix(col,vec3(.62,.55,.385),
#ifdef FLYG
  in1(${(RHW + 5).toFixed(1)}-r,e)
#else
  in1(${(RHW + RBK + 1).toFixed(1)}-r,e)
#endif
  );}
#endif
 if(dot(p,p)<3600.)col=mix(col,gs,1.-smoothstep(45.,60.,length(p)));
 // the parks: grass only
 if(abs(p.x)<940.&&abs(p.y)<540.){float q=1e3;${PARKS.map((k) => `q=min(q,length(p-vec2(${k[1].toFixed(1)},${k[2].toFixed(1)})));`).join("")}col=mix(col,gs,1.-smoothstep(46.,58.,q));}
 // darker, as in polya-flight (the user, 31.12.2026; measured there from 123 m up: the greens were 13-16 % darker than here): the greens
 // by 16 %, the rest by 8 %
 // the shadows of clouds pass over the land (taken out and asked for again by the user, 31.12.2026: as weak as they were last, 12 % darker)
#ifdef FLYG
 float sh=smoothstep(.56,.9,texture2D(uNz,p*.00182+vec2(.41-.004*uT,.061)).r);
#else
 float sh=vNz;
#endif
 // the long shadows of the trees (25uc)
 if(uSC4.w>0.){float ts=uSC4.w*(1.-smoothstep(uSE4.z,uSE4.w,length(p-uSE4.xy)));ts*=texture2D(uSM,(p-uSC4.xy)*uSC4.z+.5).r;col*=mix(vec3(1.),vec3(.6,.65,.71),ts);}
 return col*mix(vec3(1.),vec3(.875,.91,.96),sh)*mix(vec3(.92),vec3(.83,.85,.9),smoothstep(0.,.1,col.g-col.r));}`;

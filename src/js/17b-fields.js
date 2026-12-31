// ---- farm land: blocks of fields with furrows, dirt roads between them, rows of trees ----
// Lines about 248 m apart (moved by up to 45 m, so the blocks differ in size) cut the land into blocks; every fourth line is
// where the real road runs (496 + 992 k) and is not moved. A block is one or two strips of crops along x or z, and has
// a row of trees on its west and / or north side. What a block looks like follows from its number; towns
// and other places stand in a round meadow cut out of the fields. FLD.tx holds it all for the ground's shader (fldC: in the plane 25j, underfoot GMAT), 64 x 64 blocks around the plane:
// 5 pixels a block (cuts and flags, the strips' colours with alpha = how deep the furrows are, the meadow's middle and size). FLD.ln: the lines.
const FLD = { TWO: 0, S: 248, N: 64, R: 2600, J: 45, RF: 560, tx: null, ln: null, uB: { value: null }, uN: { value: null }, id: [], fly: 0, m: new Map() };
// the kinds of trees that stand together, as in polya-flight: conifers, leafy ones, birches with a pine among them
const FIRS = ["pf-spruce", "pf-pine", "pf-pine2", "pf-spruce2"],
  LEAFY = ["pf-oak", "pf-birch"],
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
// where line k runs (the same along x and z but for the seed s)
function fldLine(k, s) {
  if (fmod(k, 4) == 2) return k * FLD.S; // a real road
  return k * FLD.S + (Math.round(rng(Math.imul(fmod(k, FLD.N) * 2 + s + 11, 2654435761) | 0)() * 254) / 127 - 1) * FLD.J;
}
// block i,j: { b: the 20 bytes for the shader, w, n: trees on the west / north side }
function fldBlock(i, j) {
  const r = rng((Math.imul(i, 374761393) ^ Math.imul(j, 668265263)) | 0),
    x0 = fldLine(i, 0),
    x1 = fldLine(i + 1, 0),
    z0 = fldLine(j, 1),
    z1 = fldLine(j + 1, 1),
    b = [];
  villageEnsure((x0 + x1) / 2, (z0 + z1) / 2); // (some villages are only found when one comes near)
  const FR = (p) => p.fr || (/^park/.test(p.id) ? p.r + 28 : p.r); // (a park: with its ring of houses)
  // (fr: the meadow round a place that is wider than the place, the airfield)
  const hit = POIS.filter((p) => FR(p) && !p.wt && // (wind turbines stand in the fields)
       !/in$/.test(p.id) && Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)) < FR(p) + 12),
    p0 = hit.reduce((a, p) => (!a || FR(p) > FR(a) ? p : a), null),
    // two places far from each other (or one that is too big to note): one green striped field, no meadow
    grass = hit.some((p) => FR(p) > 480 || Math.hypot(p.x - p0.x, p.z - p0.z) + FR(p) > FR(p0) + 40),
    w = r() < 0.72,
    n = r() < 0.72,
    along = r() < 0.5,
    k = r(); // one wide strip or two
  // (one field a block, ~215 m wide: two strips of ~100 m looked narrow beside polya-flight, the user, 30.12.2026. FLD.TWO = share of blocks with two)
  b.push(k >= FLD.TWO ? 0 : 105 + Math.floor(r() * 45), 255, (along ? 1 : 0) + (w ? 2 : 0) + (n ? 4 : 0) + (grass ? 8 : 0), p0 && !grass ? (/^park/.test(p0.id) ? 128 : 255) : 0); // (the last: there is a meadow to look up; 128: a park, no dirt road in it either)
  let last = -1;
  for (let q = 0; q < 3; q++) {
    let c = last;
    while (c == last) {
      let u = r();
      c = 0;
      while (c < CROPS.length - 1 && u > CROPS[c][0]) u -= CROPS[c++][0];
    }
    last = c;
    // blocks with several places: were plain grass, now one green striped field up to the houses, without round meadows (the user, 31.12.2026)
    if (grass) c = q % 2 ? 3 : 0;
    const q0 = CROPS[c][1 + Math.floor(r() * 5)],
      l = 0.92 + r() * 0.08; // (never over 1: a byte over 255 starts again from 0, yellow fields came out emerald)
    // (the last byte: which of the 16 pictures)
    b.push(Math.round((q0 >> 16) * l), Math.round(((q0 >> 8) & 255) * l), Math.round((q0 & 255) * l), (c * 4 + Math.floor(r() * 4)) * 16 + 8);
  }
  const m8 = (v) => Math.max(0, Math.min(255, Math.round(v)));
  b.push(...(p0 ? [m8((p0.x - i * FLD.S) / 6 + 127), m8((p0.z - j * FLD.S) / 6 + 127), m8((FR(p0) + 12) / 2), 255] : [0, 0, 0, 255]));
  return { b, w, n, x0, x1, z0, z1 };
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
  FLD.uB.value = FLD.tx = t(new Uint8Array(FLD.N * FLD.N * 20), FLD.N * 5, FLD.N);
}
// the blocks that came near are written into the texture, 12 at most at a time; all of them when the block under the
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
      if (!all && k >= 12) break;
      k++;
      FLD.id[o] = id;
      FLD.tx.image.data.set(fldBlock(i, j).b, o * 20);
    }
  if (k) FLD.tx.needsUpdate = true;
}
// the trees of block i,j: [x, z, kind, size, turn in quarters]. The same trees stand on the ground (genChunk) and are seen from the plane
// (25k). Planted as in polya-flight (the user, 31.12.2026, "make the trees as there"; its treesFor): one loose wavy row at the edge of a
// field, of one sort, dense or with gaps, a small tree beside every fifth; woods of up to 35 trees in the corners of fields; along the river
// belts of 2 to 4 rows. Before: three even rows of mixed trees at each dirt road, no woods
function fldRows(i, j) {
  const key = i + "," + j;
  let L = FLD.m.get(key);
  if (L) return L;
  if (FLD.m.size > 600) FLD.m.clear();
  FLD.m.set(key, (L = []));
  const B = fldBlock(i, j),
    r = rng((Math.imul(i, 2246822519) ^ Math.imul(j, 3266489917)) | 0),
    pick = (l) => l[Math.floor(r() * l.length)],
    SORT = [LEAFY, FIRS, ORANGE],
    gap = (p, d) => Math.hypot(Math.max(B.x0 - p.x, 0, p.x - B.x1), Math.max(B.z0 - p.z, 0, p.z - B.z1)) < (p.r || 0) + d,
    near = POIS.filter((p) => gap(p, 30)),
    // a tree h metres high; rv: how near the river it may stand
    tree = (x, z, h, sort, rv) => {
      const nm = pick(SORT[sort]),
        q = Math.floor(r() * (nm == "pf-oak" || nm == "pf-birch" ? 4 : 2)); // (so many of its turns are photographed: impAll, 25i)
      if (x < B.x0 || x >= B.x1 || z < B.z0 || z >= B.z1) return;
      if (Math.hypot(x, z) < 60 || waterD(x, z) < rv || near.some((p) => Math.hypot(x - p.x, z - p.z) < (p.r || 0) + (/^park/.test(p.id) ? 30 : 12)) || onApproach(x, z)) return;
      if (onRoad(x, z) || onRoad(x + 4, z) || onRoad(x - 4, z) || onRoad(x, z + 4) || onRoad(x, z - 4)) return; // (4 m from the asphalt)
      if ((B.w && x - B.x0 < 4.5) || (B.n && z - B.z0 < 4.5)) return; // (the dirt road)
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
  // the edges of the fields (with a dirt road: 8 m from it; without: now and then nothing, else right between the fields)
  for (const side of [0, 1]) {
    const len = side ? B.x1 - B.x0 : B.z1 - B.z0,
      dirt = side ? B.n : B.w,
      mode = r(),
      sort = pick([0, 0, 0, 0, 1, 2]),
      off = dirt ? 8 : 2;
    if (mode < 0.26 && !dirt) continue;
    for (let q = 6; q < len - 6; q += mode > 0.64 ? 8 : 13) {
      if (r() < (mode > 0.53 ? 0.15 : 0.48)) continue;
      const x = B.x0 + (side ? q : off) + r() * 5 + 2 * Math.sin(q * 0.071),
        z = B.z0 + (side ? off : q) + r() * 5 + 2 * Math.cos(q * 0.067);
      tree(x, z, 6 + 9 * r(), sort, 18);
      if (r() > 0.79) tree(x + 3 + r() * 3, z + 3, 3 + r() * 3, sort, 18);
    }
  }
  // a wood in every second block, at the north edge of the field; not by a place
  const wood = r() < 0.5,
    gx = B.x0 + 25 + r() * 0.64 * (B.x1 - B.x0),
    gz = B.z0 + 13;
  if (wood && !POIS.some((p) => Math.hypot(gx - p.x, gz - p.z) < (p.r || 0) + 60))
    for (let n = 0; n < 35; n++) {
      const dx = r() * 94 - 45,
        dz = r() * 52 - 18;
      if (dx * dx * 0.26 + dz * dz > 680) continue;
      tree(gx + dx, gz + dz, 9 + r() * 11, r() > 0.34 ? 1 : 2, 18);
    }
  return L;
}
// the trees of block i,j as impostors into L: [x, z, size, first picture, tint]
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
vec4 bk(vec2 c,float k){return texture2D(uB,vec2((mod(c.x,N)*5.+k+.5)/(N*5.),(mod(c.y,N)+.5)/N));}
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
 vec4 A=floor(bk(c,0.)*255.+.5);float g=A.z,gr=step(7.5,g);g-=gr*8.;float no=step(3.5,g);g-=no*4.;float we=step(1.5,g);float al=g-we*2.;
 // grass
#ifdef FLYG
 const float nz=0.,gw=.5; // from the plane one even green (near by, the gradient showed as dark spots; user, 31.12.2026)
#else
 float nz=sin(p.x*.071+p.y*.039)*sin(p.y*.064-p.x*.031);
 // a smooth gradient between a dark cool green and a light warm one, about 25 m from one to the other, in soft waves
 float gw=.5+.5*sin(p.x*.1257+1.5*sin(p.y*.083))*(1.-smoothstep(6.,25.,max(fw.x,fw.y)));
#endif
 vec3 gs=mix(vec3(.315,.435,.18),vec3(.355,.48,.20),gw)*(1.+.03*nz),col=gs;
 // the fields: distance to the block's own edges
 // up to the dirt road itself, the trees stand on the field: no green strips between the fields (the user, 31.12.2026; before 11 m of grass,
 // 36 m on the sides with trees)
 vec2 lo=a-3.2,hi=b-3.2,sz=vec2(X.y-X.x,Z.y-Z.x)-6.4;
 float m=in1(lo.x,fw.x)*in1(hi.x,fw.x)*in1(lo.y,fw.y)*in1(hi.y,fw.y);
 float pk=0.;
 if(A.w>9.&&(m>0.||A.w<200.)){vec4 M=floor(bk(c,4.)*255.+.5);float md=M.z*2.-length(p-c*S-(M.xy-127.)*6.);m*=1.-in1(md,max(fw.x,fw.y));if(A.w<200.)pk=smoothstep(8.,16.,md);}
#ifndef FLYG
 // on foot the picture of the field is read here, for the grass too: inside the branch its slopes were wrong at the field's edge (a dashed
 // line); given slopes cost more. (One field a block only: FLD.TWO = 0)
 float kd=floor(bk(c,2.).a*15.94);
 vec3 tx=texture2D(uAt,(vec2(mod(kd,4.),floor(kd*.25))+.004+.992*clamp(vec2(mix(lo.x,lo.y,al),mix(lo.y,lo.x,al))/vec2(mix(sz.x,sz.y,al),mix(sz.y,sz.x,al)),.03,.97))*.25).rgb; // (.03: without the dark rim of the picture)
#endif
 if(m>0.){
 // v: across the strips, w: along them
 float v=mix(lo.x,lo.y,al),w=mix(p.y,p.x,al),wd=mix(sz.x,sz.y,al),f=mix(fw.x,fw.y,al),c1=A.x/255.*wd,c2=A.y/255.*wd;
 vec4 k=bk(c,v<c1?1.:v<c2?2.:3.); // (the jump lies under the grass strip)
#ifdef FLYG
 // the picture of the whole field, turned along the strip (the slopes of p are given: at the edge of a picture its place jumps)
 float e0=v<c1?0.:v<c2?c1:c2,wd1=(v<c1?c1:v<c2?c2:wd)-e0,lw=mix(sz.y,sz.x,al),w0=mix(lo.y,lo.x,al),kd=floor(k.a*15.94);
 vec2 tl=vec2(mod(kd,4.),floor(kd*.25)),st=.248/vec2(wd1,lw);
 vec2 uv=(tl+.004+.992*clamp(vec2((v-e0)/wd1,w0/lw),.012,.988))*.25; // (.012: without the picture's green rim)
 vec2 dx=mix(gX.xy,gX.yx,al)*st,dy=mix(gY.xy,gY.yx,al)*st;
 vec3 fc=k.rgb*texture2DGradEXT(uAt,uv,dx,dy).rgb*vec3(.881,.922,.929)*pt;
#else
 vec3 fc=k.rgb*tx*vec3(.881,.922,.929)*pt;
#endif
#ifndef FLYG
 // from close, where the picture is only a blur (2.5 pixels a metre): furrows, grooves with a light rim, a grain
 if(f<.6){float u=fract(v/FURW*2.+.004*sin(w*1.9))*FURW*.5,fu=f+.05,q=1.-smoothstep(.05,.1,f);
 float fr=q*(.07*(in1(u-FURW*.5+.7,fu)-in1(u-FURW*.5+.35,fu))-.12*in1(u-FURW*.5+.35,fu))+.075*fur(v,6.4,f);
 fc*=(1.+fr)*(1.+.07*(hs(floor(mod(p,256.)*9.))-.5)*(1.-smoothstep(.03,.15,f)));}
#endif
 // a grass strip between two crops
 float gp=min(A.x<1.?99.:abs(v-c1),A.y>254.?99.:abs(v-c2));
 fc=mix(fc,gs*1.12,in1(3.-gp,f));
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

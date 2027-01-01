// ---- no two places alike (the user, 1.1.2027: "everywhere another number of houses with other colours, no deja vu") ----
// All 21 houses of Kenney's City Kit Suburban stand in all villages, parks, in the suburb, the old town and Lisne (before: 5 of them, all with a green roof
// under one tint of the whole model). A roof has one of 6 colours, the walls one of 7, all from the kit (its own map and its variations A to C);
// bushes, windows and doors keep theirs. Each place has its own 3 roofs and 4 walls, its own number of houses (SUBN, PARKN) and no house twice:
//   subDeal = the houses (model and colours) of a place in turn; villLay = where the houses of a village stand; parkHouses = those round a park (18).
// Real houses: one material a pair of colours with a small map of its own (subMat). The copies (25y): one program, the pair comes with each
// copy (subCopyMat). The pictures (25i): photographed with white roofs and walls, a second sheet says where roof and wall are
const SUBM = [..."abcdefghijklmnopqrstu"].map((c) => "sub-" + c);
const SUBC = {
  // column and row of a colour on the kit's map (8 x 4)
  R: [[0, 1], [4, 1], [3, 3], [0, 3], [3, 1], [5, 2]], // roofs: green, blue, peach, charcoal, red, brown
  W: [[3, 2], [6, 2], [2, 3], [2, 2], [7, 2], [5, 1], [4, 2]], // walls: white, sand, brick, lilac, cream, light blue, tan (grey was too dark in the shade)
  NO: new Set(["4,2", "5,2", "2,1", "1,5", "2,6"]), // pairs that are too much alike
  px: null, t: new Map(), m: new Map(), c: new Map(), pal: null, cm: null,
};
// the kit's map as 16 x 128 points (each colour: an even half and one that gets darker downwards); null: not loaded yet
function subPx() {
  if (SUBC.px) return SUBC.px;
  const im = KTX.sub.image;
  if (!im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d");
  x.drawImage(im, 0, 0, 512, 512);
  const d = x.getImageData(0, 0, 512, 512).data,
    o = new Uint8Array(16 * 128 * 4);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) o[(j * 16 + i) * 4 + k] = d[((j * 4 + 2) * 512 + i * 32 + 16) * 4 + k];
  return (SUBC.px = o);
}
// s: roof * 8 + wall; "n" = both half white (for the pictures); "m" = where they are: red the roof, green the walls
function subTex(s) {
  let t = SUBC.t.get(s);
  if (t) return t;
  const p = subPx();
  if (!p) return KTX.sub;
  const o = p.slice(),
    put = (to, f) => {
      for (let j = 0; j < 32; j++) for (let i = 0; i < 2; i++) o.set(f(i, j), ((to[1] * 32 + j) * 16 + to[0] * 2 + i) * 4);
    },
    from = (q) => (i, j) => p.subarray(((q[1] * 32 + j) * 16 + q[0] * 2 + i) * 4, ((q[1] * 32 + j) * 16 + q[0] * 2 + i) * 4 + 4);
  if (s === "m") {
    for (let i = 0; i < o.length; i += 4) o.set([0, 0, 0, 255], i);
    put(SUBC.R[0], () => [255, 0, 0, 255]);
    put(SUBC.W[0], () => [0, 255, 0, 255]);
  } else if (s === "n") {
    // half as light as white (the picture's shader doubles it, 25i): a roof in the sun is lighter than 1, on the photo it was cut off there, so
    // the roofs of the pictures were darker than the real ones (user, 1.1.2027)
    const w = (i, j) => from(SUBC.W[0])(i, j).map((v, k) => (k < 3 ? v / 2 : v));
    put(SUBC.R[0], w);
    put(SUBC.W[0], w);
  }
  else {
    put(SUBC.R[0], from(SUBC.R[s >> 3]));
    put(SUBC.W[0], from(SUBC.W[s & 7]));
  }
  t = new THREE.DataTexture(o, 16, 128, THREE.RGBAFormat);
  t.needsUpdate = true; // (nearest point, no small copies, not turned over: the defaults of a data texture)
  SUBC.t.set(s, t);
  return t;
}
function subMat(s) {
  let m = SUBC.m.get(s);
  if (m) return m;
  let q = null;
  kmodels["sub-a"].traverse((o) => o.isMesh && (q = o.material));
  m = q.clone();
  m.map = subTex(s);
  if (m.map !== KTX.sub) SUBC.m.set(s, m);
  return m;
}
function subPaint(o, s) {
  const m = subMat(s);
  o.traverse((q) => q.isMesh && (q.material = m));
}
// the mean colour of a roof (w = 0) or a wall (w = 1) against white, for the pictures
function subCol(s, w) {
  const k = s + "," + w;
  let c = SUBC.c.get(k);
  if (c) return c;
  const p = subPx();
  if (!p) return [1, 1, 1];
  const q = w ? SUBC.W[s & 7] : SUBC.R[s >> 3],
    v = SUBC.W[0];
  c = [0, 1, 2].map((k) => {
    let a = 0,
      b = 0;
    for (let j = 3; j < 29; j++) (a += p[((q[1] * 32 + j) * 16 + q[0] * 2 + 1) * 4 + k]), (b += p[((v[1] * 32 + j) * 16 + v[0] * 2 + 1) * 4 + k]);
    return a / b;
  });
  SUBC.c.set(k, c);
  return c;
}
// the material of all copies: the pair of each copy is its aSc (x = roof, y = wall), the colours are columns of a small picture
function subCopyMat(src) {
  if (SUBC.cm) return SUBC.cm;
  const p = subPx();
  if (!p) return null;
  const o = new Uint8Array(16 * 32 * 4);
  [SUBC.R, SUBC.W].forEach((L, w) =>
    L.forEach((q, i) => {
      for (let j = 0; j < 32; j++) o.set(p.subarray(((q[1] * 32 + j) * 16 + q[0] * 2 + 1) * 4, ((q[1] * 32 + j) * 16 + q[0] * 2 + 1) * 4 + 4), (j * 16 + w * 8 + i) * 4);
    }),
  );
  SUBC.pal = new THREE.DataTexture(o, 16, 32, THREE.RGBAFormat);
  SUBC.pal.needsUpdate = true;
  const m = (SUBC.cm = src.clone());
  m.map = subTex(0);
  m.side = THREE.DoubleSide;
  m.customProgramCacheKey = () => "subcopy";
  m.onBeforeCompile = (sh) => {
    hillU(sh);
    sh.uniforms.uPal = { value: SUBC.pal };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aSc;varying vec2 vSc;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSc=aSc;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vSc;uniform sampler2D uPal;").replace(
      "#include <map_fragment>",
      `#include <map_fragment>
{vec2 cc=floor(vUv*vec2(8.,4.));float q=-1.;if(cc==vec2(${SUBC.R[0]}))q=floor(vSc.x+.5);if(cc==vec2(${SUBC.W[0]}))q=8.+floor(vSc.y+.5);
if(q>=0.)diffuseColor.rgb=diffuse*texture2D(uPal,vec2((q+.5)/16.,fract(vUv.y*4.))).rgb;}`,
    );
  };
  return m;
}
// ---- which houses a place has ----
const subShuf = (L, r) => {
  for (let i = L.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [L[i], L[j]] = [L[j], L[i]];
  }
  return L;
};
const subPick = (n, k) => {
  const L = [],
    f = (a, q) => (q.length == k ? L.push(q) : a < n && (f(a + 1, [...q, a]), f(a + 1, q)));
  f(0, []);
  return L.filter((q) => q.length == k);
};
const SUBP = { r: subPick(6, 3), w: subPick(7, 4) }; // 20 x 35 sets of colours
// the number of a place on the lattice of villages and parks; neighbours (and theirs) never get the same one for n = 7, 20, 35
const subNo = (px, pz, a, b, n) => (((Math.round(px / 496) * a + Math.round(pz / 496) * b) % n) + n) % n;
// the houses of the place at px, pz one after another: [model, pair of colours]
function subDeal(px, pz) {
  const r = rng((Math.imul(Math.round(px), 92837111) ^ Math.imul(Math.round(pz), 689287499)) | 0),
    M = subShuf([...SUBM], r),
    C = [];
  for (const a of SUBP.r[subNo(px, pz, 3, 8, 20)]) for (const b of SUBP.w[subNo(px, pz, 4, 9, 35)]) if (!SUBC.NO.has(a + "," + b)) C.push(a * 8 + b);
  subShuf(C, r);
  // (the same roof not twice side by side where it can be helped)
  for (let i = 1; i < C.length; i++) {
    const j = C.findIndex((c, k) => k >= i && c >> 3 != C[i - 1] >> 3);
    if (j > i) [C[i], C[j]] = [C[j], C[i]];
  }
  let n = -1;
  return () => (n++, [M[n % M.length], C[n % C.length]]);
}
// ---- villages: 2 to 10 houses, more on one side of the street than on the other, closer together or further apart ----
const SUBN = [6, 3, 8, 4, 10, 2, 5];
function villLay(d, px, pz) {
  const r = rng(d.seed ^ 0x3c6ef372),
    ax = d.axis == "x",
    N = SUBN[subNo(px, pz, 3, 1, 7)],
    deal = subDeal(px, pz),
    M = new Map(),
    a = N < 4 ? (r() < 0.5 ? N : N - 1) : Math.max(N - 5, Math.min(5, Math.round(N * (0.3 + 0.4 * r())))), // on the first side
    f = r() < 0.5 ? 1 : -1,
    crowd = N > 6 ? 0.45 : 0.9; // (in a big village the houses are smaller)
  for (const side of [-1, 1]) {
    const n = side == f ? a : N - a,
      S = subShuf(d.slots.map((t, i) => i), r).slice(0, n).sort((p, q) => p - q),
      H = S.map((i) => {
        const [nm, sc] = deal(),
          kb = 1 + crowd * r();
        return { i, t: d.slots[i], nm, sc, lat: side * (24 + (r() < 0.3 ? 4 : 0)), kb, w: 12 * kb, g: 7 + r() * (n > 3 ? 4 : 14), T: null };
      });
    let L = H.reduce((q, h, i) => q + h.w + (i ? h.g : 0), 0);
    let pos = -L / 2 + (r() - 0.5) * Math.max(0, 76 - L); // not always in the middle
    H.forEach((h, i) => {
      if (i) pos += h.g;
      h.T = pos + h.w / 2;
      pos += h.w;
      M.set(side + ":" + h.i, h);
    });
  }
  // the trees behind the houses, not in one of them
  M.tr = [];
  for (const side of [-1, 1])
    for (let k = 0; k < 4; k++) {
      const t = (r() - 0.5) * 108,
        o = 33 + r() * 9,
        nm = NG[Math.floor(r() * 3)];
      if (r() < 0.35 || [...M].some(([q, h]) => Math.sign(parseInt(q)) == side && Math.abs(h.T - t) < h.w / 2 + 4)) continue;
      M.tr.push([nm, ax ? t : side * o, ax ? side * o : t]);
    }
  return M;
}
// how far the houses of a village reach from its middle
function villR(d, px, pz) {
  let e = 0;
  for (const h of villLay(d, px, pz).values()) e = Math.max(e, Math.abs(h.T) + h.w / 2);
  return Math.max(60, Math.ceil(e + 10));
}
// ---- the houses round a park: 4 to 13, each side of the ring has two halves with up to 2 houses (the road comes in between) ----
const PARKN = [9, 5, 12, 7, 4, 13, 6];
function parkHouses(px, pz) {
  const r = rng((Math.imul(Math.round(px), 48271 * 4093) ^ Math.imul(Math.round(pz), 69621 * 977)) | 0),
    N = PARKN[subNo(px, pz, 3, 1, 7)],
    deal = subDeal(px, pz),
    L = [],
    S = [];
  for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const h of [-1, 1]) for (let q = 0; q < 2; q++) S.push([sx, sz, h, q, r()]);
  // which of the 16 places are taken: the first N in a mixed order that are free (not on a road or in the water)
  S.sort((a, b) => a[4] - b[4]);
  const T = new Map(); // half of a side -> its houses
  let n = 0;
  for (const [sx, sz, h] of S) {
    if (n >= N) break;
    const k = sx + "," + sz + "," + h,
      q = T.get(k) || [];
    if (q.length == 2) continue;
    // the half is free where its houses will stand
    let bad = false;
    for (let a = 12; a <= 48 && !bad; a += 9)
      for (const b of [60, 66, 73]) {
        const wx = px + (sx ? sx * b : h * a),
          wz = pz + (sz ? sz * b : h * a);
        if (onRoad(wx, wz) || inWater(wx, wz)) bad = true;
      }
    if (bad) continue;
    q.push(1);
    T.set(k, q);
    n++;
  }
  for (const [k, q] of T) {
    const [sx, sz, h] = k.split(",").map(Number),
      kb = q.map(() => 1 + r() * (q.length > 1 ? 0.35 : 0.9)),
      W = kb.reduce((a, b) => a + 12 * b, 0) + (q.length > 1 ? 4 : 0);
    let pos = 10 + r() * Math.max(0, 39 - W);
    q.forEach((_, i) => {
      const w = 12 * kb[i],
        t = h * (pos + w / 2),
        sh = (kb[i] - 1) * 12 * 0.35,
        [nm, sc] = deal();
      pos += w + 4;
      L.push({ nm, sc, sx, sz, t: h * (i ? 36 : 18), T: t, lx: sx ? sx * (66 + sh) : t, lz: sz ? sz * (66 + sh) : t, fp: w, car: r() < 0.5 ? r() : -1 });
    });
  }
  return L;
}

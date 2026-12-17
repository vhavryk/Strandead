// ---- farm land seen from the plane: blocks of fields with furrows, dirt roads between them, rows of trees ----
// Lines about 248 m apart (moved by up to 45 m, so the blocks differ in size) cut the land into blocks; every fourth line is
// where the real road runs (496 + 992 k) and is not moved. A block is up to three strips of crops along x or z, and has
// a row of trees on its west and / or north side. What a block looks like follows from its number; towns
// and other places stand in a round meadow cut out of the fields. FLD.tx holds it all for the ground shader (25j), 64 x 64 blocks around the plane:
// 5 pixels a block (cuts and flags, the strips' colours with alpha = how deep the furrows are, the meadow's middle and size). FLD.ln: the lines.
const FLD = { S: 248, N: 64, R: 2600, J: 45, tx: null, ln: null, id: [], q: null };
const FIRS = ["nat-y74", "nat-t85", "nat-y114", "nat-t88"],
  LEAFY = ["nat-g2", "nat-t84", "nat-x1", "nat-y18", "nat-t69", "nat-t48"];
function treeW(nm) {
  return NXW[nm] || (nm == "nat-x4" || nm == "nat-x6" ? 2.6 : /^nat-x/.test(nm) ? 5.5 : TW(nm));
}
const toneHex = (r, g, b) => new THREE.Color(r, g, b).getHex();
// a tree's own light and dark in the given tone; trunks become brown (GLSL)
const TONEGL = `
vec3 toneC(vec3 c,vec3 g){float l=dot(c,vec3(.3,.59,.11));float tr=step(c.g,c.r*.52);
 return mix(mix(c,g*(l/.40),.75),mix(c,vec3(.34,.26,.19)*(l/.38),.7),tr);}`;
// crops: [share, r, g, b, depth of the furrows]
const CROPS = [
  [0.24, 0.39, 0.28, 0.21, 1], // ploughed
  [0.12, 0.5, 0.39, 0.29, 0.8], // ploughed, dry
  [0.2, 0.67, 0.6, 0.37, 0.4], // wheat
  [0.1, 0.58, 0.57, 0.28, 0.5], // ripening
  [0.16, 0.35, 0.48, 0.24, 0.7], // green rows
  [0.18, 0.45, 0.56, 0.3, 0.45], // young green
];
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
  const hit = POIS.filter((p) => p.r && !/in$/.test(p.id) && Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)) < p.r + 12),
    p0 = hit.reduce((a, p) => (!a || p.r > a.r ? p : a), null),
    // two places far from each other (or one that is too big to note): all grass
    grass = hit.some((p) => p.r > 480 || Math.hypot(p.x - p0.x, p.z - p0.z) + p.r > p0.r + 40),
    w = r() < 0.72,
    n = r() < 0.72,
    along = r() < 0.5,
    k = r(); // how many strips
  b.push(k < 0.15 ? 0 : 60 + Math.floor(r() * 40), k < 0.45 ? 255 : 150 + Math.floor(r() * 50), (along ? 1 : 0) + (w ? 2 : 0) + (n ? 4 : 0) + (grass ? 8 : 0), 255);
  let last = -1;
  for (let q = 0; q < 3; q++) {
    let c = last;
    while (c == last) {
      let u = r();
      c = 0;
      while (c < CROPS.length - 1 && u > CROPS[c][0]) u -= CROPS[c++][0];
    }
    last = c;
    const C = CROPS[c],
      l = 0.93 + r() * 0.14;
    b.push(...[C[1] * l, C[2] * l, C[3] * l, C[4]].map((v) => Math.min(255, Math.round(v * 255))));
  }
  const m8 = (v) => Math.max(0, Math.min(255, Math.round(v)));
  b.push(...(p0 ? [m8((p0.x - i * FLD.S) / 6 + 127), m8((p0.z - j * FLD.S) / 6 + 127), m8((p0.r + 12) / 2), 255] : [0, 0, 0, 255]));
  return { b, w, n, x0, x1, z0, z1 };
}
function fldInit() {
  if (FLD.tx) return;
  const t = (d, w, h) => {
      const q = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
      q.needsUpdate = true; // (nearest pixel, no small copies: the defaults of a data texture)
      return q;
    },
    L = new Uint8Array(FLD.N * 2 * 4);
  for (let s = 0; s < 2; s++)
    for (let k = 0; k < FLD.N; k++)
      for (let q = 0; q < 4; q++) L[(s * FLD.N + k) * 4 + q] = q == 3 ? 255 : Math.round(((fldLine(k + q - 1, s) - (k + q - 1) * FLD.S) / FLD.J + 1) * 127);
  FLD.ln = t(L, FLD.N, 2);
  FLD.tx = t(new Uint8Array(FLD.N * FLD.N * 20), FLD.N * 5, FLD.N);
}
// in flight: the blocks that came near are written into the texture, 12 at most at a time (all of them at the start)
function fldUpd(all) {
  fldInit();
  if (!all && FRN % 8 != 5) return;
  const S = FLD.S,
    ci = Math.round(pl.position.x / S),
    cj = Math.round(pl.position.z / S),
    n = Math.ceil(FLD.R / S);
  let k = 0;
  for (let a = -n; a <= n; a++)
    for (let c = -n; c <= n; c++) {
      const i = ci + a,
        j = cj + c,
        o = fmod(j, FLD.N) * FLD.N + fmod(i, FLD.N),
        id = i + "," + j;
      if (FLD.id[o] === id) continue;
      if (k++ >= 12 && !all && FLD.id.length) break;
      FLD.id[o] = id;
      FLD.tx.image.data.set(fldBlock(i, j).b, o * 20);
    }
  if (k) FLD.tx.needsUpdate = true;
}
// the rows of trees of block i,j into L: [x, z, size, first picture, tone]
function fldTrees(i, j, L) {
  const B = fldBlock(i, j),
    r = rng((Math.imul(i, 2246822519) ^ Math.imul(j, 3266489917)) | 0),
    pick = (l) => l[Math.floor(r() * l.length)];
  if (!B.w && !B.n) return;
  const near = POIS.filter((p) => Math.hypot(Math.max(B.x0 - p.x, 0, p.x - B.x1), Math.max(B.z0 - p.z, 0, p.z - B.z1)) < (p.r || 0) + 30);
  for (const side of [0, 1]) {
    if (!(side ? B.n : B.w)) continue;
    const len = side ? B.x1 - B.x0 : B.z1 - B.z0;
    for (let row = 0; row < 3; row++)
      for (let t = 14 + row * 3; t < len - 12; t += 9.5 + r() * 3) {
        const fir = r() < 0.2,
          nm = pick(fir ? FIRS : LEAFY),
          d = 14 + row * 7.5 + (r() - 0.5) * 3,
          x = side ? B.x0 + t : B.x0 + d,
          z = side ? B.z0 + d : B.z0 + t,
          k = row == 2 ? 0.55 + r() * 0.3 : 0.85 + r() * 0.35, // the row at the field is of small ones
          v = r(),
          l = 1.02 + r() * 0.2,
          e = IMT.e.get(nm + "0");
        if (!e || (row == 2 && r() < 0.35) || r() < 0.05) continue;
        if (Math.hypot(x, z) < 60 || Math.abs(x - RX(z)) < 22 || near.some((p) => Math.hypot(x - p.x, z - p.z) < (p.r || 0) + 12) || onRoad(x, z)) continue;
        const c = fir ? [0.17, 0.33, 0.2] : v < 0.5 ? [0.36, 0.5, 0.2] : v < 0.85 ? [0.28, 0.42, 0.17] : [0.45, 0.54, 0.22];
        L.push([x, z, e.kx * treeW(nm) * 2 * k, e.first, toneHex(c[0] * l, c[1] * l, c[2] * l)]);
      }
  }
}

// ---- road network on a 16 m grid (Kenney road tiles) that bypasses the park ----
const RC = 16;
const ROADS = [
  [-976, 0, -192, 0],
  [-192, 0, -192, 80],
  [-192, 80, 192, 80],
  [192, 80, 192, 0],
  [192, 0, 976, 0],
  [0, 80, 0, 992],
  [-64, -48, -64, 80],
  [-192, 80, -192, 112],
  [-496, 0, -496, -32],
  [-400, 0, -400, -432],
  [-400, 0, -400, 304],
  [400, 0, 400, -304],
  [400, 0, 400, 432],
  [-800, 0, -800, 352],
  [880, 0, 880, -368],
  [-752, 352, -448, 352],
  [448, -368, 832, -368],
  [-448, -528, -352, -528],
  [-352, -528, -352, -432],
  [-352, -432, -448, -432],
  [-448, -432, -448, -528],
  [-448, 304, -352, 304],
  [-352, 304, -352, 400],
  [-352, 400, -448, 400],
  [-448, 400, -448, 304],
  [-848, 352, -752, 352],
  [-752, 352, -752, 448],
  [-752, 448, -848, 448],
  [-848, 448, -848, 352],
  [352, -400, 448, -400],
  [448, -400, 448, -304],
  [448, -304, 352, -304],
  [352, -304, 352, -400],
  [352, 432, 448, 432],
  [448, 432, 448, 528],
  [448, 528, 352, 528],
  [352, 528, 352, 432],
  [832, -464, 928, -464],
  [928, -464, 928, -368],
  [928, -368, 832, -368],
  [832, -368, 832, -464],
  [-496, 0, -496, 1952],
  [960, 0, 960, 64],
  [960, 64, 1056, 64],
  [1056, 64, 1056, 0],
  [-592, 1952, -400, 1952],
  [-400, 1952, -400, 2144],
  [-400, 2144, -592, 2144],
  [-592, 2144, -592, 1952],
];
const RCELL = new Set();
for (const r of ROADS) {
  const sx = Math.sign(r[2] - r[0]),
    sz = Math.sign(r[3] - r[1]);
  let x = r[0],
    z = r[1];
  for (let n = 0; n < 400; n++) {
    RCELL.add(x / RC + "," + z / RC);
    if (x == r[2] && z == r[3]) break;
    x += sx * RC;
    z += sz * RC;
  }
}
for (let i = 61; i <= 64; i++)
  for (let j = -2; j <= 2; j++) if (i == 61 || i == 64 || j == -2 || j == 2) RCELL.add(i + "," + j);
for (let i = -64; i <= -61; i++)
  for (let j = -2; j <= 2; j++) if (i == -64 || i == -61 || j == -2 || j == 2) RCELL.add(i + "," + j);
for (let i = -2; i <= 2; i++)
  for (let j = 62; j <= 65; j++) if (j == 62 || j == 65 || i == -2 || i == 2) RCELL.add(i + "," + j);
{
  const add = (i, j) => RCELL.add(i + "," + j);
  add(-66, 0);
  add(-65, 0);
  for (const c of [
    [-32, -6],
    [-33, -6],
    [-33, -5],
    [-33, -4],
    [-33, -3],
    [-33, -2],
    [-32, -2],
  ])
    add(c[0], c[1]);
  for (let i = -15; i <= -10; i++)
    for (let j = 7; j <= 12; j++) if (i == -15 || i == -10 || j == 7 || j == 12) add(i, j);
  for (let i = 28; i <= 34; i++)
    for (let j = 0; j <= 6; j++) if (i == 28 || i == 34 || j == 0 || j == 6) add(i, j);
  for (let j = -4; j <= -1; j++) add(31, j);
  add(-4, -4);
  add(-3, -4);
  add(-3, -3);
  for (let i = 3; i <= 6; i++) add(i, 62);
}
RCELL.add("-30,-30");
RCELL.add("-29,-30");
RCELL.add("29,30");
RCELL.add("30,30");
const LATC = new Map();
function latCell(i, j) {
  const k = i + "," + j,
    c = LATC.get(k);
  if (c !== undefined) return c;
  const pr = PKR.on ? parkRoad(i, j) : undefined;
  if (pr !== undefined) {
    LATC.set(k, pr);
    return pr;
  }
  const v = (((i - 31) % 62) + 62) % 62 == 0,
    hz = j % 62 == 0;
  if (!v && !hz) {
    LATC.set(k, false);
    return false;
  }
  try {
    const x = i * RC,
      z = j * RC;
    let r = true;
    if (hz && j == 0 && Math.abs(x) <= 192) r = false;
    if (r && Math.abs(x) < 40 && Math.abs(z) < 40) r = false;
    if (r && Math.abs(x - LISNE.x) < 92 && Math.abs(z - LISNE.z) < 92) r = false;
    if (r && !v && (!RIVOK || (riverDist(x, z) < RHW + 8 && !onBridge(x, z)))) r = false;
    if (r)
      for (const p of POIS)
        if (!p.vil && !/in$/.test(p.id) && Math.hypot(x - p.x, z - p.z) < p.r + 10) {
          r = false;
          break;
        }
    if (RIVOK) LATC.set(k, r);
    return r;
  } catch (e) {
    return false;
  }
}
const rcBase = (i, j) => RCELL.has(i + "," + j) || latCell(i, j),
  FILLC = new Map();
function rcFill(i, j) {
  const k = i + "," + j,
    c = FILLC.get(k);
  if (c !== undefined) return c;
  if (PKR.on && parkRoad(i, j) !== undefined) {
    FILLC.set(k, false);
    return false;
  }
  let r = rcBase(i, j - 1) + rcBase(i + 1, j) + rcBase(i, j + 1) + rcBase(i - 1, j) >= 3;
  if (r) {
    try {
      const x = i * RC,
        z = j * RC;
      if (
        !RIVOK ||
        riverDist(x, z) < RHW + 8 ||
        (Math.abs(x) < 40 && Math.abs(z) < 40) ||
        (Math.abs(x - LISNE.x) < 92 && Math.abs(z - LISNE.z) < 92)
      )
        r = false;
      else
        for (const p of POIS)
          if (!p.vil && !/in$/.test(p.id) && Math.hypot(x - p.x, z - p.z) < p.r + 10) {
            r = false;
            break;
          }
    } catch (e) {
      r = false;
    }
  }
  if (RIVOK) FILLC.set(k, r);
  return r;
}
const rcHas = (i, j) => rcBase(i, j) || rcFill(i, j);
function onRoad(x, z) {
  const i = Math.round(x / RC),
    j = Math.round(z / RC);
  return rcHas(i, j);
}
function inPoi(x, z) {
  for (const p of POIS) if (Math.hypot(x - p.x, z - p.z) < p.r) return true;
  return (Math.abs(x) < 34 && Math.abs(z) < 34) || riverDist(x, z) < RHW + 8;
}
// road tiles: Kenney City Kit Roads (1 x 1 model, textured); masks = open sides [N, E, S, W] of the model as it is
const TK = [
  ["rd-s", [0, 1, 0, 1]],
  ["rd-b", [0, 0, 1, 1]],
  ["rd-t", [0, 1, 1, 1]],
  ["rd-x", [1, 1, 1, 1]],
  ["rd-e", [0, 1, 0, 0]],
];
const DIRS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
function tilePick(mask) {
  const sum = mask.reduce((a, v) => a + v, 0),
    need = mask.join("");
  for (const [n, b] of TK) {
    if (b.reduce((a, v) => a + v, 0) != sum) continue;
    for (let k = 0; k < 4; k++) {
      const th = (k * Math.PI) / 2,
        c = Math.round(Math.cos(th)),
        s = Math.round(Math.sin(th)),
        rot = [0, 0, 0, 0];
      b.forEach((v, i) => {
        if (!v) return;
        const d = DIRS[i],
          x = d[0] * c + d[1] * s,
          z = -d[0] * s + d[1] * c;
        rot[DIRS.findIndex((q) => q[0] == x && q[1] == z)] = 1;
      });
      if (rot.join("") == need) return [n, th];
    }
  }
  return null;
}
const PHG = new THREE.BoxGeometry(RC, 0.08, RC),
  JPG = new THREE.BoxGeometry(RC, 0.03, RC),
  JPM = (() => {
    const q = new THREE.MeshStandardMaterial({
      color: 0x3b3b42,
      roughness: 1,
      metalness: 0,
      flatShading: true,
    });
    q.polygonOffset = true;
    q.polygonOffsetFactor = -6;
    q.polygonOffsetUnits = -6;
    return q;
  })();
// in flight the road tiles are drawn with the far road mockup's material (FRM), so near and far roads have one colour
function roadFlyMat(o, on) {
  o.traverse((m) => {
    if (!m.isMesh) return;
    if (on) {
      if (m.material !== FRM) {
        m.userData.om = m.material;
        m.material = FRM;
      }
    } else if (m.userData.om) {
      m.material = m.userData.om;
      m.userData.om = null;
    }
  });
}
function tileCell(n, th) {
  if (n.startsWith("rd-")) {
    const sg = new THREE.Group(),
      md = kmodels[n].clone(true);
    if (FLYING) roadFlyMat(md, true);
    sg.add(md);
    sg.scale.set(RC, 1, RC);
    const c = new THREE.Group();
    c.add(sg);
    c.rotation.y = th;
    c.position.y = 0.01;
    return c;
  }
  const inner = new THREE.Group();
  inner.add(kmodels[n].clone(true));
  inner.position.set(-1.5, 0, 1.5);
  const sg = new THREE.Group();
  sg.add(inner);
  sg.scale.set(RC / 3, 0.04, RC / 3);
  const c = new THREE.Group();
  c.add(sg);
  c.rotation.y = th;
  c.position.y = 0.01;
  return c;
}

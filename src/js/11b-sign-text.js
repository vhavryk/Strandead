// ---- road sign text from one shared letter atlas ----
// Every sign text used to be its own canvas texture (40-120 of them, ~80 KB each, drawn and uploaded on first
// use, one material and one draw call per text). Now one atlas holds the letters (white on the sign green, plus a
// solid white patch for the border); a sign face is a green panel, a white frame and one quad per letter, laid
// out like destDraw (11-road-signs.js) did: 512 px wide, 120 px a line, bold 75 px text shrunk to fit 470 px.
// All the faces of one chunk are merged into one mesh (txtMerge): one draw call per chunk for all its texts.
const TXA = {
  W: 1024,
  H: 1024,
  FS: 64, // atlas font size (px)
  CH: 84, // atlas cell height (px)
  PAD: 4,
  cv: null,
  cx: null,
  tex: null,
  mat: null,
  g: new Map(), // char -> { a (advance px at FS), u0, v0, u1, v1 }
  x: 0,
  y: 0,
  white: null, // uv of the solid white patch
  green: null, // uv of plain sign green
};
const TXGREEN = "#1d5a3a";
function txInit() {
  if (TXA.cv) return;
  const cv = document.createElement("canvas");
  cv.width = TXA.W;
  cv.height = TXA.H;
  const x = cv.getContext("2d");
  x.fillStyle = TXGREEN;
  x.fillRect(0, 0, TXA.W, TXA.H);
  x.fillStyle = "#fff";
  x.fillRect(0, 0, 24, 24); // solid white patch (the frame)
  TXA.cv = cv;
  TXA.cx = x;
  TXA.white = [12 / TXA.W, 1 - 12 / TXA.H];
  TXA.green = [36 / TXA.W, 1 - 12 / TXA.H];
  TXA.x = 48;
  TXA.y = 0;
  // the usual letters up front, so the texture is not re-sent to the GPU while driving
  let s = "";
  for (let c = 32; c < 127; c++) s += String.fromCharCode(c);
  s += "↑←→↓·";
  for (const ch of s) txGlyph(ch, true);
  const t = new THREE.CanvasTexture(cv);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  TXA.tex = t;
  TXA.mat = new THREE.MeshBasicMaterial({ map: t });
  TXA.mat.polygonOffset = true;
  TXA.mat.polygonOffsetFactor = -4;
  TXA.mat.polygonOffsetUnits = -4;
}
function txGlyph(ch, init) {
  let g = TXA.g.get(ch);
  if (g) return g;
  const x = TXA.cx,
    P = TXA.PAD;
  x.font = "bold " + TXA.FS + "px sans-serif";
  x.textBaseline = "middle";
  x.textAlign = "left";
  const a = Math.max(1, x.measureText(ch).width),
    cw = Math.ceil(a) + P * 2;
  if (TXA.x + cw > TXA.W) {
    TXA.x = 0;
    TXA.y += TXA.CH + P * 2;
  }
  if (TXA.y + TXA.CH + P * 2 > TXA.H) {
    // atlas full (only with very unusual text): use the space glyph
    return TXA.g.get(" ") || { a: TXA.FS * 0.3, u0: TXA.green[0], v0: TXA.green[1], u1: TXA.green[0], v1: TXA.green[1] };
  }
  x.fillStyle = "#fff";
  x.fillText(ch, TXA.x + P, TXA.y + P + TXA.CH / 2);
  g = {
    a,
    u0: (TXA.x + P) / TXA.W,
    u1: (TXA.x + P + a) / TXA.W,
    v0: 1 - (TXA.y + P) / TXA.H,
    v1: 1 - (TXA.y + P + TXA.CH) / TXA.H,
  };
  TXA.g.set(ch, g);
  TXA.x += cw;
  if (!init && TXA.tex) TXA.tex.needsUpdate = true;
  return g;
}
// geometry of one sign face, pw x ph metres, facing +z like PlaneGeometry(pw, ph)
function txtGeo(line, pw, ph) {
  txInit();
  const L = Array.isArray(line) ? line : [line],
    W = 512,
    H1 = 120,
    Hh = H1 * L.length,
    P = [],
    U = [],
    I = [];
  const quad = (x0, y0, x1, y1, u0, v0, u1, v1, z) => {
    const b = P.length / 3,
      X0 = (x0 / W - 0.5) * pw,
      X1 = (x1 / W - 0.5) * pw,
      Y0 = (0.5 - y0 / Hh) * ph,
      Y1 = (0.5 - y1 / Hh) * ph;
    P.push(X0, Y0, z, X1, Y0, z, X0, Y1, z, X1, Y1, z);
    U.push(u0, v0, u1, v0, u0, v1, u1, v1);
    I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  };
  const [gu, gv] = TXA.green,
    [wu, wv] = TXA.white,
    zf = 0.03, // frame and letters just in front of the panel
    solid = (x0, y0, x1, y1, u, v, z) => quad(x0, y0, x1, y1, u, v, u, v, z);
  solid(0, 0, W, Hh, gu, gv, 0);
  // white frame: strokeRect(3, 3, W - 6, Hh - 6) with a 5 px line
  solid(0.5, 0.5, W - 0.5, 5.5, wu, wv, zf);
  solid(0.5, Hh - 5.5, W - 0.5, Hh - 0.5, wu, wv, zf);
  solid(0.5, 5.5, 5.5, Hh - 5.5, wu, wv, zf);
  solid(W - 5.5, 5.5, W - 0.5, Hh - 5.5, wu, wv, zf);
  L.forEach((s, i) => {
    const G = [...String(s)].map(txGlyph);
    let fs = 75,
      w = (G.reduce((a, g) => a + g.a, 0) * fs) / TXA.FS;
    if (w > 470) {
      fs = Math.floor((fs * 470) / w);
      w = (G.reduce((a, g) => a + g.a, 0) * fs) / TXA.FS;
    }
    const k = fs / TXA.FS,
      h = TXA.CH * k,
      cy = i * H1 + H1 / 2 + 3;
    let x = W / 2 - w / 2;
    for (const g of G) {
      const gw = g.a * k;
      quad(x, cy - h / 2, x + gw, cy + h / 2, g.u0, g.v0, g.u1, g.v1, zf);
      x += gw;
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  geo.setIndex(I);
  return geo;
}
// all the sign faces added to chunk ch since index n0 of ch.rd become one mesh (one draw call)
function txtMerge(ch, n0) {
  if (!ch.rd) return;
  const F = [];
  for (let i = n0; i < ch.rd.length; i++) {
    const g = ch.rd[i];
    if (!g.userData || !g.userData.sign) continue;
    g.updateMatrixWorld(true);
    for (const c of g.children) if (c.userData.sgt && c.geometry && c.geometry.userData.txt) F.push(c);
  }
  if (!F.length) return;
  let nv = 0,
    ni = 0;
  for (const f of F) {
    nv += f.geometry.attributes.position.count;
    ni += f.geometry.index.count;
  }
  const P = new Float32Array(nv * 3),
    U = new Float32Array(nv * 2),
    I = new Uint32Array(ni),
    v = new THREE.Vector3(),
    inv = new THREE.Matrix4().copy(ch.grp.matrixWorld).invert(),
    mt = new THREE.Matrix4();
  let vo = 0,
    io = 0;
  for (const f of F) {
    const ge = f.geometry,
      pa = ge.attributes.position,
      ua = ge.attributes.uv,
      ix = ge.index;
    mt.multiplyMatrices(inv, f.matrixWorld);
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(mt);
      P[(vo + i) * 3] = v.x;
      P[(vo + i) * 3 + 1] = v.y;
      P[(vo + i) * 3 + 2] = v.z;
      U[(vo + i) * 2] = ua.getX(i);
      U[(vo + i) * 2 + 1] = ua.getY(i);
    }
    for (let i = 0; i < ix.count; i++) I[io + i] = ix.getX(i) + vo;
    vo += pa.count;
    io += ix.count;
    f.parent.remove(f);
    ge.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(P, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(U, 2));
  geo.setIndex(new THREE.BufferAttribute(I, 1));
  geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, TXA.mat);
  m.userData.sign = 1; // hidden in flight with the other sign parts (see streamIn)
  m.userData.txm = 1; // its geometry is freed with the chunk (dropChunk)
  m.visible = !FLYING;
  ch.grp.add(m);
  ch.rd.push(m);
}
// a sign face mesh: text from the atlas (geometry marked for txtMerge)
function txtFace(line, pw, ph) {
  const geo = txtGeo(line, pw, ph);
  geo.userData.txt = 1;
  return new THREE.Mesh(geo, TXA.mat);
}
function signsForChunk(ch) {
  const n0 = ch.rd ? ch.rd.length : 0;
  signsForChunk0(ch);
  try {
    txtMerge(ch, n0);
  } catch (e) {
    (window.ERRL = window.ERRL || []).push("sign text: " + e.message);
  }
}

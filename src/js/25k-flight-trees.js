// ---- trees seen from the plane: the very trees that stand on the ground, as impostors (25i-impostors.js) ----
// Where a chunk's trees stand and what kind they are follows from its number, so they are worked out here without
// building the chunk: the same random sequences as genChunk and deco (02-world-chunks.js), step by step. Change those
// and this must follow. One draw call per square of 8 x 8 chunks.
// BIG: they are drawn 3 times their size on the ground (real size they were specks from up here).
const FTR = { BIG: 3, B: 8, R: 1500, m: new Map(), q: [] };
// all trees of chunk cx,cz into L: [x, z, width, kind, zone tint]
function ftChunk(cx, cz, L) {
  const seed = (cx * 73856093) ^ (cz * 19349663),
    x0 = cx * CS,
    z0 = cz * CS,
    mx = x0 + CS / 2,
    mz = z0 + CS / 2;
  // is there anything near at all that a tree must keep clear of? mostly not: then no tree is tested
  let busy = Math.hypot(mx, mz) < 100 || Math.abs(mx - RX(mz)) < 110 || POIS.some((p) => Math.hypot(mx - p.x, mz - p.z) < p.r + 30);
  for (let i = Math.floor((x0 - 24) / RC); !busy && i <= Math.ceil((x0 + CS + 24) / RC); i++)
    for (let j = Math.floor((z0 - 24) / RC); j <= Math.ceil((z0 + CS + 24) / RC); j++)
      if (rcHas(i, j)) {
        busy = true;
        break;
      }
  const put = (x, z, w, nm, zt) => {
    const e = IMT.e.get(nm + "0");
    if (e) L.push([x, z, e.kx * w * FTR.BIG, e.first, zt ? treeTint(x, z) : 0xffffff]);
  };
  // genChunk: 800 numbers go to the ground's triangles, then how many trees, then their places
  {
    const r = rng((seed + Math.imul(800, 0x6d2b79f5)) | 0),
      n = Math.round((2 + Math.floor(r() * 3)) / 2);
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * CS,
        z = z0 + r() * CS;
      if (busy && ((Math.abs(x) < 34 && Math.abs(z) < 34) || Math.hypot(x + 42, z + 38) < 14 || nearPoi(x, z) || nearRoad(x, z, 3.2))) continue;
      const nm = pickTree(x, z);
      put(x, z, TW(nm) * szk(x, z), nm, 1);
    }
  }
  // deco: grass and flowers first (only their random numbers matter), then up to two big trees
  const r = rng(seed ^ 0x9e3779b9),
    spot = (w, sz) => {
      const x = x0 + r() * CS,
        z = z0 + r() * CS;
      if (busy && ((Math.abs(x) < 34 && Math.abs(z) < 34) || nearPoi(x, z) || nearRoad(x, z, Math.max(2.2, (w || 1) * (sz ? szk(x, z) : 1) * 0.5 + 1.4)))) return null;
      r(); // which way it is turned
      return [x, z];
    };
  for (let i = 0; i < 7; i++) spot(1.1);
  for (let k = 0; k < 4; k++) {
    const z = z0 + r() * CS,
      x = RX(z) + (r() < 0.5 ? -1 : 1) * (RHW + 3.5 + r() * 4);
    if (x >= x0 && x < x0 + CS) r();
  }
  for (let i = 0; i < 3; i++) spot(1.3, Math.floor(r() * 4) != 2); // (2: "plant", the only one without a size of its own)
  for (let q = 0; q < 2; q++)
    if (r() < 0.35) {
      const nm = NX[Math.floor(r() * NX.length)],
        w = NXW[nm] || (nm == "nat-x4" || nm == "nat-x6" ? 2.6 : 5.5),
        p = spot(w);
      if (p) put(p[0], p[1], nm == "nat-y160" ? w : w * szk(p[0], p[1]), nm, 0);
    }
}
// once a frame in flight
function ftUpd() {
  if (!FLYING || !IMT.n || (JT.on && JT.still)) return;
  const S = CS * FTR.B,
    px = pl.position.x,
    pz = pl.position.z,
    far = (b) => Math.hypot(Math.max(0, Math.abs((b.i + 0.5) * S - px) - S / 2), Math.max(0, Math.abs((b.j + 0.5) * S - pz) - S / 2));
  if (FRN % 10 == 2) {
    const ci = Math.floor(px / S),
      cj = Math.floor(pz / S),
      n = Math.ceil(FTR.R / S);
    for (let a = -n; a <= n; a++)
      for (let b = -n; b <= n; b++) {
        const k = ci + a + "," + (cj + b);
        if (FTR.m.has(k)) continue;
        const o = { i: ci + a, j: cj + b, L: [], n: 0, m: null };
        if (far(o) > FTR.R) continue;
        FTR.m.set(k, o);
        FTR.q.push(o);
      }
    FTR.q.sort((a, b) => far(a) - far(b));
    // one square left behind is freed at a time
    for (const [k, o] of FTR.m)
      if (far(o) > FTR.R + 400) {
        if (o.m) {
          scene.remove(o.m);
          o.m.geometry.dispose();
        }
        FTR.m.delete(k);
        FTR.q = FTR.q.filter((q) => q !== o);
        break;
      }
  }
  const o = FTR.q[0];
  if (!o) return;
  // up to 8 chunks a frame, at most ~0.8 ms
  const t0 = performance.now(),
    B = FTR.B;
  for (let k = 0; k < 8 && o.n < B * B && (k == 0 || performance.now() - t0 < 0.8); k++, o.n++)
    ftChunk(o.i * B + (o.n % B), o.j * B + Math.floor(o.n / B), o.L);
  if (o.n < B * B) return;
  FTR.q.shift();
  o.m = impMesh(o.L, IMT);
  o.L = null;
  if (o.m) {
    WS.tg.push("trees");
    scene.add(o.m);
  }
}
// in the plane they are shown, elsewhere the real ones stand there
function ftShow(on) {
  for (const o of FTR.m.values()) if (o.m) o.m.visible = on;
}

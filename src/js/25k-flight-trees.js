// ---- trees seen from the plane: the rows between the fields (fldTrees, 17b-fields.js), as impostors (25i-impostors.js) ----
// One draw call per square of 2 x 2 blocks of fields. Without shadows.
const FTR = { B: 2, R: 1500, m: new Map(), q: [] };
// once a frame in flight
function ftUpd() {
  if (!(FLYING || farOk()) || !IMT.n || (JT.on && JT.still)) return; // (on foot too: the far view, 25x)
  const S = FLD.S * FTR.B,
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
        if (far(o) > FTR.R + 200) continue; // (ready before its trees begin to show)
        FTR.m.set(k, o);
        FTR.q.push(o);
      }
    FTR.q.sort((a, b) => far(a) - far(b));
    // one square left behind is freed at a time
    for (const [k, o] of FTR.m)
      if (far(o) > FTR.R + 500) {
        if (o.m) {
          scene.remove(o.m);
          o.m.geometry.dispose();
        }
        FTR.m.delete(k);
        FTR.q = FTR.q.filter((q) => q !== o);
        break;
      }
  }
  // a block a frame; right after the start those around the plane at once (the real trees have just been hidden)
  while (FTR.q.length) {
    const nr = far(FTR.q[0]) < 250;
    ftStep(FTR.q[0]);
    if (!nr) break;
  }
}
function ftStep(o) {
  const B = FTR.B;
  if (o.n < B * B) {
    fldTrees(o.i * B + (o.n % B), o.j * B + Math.floor(o.n / B), o.L);
    o.n++;
    return;
  }
  FTR.q.shift();
  o.m = impMesh(o.L, IMT);
  o.L = null;
  if (o.m) {
    WS.tg.push("trees");
    scene.add(o.m);
    farLay(o.m); // (25x)
  }
}
// in the plane they are shown, elsewhere the real ones stand there
function ftShow(on) {
  for (const o of FTR.m.values()) if (o.m) o.m.visible = on;
}

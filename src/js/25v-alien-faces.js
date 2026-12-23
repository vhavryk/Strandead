// ---- the faces of the aliens react (the user, 23.12.2026): angry when close (brows down to the middle, an open mouth
// with teeth), in pain when hit (brows up in the middle, an "O" mouth); calm otherwise (nothing added: the model's own
// smile). The five models have different eyes but the same small smile, so the brows and the mouth are drawn over all
// of them at the same place, fixed to the torso bone (the head is part of it). Shared geometry, 2-3 small meshes a face ----
const FACE = { NEAR: 10, OUCH: 0.45, FAR: 40, g: null, BY: 0.555, UP: { "character-oobi": 0.625, "character-oodi": 0.625 } }; // the brows' height; higher over the top eye of the purple (3 eyes) and the pink (1 eye) (the user, 24.12.2026)
function faceKit() {
  if (FACE.g) return FACE.g;
  const dk = new THREE.MeshBasicMaterial({ color: 0x241c2c }),
    wt = new THREE.MeshBasicMaterial({ color: 0xffffff }),
    mo = new THREE.CircleGeometry(0.034, 14);
  return (FACE.g = { dk, wt, brow: new THREE.BoxGeometry(0.075, 0.017, 0.012), mo, teeth: new THREE.BoxGeometry(0.062, 0.011, 0.004) });
}
// c: the model just cloned (bind pose, matrices up to date); the model's own units: 0.91 tall, the face at z 0.26-0.28
function faceAdd(f, c, en) {
  let tb = null;
  c.traverse((o) => {
    if (o.isBone && o.name == "torso") tb = o;
  });
  if (!tb) return;
  const k = faceKit(),
    G = new THREE.Group(),
    at = (m, x, y, z) => {
      const p = tb.worldToLocal(new THREE.Vector3(x, y, z));
      m.position.copy(p);
      G.add(m);
      return m;
    };
  const by = FACE.UP[en] || FACE.BY,
    bl = at(new THREE.Mesh(k.brow, k.dk), -0.075, by, 0.272),
    br = at(new THREE.Mesh(k.brow, k.dk), 0.075, by, 0.272),
    mo = at(new THREE.Mesh(k.mo, k.dk), 0, 0.398, 0.292),
    te = at(new THREE.Mesh(k.teeth, k.wt), 0, 0.409, 0.294);
  tb.add(G);
  G.visible = false;
  f.face = { G, bl, br, mo, te, y0: bl.position.y, s: 0 };
}
function faceSet(F, s) {
  F.s = s;
  F.G.visible = s > 0;
  if (!s) return;
  const a = s == 1 ? -0.42 : 0.38; // angry: the inner ends down; in pain: up
  F.bl.rotation.z = a;
  F.br.rotation.z = -a;
  F.bl.position.y = F.br.position.y = F.y0 + (s == 2 ? 0.012 : 0);
  F.te.visible = s == 1;
  if (s == 1) F.mo.scale.set(1.55, 0.78, 1); // wide open
  else F.mo.scale.set(0.8, 1.05, 1); // a small "O"
}
function faceUpd(dt) {
  const px = pl.position.x,
    pz = pl.position.z;
  for (const f of foes) {
    const F = f.face;
    if (!F) continue;
    if (f.ouch > 0) f.ouch -= dt;
    let s = 0;
    if (!f.dead && f.sk && f.sk.visible) {
      const dx = f.m.position.x - px,
        dz = f.m.position.z - pz,
        d2 = dx * dx + dz * dz;
      if (d2 < FACE.FAR * FACE.FAR) s = f.ouch > 0 ? 2 : d2 < FACE.NEAR * FACE.NEAR ? 1 : 0;
    }
    if (s != F.s) faceSet(F, s);
  }
}

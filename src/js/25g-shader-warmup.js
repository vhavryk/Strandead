// ---- shader warm-up ----
// The first time the GPU draws a new kind of material it has to build a program for it: on a phone 50-100 ms, a
// visible hitch (seen in flight as new parks and districts came into view). Once all the models have loaded, every
// model, a set of stand-ins for the materials the game makes itself (plain, vertex-coloured, two-sided, see-through,
// textured) and a few far mockups are put in the scene for one ren.compile(), which builds all those programs at
// once; then they are taken out again. Programs are shared by every material with the same settings.
const SHW = { done: 0, ms: 0, n: 0, pp: [] };
function shWarm() {
  if (SHW.done) return;
  SHW.done = 1;
  const t0 = performance.now(),
    p0 = ren.info.programs ? ren.info.programs.length : 0,
    g = new THREE.Group(),
    src = [],
    hcw = [], // the copies of the houses (25y), put back into the scene afterwards
    tmp = [];
  try {
    // the models themselves (moved in and back out: they are only the sources clones are made from)
    for (const k in kmodels)
      if (kmodels[k] && !kmodels[k].parent) {
        src.push(kmodels[k]);
        g.add(kmodels[k]);
      }
    // stand-ins for the game's own materials
    const geo = new THREE.BoxGeometry(0.1, 0.1, 0.1),
      vc = new THREE.BoxGeometry(0.1, 0.1, 0.1),
      tx = new THREE.CanvasTexture(document.createElement("canvas"));
    vc.setAttribute("color", new THREE.Float32BufferAttribute(new Array(vc.attributes.position.count * 3).fill(1), 3));
    const put = (m, gg) => {
      const o = new THREE.Mesh(gg || geo, m);
      g.add(o);
      tmp.push(m);
    };
    for (const side of [THREE.FrontSide, THREE.DoubleSide])
      for (const tr of [false, true]) {
        put(new THREE.MeshPhongMaterial({ flatShading: true, shininess: 0, side, transparent: tr }));
        put(new THREE.MeshPhongMaterial({ flatShading: true, shininess: 0, side, transparent: tr, vertexColors: true }), vc);
        put(new THREE.MeshPhongMaterial({ flatShading: true, shininess: 0, side, transparent: tr, map: tx }));
        put(new THREE.MeshBasicMaterial({ side, transparent: tr }));
        put(new THREE.MeshBasicMaterial({ side, transparent: tr, map: tx }));
        put(new THREE.MeshLambertMaterial({ side, transparent: tr }));
        put(new THREE.MeshLambertMaterial({ side, transparent: tr, map: tx })); // the floors of the halls
        put(new THREE.MeshBasicMaterial({ side, transparent: tr, vertexColors: true }), vc); // the lit things of the rooms
        put(new THREE.MeshLambertMaterial({ side, transparent: tr, vertexColors: true }), vc);
      }
    // without haze: the hull of the alien ship, seen from far (the user's dump, 31.12.2026: built in flight, a frame of 114 ms)
    for (const side of [THREE.FrontSide, THREE.DoubleSide]) {
      put(new THREE.MeshPhongMaterial({ flatShading: true, shininess: 0, side, fog: false }));
      put(new THREE.MeshBasicMaterial({ side, fog: false }));
    }
    // a boss (bossSkin, 20): without haze and with bones, a program of its own, built at the first look at one, from the plane in a frame
    // of 103 ms (the user's dump, 31.12.2026)
    if (kmodels["character-ooli"] && THREE.SkeletonUtils) {
      const c = THREE.SkeletonUtils.clone(kmodels["character-ooli"]);
      bossSkin(c);
      g.add(c);
      c.traverse((o) => o.isMesh && tmp.push(o.material));
    }
    tmp.push(fgMat()); // the flight ground
    put(sunMesh().material); // the sun
    put(FGM.mat);
    fcInit(); // the cars seen from the plane
    for (const m of FCR.I.values()) m.visible = true;
    impAll(); // the pictures of the far houses and trees
    // ... and one picture of each kind in the scene, so their programs are built too (impAll only draws the pictures:
    // the trees and parks of the far view were compiled on the first frames of the game, 25x)
    if (IMT.rt && !TSH.rt) {
      tshInit(); // the shadows of the trees (25uc)
      TSH.g.instanceCount = 0;
      const r0 = ren.getRenderTarget();
      ren.setRenderTarget(TSH.rt);
      ren.render(TSH.sc, TSH.cm);
      ren.setRenderTarget(r0);
    }
    for (const K of [IMP, IMT, IMV, IMK])
      if (K.mat) {
        const m = impMesh([[0, 0, 1, 0, 0xffffff]], K);
        if (m) g.add(m), tmp.push(m.geometry);
      }
    // ... and the copies of the houses (25y: a model drawn many times at once, each with its tint)
    for (const nm of ["sub-a", "market-far", "pf-oak"]) {
      const k = hcKind(nm, 0),
        o = k && hcSet(k, 1, HCP.CAP);
      if (o) for (const im of o.I) (im.visible = true), g.add(im), hcw.push(im);
    }
    // the ground, the river, the clouds and the fireflies were also built only in the game
    put(GMAT, vc);
    if (typeof WATERM != "undefined" && WATERM) put(WATERM), put(WATERF);
    put(FRM); // the far roads (10b)
    put(GMATL, vc), put(WATERL), put(WATERG), put(fgMat(1)); // the lakes (17e)
    // the sky, the clouds (20)
    if (!FSH) {
      flyFxInit();
      flyFxShow(false);
    }
    if (!CLM.m) cloudMerge();
    // the plane, the drone and the wind turbines: lifted by the hills as a whole, programs of their own (17d)
    {
      const n = WT.length;
      g.add(mkPlane(), mkDrone(), mkTurbine(1, "ind-windmill"), mkTurbine(1, "ind-windmill-low"));
      WT.length = n;
    }
    {
      const pg = new THREE.BufferGeometry();
      pg.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3));
      const pm = new THREE.PointsMaterial({ size: 0.16, map: tx, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      g.add(new THREE.Points(pg, pm));
      tmp.push(pm, pg);
    }
    // far mockups of a few kinds of places (what the plane shows from afar)
    const kinds = new Set();
    for (const p of POIS) {
      const kd = /^vil/.test(p.id) ? "vil" : /^park/.test(p.id) ? "park" : p.id;
      if (kinds.has(kd) || kinds.size >= 6) continue;
      try {
        const f = poiFar(p);
        if (f) {
          kinds.add(kd);
          g.add(f);
          f.traverse((o) => {
            if (o.isMesh) tmp.push(o.material, o.geometry);
          });
        }
      } catch (e) {}
    }
    // the "!" over a person (25a) and the smoke of a car (07): sprites, built until now at the first look
    for (const fog of [false, true]) {
      const sm = new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog });
      g.add(new THREE.Sprite(sm));
      tmp.push(sm);
    }
    // the people in their batches (25u) and the round shadows (25c): the same materials drawn many times at once are programs of
    // their own, 3 of them built in the first seconds of each game (the user's dump, 30.12.2026)
    gshInit();
    {
      const k = Object.keys(kmodels).find((k) => /^blocky/.test(k) && kmodels[k]),
        c = k && (THREE.SkeletonUtils ? THREE.SkeletonUtils.clone(kmodels[k]) : kmodels[k].clone(true));
      if (c) {
        if (typeof pfaceAdd == "function") pfaceAdd(c);
        c.traverse((o) => {
          if (o.isMesh && !o.isSkinnedMesh && !Array.isArray(o.material)) {
            g.add(new THREE.InstancedMesh(o.geometry, o.material, 1));
            SHW.pp.push(o.material); // (kept: a program goes with the last material that uses it)
          }
        });
      }
    }
    kmodels["pf-oak"] && kmodels["pf-oak"].traverse((o) => {
      if (!o.isMesh) return;
      const f = new THREE.InstancedMesh(o.geometry, pfMat(1), 1);
      f.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
      g.add(new THREE.InstancedMesh(o.geometry, pfMat(), 1), f);
    }); // the trees in their batches (25ub)
    bitInit(); // the sparks (09), the pieces of stones (25zc)
    chkInit();
    rainInit(); // a shower and its drops on the ground (25d)
    splInit();
    brFly(); // the bridges of the plane (25p)
    if (BRF.m) BRF.m.visible = false;
    if (BRF.r) BRF.r.visible = false;
    scene.add(g);
    ren.compile(scene, cam);
    // the held things and the hands have a scene of their own without fog: other programs, built until now at the first
    // look at each weapon and at the first shot (25.12.2026)
    mineFix();
    magFix();
    harvFix();
    sawFix();
    for (const k in TOOLX) heldMerge(k); // each of them one mesh (25za)
    for (const k in HNDS) hndOf(k).visible = false;
    useInit(); // the medkit and the can in the hand, the fists (25za)
    fistInit();
    cabInit(); // the cabin of a car (25zb)
    const fw = [new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, side: THREE.DoubleSide })].map((m) => new THREE.Mesh(geo, m)); // (the flash of a shot, muzzleFlash in 09)
    for (const o of fw) WSC.add(o), tmp.push(o.material);
    ren.compile(WSC, WCAM);
    for (const o of fw) WSC.remove(o);
    // the first damage word (25a), in the scene of the stick
    if (!STKG.s) stickInit();
    if (!POPS.length) {
      const e = { m: popMesh(), w: { x: 0, y: 0, z: 0 }, t: 0, p: 0, b: 0 };
      e.m.visible = false;
      STKG.s.add(e.m);
      POPS.push(e);
    }
    ren.compile(STKG.s, STKG.c);
    scene.remove(g);
    for (const im of hcw) (im.visible = false), scene.add(im);
    fcHide();
    for (const s of src) g.remove(s);
    // the materials stay referenced: three.js drops a program when the last material using it is disposed, which
    // would throw the warm-up away. Only the stand-in geometries are freed
    SHW.keep = tmp.filter((r) => r && r.isMaterial);
    for (const r of tmp) if (r && r.isBufferGeometry) r.dispose();
    geo.dispose();
    vc.dispose();
  } catch (e) {
    (window.ERRL = window.ERRL || []).push("shader warm-up: " + e.message);
    if (g.parent) scene.remove(g);
    for (const s of src) if (s.parent === g) g.remove(s);
  }
  SHW.ms = performance.now() - t0;
  SHW.n = (ren.info.programs ? ren.info.programs.length : 0) - p0;
}
// ---- rooms: everything in a hall or a house goes to the graphics chip in one frame, on coming in, behind the black fade.
// Without this each turn of the camera sent the things seen for the first time (up to ~130 buffers in a frame, jerks) ----
const ROOMW = { n: 0, ms: 0, l: [] };
function roomWarm() {
  if (!INSIDE || !SHW.done) return;
  for (const p of POIS) {
    const g = p.g;
    if (!g || !g.visible || !g.userData.fu || g.userData.wm || !/in$/.test(p.id)) continue;
    if (Math.abs(p.x - pl.position.x) > 40 || Math.abs(p.z - pl.position.z) > 40) continue;
    g.userData.wm = 1;
    g.traverseVisible((o) => {
      if (o.isMesh && o.frustumCulled) {
        o.frustumCulled = false;
        ROOMW.l.push(o);
      }
    });
    ROOMW.n++;
  }
}
// the ground of a new chunk is sent to the graphics chip in the frame it is made (2 chunks a frame at most), not when it
// first comes within the camera's reach: in the car a whole row of 11 chunks came in at once every 40 m, 1.1 MB in one
// frame, a jerk of 40 ms each second at 140 km/h (jerk test on the phone, 24.12.2026)
function chunkWarm() {
  if (FLYING || INSIDE) return;
  let n = 0;
  for (const ch of chunks.values()) {
    const g0 = ch.grp.children[0];
    if (!g0 || ch._gw === g0.geometry) continue;
    ch._gw = g0.geometry;
    ch.grp.traverseVisible((o) => {
      if (o.isMesh && o.frustumCulled) {
        o.frustumCulled = false;
        ROOMW.l.push(o);
      }
    });
    if (ch.rd)
      for (const o of ch.rd)
        if (o.isMesh && o.visible && o.parent && o.frustumCulled) {
          o.frustumCulled = false;
          ROOMW.l.push(o);
        }
    if (++n >= 2) break;
  }
}
function roomWarmEnd() {
  for (const o of ROOMW.l) o.frustumCulled = true;
  ROOMW.l.length = 0;
}

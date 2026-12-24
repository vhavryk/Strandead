// ---- the far view on foot and in the car (the user, 24.12.2026): the world itself is seen to 105 m (160 in the car), then
// fog. The far mockups of the places that the plane uses (poiFar: merged boxes and house impostors, 25i) are shown on foot
// too, out to FAR.D, in a pass of their own drawn first: the sky, the clouds, the sun and the far places, with a fog of
// their own (FAR.F0..F1: none at 0 m, 6 % at 100 m, 82 % at 1400 m, the near world gets it too), and nothing nearer than FAR.NEAR of the
// near view (so a mockup never doubles the real houses: on foot it stays on even where the real place is loaded). Then the near world is drawn over it as before (depth cleared). Both passes see what they draw
// by layer: 3 = the sky pass, 2 = the far pass, 0 = the near one. Not indoors and not in flight (the plane sees all of it anyway) ----
const FAR = { D: 1400, F0: 0, F1: 1700, NEAR: 0.92, n0: 0, f0: 0, on: false, cam: null, sky: -1 };
function farOk() {
  return !FLYING && !INSIDE && !(typeof WAKE != "undefined" && WAKE.on);
}
// the layer of a far mockup: 2 on foot (the far pass), 0 in flight (the plane's single pass)
function farLay(o) {
  const L = FLYING ? 0 : 2;
  if (o.__fl === L) return;
  o.__fl = L;
  o.traverse((c) => c.layers.set(L));
}
// the sky dome, the sun and the clouds stand close round the camera (inside the near view), so they get a pass of
// their own first, with the ordinary camera, on layer 3
function farSky(on) {
  const L = on ? 3 : 0;
  if (FAR.sky === L) return;
  FAR.sky = L;
  for (const o of [FSKY, SUN.m, ...(FCL || [])]) if (o) o.traverse((c) => c.layers.set(L));
  scene.traverse((o) => {
    if (o.isLight) o.layers.enable(2), o.layers.enable(3);
  });
}
// draws the far pass when it has something to show; true = the near pass must not clear the picture
function farPass() {
  let any = false;
  if (farOk())
    for (const p of POIS)
      if (p.fp && p.fp.visible && p.fp.parent && p.fp.__fl === 2) {
        any = true;
        break;
      }
  FAR.on = any;
  farSky(any);
  if (!any) return false;
  if (!FAR.cam) {
    FAR.cam = new THREE.PerspectiveCamera(70, 1, 2, FAR.F1 + 100);
    FAR.cam.layers.set(2);
  }
  const c = FAR.cam,
    fg = scene.fog,
    n0 = fg.near,
    f0 = fg.far;
  c.position.copy(cam.position);
  const nr = cam.far * FAR.NEAR;
  if (c.near !== nr) {
    c.near = nr;
    c.fov = 0; // (the projection is made again below)
  }
  c.quaternion.copy(cam.quaternion);
  if (c.fov !== cam.fov || c.aspect !== cam.aspect) {
    c.fov = cam.fov;
    c.aspect = cam.aspect;
    c.updateProjectionMatrix();
  }
  c.updateMatrixWorld();
  // 1. the sky (clears the picture to the haze colour first, as before)
  cam.layers.set(3);
  ren.render(scene, cam);
  cam.layers.set(0);
  ren.clearDepth();
  // 2. the far places
  const bg = scene.background;
  scene.background = null;
  ren.autoClear = false;
  if (typeof impUpd == "function") impUpd(); // the house pictures turn to the camera (25i)
  const rk = 1 - 0.45 * (ENV.fogK || 0); // rain brings the far haze closer too (25d)
  fg.near = FAR.F0 * rk;
  fg.far = FAR.F1 * rk;
  if (FARG && FARG.visible) fgUpd(); // the ground's camera ray, light and haze (25j: it takes the far fog set just now)
  ren.render(scene, c);
  ren.autoClear = true;
  scene.background = bg;
  ren.clearDepth();
  // the near world gets the same light haze (the user, 24.12.2026: "why haze when there are pictures?"): no pale band at
  // 90-100 m any more; the ordinary fog comes back after the near pass (farEnd)
  FAR.n0 = n0;
  FAR.f0 = f0;
  return true;
}

// each frame (24): on foot the rows of trees between the fields (25k) and the trees and big things of the parks (25p) are
// in the far pass too, so far towns stand behind trees; in flight they go back to the plane's pass
// what is loaded and drawn by the near pass is drawn by the far pass too past the near edge (layer 0 + 2), so nothing
// switches at 105 m (the user: trees, houses and signs jumped out there); the mockups and pictures only stand where
// nothing real is loaded. Everything on layer 0 gets layer 2 as well (the people's pieces on layer 31 and the sky on 3
// stay as they are); the scene is walked through every FAR.EV frames for what came in since
FAR.EV = 30;
function farAll() {
  scene.traverse((o) => {
    if (o.__l2) return;
    o.__l2 = 1;
    if (o.layers.mask & 1) o.layers.enable(2);
  });
}
function farUpd() {
  if (!FLYING && farOk() && FRN % FAR.EV == 7) farAll();
  // the road signs of the chunks not loaded yet, to 600 m (the plane's far signs, 11-road-signs: fscUpd); off in flight
  if (!FLYING && farOk() && FRN % 6 == 1) fscUpd();
  if (FLYING && !SIGNFLY && FSC.size) for (const o of [...FSC.values()]) fscDrop(o);
  for (const o of FTR.m.values()) if (o.m) farLay(o.m);
  for (const m of [PKF.t, PKF.o, FARG]) if (m) farLay(m);
  if (FLYING || !farOk() || !IMT.n) return;
  // the plane's flat ground with the fields (25j) under the far trees and places: past the near view there was only the pale sky
  if (!FARG) {
    const gg = new THREE.PlaneGeometry(6000, 6000);
    gg.rotateX(-Math.PI / 2);
    FARG = new THREE.Mesh(gg, fgMat());
    FARG.frustumCulled = false;
    FARG.renderOrder = GORD;
    scene.add(FARG);
    farLay(FARG);
  }
  FARG.visible = true;
  FARG.position.set(Math.round(pl.position.x / 100) * 100, -0.3, Math.round(pl.position.z / 100) * 100);
  ftUpd();
  for (const o of FTR.m.values()) if (o.m && !o.m.visible) o.m.visible = true;
  if (!PKF.t || Math.hypot(pl.position.x - PKF.x, pl.position.z - PKF.z) > 600) {
    try {
      pkMake(); // (the real big things of the parks, PKF.R, are only put in by pkUpd in flight)
    } catch (e) {
      (window.ERRL = window.ERRL || []).push("parks: " + e.message);
    }
    for (const m of [PKF.t, PKF.o]) if (m) farLay(m);
  }
  for (const m of [PKF.t, PKF.o]) if (m && !m.parent) scene.add(m);
}
function farEnd() {
  scene.fog.near = FAR.n0;
  scene.fog.far = FAR.f0;
}

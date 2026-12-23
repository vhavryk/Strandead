// ---- the far view on foot and in the car (the user, 24.12.2026): the world itself is seen to 105 m (160 in the car), then
// fog. The far mockups of the places that the plane uses (poiFar: merged boxes and house impostors, 25i) are shown on foot
// too, out to FAR.D, in a pass of their own drawn first: the sky, the clouds, the sun and the far places, with a fog of
// their own (FAR.F0..F1: a third hazy just past the near view, 95 % at 1400 m), and nothing nearer than FAR.NEAR of the
// near view (so a mockup never doubles the real houses: on foot it stays on even where the real place is loaded). Then the near world is drawn over it as before (depth cleared). Both passes see what they draw
// by layer: 3 = the sky pass, 2 = the far pass, 0 = the near one. Not indoors and not in flight (the plane sees all of it anyway) ----
const FAR = { D: 1400, F0: -600, F1: 1500, NEAR: 0.92, on: false, cam: null, sky: -1 };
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
  ren.render(scene, c);
  ren.autoClear = true;
  scene.background = bg;
  fg.near = n0;
  fg.far = f0;
  ren.clearDepth();
  return true;
}

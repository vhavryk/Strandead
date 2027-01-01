// ---- the far view on foot and in the car (the user, 24.12.2026): the world itself is seen to 105 m (160 in the car), then
// fog. The far mockups of the places that the plane uses (poiFar: merged boxes and house impostors, 25i) are shown on foot
// too, out to FAR.D, in a pass of their own drawn first: the sky, the clouds, the sun and the far places, with a fog of
// their own (FAR.F0..F1: none at 0 m, 6 % at 100 m, 82 % at 1400 m, the near world gets it too), and nothing nearer than where the near
// world starts to fade (FAR.W) (so a mockup never doubles the real houses: on foot it stays on even where the real place is loaded). Then the near world is drawn over it as before (depth cleared). Both passes see what they draw
// by layer: 3 = the sky pass, 2 = the far pass, 0 = the near one. Not indoors and not in flight (the plane sees all of it anyway) ----
const FAR = { D: 1400, F0: 0, F1: 1700, n0: 0, f0: 0, on: false, cam: null, sky: -1 };
function farOk() {
  return !FLYING && !INSIDE && !(typeof WAKE != "undefined" && WAKE.on);
}
// the layer of a far mockup: 2 on foot (the far pass), 0 in flight (the plane's single pass)
function farLay(o) {
  const L = FLYING ? 0 : 2;
  if (o.__fl === L) return;
  o.__fl = L;
  // the pictures are also drawn in the near pass (layer 4, 01): there the near ground (to 120 / 165 m) is depth-tested
  // against them; drawn only in the far pass, a low house 120-165 m away was painted over by the near ground up to the
  // roof and jumped out when its real one came (24.12.2026). Not the flat far roads and ground: they lie under the real ones
  const nr = L && o !== FARR && o !== FARG && !o.userData.flat; // (flat: a lake, 17e)
  o.traverse((c) => {
    c.layers.set(L);
    if (nr) c.layers.enable(4);
  });
}
// the sky dome, the sun and the clouds stand close round the camera (inside the near view), so they get a pass of
// their own first, with the ordinary camera, on layer 3
function farSky(on) {
  const L = on ? 3 : 0;
  if (FAR.sky === L) return;
  FAR.sky = L;
  for (const o of [FSKY, SUN.m, CLM.m, ...(FCL || [])]) if (o) o.traverse((c) => c.layers.set(L));
  scene.traverse((o) => {
    if (o.isLight) o.layers.enable(2), o.layers.enable(3), o.layers.enable(4);
  });
}
// draws the far pass when it has something to show; true = the near pass must not clear the picture
function farPass() {
  // always outside (it used to wait for a place's mockup within 1400 m: away from places the tree rows, roads and the
  // ground past 100 m went out and came back)
  const any = farOk();
  FAR.on = any;
  farSky(any);
  if (!any) {
    if (FLYING) hcDraw();
    else if (HCP.n) hcOff();
    if (FCR.I && !FLYING && FCR.n) fcHide(), (FCR.n = 0);
    return false;
  }
  hcDraw(); // the copies of the houses in view (25y)
  fcFar(); // the cars past the camera's reach (25l)
  if (!FAR.cam) {
    FAR.cam = new THREE.PerspectiveCamera(70, 1, 2, FAR.F1 + 100);
    FAR.cam.layers.set(2);
  }
  const c = FAR.cam,
    fg = scene.fog,
    n0 = fg.near,
    f0 = fg.far;
  c.position.copy(cam.position);
  const nr = 1; // (pictures may stand near too where the real thing is not there yet: they hide one by one, farHide)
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
  FAR.n0 = n0;
  FAR.f0 = f0;
  FAR.fz = 1; // the fog is the far one until farEnd
  fg.near = FAR.F0 * rk;
  fg.far = FAR.F1 * rk;
  if (FARG && FARG.visible) fgUpd(); // the ground's camera ray, light and haze (25j: it takes the far fog set just now)
  ren.render(scene, c);
  ren.autoClear = true;
  scene.background = bg;
  ren.clearDepth();
  // the near world gets the same light haze (the user, 24.12.2026: "why haze when there are pictures?"): no pale band at
  // 90-100 m any more; the ordinary fog comes back after the near pass (farEnd)
  return true;
}

// each frame (24): on foot the rows of trees between the fields (25k) and the trees and big things of the parks (25p) are
// in the far pass too, so far towns stand behind trees; in flight they go back to the plane's pass
// the near world ends at the camera's reach (120 m on foot, 165 in the car); the pictures in the far pass stand behind it
// and each hides only FAR.HT after its real thing is FAR.W nearer than that. (24.12.2026: a fade in a dither of left-out
// pixels was tried at 100-120 m: on the phone it cost too much, every material lost the chip's early depth test, the
// game went down to 60 % resolution with 121 jerks; taken out)
FAR.W = 10;
// ---- the handover (the user, 24.12.2026): a picture is always shown in the distance; when its real thing has come
// (its chunk or its place is built) and stands nearer than the fade (FAR.W, there the real one is drawn whole), the
// picture goes away FAR.HT seconds later, one by one. Walking away the picture comes back before the real one fades.
// A picture is 4 corners with a size (25i: imp.z): a hidden one gets size 0 ----
FAR.HT = 0.3;
// a tree does it another way (the user, 1.1.2027: "in the car they jump too": for a moment the picture and the real tree stood in each other
// and looked thicker, then the picture went at once): the picture dissolves into the real tree in FAR.TF seconds, pixel by pixel, never both in
// one pixel (as in polya-flight). The real tree n is drawn by its share n.fd (25ub), the picture by the fraction of imp.w (25i)
FAR.TF = 1; // (0.45 before: in the car one still saw them change; user, 1.1.2027)
FAR.NK = null; // the trees by place, made when one is looked for
function farNode(x, z) {
  const k = (a, b) => Math.round(a * 10) * 4e6 + Math.round(b * 10);
  if (!FAR.NK) {
    FAR.NK = new Map();
    for (const n of nodes) if (n.tb) FAR.NK.set(k(n.x, n.z), n);
  }
  for (const a of [0, 0.1, -0.1]) for (const b of [0, 0.1, -0.1]) {
    const n = FAR.NK.get(k(x + a, z + b));
    if (n) return n;
  }
  return null;
}
FAR.T = new Set();
// what stands in for a picture's real thing: "chunk" = a tree of the field rows (in the chunk), "poi" = a house of
// place p (its real group), "park" = a tree or a big thing of a park (the real group of the park around it)
function farTrack(m, kind, p) {
  if (!m || FAR.T.has(m) || !m.geometry.attributes.imp) return;
  if (m.userData.fx) return void FAR.T.add(m); // (a mockup put back in the scene: it keeps its state)
  const a = m.geometry.attributes.imp.array,
    q = m.geometry.attributes.position.array,
    n = a.length / 16,
    xz = new Float32Array(n * 2),
    sz = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    xz[2 * i] = q[i * 12];
    xz[2 * i + 1] = q[i * 12 + 2];
    sz[i] = a[i * 16 + 2];
  }
  const first = new Float32Array(n);
  for (let i = 0; i < n; i++) first[i] = Math.floor(a[i * 16 + 3]);
  m.userData.fx = { n, xz, sz, first, tr: m.material === IMT.mat, f: new Float32Array(n), nd: [], ht: new Float32Array(n), hid: new Uint8Array(n), nh: 0, kind, p };
  if (m.userData.hl) m.userData.fx.hc = m.userData.hl.map((h) => ({ h, o: null })); // the houses as copies (25y)
  FAR.T.add(m);
}
// gone: the pictures are thrown away (new ones come, pkMake): the real trees stay as they are
function farShowAll(m, gone) {
  const F = m.userData.fx,
    a = m.geometry.attributes.imp;
  if (!F || !F.nh) return;
  for (let i = 0; i < F.n; i++)
    if (F.hid[i]) {
      for (let k = 0; k < 4; k++) {
        a.array[(i * 4 + k) * 4 + 2] = F.sz[i];
        if (F.tr) a.array[(i * 4 + k) * 4 + 3] = F.first[i];
      }
      if (F.nd[i] && !gone) F.nd[i].fd = undefined;
    }
  F.f.fill(0);
  F.nd.length = 0;
  F.hid.fill(0);
  F.ht.fill(0);
  F.nh = 0;
  a.needsUpdate = true;
}
function farHide() {
  const now = performance.now() / 1000,
    px = pl.position.x,
    pz = pl.position.z,
    R = FLYING ? HCP.RF : HCP.R,
    D = cam.far - FAR.W,
    D2 = D * D,
    DB = (D + 8) * (D + 8),
    step = Math.min(0.1, now - (FAR.t0 || 0)) / FAR.TF,
    PEND = new Set(YPF.map((e) => e[0])), // (places with pieces still to be made: not there yet, 13-towns ypPump)
    V = POIS.filter((p) => {
      // the places whose real group is there. Once whole it stays so: getting out of the car puts its fences and benches
      // in the queue too (ypFlush), and the pictures of all its houses came back for a moment
      const g = p.g;
      if (!g || !g.visible || !(p._vt > 0)) return (p._rt = 0), false;
      if (!g.userData.whole) {
        if (PEND.has(g)) return (p._rt = 0), false;
        g.userData.whole = 1;
      }
      if (!p._rt) p._rt = now;
      return true;
    });
  HCP.L.length = 0;
  HCP.fresh = 0;
  FAR.t0 = now;
  FAR.NK = null;
  for (const m of FAR.T) {
    // (a place's picture sits in its mockup group: when the place is dropped only the group leaves the scene, and the old
    // picture stayed in the list: its houses would be copied twice. farTrack puts it back when the group comes back)
    if (!m.parent || (m.parent !== scene && m.parent.parent !== scene)) {
      farShowAll(m, 1);
      FAR.T.delete(m);
      continue;
    }
    const F = m.userData.fx,
      e = m.matrixWorld.elements,
      ox = e[12],
      oz = e[14],
      bs = m.geometry.boundingSphere;
    if (FLYING && !F.hc) {
      farShowAll(m); // (in flight every other picture is shown: the plane has its own handover)
      continue;
    }
    if (!F.nh && Math.hypot(bs.center.x + ox - px, bs.center.z + oz - pz) - bs.radius > (F.hc ? R : D)) continue;
    const a = m.geometry.attributes.imp;
    let ch = false;
    if (F.hc) {
      if (!m.parent.visible) continue;
      // a house: nearer than HCP.R its copy stands there in place of the picture (25y), until FAR.HT after the real one is
      // there and wholly within the camera's reach. The copy looks the same as the real one, so nothing changes
      const real = !FLYING && F.p && F.p._rt && now - F.p._rt >= FAR.HT;
      for (let i = 0; i < F.n; i++) {
        const q = F.hc[i],
          d = Math.hypot(F.xz[2 * i] + ox - px, F.xz[2 * i + 1] + oz - pz);
        let near = d < R + (F.hid[i] ? HCP.B : 0);
        if (near && !q.o) q.o = hcHouse(q.h, ox, oz);
        if (near && !q.o) near = false; // (the model is not loaded)
        if (near && !q.o.k.on) {
          // a model seen for the first time goes to the graphics chip: one each time, not a whole village in one frame
          if (HCP.fresh) near = false;
          else HCP.fresh = q.o.k.on = 1;
        }
        if (near && !(real && d + q.o.r < cam.far - 2)) HCP.L.push(q.o);
        if (!!F.hid[i] !== near) {
          F.hid[i] = near ? 1 : 0;
          F.nh += near ? 1 : -1;
          for (let k = 0; k < 4; k++) a.array[(i * 4 + k) * 4 + 2] = near ? 0 : F.sz[i];
          ch = true;
        }
      }
      if (ch) a.needsUpdate = true;
      continue;
    }
    for (let i = 0; i < F.n; i++) {
      const x = F.xz[2 * i] + ox,
        z = F.xz[2 * i + 1] + oz,
        dx = x - px,
        dz = z - pz;
      let here = dx * dx + dz * dz < (F.tr && F.f[i] > 0 ? DB : D2);
      if (here) {
        if (F.kind == "chunk") {
          const c = chunks.get(Math.floor(x / CS) + "," + Math.floor(z / CS));
          here = !!c && !c.fill && !c.lite;
        } else if (F.kind == "poi") here = V.includes(F.p);
        // (the park in the middle of the city is no place of its own: its real trees and things are always there. Without this
        // their pictures stood over them, and a felled tree went on standing; 25.12.2026)
        else here = Math.hypot(x, z) < 45 || V.some((p) => Math.hypot(x - p.x, z - p.z) < (p.fr || p.r || 40) + 25);
      }
      if (F.tr) {
        let f0 = F.f[i],
          n = F.nd[i];
        if (n && (n.off || !n.m.parent)) n = F.nd[i] = null;
        if (here && !n) n = F.nd[i] = farNode(x, z);
        // a new picture of a tree that stands there already (the pictures of the parks are made anew every 600 m): it is hidden at once. It
        // came up again over the tree and dissolved once more (the user, 1.1.2027: "trees jump out in the car")
        if (n && !f0 && n.fd > 0) {
          F.f[i] = f0 = Math.min(0.999, n.fd);
          F.nh++;
        }
        if (!here && !f0) continue;
        // (its chunk is gone, or it is past the camera's reach, as after getting out of the car: the picture is back at once)
        const f = here ? Math.min(1, f0 + step) : n && dx * dx + dz * dz < (cam.far - 2) * (cam.far - 2) && nodes.includes(n) ? Math.max(0, f0 - step) : 0;
        if (n) n.fd = f;
        if (f === f0) continue;
        F.f[i] = f;
        F.nh += (f > 0) - (f0 > 0);
        F.hid[i] = f > 0 ? 1 : 0;
        if (!f) F.nd[i] = null;
        for (let k = 0; k < 4; k++) {
          a.array[(i * 4 + k) * 4 + 2] = f < 1 ? F.sz[i] : 0;
          a.array[(i * 4 + k) * 4 + 3] = F.first[i] + f * 0.98;
        }
        ch = true;
        continue;
      }
      if (here) {
        if (!F.ht[i]) F.ht[i] = F.seen ? now : now - FAR.HT; // (a new picture of a thing that is there: hidden at once)
        if (!F.hid[i] && now - F.ht[i] >= FAR.HT) {
          F.hid[i] = 1;
          F.nh++;
          for (let k = 0; k < 4; k++) a.array[(i * 4 + k) * 4 + 2] = 0;
          ch = true;
        }
      } else {
        F.ht[i] = 0;
        if (F.hid[i]) {
          F.hid[i] = 0;
          F.nh--;
          for (let k = 0; k < 4; k++) a.array[(i * 4 + k) * 4 + 2] = F.sz[i];
          ch = true;
        }
      }
    }
    if (ch) a.needsUpdate = true;
    F.seen = 1;
  }
  if (FLYING) return;
  // the rest of a place's mockup (its boxes: landmarks) and the far signs of a chunk: whole, by the same rule
  for (const p of POIS)
    if (p.fp && p.fp.parent) {
      const here = V.includes(p) && Math.hypot(p.x - px, p.z - pz) < D;
      p._fht = here ? p._fht || now : 0;
      const off = here && now - p._fht >= FAR.HT;
      for (const c of p.fp.children) if (!c.userData.fx && c.visible === off) c.visible = !off;
    }
  for (const o of FSC.values()) {
    const c = chunks.get(o.mk),
      here = !!c && !c.fill && Math.hypot((o.cx + 0.5) * CS - px, (o.cz + 0.5) * CS - pz) < D - 30;
    o._fht = here ? o._fht || now : 0;
    const off = here && now - o._fht >= FAR.HT;
    if (o.grp.visible === off) o.grp.visible = !off;
  }
}
function farUpd() {
  if (FLYING) {
    for (const p of POIS) if (p.fp && p._fht) for (const c of p.fp.children) c.visible = true, (p._fht = 0);
    if (FRN % 3 == 0) {
      for (const p of POIS) if (p.fp) for (const c of p.fp.children) if (c.userData.hl) farTrack(c, "poi", p);
      farHide();
    }
  } else if (farOk() && FRN % 3 == 0) {
    for (const o of FTR.m.values()) if (o.m) farTrack(o.m, "chunk");
    for (const m of [PKF.t, PKF.o]) if (m) farTrack(m, "park");
    for (const p of POIS) if (p.fp) for (const c of p.fp.children) if (c.geometry && c.geometry.attributes.imp) farTrack(c, "poi", p);
    farHide();
  }
  // the road signs of the chunks not loaded yet, to 600 m (the plane's far signs, 11-road-signs: fscUpd); off in flight
  if (!FLYING && farOk() && FRN % 6 == 1) fscUpd();
  if (FRN % 6 == 1) for (const o of FSC.values()) farLay(o.grp); // (far pass only on foot: the real signs are near)
  // the far roads and the river of the plane (25-models-and-textures: farRoads), rebuilt every 40 m walked
  if (!FLYING && farOk()) {
    if (!FARR || Math.max(Math.abs(pl.position.x - FARX), Math.abs(pl.position.z - FARZ)) >= CS) {
      FARX = pl.position.x;
      FARZ = pl.position.z;
      FARS = 0;
    }
    if (FARS < FARN) {
      farRoads(FARS++);
      FARR.__fl = -1;
    }
    if (FARR && !FARR.visible) FARR.visible = true;
  }
  if (FARR) farLay(FARR);
  if (FLYING && !SIGNFLY && FSC.size) for (const o of [...FSC.values()]) fscDrop(o);
  for (const o of FTR.m.values()) if (o.m) farLay(o.m);
  for (const m of [PKF.t, PKF.o, FARG]) if (m) farLay(m);
  if (FLYING || !farOk() || !IMT.n) return;
  // the plane's flat ground with the fields (25j) under the far trees and places: past the near view there was only the pale sky
  if (!FARG) {
    fgMake();
    farLay(FARG);
  }
  FARG.visible = true;
  // a hole round the hero, where the ground underfoot covers it anyway: without it the plane's heavy ground was worked out for the whole
  // lower half of the screen and then drawn over (the user's dumps on foot, 31.12.2026: 50 frames a second)
  fgPlace(1);
  ftUpd();
  for (const o of FTR.m.values()) if (o.m && !o.m.visible) o.m.visible = true;
  if (!PKF.t || Math.hypot(pl.position.x - PKF.x, pl.position.z - PKF.z) > 600) {
    try {
      pkMake(); // (the real big things of the parks, PKF.R, are only put in by pkUpd in flight)
    } catch (e) {
      (window.ERRL = window.ERRL || []).push("parks: " + e.message);
    }
    for (const m of [PKF.t, PKF.o]) if (m) farLay(m), farTrack(m, "park");
    farHide(); // (in this same frame: no picture over its real thing)
  }
  for (const m of [PKF.t, PKF.o]) if (m && !m.parent) scene.add(m);
}
function farEnd() {
  FAR.fz = 0;
  scene.fog.near = FAR.n0;
  scene.fog.far = FAR.f0;
}

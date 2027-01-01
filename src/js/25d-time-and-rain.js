// ---- time of day and rain (outdoors: on foot, in the car and in the plane; inside the halls it stays plain day) ----
// A 20-minute cycle: long day, golden evening, short blue dusk, pink dawn, day again. No dark night: only the colours of
// the sky, the fog and the two lights change. Now and then a 1-2 minute shower: grey sky, closer haze, slanting rain.
const ENV = {
  CYCLE: 1200, // s for a whole day
  t: 330, // starts in the late morning
  rain: 0, // 0..1, eased
  rainOn: false,
  rainT: 300 + Math.random() * 240, // s until the first shower may start
  hemi: null,
  base: null,
  hz: 0,
};
// colour keys over the day (p = 0..1): sky multiplier, haze / fog colour, gl = the sky right over the haze, sun colour + strength, sky light strength
const ENVK = [
  { p: 0.0, sky: [1, 1, 1], hz: HAZE, gl: 0xb5daf3, sun: 0xffe2b0, si: 0.8, hi: 0.95 }, // day
  { p: 0.52, sky: [1, 1, 1], hz: HAZE, gl: 0xb5daf3, sun: 0xffe2b0, si: 0.8, hi: 0.95 },
  { p: 0.64, sky: [1.12, 0.86, 0.66], hz: 0xb8967f, gl: 0xffd2a0, sun: 0xffa458, si: 1.0, hi: 0.85 }, // golden evening
  { p: 0.74, sky: [0.6, 0.66, 0.92], hz: 0x5c6891, gl: 0x8f9cc8, sun: 0x9ab0ff, si: 0.38, hi: 0.62 }, // blue dusk
  { p: 0.84, sky: [1.04, 0.86, 0.88], hz: 0xa18f9f, gl: 0xf2c8cc, sun: 0xffc0a8, si: 0.65, hi: 0.82 }, // dawn
  { p: 0.94, sky: [1, 1, 1], hz: HAZE, gl: 0xb5daf3, sun: 0xffe2b0, si: 0.8, hi: 0.95 },
  { p: 1.0, sky: [1, 1, 1], hz: HAZE, gl: 0xb5daf3, sun: 0xffe2b0, si: 0.8, hi: 0.95 },
];
const _ea = new THREE.Color(),
  _eb = new THREE.Color(),
  _ehz = new THREE.Color(),
  _egl = new THREE.Color(),
  _esun = new THREE.Color(),
  RAINC = new THREE.Color(0x858d99);
let ENVS = { sky: [1, 1, 1], si: 0.8, hi: 0.95 };
function envAt(p) {
  let i = 0;
  while (i < ENVK.length - 2 && ENVK[i + 1].p <= p) i++;
  const a = ENVK[i],
    b = ENVK[i + 1],
    k = Math.min(1, Math.max(0, (p - a.p) / Math.max(1e-6, b.p - a.p))),
    s = k * k * (3 - 2 * k);
  _ehz.setHex(a.hz).lerp(_eb.setHex(b.hz), s);
  _egl.setHex(a.gl).lerp(_eb.setHex(b.gl), s);
  _esun.setHex(a.sun).lerp(_eb.setHex(b.sun), s);
  ENVS = {
    sky: a.sky.map((v, j) => v + (b.sky[j] - v) * s),
    si: a.si + (b.si - a.si) * s,
    hi: a.hi + (b.hi - a.hi) * s,
  };
}
// the horizon / fog colour for flyFxOff (which sets fog and background on foot)
function envHz(def) {
  return ENV.hz || def;
}
function envUpd(dt) {
  if (!ENV.hemi) {
    ENV.hemi = scene.children.find((o) => o.isHemisphereLight);
    if (!ENV.hemi) return;
  }
  const px = pl.position.x,
    pz = pl.position.z,
    indoor = INSIDE || (typeof pIn == "function" && pIn(px, pz)),
    plain = indoor; // the plane has the same time of day and rain as the ground (it used to be plain day)
  ENV.t = (ENV.t + dt) % ENV.CYCLE;
  // showers: one every 6-10 minutes, 60-120 s long, easing in and out over ~8 s
  ENV.rainT -= dt;
  if (ENV.rainT <= 0) {
    ENV.rainOn = !ENV.rainOn;
    ENV.rainT = ENV.rainOn ? 60 + Math.random() * 60 : 360 + Math.random() * 240;
  }
  ENV.rain += ((ENV.rainOn ? 1 : 0) - ENV.rain) * Math.min(1, dt * 0.12);
  if (plain) {
    envAt(0);
  } else envAt(ENV.t / ENV.CYCLE);
  const r = plain ? 0 : ENV.rain;
  // rain greys everything a little and dims the sun
  if (r > 0.001) _ehz.lerp(RAINC, 0.65 * r);
  const sky = ENVS.sky.map((v) => v * (1 - 0.35 * r) + 0.62 * 0.35 * r);
  if (FSKY) FSKY.material.color.setRGB(sky[0], sky[1], sky[2]);
  SKYG.r.value = Math.min(1, r * 1.15) * 0.95;
  // the haze over the horizon has the colour of the fog at any hour (the dome is multiplied by the colour of the hour: taken out)
  _ea.setHex(_ehz.getHex() & 0xfcfcfc);
  SKYG.hz.value.setRGB(_ea.r / sky[0], _ea.g / sky[1], _ea.b / sky[2]);
  SKYG.gl.value.setRGB(_egl.r / sky[0], _egl.g / sky[1], _egl.b / sky[2]);
  if (FSKY) SKYG.b.value = FSKY.scale.y / FSKY.scale.x;
  if (r > 0.001) {
    // (the colour of the hour, which the dome is multiplied by, taken out: a shower in the evening is grey too)
    const l = (sky[0] + sky[1] + sky[2]) / 3;
    SKYG.lo.value.setRGB((SKYG.LO[0] * l) / sky[0], (SKYG.LO[1] * l) / sky[1], (SKYG.LO[2] * l) / sky[2]);
    SKYG.hi.value.setRGB((SKYG.HI[0] * l) / sky[0], (SKYG.HI[1] * l) / sky[1], (SKYG.HI[2] * l) / sky[2]);
  }
  if (FCL) {
    // the clouds of a shower: dark grey, darker below
    const m = (FLYING || !CLM.m ? FCL[0] : CLM.m).material;
    m.color.setRGB(1 - 0.66 * r, 1 - 0.63 * r, 1 - 0.66 * r); // (little of the violet light from below)
    m.emissive.setRGB(0.541 - 0.22 * r, 0.588 - 0.21 * r, 0.659 - 0.25 * r);
  }
  sun.color.copy(_esun);
  sun.intensity = ENVS.si * (1 - 0.5 * r);
  ENV.hemi.intensity = ENVS.hi * (1 - 0.15 * r);
  // the fog colour only changes in small steps (it is compared and set by flyFxOff)
  ENV.hz = plain ? 0 : _ehz.getHex() & 0xfcfcfc;
  // rain closes the far haze in a little: stream() (02-world-chunks.js) owns the fog distances and reads this
  ENV.fogK = r;
  // the flight ground shader draws the fields mostly unlit: it gets the day's light as a tint (softened by half)
  {
    const lf = 0.5 + 0.5 * ((ENVS.si / 0.8) * 0.4 + (ENVS.hi / 0.95) * 0.6),
      dim = 1 - 0.25 * r;
    GENV.value.set(sky[0] * lf * dim, sky[1] * lf * dim, sky[2] * lf * dim);
  }
  rainFx(dt, r);
}
// the blue of the dome only got darker in a shower (its colour is multiplied): here it turns grey, light at the horizon (the
// colour of the haze) and dark overhead (the user, 25.12.2026). In the corners of the dome, not in each pixel: the sky is half the screen
// The haze (user, 1.1.2027: dark, as in polya-flight, where it looks like far hills): solid to 1 degree over the horizon, gone at 6
const SKYG = { r: { value: 0 }, hz: { value: new THREE.Color(HAZE) }, gl: { value: new THREE.Color(0xb5daf3) }, b: { value: 1 }, lo: { value: new THREE.Color() }, hi: { value: new THREE.Color() }, LO: [0.66, 0.705, 0.76], HI: [0.47, 0.52, 0.59] };
function skyRain(m) {
  m.defines = { HSKY: 1 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSkR = SKYG.r;
    sh.uniforms.uSkLo = SKYG.lo;
    sh.uniforms.uSkHi = SKYG.hi;
    sh.uniforms.uSkH = SKYG.hz;
    sh.uniforms.uSkG = SKYG.gl;
    sh.uniforms.uSkB = SKYG.b;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uSkR,uSkB;uniform vec3 uSkLo,uSkHi,uSkH,uSkG;")
      .replace("#include <color_vertex>", "#include <color_vertex>\nfloat sY=position.y*uSkB;vColor=mix(uSkG,vColor,smoothstep(.02,.26,sY));vColor=mix(vColor,mix(uSkLo,uSkHi,smoothstep(.05,.5,position.y)),uSkR);vColor=mix(uSkH,vColor,smoothstep(.02,.1,sY));");
  };
}
// ---- drops hitting the ground round the hero: a small ring and three spikes of water, 0.28 s each (one draw call, only in a shower) ----
const SPL = { m: null, N: 48, T: 0.28, D: null };
function splInit() {
  if (SPL.m) return;
  const P = [],
    n = 7,
    at = (i, r, y) => [Math.cos((i / n) * 6.2832) * r, y, Math.sin((i / n) * 6.2832) * r];
  for (let i = 0; i < n; i++) P.push(...at(i, 0.62, 0), ...at(i, 1, 0), ...at(i + 1, 1, 0), ...at(i, 0.62, 0), ...at(i + 1, 1, 0), ...at(i + 1, 0.62, 0));
  for (const i of [0.4, 2.8, 5.1]) P.push(...at(i - 0.35, 0.5, 0), ...at(i + 0.35, 0.5, 0), ...at(i, 0.85, 1.5));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  const m = new THREE.InstancedMesh(
    g,
    new THREE.MeshBasicMaterial({ color: 0xe8f0f8, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }),
    SPL.N,
  );
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.instanceMatrix.array.fill(0);
  for (let i = 0; i < SPL.N; i++) m.instanceMatrix.array[i * 16 + 15] = 1;
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.renderOrder = 2;
  m.visible = false;
  scene.add(m);
  SPL.m = m;
  SPL.D = new Float32Array(SPL.N); // seconds left of each
}
function splUpd(dt, r) {
  const m = SPL.m,
    on = r > 0.15 && !FLYING;
  if (!m) return void (on && splInit());
  if (m.visible !== on) m.visible = on;
  if (!on) return;
  const A = m.instanceMatrix.array,
    n = Math.round(SPL.N * Math.min(1, r));
  m.count = n;
  for (let i = 0; i < n; i++) {
    const a = i * 16;
    SPL.D[i] -= dt;
    if (SPL.D[i] <= 0) {
      // the next drop: in front of the camera, 1.6 to 14 m away
      const w = yaw + Math.PI + (Math.random() - 0.5) * 2.1,
        d = 1.6 + 12.4 * Math.pow(Math.random(), 1.4);
      SPL.D[i] = SPL.T * (0.7 + Math.random() * 0.6);
      A[a + 12] = cam.position.x + Math.sin(w) * d;
      A[a + 13] = 0.1; // (over the roads)
      A[a + 14] = cam.position.z + Math.cos(w) * d;
    }
    const u = 1 - Math.min(1, SPL.D[i] / SPL.T),
      s = 0.045 + 0.13 * u;
    A[a] = A[a + 10] = s;
    A[a + 5] = 0.12 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.1));
  }
  m.instanceMatrix.needsUpdate = true;
}
// ---- rain drops: short slanting streaks round the camera (one draw call) ----
const RAIN = { m: null, N: 320, R: 16, H: 14 };
function rainInit() {
  if (RAIN.m) return;
  const geo = new THREE.BufferGeometry(),
    p = new Float32Array(RAIN.N * 6);
  for (let i = 0; i < RAIN.N; i++) {
    const x = (Math.random() * 2 - 1) * RAIN.R,
      y = Math.random() * RAIN.H,
      z = (Math.random() * 2 - 1) * RAIN.R;
    p.set([x, y, z, x + 0.12, y + 0.9, z], i * 6);
  }
  geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
  RAIN.m = new THREE.LineSegments(
    geo,
    new THREE.LineBasicMaterial({ color: 0xdce6f2, transparent: true, opacity: 0, depthWrite: false }),
  );
  RAIN.m.frustumCulled = false;
  RAIN.m.visible = false;
  scene.add(RAIN.m);
}
function rainFx(dt, r) {
  if (!RAIN.m) rainInit();
  RAIN.m.visible = r > 0.02;
  splUpd(dt, r);
  if (typeof audLvl == "function" && AUD.ctx && AUD.ctx.state == "running")
    audLvl(audLoop("rain", "sine", 1, 5200, 0.4, 1), MENUON ? 0 : r * 0.07, 0, 0.5);
  if (!RAIN.m.visible) return;
  RAIN.m.material.opacity = 0.55 * r;
  RAIN.m.position.set(cam.position.x, cam.position.y - RAIN.H * 0.55, cam.position.z);
  const a = RAIN.m.geometry.attributes.position,
    p = a.array,
    fall = dt * 22;
  for (let i = 0; i < RAIN.N; i++) {
    const j = i * 6;
    p[j + 1] -= fall;
    p[j + 4] -= fall;
    p[j] -= fall * 0.13;
    p[j + 3] -= fall * 0.13;
    if (p[j + 1] < 0) {
      const x = (Math.random() * 2 - 1) * RAIN.R,
        z = (Math.random() * 2 - 1) * RAIN.R,
        y = RAIN.H - Math.random() * 2;
      p[j] = x;
      p[j + 1] = y;
      p[j + 2] = z;
      p[j + 3] = x + 0.12;
      p[j + 4] = y + 0.9;
      p[j + 5] = z;
    }
  }
  a.needsUpdate = true;
}
// Debug: jump the clock to the evening, start / stop a shower
(function () {
  const d = $("dbg");
  if (!d) return;
  const mk = (t, f) => {
    const b = document.createElement("button");
    b.textContent = t;
    b.onclick = f;
    d.appendChild(b);
  };
  mk("Time: +2 min of the day", () => {
    ENV.t = (ENV.t + 120) % ENV.CYCLE;
    say("Debug: day time " + Math.round((ENV.t / ENV.CYCLE) * 100) + "%");
  });
  // tests for the black flash in flight: switch off one of today's changes at a time
  mk("Test: skip hidden objects on / off", () => {
    UMWOFF = !UMWOFF;
    say("Debug: skip hidden objects " + (UMWOFF ? "OFF" : "on"));
  });
  mk("Test: free unloaded places on / off", () => {
    PFOFF = !PFOFF;
    say("Debug: free unloaded places " + (PFOFF ? "OFF" : "on"));
  });
  mk("Rain on / off", () => {
    ENV.rainOn = !ENV.rainOn;
    ENV.rainT = ENV.rainOn ? 90 : 400;
    say("Debug: rain " + (ENV.rainOn ? "on" : "off"));
  });
})();
// ---- the sun: one soft picture on the sky, drawn right after the dome and before the clouds, so clouds, houses and trees
// cover it and only its own pixels cost anything (one draw call, none when it is off the screen) ----
// It goes from the east over the south to the west round the side the light comes from (sun.position), so the lit
// sides of houses and trees always look towards it. No sun in the dusk and in a full shower
const SUN = {
  m: null,
  UP: 0.8, // rises and sets at these points of the day (p of ENVK)
  DN: 0.72,
  EL: 40, // degrees it climbs (34 at noon: seen without looking up)
  AZ: 55, // degrees to each side of the light
  GLOW: 44, // degrees across, with the glow; the disc is an eighth of it
  keys: [
    [6, new THREE.Color(0xe8641c)], // by its height: deep orange at the horizon, dark gold from 22 degrees up
    [22, new THREE.Color(0xf2a91e)],
  ],
};
function sunMesh() {
  if (SUN.m) return SUN.m;
  // the disc covers the sky (alpha); the glow covers it by 3/4 of its strength and adds the rest as light: all of it added
  // made a white rim, all of it covering made the blue sky green
  const n = 256,
    D = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const r = Math.hypot(i + 0.5 - n / 2, j + 0.5 - n / 2) / (n / 2),
        u = Math.max(0, 1 - r),
        // a soft edge and no light rim round the disc: with them it looked like the yolk of an egg
        e = Math.min(1, Math.max(0, (0.15 - r) / 0.06)),
        disc = e * e * (3 - 2 * e),
        v = disc + (1 - disc) * (0.22 * u * u * u + 0.45 * Math.pow(u, 7)),
        k = (j * n + i) * 4;
      D[k] = D[k + 1] = D[k + 2] = Math.max(0, Math.min(255, v * 255 + (u ? Math.random() - 0.5 : 0))); // (a little noise: no rings)
      D[k + 3] = (disc + (v - disc) * 0.75) * 255;
    }
  const tx = new THREE.DataTexture(D, n, n, THREE.RGBAFormat);
  tx.magFilter = tx.minFilter = THREE.LinearFilter;
  tx.needsUpdate = true;
  // not "transparent": then it would be drawn after the houses. The blending is switched on by hand
  SUN.m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: tx,
      fog: false,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
  );  SUN.m.material.defines = { HSKY: 1 }; // (17d)

  SUN.m.renderOrder = -999.5; // the dome is -1000, the clouds on foot -999
  SUN.m.visible = false;
  scene.add(SUN.m);
  return SUN.m;
}
function sunPut() {
  const m = sunMesh(),
    p = ENV.t / ENV.CYCLE,
    s = ((p - SUN.UP + 1) % 1) / (1 - SUN.UP + SUN.DN),
    el = s < 1 ? -6 + SUN.EL * Math.pow(Math.sin(Math.PI * s), 0.6) : -6,
    o = Math.min(1, (el + 5) / 5) * (1 - Math.min(1, ENV.rain * 1.3));
  m.visible = !INSIDE && o > 0.01;
  if (!m.visible) return;
  const az = Math.atan2(sun.position.z, sun.position.x) + ((s - 0.5) * 2 * SUN.AZ * Math.PI) / 180,
    e = (el * Math.PI) / 180,
    d = cam.far * 0.5,
    [a, b] = SUN.keys;
  m.position.set(Math.cos(az) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(az) * Math.cos(e) * d).add(cam.position);
  m.lookAt(cam.position);
  m.scale.setScalar(2 * d * Math.tan((SUN.GLOW * Math.PI) / 360));
  m.material.color.copy(a[1]).lerp(b[1], Math.min(1, Math.max(0, (el - a[0]) / (b[0] - a[0])))).multiplyScalar(o);
  m.material.opacity = o;
}

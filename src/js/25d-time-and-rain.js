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
// colour keys over the day (p = 0..1): sky multiplier, horizon/fog colour, sun colour + strength, sky light strength
const ENVK = [
  { p: 0.0, sky: [1, 1, 1], hz: 0xd6eaf7, sun: 0xffe2b0, si: 0.8, hi: 0.95 }, // day
  { p: 0.52, sky: [1, 1, 1], hz: 0xd6eaf7, sun: 0xffe2b0, si: 0.8, hi: 0.95 },
  { p: 0.64, sky: [1.12, 0.86, 0.66], hz: 0xffd2a0, sun: 0xffa458, si: 1.0, hi: 0.85 }, // golden evening
  { p: 0.74, sky: [0.6, 0.66, 0.92], hz: 0x8f9cc8, sun: 0x9ab0ff, si: 0.38, hi: 0.62 }, // blue dusk
  { p: 0.84, sky: [1.04, 0.86, 0.88], hz: 0xf2c8cc, sun: 0xffc0a8, si: 0.65, hi: 0.82 }, // dawn
  { p: 0.94, sky: [1, 1, 1], hz: 0xd6eaf7, sun: 0xffe2b0, si: 0.8, hi: 0.95 },
  { p: 1.0, sky: [1, 1, 1], hz: 0xd6eaf7, sun: 0xffe2b0, si: 0.8, hi: 0.95 },
];
const _ea = new THREE.Color(),
  _eb = new THREE.Color(),
  _ehz = new THREE.Color(),
  _esun = new THREE.Color(),
  RAINC = new THREE.Color(0xa3aab3);
let ENVS = { sky: [1, 1, 1], si: 0.8, hi: 0.95 };
function envAt(p) {
  let i = 0;
  while (i < ENVK.length - 2 && ENVK[i + 1].p <= p) i++;
  const a = ENVK[i],
    b = ENVK[i + 1],
    k = Math.min(1, Math.max(0, (p - a.p) / Math.max(1e-6, b.p - a.p))),
    s = k * k * (3 - 2 * k);
  _ehz.setHex(a.hz).lerp(_eb.setHex(b.hz), s);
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
  // in the plane the horizon is a touch lighter than on the ground (FLHZ vs GRHZ by day): the same shift on any weather
  if (FLYING) {
    _ea.setHex(FLHZ);
    _eb.setHex(GRHZ);
    _ehz.r = Math.min(1, _ehz.r + _ea.r - _eb.r);
    _ehz.g = Math.min(1, _ehz.g + _ea.g - _eb.g);
    _ehz.b = Math.min(1, _ehz.b + _ea.b - _eb.b);
  }
  const sky = ENVS.sky.map((v) => v * (1 - 0.35 * r) + 0.62 * 0.35 * r);
  if (FSKY) FSKY.material.color.setRGB(sky[0], sky[1], sky[2]);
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
// ---- rain drops: short slanting streaks round the camera (one draw call) ----
const RAIN = { m: null, N: 320, R: 16, H: 14 };
function rainFx(dt, r) {
  if (!RAIN.m) {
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
    scene.add(RAIN.m);
  }
  RAIN.m.visible = r > 0.02;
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

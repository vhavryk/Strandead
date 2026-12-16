// ---- drone laser: charge-up and shot, shared by the three drones (21-drone.js, RV and ZN in 19-villages-and-market.js) ----
// Charge (the last 1.5 s): a thin red aiming line that flickers and thickens, the drone's eye swells and glows,
// a rising whine. Shot: a white-hot core inside a wide red glow for 0.35 s, a burst of sparks where it hits,
// a red flash over the screen, a camera jolt, a short vibration and a crackling zap.
const LZ = {
  CHARGE: 1.5, // s of aiming before the shot
  SHOT: 0.35, // s the beam stays
  CORE: 0.16, // core radius at the start of the shot (m)
  GLOW: 0.75, // glow radius at the start of the shot (m)
  AIM: 0.035, // aiming line radius (m), up to 2x just before the shot
  geo: null,
  L: new Map(), // per drone mesh: { aim, core, glow, k (shot time left), eye0 }
  flash: null,
};
function lzGeo() {
  if (!LZ.geo) {
    LZ.geo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
    LZ.geo.rotateX(Math.PI / 2); // along z, so lookAt points it
  }
  return LZ.geo;
}
function lzMat(c, o) {
  return new THREE.MeshBasicMaterial({
    color: c,
    transparent: true,
    opacity: o,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
}
function lzRec(m) {
  let r = LZ.L.get(m);
  if (!r) {
    const mk = (c, o) => {
      const b = new THREE.Mesh(lzGeo(), lzMat(c, o));
      b.visible = false;
      b.frustumCulled = false;
      scene.add(b);
      return b;
    };
    r = { aim: mk(0xff2030, 0.8), core: mk(0xffffff, 1), glow: mk(0xff2a3a, 0.55), k: 0, eye0: null };
    const e = m.userData && m.userData.eye;
    if (e) r.eye0 = e.scale.x;
    LZ.L.set(m, r);
  }
  return r;
}
const _lzA = new THREE.Vector3(),
  _lzB = new THREE.Vector3();
// stretches beam mesh b from the drone's eye to the hero's chest, radius rad
function lzPut(b, m, rad) {
  const e = m.userData && m.userData.eye;
  if (e) e.getWorldPosition(_lzA);
  else _lzA.copy(m.position);
  _lzB.set(pl.position.x, pl.position.y + 1.25, pl.position.z);
  const d = _lzA.distanceTo(_lzB);
  b.scale.set(rad, rad, d);
  b.position.copy(_lzA).add(_lzB).multiplyScalar(0.5);
  b.lookAt(_lzB);
  b.visible = true;
}
// a = 0..1 through the charge (1 = about to fire)
function lzAim(m, a) {
  const r = lzRec(m);
  if (r.k > 0) return;
  const fl = 0.55 + 0.45 * Math.sin(T * (30 + a * 50)); // flicker, faster near the end
  lzPut(r.aim, m, LZ.AIM * (1 + a));
  r.aim.material.opacity = (0.35 + 0.55 * a) * fl;
  const e = m.userData && m.userData.eye;
  if (e && r.eye0 != null) e.scale.setScalar(r.eye0 * (1 + 1.6 * a + 0.25 * Math.sin(T * 40)));
  if (!r.ch) {
    r.ch = 1;
    sfx("lzcharge");
  }
}
// the shot itself (damage is dealt by the caller); hit: the hero was hit (no shield)
function lzFire(m, hit) {
  const r = lzRec(m);
  r.aim.visible = false;
  r.ch = 0;
  r.k = LZ.SHOT;
  lzPut(r.core, m, LZ.CORE);
  lzPut(r.glow, m, LZ.GLOW);
  const e = m.userData && m.userData.eye;
  if (e && r.eye0 != null) e.scale.setScalar(r.eye0 * 3);
  sfx("laser");
  sparks(pl.position.x, pl.position.y + 1, pl.position.z, 0xffffff, 14);
  sparks(pl.position.x, pl.position.y + 1, pl.position.z, 0xff3030, 12);
  if (hit) {
    lzFlash();
    SHK = Math.max(SHK, 0.09);
    vib(120);
  }
}
// clears the aiming line (charge interrupted, e.g. the hero hid)
function lzOff(m) {
  const r = LZ.L.get(m);
  if (!r) return;
  r.aim.visible = false;
  r.ch = 0;
  const e = m.userData && m.userData.eye;
  if (e && r.eye0 != null && r.k <= 0) e.scale.setScalar(r.eye0);
}
// once a frame: the shot fades and thins out; beams of drones that are gone are removed
function lzUpd(dt) {
  for (const [m, r] of LZ.L) {
    if (!m.parent) {
      for (const b of [r.aim, r.core, r.glow]) {
        scene.remove(b);
        b.material.dispose();
      }
      LZ.L.delete(m);
      continue;
    }
    if (r.k > 0) {
      r.k -= dt;
      const f = Math.max(0, r.k / LZ.SHOT);
      if (f <= 0) {
        r.core.visible = r.glow.visible = false;
        const e = m.userData && m.userData.eye;
        if (e && r.eye0 != null) e.scale.setScalar(r.eye0);
      } else {
        // follows the drone and the hero while it lasts, thinning out
        lzPut(r.core, m, LZ.CORE * (0.3 + 0.7 * f));
        lzPut(r.glow, m, LZ.GLOW * (0.2 + 0.8 * f) * (1 + 0.15 * Math.sin(T * 90)));
        r.core.material.opacity = f;
        r.glow.material.opacity = 0.55 * f;
      }
    }
  }
}
// red flash over the screen
function lzFlash() {
  if (!LZ.flash) {
    const e = document.createElement("div");
    e.style.cssText =
      "position:fixed;inset:0;z-index:6;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(255,255,255,.55) 0%,rgba(255,40,40,.55) 45%,rgba(160,0,0,.7) 100%);will-change:opacity;transform:translateZ(0)";
    document.body.appendChild(e);
    LZ.flash = e;
  }
  const e = LZ.flash;
  e.style.transition = "none";
  e.style.opacity = "1";
  void e.offsetWidth;
  e.style.transition = "opacity .45s ease-out";
  e.style.opacity = "0";
}

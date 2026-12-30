// ---- hit feedback: damage over enemies, camera shake and phone vibration ----
const JUICE = {
  POP_MAX: 16, // damage words on screen at once
  POP_LIFE: 0.8, // s
  SHAKE_HURT: 0.035, // camera shake when you take damage (+0.008 per point, up to 0.07)
  SHAKE_KILL: 0.018, // a short kick when an enemy dies
  VIB_HURT: 35, // ms
  VIB_KILL: 15, // ms
};
// the damage flies out of the enemy to the sides and up as a word of random alien letters (ALPH, 25a0): damage 1 = one letter, 3 = three
// letters, at most 10 (the user, 19.12.2026). Drawn in WebGL with the stick (25q): as elements of the page every hit changed the page
// under the finger (jerks). All the letters are in one picture made once (white with a dark rim, coloured by the material); a word is
// one mesh, a hit only moves its corners
const POPS = [],
  POPG = { MAX: 10, GAP: 3, W: 420, K: 0.62, CW: 96, CH: 64, N: 10, tx: null }; // letters, px between them, the widest word, size, a cell of the picture, cells in a row
let POPA = 0;
const _pv = new THREE.Vector3();
function popTex() {
  if (POPG.tx) return POPG.tx;
  const c = document.createElement("canvas"),
    x = c.getContext("2d");
  c.width = 1024;
  c.height = 256;
  x.lineJoin = "round";
  ALPH.forEach(([w, d], i) => {
    const p = new Path2D(d),
      k = POPG.K;
    x.setTransform(k, 0, 0, k, (i % POPG.N) * POPG.CW + (POPG.CW - w * k) / 2, Math.floor(i / POPG.N) * POPG.CH + POPG.CH / 2);
    x.lineWidth = 7 / k;
    x.strokeStyle = "#000";
    x.stroke(p);
    x.lineWidth = 1.5 / k; // (the thin lines of the letters a little bolder)
    x.strokeStyle = x.fillStyle = "#fff";
    x.stroke(p);
    x.fill(p);
  });
  const tx = new THREE.CanvasTexture(c);
  tx.minFilter = THREE.LinearMipmapLinearFilter; // the letters are drawn 2-4 times smaller than in the picture
  return (POPG.tx = tx);
}
function popMesh() {
  const g = new THREE.BufferGeometry(),
    n = POPG.MAX,
    ix = [];
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 12), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 8), 2));
  for (let i = 0; i < n; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: popTex(), transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  m.renderOrder = 3;
  m.frustumCulled = false;
  return m;
}
// the letters l (their numbers in ALPH) side by side, the middle of the word at 0, 0 (y goes down on this screen)
function popWord(m, l) {
  const G = POPG,
    P = m.geometry.attributes.position,
    U = m.geometry.attributes.uv;
  let W = -G.GAP;
  for (let i = 0; i < l.length; i++) W += ALPH[l[i]][0] * G.K + G.GAP;
  const s = Math.min(1, G.W / W); // a long word is smaller
  let x = (-W / 2) * s;
  l.forEach((c, i) => {
    const w = ALPH[c][0] * G.K,
      mx = x + (w / 2) * s,
      u = ((c % G.N) * G.CW) / 1024,
      v = 1 - (Math.floor(c / G.N) * G.CH) / 256;
    for (let q = 0; q < 4; q++) {
      const r = q & 1,
        b = q >> 1;
      P.setXYZ(i * 4 + q, mx + (r - 0.5) * G.CW * s, (b - 0.5) * G.CH * s, 0);
      U.setXY(i * 4 + q, u + (r * G.CW) / 1024, v - (b * G.CH) / 256);
    }
    x += (w + G.GAP) * s;
  });
  P.needsUpdate = U.needsUpdate = true;
  m.geometry.setDrawRange(0, l.length * 6);
}
// one word for each alien (the user, 25.12.2026; before, every hit made a word of its own, and in a crowd they lay one over another):
// a hit while its word is still there makes the word longer and keeps it; it flies out once, waits beside
// the alien while the fire goes on and fades 0.36 s before its end
function dmgPop(f, d, kill) {
  if (!(d > 0) || !f || !f.m || !STKG.s) return;
  const k = f.m.scale.y || 1,
    p = f.m.position;
  let e = POPS.find((q) => q.t > 0 && q.f === f);
  if (!e) {
    _pv.set(p.x, p.y + 1.1 * k, p.z).project(cam);
    if (_pv.z > 1 || Math.abs(_pv.x) > 1.1 || Math.abs(_pv.y) > 1.1) return;
    e = POPS.find((q) => q.t <= 0);
    if (!e) {
      if (POPS.length < JUICE.POP_MAX) {
        e = { m: popMesh(), w: { x: 0, y: 0, z: 0 } };
        STKG.s.add(e.m);
        POPS.push(e);
      } else e = POPS.reduce((a, b) => (a.t < b.t ? a : b)); // the oldest one
    }
    e.f = f;
    e.n = 0;
    e.l = []; // its letters
    e.p = 0; // the way out, 0..1
    // to the sides and up, from 10 degrees over the horizon
    POPA = (POPA + 0.618) % 1;
    e.a = Math.PI * (1.055 + 0.89 * POPA); // (y goes down on this screen)
  }
  e.t = JUICE.POP_LIFE;
  e.b = 0; // the short pop in size starts anew
  e.w.x = p.x;
  e.w.y = p.y + 1.1 * k;
  e.w.z = p.z;
  // out of the body: its half width on the screen and 110 px more
  const pd = Math.max(1, Math.hypot(p.x - cam.position.x, p.z - cam.position.z));
  e.r = Math.min(innerHeight * 0.32, (1.1 * k * innerHeight) / (2 * pd * Math.tan((cam.fov * Math.PI) / 360))) + 110;
  e.n += d;
  e.kill = kill;
  e.m.material.color.set(kill ? 0xff5a4a : 0xffe066);
  // a letter for each point, at most MAX; a full word: two of its letters change with each hit
  const rl = () => (Math.random() * ALPH.length) | 0,
    n = Math.max(1, Math.min(POPG.MAX, Math.round(e.n)));
  if (e.l.length >= n) for (let i = 0; i < 2; i++) e.l[(Math.random() * n) | 0] = rl();
  while (e.l.length < n) e.l.push(rl());
  popWord(e.m, e.l);
}
// once a frame from stickDraw()
function popsUpd() {
  const n = performance.now(),
    dt = Math.min(0.05, (n - (POPS.n || n)) / 1000),
    L = JUICE.POP_LIFE;
  POPS.n = n;
  for (const e of POPS) {
    if (e.t > 0) {
      e.t -= dt;
      e.p = Math.min(1, e.p + dt / L);
      e.b += dt / L;
    }
    _pv.set(e.w.x, e.w.y, e.w.z).project(cam); // (stays with the place of the hit when the view turns)
    e.m.visible = e.t > 0 && _pv.z < 1;
    if (!e.m.visible) continue;
    const u = e.p,
      o = 1 - Math.pow(1 - u, 1.3), // nearly even
      s = ((DBIG ? 19.5 : 15) / 46) * (e.kill ? 1.35 : 1) * (e.b < 0.12 ? 1.6 - e.b * 5 : 1);
    e.m.position.set((_pv.x * 0.5 + 0.5) * innerWidth + Math.cos(e.a) * e.r * o, (0.5 - _pv.y * 0.5) * innerHeight + Math.sin(e.a) * e.r * o + 8 * u * u, 0);
    e.m.scale.set(s, s, 1);
    e.m.material.opacity = Math.min(1, e.t / (0.45 * L));
  }
}
// called from hitFx(): the damage is the drop in the enemy's health since the last hit
function juiceHit(f, kill) {
  let h0 = f._lh;
  if (h0 === undefined || f.hp > h0) h0 = f.maxhp || Math.max(f.hp, 0) + 1;
  const d = h0 - Math.max(f.hp, 0);
  f._lh = f.hp;
  dmgPop(f, d, kill);
  if (kill) {
    sfx("kill");
    deathFx(f);
    SHK = Math.max(SHK, JUICE.SHAKE_KILL);
    vib(JUICE.VIB_KILL);
    if (f.type == "brute" || f.boss) {
      // a big one: the world stops for a moment and the view shakes harder (the user, 23.12.2026)
      HSTOP.t = f.boss ? HSTOP.BOSS : HSTOP.BIG;
      SHK = Math.max(SHK, f.boss ? 0.09 : 0.06);
      vib(60);
    }
    f._lh = undefined;
  }
}
// ---- the kick of a shot: the view jumps up a little and comes back (the user, 23.12.2026); the aim itself (pitch) stays ----
const KICK = { p: 0, BACK: 14, pistol: 0.022, shotgun: 0.06, rifle: 0.011, MAX: 0.08 };
function kickShot(t) {
  KICK.p = Math.min(KICK.MAX, KICK.p + (KICK[t] || 0.02));
  heldKick(t); // the gun itself: the muzzle up and back (25za)
  // (no light on the world: a shot made the sky light 40 % stronger for 0.07 s, the whole real world to 120 m went 24 %
  // brighter and the pictures and the sky did not; with the rifle the view flickered 9 times a second. The user,
  // 24.12.2026: "when you shoot the picture changes". The flash at the barrel stays, muzzleFlash in 09)
}
// ---- running: thin white streaks fly past at the sides, as in the plane (the user, 26.12.2026: the view must not widen); walking: the camera goes up and down with the steps (the user, 24.12.2026) ----
const RUNV = { fov: 70, BOB: 1.5, w: 0, p: [] };
function runView(dt, running) {
  if (cam.fov != RUNV.fov) {
    cam.fov = RUNV.fov;
    cam.updateProjectionMatrix();
  }
  runWind(dt, running && !INSIDE);
}
// the streaks: the plane's line object (FWS, 20), 46 lines of 1.6 m, 5 to 20 m ahead, only in the outer third of the picture
function runWind(dt, on) {
  RUNV.w += ((on ? 1 : 0) - RUNV.w) * Math.min(1, dt * 5);
  if (!FWS || FXON) return;
  const vis = RUNV.w > 0.03;
  if (FWS.visible !== vis) FWS.visible = vis;
  if (!vis) return;
  const G = FWS.geometry.attributes.position,
    A = G.array,
    P = RUNV.p,
    c = cam.position,
    fx = -Math.sin(yaw),
    fz = -Math.cos(yaw),
    th = Math.tan((cam.fov * Math.PI) / 360);
  for (let i = 0; i < A.length / 6; i++) {
    const q = P[i] || (P[i] = [0, 0, 0]);
    q[0] -= 26 * dt; // (the hero runs at 18 m/s)
    if (q[0] < 2.2) {
      const d = (q[0] = 5 + Math.random() * 15);
      q[1] = (Math.random() < 0.5 ? -1 : 1) * (0.66 + Math.random() * 0.4) * d * th * cam.aspect;
      q[2] = Math.max(0.15 - 1.7, (Math.random() - 0.4) * 1.3 * d * th);
    }
    // (side: right of the way he looks)
    const x = c.x + fx * q[0] - fz * q[1],
      z = c.z + fz * q[0] + fx * q[1],
      y = c.y + q[2];
    A.set([x, y, z, x + fx * 1.6, y, z + fz * 1.6], i * 6);
  }
  G.needsUpdate = true;
  FWS.material.opacity = 0.42 * RUNV.w;
}
const stepBob = () => -Math.abs(Math.cos(BOB.p)) * BOB.a * RUNV.BOB;
// ---- hit stop: for HSTOP.t seconds the world runs at HSTOP.K of its speed (the shake goes on) ----
const HSTOP = { t: 0, BIG: 0.07, BOSS: 0.12, K: 0.05 };
function hitStop(dtRaw) {
  if (HSTOP.t <= 0) return 1;
  HSTOP.t -= Math.min(dtRaw, 0.1);
  return HSTOP.K;
}
// ---- a killed alien does not vanish at once: for DZ.T s it squashes flat and wide and sinks a little, then it is
// hidden (the user, 24.12.2026). Seen from the change dead/alive, so every way of killing gets it; not the bosses (their own
// clip). Runs right before the picture is drawn, after everything that hides the dead ----
// a killed alien plays the model's own "die" clip (falls on its back) in FALL seconds, lies LIE seconds, then goes slowly
// down into the ground in SINK seconds (the user, 24.12.2026: first it squashed flat, then it only sank); as deep as
// it is tall (measured once at the kill). Without a clip it tips over backwards by itself
const DZ = { FALL: 0.55, LIE: 0.35, SINK: 1.6, D: 0.7 };
DZ.T = DZ.FALL + DZ.LIE + DZ.SINK;
const DZB = new THREE.Box3();
function dzUpd(dt) {
  for (const f of foes) {
    const dead = f.dead > 0;
    // (only the really killed ones: those taken away from a cleared place have health left, they used to drop dead before the
    // hero by themselves; so did a burster that had blown itself up. The user, 25.12.2026)
    if (dead && !f._wd && f._wv && !f.boss && f.sk && !FLYING && f.hp <= 0) {
      f.dz = DZ.T;
      f._dzy = f.m.position.y;
      f.m.updateMatrixWorld(true);
      DZB.setFromObject(f.m);
      f._dzh = Math.max(1, DZB.max.y - f._dzy) + 0.2;
      f._dzx = f.m.position.x;
      f._dzz = f.m.position.z;
      f._dzr = f.m.rotation.x;
      const ac = f.mx && bossClip(f, "die");
      f._dzc = ac ? bossPlay(f, "die", 1, ac.getClip().duration / DZ.FALL) > 0 : false;
    }
    f._wd = dead;
    if (f.dz > 0) {
      f.dz -= dt;
      if (f.dz <= 0 || !dead) {
        f.dz = 0;
        // (no scale or place put back: alive again, it may have come back as another kind somewhere else, 06 retype;
        // a brute got a crawler's width back that way and stood tall and thin, 24.12.2026)
        if (dead) f.m.position.y = f._dzy;
        f.m.rotation.x = f._dzr;
        if (f._dzc && f._bcur) f._bcur.stop(), (f._bcur = null); // (alive again: foeAnim starts its walk anew)
        if (dead) f.m.visible = false;
      } else {
        const t = DZ.T - f.dz, // seconds since the kill
          k = Math.max(0, (t - DZ.FALL - DZ.LIE) / DZ.SINK); // 0..1 of the sinking
        f.m.visible = true;
        f.sk.visible = true;
        if (!f._dzc) f.m.rotation.x = f._dzr - (Math.PI / 2) * Math.min(1, t / DZ.FALL) ** 2; // (no clip: tips over)
        f.m.position.set(f._dzx, f._dzy - f._dzh * DZ.D * k * k, f._dzz);
      }
    }
    f._wv = f.m.visible && !dead;
  }
}
function juiceHurt(n) {
  sfx("hurt");
  SHK = Math.max(SHK, Math.min(0.07, JUICE.SHAKE_HURT + 0.008 * (n || 1)));
  vib(JUICE.VIB_HURT);
}
function vib(ms) {
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch (e) {}
}
// ---- held item sway: a small figure-eight while walking (faster and wider when running), slow breathing when still ----
const BOB = { p: 0, a: 0, t: 0, WALK: 0.022, RUN: 0.034, BREATH: 0.006 };
function bobApply(dt, moving, run) {
  const want = moving ? (run ? BOB.RUN : BOB.WALK) : 0;
  BOB.a += (want - BOB.a) * Math.min(1, dt * 8); // eases in and out instead of snapping
  const c0 = Math.cos(BOB.p);
  BOB.p += dt * (run ? 13 : 10.5) * (moving ? 1 : 0.6);
  if (moving && Math.sign(Math.cos(BOB.p)) != Math.sign(c0)) sfx("step"); // a footstep at each low point of the sway
  BOB.t += dt;
  const br = Math.sin(BOB.t * 1.6) * BOB.BREATH;
  tool.position.x += Math.sin(BOB.p) * BOB.a;
  tool.position.y += -Math.abs(Math.cos(BOB.p)) * BOB.a * 0.9 + br;
}
// ---- short fade from black whenever the view jumps: into/out of a building, teleports, into/out of a car or plane ----
const FADE = { e: null, x: null, z: 0, d: false, f: false, i: false, JUMP: 25, TIME: 0.35 };
function fadeFlash() {
  WS.fades = (WS.fades || 0) + 1; // counted for the Debug dump (black-flash hunt)
  if (!FADE.e) {
    const e = document.createElement("div");
    e.style.cssText =
      "position:fixed;inset:0;z-index:6;background:#000;pointer-events:none;opacity:0;will-change:opacity;transform:translateZ(0)";
    document.body.appendChild(e);
    FADE.e = e;
  }
  const e = FADE.e;
  e.style.transition = "none";
  e.style.opacity = "1";
  void e.offsetWidth;
  e.style.transition = "opacity " + FADE.TIME + "s ease-out";
  e.style.opacity = "0";
}
function fadeWatch() {
  const x = pl.position.x,
    z = pl.position.z,
    jump = FADE.x !== null && !FLYING && !DRIVE && (x - FADE.x) * (x - FADE.x) + (z - FADE.z) * (z - FADE.z) > FADE.JUMP * FADE.JUMP;
  if (FADE.x !== null && (jump || DRIVE != FADE.d || FLYING != FADE.f || INSIDE != FADE.i)) fadeFlash();
  FADE.x = x;
  FADE.z = z;
  FADE.d = DRIVE;
  FADE.f = FLYING;
  FADE.i = INSIDE;
}
// ---- obstacles near the hero (150 m), gathered once a frame: the hero and every enemy only test these, instead of
// each of them walking the whole world's list every frame ----
const NEARO = [],
  NEAR_R = 150;
// NEARF: x, z, r of the obstacles in NEARO, side by side: read by the enemies' loops, without touching the objects
let NEARF = new Float64Array(6000);
function nearObs() {
  const px = pl.position.x,
    pz = pl.position.z;
  let n = 0; // (the list is written over, not emptied: its memory is used again)
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    if (o.r <= -0.5) continue; // switched off (the plane's while it is away, planeObs)
    const lim = NEAR_R + (o.r || 0);
    if (o.x - px < lim && px - o.x < lim && o.z - pz < lim && pz - o.z < lim) {
      if (n * 3 + 3 > NEARF.length) {
        const q = new Float64Array(NEARF.length * 2);
        q.set(NEARF);
        NEARF = q;
      }
      NEARF[n * 3] = o.x;
      NEARF[n * 3 + 1] = o.z;
      NEARF[n * 3 + 2] = o.r || 0;
      NEARO[n++] = o;
    }
  }
  NEARO.length = n;
}
// ---- "+2 Wood" over the crosshair whenever a resource is gained, from any source (axe, saw, harvester, collector,
// drops, crates): the inventory is compared each frame, gains inside 0.25 s are added up into one label ----
const RES = { keys: ["wood", "stone", "crystal", "sample", "gland", "spore"], last: null, pend: {}, pt: 0, wall: 0 };
const RESN = { wood: "Wood", stone: "Stone", crystal: "Crystal", sample: "Sample", gland: "Gland", spore: "Spore" },
  RESC = { wood: "#c9f59a", stone: "#d9dde6", crystal: "#8fd8ff", sample: "#ffb8f0", gland: "#ffcf7a", spore: "#b8ffb0" };
(function () {
  const st = document.createElement("style");
  st.textContent =
    ".rpop{position:fixed;left:50%;top:58%;z-index:4;pointer-events:none;font:800 var(--th)/1 system-ui,sans-serif;" +
    "text-shadow:-2px 0 #1a1030,2px 0 #1a1030,0 -2px #1a1030,0 2px #1a1030,-1px -1px #1a1030,1px 1px #1a1030,-1px 1px #1a1030,1px -1px #1a1030,0 3px 6px #000;" + // a dark rim: readable on a bright sky too (the user, 24.12.2026)
    "white-space:nowrap;transform:translateX(-50%);animation:rpop 1.1s ease-out forwards}" +
    "@keyframes rpop{0%{opacity:0;translate:0 10px;scale:.8}15%{opacity:1;translate:0 0;scale:1.1}30%{scale:1}100%{opacity:0;translate:0 -38px}}";
  document.head.appendChild(st);
})();
function resWatch() {
  const now = performance.now(),
    gap = now - RES.wall > 400; // just back from a menu or a load: take the counts as they are, no labels
  RES.wall = now;
  if (!RES.last || gap) {
    RES.last = {};
    for (const k of RES.keys) RES.last[k] = inv[k] || 0;
    RES.pend = {};
    return;
  }
  for (const k of RES.keys) {
    const v = inv[k] || 0,
      d = v - RES.last[k];
    if (d > 0 && d < 100) {
      RES.pend[k] = (RES.pend[k] || 0) + d;
      if (!RES.pt) RES.pt = now;
    }
    RES.last[k] = v;
  }
  if (RES.pt && now - RES.pt > 250) {
    let i = 0;
    for (const k in RES.pend) {
      const e = document.createElement("div");
      e.className = "rpop";
      e.style.color = RESC[k];
      e.style.marginTop = i++ * 30 + "px";
      e.textContent = "+" + RES.pend[k] + " " + RESN[k];
      document.body.appendChild(e);
      setTimeout(() => e.remove(), 1150);
    }
    RES.pend = {};
    RES.pt = 0;
  }
}
// ---- an enemy's death: a flash puff and a ring rolling out over the ground in its colour (pooled, 0.5 s) ----
const DFX = { pool: [], N: 6, LIFE: 0.5 };
function deathFx(f) {
  if (!f || !f.m) return;
  if (!DFX.pool.length) {
    const rg = new THREE.RingGeometry(0.7, 1, 28);
    rg.rotateX(-Math.PI / 2);
    const sg = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < DFX.N; i++) {
      const mk = (g) =>
        new THREE.Mesh(
          g,
          new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
        );
      const r = mk(rg),
        s = mk(sg);
      r.visible = s.visible = false;
      scene.add(r);
      scene.add(s);
      DFX.pool.push({ r, s, t: 0, k: 1 });
    }
  }
  const e = DFX.pool.reduce((a, b) => (a.t <= b.t ? a : b)), // the free one, or the oldest
    k = Math.max(1, f.m.scale.x || 1),
    p = f.m.position,
    c = typeof EBC != "undefined" && EBC[f.type] ? EBC[f.type] : 0xffa040;
  e.t = DFX.LIFE;
  e.k = k;
  e.r.position.set(p.x, p.y + 0.08, p.z);
  e.s.position.set(p.x, p.y + 1.1 * k, p.z);
  e.r.material.color.setHex(c);
  e.s.material.color.setHex(c).lerp(new THREE.Color(0xffffff), 0.35);
  e.r.visible = e.s.visible = true;
}
function deathFxUpd(dt) {
  for (const e of DFX.pool) {
    if (e.t <= 0) continue;
    e.t -= dt;
    const a = Math.max(0, e.t / DFX.LIFE),
      u = 1 - a;
    e.r.scale.setScalar(e.k * (0.6 + u * 4.2));
    e.r.material.opacity = a * 0.9;
    e.s.scale.setScalar(e.k * (0.25 + u * 0.8)); // (half of what it was: it hid the enemies next to it)
    e.s.material.opacity = a * a * 0.8;
    if (e.t <= 0) e.r.visible = e.s.visible = false;
  }
}
// ---- "TASK COMPLETE" banner when the story moves on: slides in at the top centre with the next task, 5 s or until it is touched ----
const STG = { s: null, wall: 0, e: null, fr: 0 };
(function () {
  const st = document.createElement("style");
  st.textContent =
    "#tcb{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 74px);z-index:7;pointer-events:auto;touch-action:none;transform:translateX(-50%);" +
    "padding:10px 22px 12px;border-radius:16px;background:rgba(20,16,40,.82);border:2px solid #ffcf5a;text-align:center;" +
    "font-family:system-ui,sans-serif;color:#fff;box-shadow:0 6px 18px rgba(0,0,0,.35);display:none;box-sizing:border-box;width:max-content;max-width:min(760px,86vw)}" +
    "#tcb b{display:block;font-weight:900;font-size:var(--th);line-height:1.2;letter-spacing:2px;color:#ffcf5a}" +
    "#tcb i{display:block;font-style:normal;font-weight:600;font-size:calc(var(--tb) + 2px);line-height:1.3;margin-top:4px;text-wrap:balance}" +
    "#tcb.on{display:block;animation:tcb 5s ease-out forwards}" +
    "@keyframes tcb{0%{opacity:0;translate:0 -24px;scale:.9}5%{opacity:1;translate:0 0;scale:1.05}8%{scale:1}92%{opacity:1}100%{opacity:0;translate:0 -10px}}";
  document.head.appendChild(st);
})();
function stageWatch() {
  // just loaded or back from a menu (frames went by without this check, or a long pause): no banner for a stage that
  // was already reached. One slow frame is no gap: the end of the spraying lets out 1000 aliens and took the banner away
  const now = performance.now(),
    gap = FRN - STG.fr > 2 || now - STG.wall > 3000;
  STG.wall = now;
  STG.fr = FRN;
  if (STG.s === null || gap || !(Q.s > STG.s)) {
    STG.s = Q.s;
    return;
  }
  STG.s = Q.s;
  let next = "";
  try {
    const o = obj0();
    if (o && o[0]) next = o[0];
  } catch (e) {}
  tcbShow("TASK COMPLETE", next ? "Next: " + next : "");
}
// the banner at the top: a title and the next task under it (a stage done, a place sprayed...)
function tcbShow(title, line) {
  if (!STG.e) {
    STG.e = document.createElement("div");
    STG.e.id = "tcb";
    // gone from the page as soon as it is over or touched: an unseen one would catch the finger
    const off = (e) => {
      if (e.type == "pointerdown") e.preventDefault();
      STG.e.classList.remove("on");
    };
    STG.e.addEventListener("pointerdown", off);
    STG.e.addEventListener("animationend", off);
    document.body.appendChild(STG.e);
  }
  STG.e.innerHTML = "<b>" + title + "</b>" + (line ? "<i>" + line.replace(/</g, "&lt;") + "</i>" : "");
  STG.e.classList.remove("on");
  void STG.e.offsetWidth;
  STG.e.classList.add("on");
  sfx("done");
}
// ---- a tree / rock / crystal hit with the axe: a short wobble along the blow, chips in its colour; a tree leans over a little
// more with each blow, a rock or a crystal loses two pieces (25zc) ----
const WOB = [],
  CHIPC = { wood: 0x8a5a2b, stone: 0xa3a3ae, crystal: 0x7fd0ff };
function nodeHitFx(n) {
  AXE.stuck = true;
  if (!n || !n.m) return;
  sparks(n.x, 1.0 * (n.bs || 1), n.z, CHIPC[n.type] || 0xaaaaaa, 9);
  if (n.type != "wood") stoneBits(n, 2, 2.6);
  if (n.hp <= 0) return; // (the last blow: it falls or breaks, meleeDmg)
  if (!WOB.includes(n)) WOB.push(n);
  n.wob = 0.3;
  if (!n.q0) n.q0 = n.m.quaternion.clone(); // how it stands
  if (!n.wax) n.wax = new THREE.Vector3();
  fellAxis(n.wax, n.x - pl.position.x, n.z - pl.position.z);
  if (n.type == "wood") n.ln = FELL.LEAN * (n.max - n.hp);
}
function nodeWobUpd(dt) {
  for (let i = WOB.length - 1; i >= 0; i--) {
    const n = WOB[i];
    n.wob -= dt;
    const on = n.wob > 0 && !!n.m;
    if (n.m && !(n.t > 0)) n.m.quaternion.copy(FELL.q.setFromAxisAngle(n.wax, (n.ln || 0) + (on ? Math.sin(n.wob * 55) * 0.05 * (n.wob / 0.3) : 0))).multiply(n.q0); // dies away in 0.3 s
    if (!on || n.t > 0) WOB.splice(i, 1);
  }
}
// ---- spores in the air: a few dozen faint glowing motes drifting around the hero (one draw call) ----
const SPO = { m: null, N: 25, R: 14, v: null }; // N: spores around the hero (was 60)
function sporeUpd(dt) {
  if (!SPO.m) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 32;
    const c = cv.getContext("2d"),
      g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 32, 32);
    const geo = new THREE.BufferGeometry(),
      p = new Float32Array(SPO.N * 3);
    SPO.v = new Float32Array(SPO.N * 3);
    for (let i = 0; i < SPO.N; i++) {
      p[i * 3] = pl.position.x + (Math.random() * 2 - 1) * SPO.R;
      p[i * 3 + 1] = pl.position.y + 0.4 + Math.random() * 5;
      p[i * 3 + 2] = pl.position.z + (Math.random() * 2 - 1) * SPO.R;
      SPO.v[i * 3] = (Math.random() - 0.5) * 0.5;
      SPO.v[i * 3 + 1] = 0.05 + Math.random() * 0.2;
      SPO.v[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
    SPO.m = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.16,
        map: new THREE.CanvasTexture(cv),
        color: 0xc8ffd8,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    SPO.m.frustumCulled = false;
    scene.add(SPO.m);
  }
  SPO.m.visible = !FLYING && !DRIVE && !INSIDE && !(typeof pIn == "function" && pIn(pl.position.x, pl.position.z));
  if (!SPO.m.visible) return;
  const a = SPO.m.geometry.attributes.position,
    p = a.array,
    px = pl.position.x,
    py = pl.position.y,
    pz = pl.position.z,
    R = SPO.R,
    w = T * 0.6;
  for (let i = 0; i < SPO.N; i++) {
    const j = i * 3;
    p[j] += (SPO.v[j] + Math.sin(w + i) * 0.15) * dt;
    p[j + 1] += SPO.v[j + 1] * dt;
    p[j + 2] += (SPO.v[j + 2] + Math.cos(w * 0.8 + i) * 0.15) * dt;
    // after a teleport: scatter again round the hero
    if (Math.abs(p[j] - px) > 3 * R || Math.abs(p[j + 2] - pz) > 3 * R) {
      p[j] = px + (Math.random() * 2 - 1) * R;
      p[j + 2] = pz + (Math.random() * 2 - 1) * R;
      p[j + 1] = py + 0.4 + Math.random() * 5;
    }
    // wrap round the hero so the cloud always surrounds him
    if (p[j] - px > R) p[j] -= 2 * R;
    else if (px - p[j] > R) p[j] += 2 * R;
    if (p[j + 2] - pz > R) p[j + 2] -= 2 * R;
    else if (pz - p[j + 2] > R) p[j + 2] += 2 * R;
    if (p[j + 1] > py + 5.5 || p[j + 1] < py - 1) p[j + 1] = py + 0.4;
  }
  a.needsUpdate = true;
}
// ---- the moment of death: in the 0.9 s before YOU DIED the camera drops towards the ground and tips over,
// and the picture fades to grey ----
const DTH = { t0: -1, on: false };
function deathStart() {
  DTH.t0 = T;
  DTH.on = true;
  const c = ren.domElement;
  c.style.transition = "filter .9s ease-out";
  c.style.filter = "grayscale(1) brightness(.75)";
}
function deathK() {
  return DYING && DTH.on ? Math.min(1, (T - DTH.t0) / 0.9) : 0;
}
function deathSink() {
  const k = deathK();
  return k * k * 1.3;
}
function deathRoll() {
  const k = deathK();
  return k * k * 0.5;
}
// called every frame: after a revive or a new game the colour comes back
function deathFxReset() {
  if (DTH.on && !DYING) {
    DTH.on = false;
    const c = ren.domElement;
    c.style.transition = "none";
    c.style.filter = "";
  }
}
// ---- a yellow "!" over the person the active task leads to (seen from afar, bobbing) ----
const QMK = { s: null };
function questMarkUpd() {
  if (!QMK.s) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 64;
    const c = cv.getContext("2d");
    c.fillStyle = "#ffcf5a";
    c.strokeStyle = "#2a1b45";
    c.lineWidth = 5;
    c.beginPath();
    c.arc(32, 32, 26, 0, 6.2832);
    c.fill();
    c.stroke();
    c.fillStyle = "#2a1b45";
    c.font = "900 40px system-ui,sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("!", 32, 34);
    QMK.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), fog: false, depthTest: true }));
    QMK.s.scale.set(0.9, 0.9, 1);
    scene.add(QMK.s);
  }
  let who = null;
  try {
    const t = activeTarget();
    if (t && t.x != null)
      for (const n of NPCS)
        if (n.m && n.m.visible && Math.hypot(n.x - t.x, n.z - t.z) < 30) {
          who = n;
          break;
        }
  } catch (e) {}
  QMK.s.visible = !!who && !FLYING;
  if (who) QMK.s.position.set(who.x, who.m.position.y + 3.2 + Math.sin(T * 3) * 0.12, who.z);
}

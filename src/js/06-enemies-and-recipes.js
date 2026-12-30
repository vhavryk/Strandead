// ---- enemy variants, drops, acid shots, weapon recipes (Aid) ----
const ET = {
  crawler: { hp: 6, spd: 4.6, sc: 0.8, dmg: 1, agro: 16 },
  phantom: { hp: 7, spd: 5, sc: 0.85, dmg: 1, agro: 18 },
  spitter: { hp: 9, spd: 2.6, sc: 1, dmg: 1, agro: 20, hold: 8 },
  // brutes and bursters keep 10-12 m from the hero (back off when nearer than 10 m): they hit from range anyway
  brute: { hp: 24, spd: 2.3, sc: 1.6, dmg: 2, agro: 14, reach: 2.3, hold: 11 },
  burster: { hp: 10, spd: 3.4, sc: 1.1, dmg: 1, agro: 20, hold: 11 },
};
const ORDER = [
    "crawler",
    "phantom",
    "brute",
    "spitter",
    "crawler",
    "burster",
    "crawler",
    "spitter",
    "brute",
    "crawler",
    "burster",
    "spitter",
    "crawler",
    "crawler",
    "brute",
    "spitter",
    "crawler",
    "burster",
    "crawler",
    "spitter",
    "brute",
    "crawler",
    "burster",
    "spitter",
  ],
  ETINT = { phantom: [0xbfd8ff, 1], burster: [0xff8a50, 1] };
function phA(f, a) {
  if (f.mt)
    for (const m of f.mt) {
      if (m.transparent !== a < 1) (m.transparent = a < 1), (m.needsUpdate = true);
      m.opacity = a;
    }
}
function assignType(f, i) {
  const t = ORDER[i % ORDER.length],
    d = ET[t];
  f.type = t;
  Object.assign(f, {
    hp: d.hp,
    maxhp: d.hp,
    spd: d.spd,
    dmg: d.dmg,
    agro: d.agro,
    hold: d.hold || 0,
    reach: (d.reach || 1.4) * 1.8, // (1.8, was 1.5: they bite from a little farther, so a face does not fill the screen; the user 24.12.2026)
  });
  f.bsc = d.sc * 1.5;
  f.m.scale.setScalar(f.bsc);
  const a = new THREE.Group();
  f.acc = a;
  f.m.add(a);
}
// a roaming alien that comes back takes a random kind: with only a few of them in the pool the first kinds of ORDER
// (crawler, phantom, brute) were the only ones ever seen, spitters and bursters never showed up outside
function retype(f) {
  if (f.boss || f.gn || f.ship) return;
  // random kind; phantoms come half as often as each of the others
  const W = [
      ["crawler", 2],
      ["phantom", 1],
      ["brute", 2],
      ["spitter", 2],
      ["burster", 2],
    ],
    tot = 9;
  let r = Math.random() * tot,
    t = "crawler";
  for (const [k, w] of W) {
    if (r < w) {
      t = k;
      break;
    }
    r -= w;
  }
  const i = ORDER.indexOf(t);
  if (ORDER[i] === f.type) return;
  if (f.acc) f.m.remove(f.acc);
  assignType(f, i);
  try {
    if (typeof skinFoe == "function") skinFoe(f);
  } catch (e) {}
}
inv.gland = 0;
inv.spore = 0;
foes.forEach((f, i) => assignType(f, i < 5 ? [0, 1, 2, 3, 5][i] : i)); // crawler, phantom, brute, spitter, burster
const BOOMS = [];
var SHK = 0,
  BFL = null;
function boom(x, z, col, K) {
  K = K || 1;
  if (Math.hypot(x - pl.position.x, z - pl.position.z) < 120) sfx("boom");
  const mx = (h, t) => {
      const r = (h >> 16) & 255,
        g = (h >> 8) & 255,
        b = h & 255;
      return ((r + (255 - r) * t) << 16) | ((g + (255 - g) * t) << 8) | (b + (255 - b) * t) | 0;
    },
    dk = (h) => ((((h >> 16) & 255) * 0.6) << 16) | ((((h >> 8) & 255) * 0.6) << 8) | ((h & 255) * 0.6) | 0,
    C1 = col == null ? 0xffe27a : mx(col, 0.55),
    C2 = col == null ? 0xffc040 : mx(col, 0.3),
    C3 = col == null ? 0xffa21c : col,
    C4 = col == null ? 0xff8a00 : dk(col),
    C5 = col == null ? 0xff6a00 : dk(col),
    C6 = col == null ? 0xff5200 : dk(col),
    C7 = col == null ? 0xff9a1a : col,
    C8 = col == null ? 0xff7a00 : dk(col),
    C9 = col == null ? 0xffd23c : mx(col, 0.5);
  const y0 = inInt(x, z) ? UG : H(x, z),
    fm = (c, e, o) => {
      const m = M(c, e);
      m.transparent = true;
      m.opacity = o;
      m.depthWrite = false;
      return m;
    },
    sp = (geo, c, e, o, s0, s1, dur, yy, dy, flat) => {
      const m = new THREE.Mesh(geo, fm(c, e, o));
      if (flat) m.rotation.x = -Math.PI / 2;
      else m.rotation.set(R() * 6, R() * 6, R() * 6);
      m.position.set(x, y0 + yy, z);
      m.scale.setScalar(s0 * K);
      scene.add(m);
      s0 *= K;
      s1 *= K;
      const q = { m, t: 0, dur, s0, s1, o, y: y0 + yy, dy };
      BOOMS.push(q);
      return q;
    };
  const ico = new THREE.IcosahedronGeometry(1, 1),
    ico0 = new THREE.IcosahedronGeometry(1, 0),
    ring = new THREE.RingGeometry(0.8, 1, 10);
  sp(ico, C1, C2, 0.95, 0.5, 4, 0.35, 1.2, 0.4);
  sp(ico, C3, C4, 0.8, 1, 6.4, 0.6, 1.2, 0.9);
  sp(ico0, C5, C6, 0.6, 1.5, 8, 0.85, 1.2, 1.4);
  sp(ring, C7, C8, 0.85, 1, 9.5, 0.7, 0.15, 0, true);
  const sh = [new THREE.TetrahedronGeometry(1, 0), new THREE.OctahedronGeometry(1, 0)];
  for (let i = 0, NN = Math.round(Math.min(34 * K, 110)); i < NN; i++) {
    const a = R() * 6.283,
      b = Math.acos(2 * R() - 1),
      sp2 = (7 + R() * 9) * Math.sqrt(K),
      q = sp(sh[i % 2], i % 3 ? C3 : C9, i % 3 ? C5 : C2, 1, 0.28 + R() * 0.4, 0.05, 0.9 + R() * 0.5, 1.2, 0);
    q.vx = Math.sin(b) * Math.cos(a) * sp2;
    q.vy = Math.abs(Math.cos(b)) * sp2 * 0.9 + 2;
    q.vz = Math.sin(b) * Math.sin(a) * sp2;
    q.px = x;
    q.pz = z;
    q.py = y0 + 1.2;
    q.rs = (R() - 0.5) * 14;
  }
  for (let k = 0; k < 3; k++) {
    const yy = 0.4 + k * 1;
    for (let i = 0, N2 = Math.round(Math.min(10 * K, 40)); i < N2; i++) {
      const a = R() * 6.283,
        rr = (1 + R() * 5) * K;
      sparks(x + Math.cos(a) * rr, y0 + yy + R() * 1.5, z + Math.sin(a) * rr, i % 2 ? C9 : C3, 2);
    }
  }
  const d = Math.hypot(pl.position.x - x, pl.position.z - z);
  if (K >= 2.5) farFlash(d, K);
  if (d < 20 * K) {
    SHK = Math.max(SHK, 0.1 * K * (1 - d / (20 * K)));
    if (d < 14 * K) {
      if (!BFL) {
        BFL = document.createElement("div");
        BFL.style.cssText =
          "position:fixed;inset:0;z-index:30;pointer-events:none;background:radial-gradient(circle,#ffd060 0,#ff7a10 70%);opacity:0";
        document.body.appendChild(BFL);
      }
      BFL.style.transition = "none";
      BFL.style.background =
        "radial-gradient(circle,#" +
        (col == null ? "ffd060" : mx(col, 0.5).toString(16).padStart(6, "0")) +
        " 0,#" +
        (col == null ? "ff7a10" : col.toString(16).padStart(6, "0")) +
        " 70%)";
      BFL.style.opacity = 0.6 * K * (1 - d / (14 * K));
      requestAnimationFrame(() => {
        BFL.style.transition = "opacity .45s";
        BFL.style.opacity = 0;
      });
    }
  }
}
// a big blast (bomb, nest, ship 11, car, rocket, a monster 2.6 to 5) is seen from far off as a short faint white flash (the user,
// 30.12.2026): 35 % of white for a bomb near by, never less than 6 % within its reach (a bomb 1540 m, a rocket 420 m)
var FFL = null;
function farFlash(d, K) {
  const R0 = 140 * K;
  if (d > R0 || pl.position.y < -100) return;
  if (!FFL) {
    FFL = document.createElement("div");
    FFL.style.cssText = "position:fixed;inset:0;background:#fff;opacity:0;z-index:7;pointer-events:none";
    document.body.appendChild(FFL);
  }
  FFL.style.transition = "none";
  FFL.style.opacity = Math.max(0.06, Math.min(0.35, 0.05 + 0.03 * K) * (1 - d / R0));
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      FFL.style.transition = "opacity .5s";
      FFL.style.opacity = 0;
    }),
  );
}
function boomUpd(dt) {
  if (typeof celebUpd == "function") celebUpd(dt);
  SHK = Math.max(0, SHK - dt * 0.22);
  for (let i = BOOMS.length - 1; i >= 0; i--) {
    const q = BOOMS[i];
    q.t += dt;
    const k = q.t / q.dur;
    if (k >= 1) {
      scene.remove(q.m);
      BOOMS.splice(i, 1);
      continue;
    }
    if (q.vx !== undefined) {
      q.vy -= 22 * dt;
      q.px += q.vx * dt;
      q.py += q.vy * dt;
      q.pz += q.vz * dt;
      q.m.position.set(q.px, Math.max(q.py, q.y - 1.1), q.pz);
      q.m.rotation.x += q.rs * dt;
      q.m.rotation.y += q.rs * dt;
      q.m.scale.setScalar(q.s0 * (1 - k * 0.7));
      q.m.material.opacity = Math.min(1, (1 - k) * 1.6);
      continue;
    }
    const e = 1 - (1 - k) * (1 - k);
    q.m.scale.setScalar(q.s0 + (q.s1 - q.s0) * e);
    q.m.position.y = q.y + q.dy * k;
    q.m.material.opacity = q.o * Math.pow(1 - k, 1.4);
  }
}
const WAVES = [];
function slam(f, R) { // R: a burster's blast wave of that radius (only shown: its damage is dealt at once)
  const p = f.m.position,
    it = f.type ? false : inInt(p.x, p.z), // (the aliens are always on the surface)
    y = (it ? UG : H(p.x, p.z)) + 0.15,
    mk = (c, o, w) => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(w, 1, 40),
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: o,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(p.x, y, p.z);
      scene.add(m);
      return m;
    },
    wl = (c, o, hh) => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, hh, 40, 1, true),
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: o,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      m.position.set(p.x, y + hh / 2, p.z);
      scene.add(m);
      return m;
    };
  WAVES.push({
    x: p.x,
    z: p.z,
    it,
    bs: f.boss ? 1 : 0,
    R: R || 0,
    t: 0,
    hit: !!R,
    a: mk(f.boss ? BCOL.m : 0xffb050, 0.85, 0.78),
    b: mk(f.boss ? BCOL.l : 0xfff0c8, 0.55, 0.9),
    c: wl(f.boss ? BCOL.d : 0xff9a30, 0.55, 2.4),
    d: wl(f.boss ? BCOL.l : 0xffe9b0, 0.4, 1.4),
  });
  sparks(p.x, 0.4, p.z, f.boss ? BCOL.m : 0xffb050, 14);
}
function waveUpd(dt) {
  for (let i = WAVES.length - 1; i >= 0; i--) {
    const w = WAVES[i];
    w.t += dt;
    const k = Math.min(1, w.t / 1.1),
      SC = w.R ? 2 : w.bs ? 5 : 1, // boss waves are 5x wider
      r = 0.6 + k * ((w.R || (w.bs ? 50 : 25)) - 0.6), // slam reach: 25 m, boss 50 m
      fd = Math.max(0, 1 - Math.max(0, w.t - 0.7) / 0.8);
    w.a.scale.setScalar(r);
    w.b.scale.setScalar(Math.max(0.3, r - 1.4));
    w.c.scale.set(r, SC, r);
    w.d.scale.set(Math.max(0.3, r - 1.1), SC, Math.max(0.3, r - 1.1));
    w.a.material.opacity = 0.85 * fd;
    w.b.material.opacity = 0.55 * fd;
    w.c.material.opacity = 0.55 * fd * (1 - k * 0.5);
    w.d.material.opacity = 0.4 * fd * (1 - k * 0.5);
    if (!w.hit && pIn(pl.position.x, pl.position.z) == w.it) {
      const d = Math.hypot(pl.position.x - w.x, pl.position.z - w.z);
      if (Math.abs(d - r) < 1.2 * SC || (d < r && k < 1 && w.t < 0.12)) {
        w.hit = true;
        DIEBY = "brute";
        DIET = T;
        hurt(w.bs ? 10 : 2);
      }
    }
    if (w.t > 1.55) {
      for (const q of [w.a, w.b, w.c, w.d]) scene.remove(q);
      WAVES.splice(i, 1);
    }
  }
}
const EBC = { crawler: 0x7ad84a, phantom: 0x9fd0ff, brute: 0xd0562a, spitter: 0xff5fc8, burster: 0xffa21c };
function deathBoom(f) {
  const p = f.m.position,
    t = f.type || "crawler",
    c = EBC[t] || 0xffa21c;
  boom(p.x, p.z, c, 0.25); // (0.5 hid the enemies next to it: a ball 4 m in radius)
  if (
    !INF &&
    !DRIVE &&
    Math.hypot(pl.position.x - p.x, pl.position.z - p.z) < 3.3 &&
    heroOut()
  ) {
    DIEBY = t;
    DIET = T;
    hurt(1);
  }
}
function dropFor(f) {
  if (f.boss) {
    bossDown(f);
    return;
  }
  swCount(f);
  try {
    deathBoom(f);
  } catch (e) {}
  warKill(f);
  KILLTOT++;
  ammoDrop();
  KILLP.push([f.m.position.x, f.m.position.z]);
  if (KILLP.length > 40) KILLP.shift();
  const t = f.type || "crawler",
    p = f.m.position;
  if (t == "brute" || t == "burster") crdDrop(p.x, p.z, 1 + Math.floor(Math.random() * 3)); // 1 to 3 crystals fall to the ground (25ze)
  if (t == "brute") {
    inv.gland++;
    say("+1 brute gland");
  } else if (t == "burster" || t == "spitter") {
    inv.spore++;
    say("+1 spores");
  } else {
    inv.sample++;
    say("+1 tissue sample");
  }
}
const PROJ = [],
  projG = (() => {
    const g = new THREE.ConeGeometry(0.2, 1.1, 6);
    g.rotateX(Math.PI / 2);
    return g;
  })(),
  projR = new THREE.TorusGeometry(0.28, 0.06, 4, 8),
  projM = M(0xff5fa8, 0xb01c60),
  projM2 = M(0xffb3d6, 0xc04080);
// boss effects use the boss palette: deep crimson with a lighter glow
const BCOL = { d: 0xb01020, m: 0xe02838, l: 0xff6a78 };
var BPM = null,
  BPM2 = null;
function mkProj(bs) {
  if (bs && !BPM) {
    BPM = new THREE.MeshBasicMaterial({ color: BCOL.m });
    BPM2 = new THREE.MeshBasicMaterial({ color: BCOL.l, transparent: true, opacity: 0.6 });
  }
  const o = G(),
    sp = G(),
    a = new THREE.Mesh(projG, bs ? BPM : projM),
    r = new THREE.Mesh(projR, bs ? BPM2 : projM2),
    r2 = new THREE.Mesh(projR, bs ? BPM2 : projM2);
  if (bs) o.scale.setScalar(4);
  r.position.z = -0.3;
  r2.position.z = -0.6;
  r2.scale.setScalar(0.7);
  sp.add(a, r, r2);
  o.add(sp);
  o.userData.sp = sp;
  return o;
}
var DMGMSG = true,
  BN = 0;
const DSRC = {
  crawler: "crawler",
  phantom: "phantom",
  brute: "brute shockwave",
  spitter: "spitter acid",
  burster: "burster explosion",
};
let DMGE = null;
function dmgMsg(a) {
  if (!DMGE) {
    DMGE = document.createElement("div");
    DMGE.style.cssText =
      // a gradient on its own compositor layer: fading it only changes opacity (the old huge inset box-shadow was
      // repainted every frame of the fade and dropped the FPS on phones)
      "position:fixed;inset:0;z-index:5;pointer-events:none;opacity:0;will-change:opacity;transform:translateZ(0);display:none;" +
      "background:radial-gradient(ellipse at center,rgba(200,0,10,0) 45%,rgba(200,0,10,.35) 72%,rgba(255,20,30,.9) 100%)";
    DMGE.addEventListener("transitionend", () => {
      if (DMGE.style.opacity == "0") DMGE.style.display = "none";
    });
    document.body.appendChild(DMGE);
  }
  // no red screen flash any more: the heart in the health panel blackens with lost health instead (see tdirUpd)
  if (DMGMSG && BN) say("You are bleeding, use a medkit");
  BN = 0;
  return;
  DMGE.style.transition = "none";
  DMGE.style.display = "block";
  DMGE.style.opacity = Math.min(1, 0.5 + a * 0.25);
  void DMGE.offsetWidth;
  DMGE.style.transition = "opacity .5s ease-out";
  DMGE.style.opacity = 0;
  if (DMGMSG && BN) say("You are bleeding, use a medkit");
  BN = 0;
}
var LOWT = 0,
  HBT = 0;
// red arrows around the middle of the screen: enemies near the hero that the view does not show (the user, 19.12.2026: an enemy at the
// side had none; it was only within 15 m, and from 60 degrees whatever the shape of the screen). Drawn in WebGL with the stick (25q):
// changes of the page gave jerks on the tablet
const THR = { D: 40, MAX: 6, GAP: 0.25, l: [], m: [] }; // metres, arrows at most, one for enemies closer than GAP radians to each other
function thrUpd() {
  const L = THR.l;
  L.length = 0;
  if (DRIVE || FLYING || MENUON || DYING || !heroOut()) return;
  const c = Math.cos(yaw),
    sn = Math.sin(yaw),
    px = pl.position.x,
    pz = pl.position.z,
    half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect) - 0.03, // the edge of the view
    cand = [];
  for (const f of foes) {
    if (f.dead > 0 || !f.m.visible) continue;
    const ex = f.m.position.x - px,
      ez = f.m.position.z - pz,
      d = Math.hypot(ex, ez);
    if (d > THR.D || d < 0.5) continue;
    const a = Math.atan2(ex * c - ez * sn, -ex * sn - ez * c);
    if (Math.abs(a) > half) cand.push([d, a]);
  }
  cand.sort((u, v) => u[0] - v[0]);
  for (const q of cand) {
    if (L.length >= THR.MAX) break;
    if (!L.some((w) => Math.abs(Math.atan2(Math.sin(w[1] - q[1]), Math.cos(w[1] - q[1]))) < THR.GAP)) L.push(q);
  }
}
// once a frame from stickDraw(); the list is used up, so the arrows go when thrUpd does not run
function thrDraw() {
  const L = THR.l,
    M = THR.m;
  while (M.length < L.length) {
    const g = new THREE.BufferGeometry(),
      mk = (col, o, k) => {
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
        m.renderOrder = k;
        m.userData.o = o;
        STKG.s.add(m);
        return m;
      };
    // 44 px wide and high, the point up (y goes down on this screen)
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, -22, 0, 22, 22, 0, 0, 11, 0, 0, -22, 0, 0, 11, 0, -22, 22, 0], 3));
    M.push([mk(0x000000, 0.5, 2), mk(0xff2a3a, 1, 2.5)]); // a dark rim under the red one
  }
  const R = Math.min(innerWidth, innerHeight) * 0.36;
  for (let i = 0; i < M.length; i++) {
    const q = L[i];
    for (const m of M[i]) {
      m.visible = !!q;
      if (!q) continue;
      const [d, a] = q,
        s = (d < 6 ? 1.25 : d < 15 ? 1 : 0.8) * (m.renderOrder == 2 ? 1.22 : 1);
      m.position.set(innerWidth / 2 + Math.sin(a) * R * 1.15, innerHeight / 2 - Math.cos(a) * R, 0);
      m.rotation.z = a;
      m.scale.set(s, s, 1);
      m.material.opacity = m.userData.o * (d < 15 ? 1 : 1 - (0.45 * (d - 15)) / (THR.D - 15)); // 100 % within 15 m, 55 % at 40 m
    }
  }
  L.length = 0;
}
var SHCSS = 0;
function shUI() {
  if (!SHCSS) {
    SHCSS = 1;
    const st = document.createElement("style");
    const sv =
      "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 22' preserveAspectRatio='none'><path d='M10 1L18 4V11C18 16 14 19.5 10 21C6 19.5 2 16 2 11V4Z'/></svg>\")";
    st.textContent =
      "#bar.sh{width:40px;margin:0 -3px;-webkit-mask:" +
      sv +
      " center/100% 100% no-repeat;mask:" +
      sv +
      " center/100% 100% no-repeat;background:linear-gradient(#6cc4ff,#2f86e0)}#bar.sh #hp{display:none!important}#bar.blk{animation:shb .28s ease-out}@keyframes shb{0%{transform:scale(1)}40%{transform:scale(1.28)}100%{transform:scale(1)}}#shd{position:absolute;left:9px;top:8px;width:40px;height:34px;display:none;align-items:center;justify-content:center;pointer-events:none;font:800 var(--tb) sans-serif;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000}";
    document.head.appendChild(st);
  }
  const bar = document.getElementById("bar");
  let b = document.getElementById("shd");
  if (!b) {
    const h = document.getElementById("hud");
    if (!h) return;
    b = document.createElement("div");
    b.id = "shd";
    h.appendChild(b);
  }
  const n = gear.shield | 0;
  if (bar) {
    bar.classList.toggle("sh", n > 0);
    bar.classList.toggle("bl", !!bleed);
  }
  if (!n) {
    b.style.display = "none";
    return;
  }
  b.style.display = "flex";
  const col = n <= 1 ? "#ffb35a" : "#5ab8ff";
  b.innerHTML =
    '<svg viewBox="0 0 20 22" width="40" height="34" preserveAspectRatio="none" style="position:absolute;left:0;top:0"><path d="M10 1L18 4V11C18 16 14 19.5 10 21C6 19.5 2 16 2 11V4Z" fill="none" stroke="' +
    col +
    '" stroke-width="2.6" vector-effect="non-scaling-stroke"/></svg><span style="position:relative">' +
    n +
    "</span>";
}
var SHE = null;
function shFx() {
  shUI();
  const bar = document.getElementById("bar");
  if (bar) {
    bar.classList.remove("blk");
    void bar.offsetWidth;
    bar.classList.add("blk");
  }
  if (!SHE) {
    SHE = document.createElement("div");
    SHE.style.cssText =
      "position:fixed;inset:0;z-index:5;pointer-events:none;opacity:0;box-shadow:inset 0 0 12vmin 2vmin rgba(90,184,255,.75)";
    document.body.appendChild(SHE);
  }
  SHE.style.transition = "none";
  SHE.style.opacity = 0.7;
  void SHE.offsetWidth;
  SHE.style.transition = "opacity .4s ease-out";
  SHE.style.opacity = 0;
}
function dSh() {
  if (!(gear.shield > 0)) return false;
  gear.shield = 0;
  shFx();
  ui();
  return true;
}
function shBlock() {
  if (!(gear.shield > 0)) return false;
  gear.shield--;
  shFx();
  if (gear.shield <= 0) say("The shield broke! Craft a new one");
  return true;
}
function hurt(n) {
  if (inv_t > 0 || INF || DRIVE) return;
  inv_t = 1;
  if (shBlock()) return;
  hp -= n;
  juiceHurt(n); // camera shake and a short buzz
  if (!bleed) {
    bleed = true;
    BN = 1;
  }
  ui();
  dmgMsg(n);
  if (hp <= 0) die();
}
var DYING = false;
var DIEBY = null,
  DIET = -9,
  KILLTOT = 0;
function die() {
  if (DYING) return;
  DYING = true;
  deathStart(); // the camera falls and the world turns grey before the YOU DIED screen
  const by = T - DIET < 1.5 && DIEBY ? DIEBY : bleed ? "bleed" : "";
  try {
    localStorage.removeItem("stranded_save_v1");
  } catch (e) {}
  hp = 1;
  bleed = false;
  inv_t = 99999;
  const CAUSE = {
    crawler: "Torn apart by a crawler",
    phantom: "Ambushed by a phantom",
    brute: "Crushed by a brute shockwave",
    spitter: "Burned by spitter acid",
    burster: "Caught in a burster explosion",
    carboom: "Killed in a car explosion",
    bleed: "Bled out",
    mission: "Mission failed: 1000 people were killed",
    people: "Mission failed: you killed more than 50 people",
    drone: "Shot down by an alien drone",
  };
  let task = "Survive";
  try {
    const q = obj0();
    if (q && q[0]) task = q[0];
  } catch (e) {}
  $("dd-cause").textContent = CAUSE[by] || "You did not make it";
  $("dd-rev").style.display = by == "mission" || by == "people" ? "none" : "";
  $("dd-time").textContent = Math.floor(T / 60) + ":" + String(Math.floor(T % 60)).padStart(2, "0");
  $("dd-kills").textContent = KILLTOT;
  $("dd-task").textContent = "Last task: " + task;
  const o = $("dead");
  o.style.display = "flex";
  requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add("on")));
  setTimeout(() => {
    MENUON = true;
  }, 900);
}
// a tree hit by a car goes over the way the car drives (25zc)
function knockTree(n, dx, dz) {
  nodeTaken(n);
  treeFell(n, dx, dz, true);
}
var BHT = 0,
  BHS = "";
function behindUpd(dt) {
  BHT -= dt;
  if (BHT > 0) return;
  BHT = 0.12;
  const px = pl.position.x,
    pz = pl.position.z,
    fx = -Math.sin(yaw),
    fz = -Math.cos(yaw),
    it = !heroOut();
  let n = 0,
    nd = 99;
  if (!FLYING)
    for (const f of foes) {
      if (f.dead > 0 || !f.m.visible) continue;
      const dx = f.m.position.x - px,
        dz = f.m.position.z - pz,
        d = Math.hypot(dx, dz);
      if (d > 40 || d < 0.01 || it) continue; // warn about enemies behind within 40 m
      if ((dx * fx + dz * fz) / d < -0.5) {
        n++;
        if (d < nd) nd = d;
      }
    }
  const s = n ? "\u26A0 Behind you: " + n + " \u00B7 " + Math.round(nd) + " m" : "";
  if (s !== BHS) {
    BHS = s;
    const e = $("bhd");
    e.textContent = s;
    e.style.display = n ? "block" : "none";
  }
}
function combatUpd(dt) {
  if (hp > 0 && hp < MAXHP * 0.15 && !DYING && !MENUON) {
    LOWT -= dt;
    if (LOWT <= 0) {
      LOWT = 1.2;
      dmgMsg(1);
    }
  } else LOWT = 0;
  // low health (under 25%): a heartbeat you hear and see (the heart icon pulses), faster the lower it gets
  if (hp > 0 && hp < MAXHP * 0.25 && !DYING && !MENUON) {
    HBT -= dt;
    if (HBT <= 0) {
      HBT = 0.55 + (0.5 * hp) / (MAXHP * 0.25);
      sfx("beat");
      const b = $("bar");
      b.classList.remove("blk");
      void b.offsetWidth;
      b.classList.add("blk");
    }
  } else HBT = 0;
  heartsUpd(dt);
  boomUpd(dt);
  carFlyUpd(dt);
  waveUpd(dt);
  cubeUpd(dt);
  cdropUpd(dt);
  colUpd(dt);
  magnetUpd(dt);
  crdUpd(dt); // (25ze)
  mineUpd(dt);
  fellUpd(dt); // (25zc)
  stoneUpd(dt);
  if (DRIVE) {
    driveUpd(dt);
    streamMore();
    streamMore();
  }
  riverGuard();
  refTool();
  if (GUN.cur == "rifle" && (keys.Space || HELD) && HOLDF && cd <= 0 && !dlgOpen && !DRIVE) shoot();
  // no crosshair with the tools: chainsaw, rock harvester, axe, crystal collector
  const toolOut = GUN.cur == "saw" || GUN.cur == "harv" || GUN.cur == "magnet" || (GUN.cur == "melee" && TOOLX.axe && TOOLX.axe.visible);
  $("dot").style.display = DRIVE || FLYING || toolOut ? "none" : "block";
  const px = pl.position.x,
    pz = pl.position.z;
  if (gear.pipe && PICK.m) {
    scene.remove(PICK.m);
    PICK.m = null;
  }
  if (!gear.pipe && PICK.m && Math.hypot(PICK.x - px, PICK.z - pz) < 2.5) {
    gear.pipe = 1;
    scene.remove(PICK.m);
    PICK.m = null;
    say("Found an axe: you now have a weapon");
    ui();
  }
  for (let i = PKUP.length - 1; i >= 0; i--) {
    const k = PKUP[i];
    if (!inScene(k.g)) {
      PKUP.splice(i, 1);
      continue;
    }
    k.g.getWorldPosition(WV);
    if (Math.hypot(WV.x - px, WV.z - pz) > 2.2) continue;
    if (k.id == "pistol") {
      GUN.pistol = 1;
      GUN.ammo += 12;
      GUN.cur = "pistol";
      say("Pistol found: 12 rounds. Keys 1-3 or Swap to switch weapons.");
    } else if (k.id == "rifle") {
      GUN.rifle = 1;
      GUN.rammo += 30;
      GUN.cur = "rifle";
      say("Assault rifle from a fallen soldier: 30 rounds. Hold fire to shoot (key 4).");
    } else {
      if (!GUN.key) {
        if (T - GUN.nt > 4) {
          say("The gun case is locked. Aid has the key.");
          GUN.nt = T;
        }
        continue;
      }
      GUN.shotgun = 1;
      GUN.shells += 6;
      GUN.cur = "shotgun";
      say("Shotgun found: 6 shells. Close range is devastating.");
    }
    k.g.parent.remove(k.g);
    PKUP.splice(i, 1);
    ui();
  }
  for (const f of foes) {
    if (f.dead || f.type != "spitter" || INF || cloakOn()) continue;
    f.cd = (f.cd == null ? R() * 2 : f.cd) - dt;
    const dx = px - f.m.position.x,
      dz = pz - f.m.position.z,
      d = Math.hypot(dx, dz);
    if (f.cd <= 0 && d > 3 && d < (f.boss ? 90 : 18) && heroOut()) {
      f.cd = 2.6;
      f.n3 = (f.n3 || 0) + 1;
      for (const o of f.n3 % 3 == 0 ? [-0.35, 0, 0.35] : [0]) {
        const m = mkProj(f.boss),
          a = Math.atan2(dx, dz) + o;
        m.position.set(f.m.position.x, 1.3, f.m.position.z);
        m.rotation.y = a;
        scene.add(m);
        PROJ.push({ m, vx: Math.sin(a) * (f.boss ? 50 : 10), vz: Math.cos(a) * (f.boss ? 50 : 10), t: f.boss ? 2.4 : 2.2, tr: 0, bs: f.boss ? 1 : 0 });
      }
    }
  }
  for (let i = PROJ.length - 1; i >= 0; i--) {
    const p = PROJ[i];
    p.m.position.x += p.vx * dt;
    p.m.position.z += p.vz * dt;
    p.t -= dt;
    p.m.userData.sp.rotation.z += dt * 14;
    p.tr -= dt;
    if (p.tr <= 0) {
      p.tr = 0.05;
      sparks(p.m.position.x, p.m.position.y, p.m.position.z, p.bs ? BCOL.m : 0xff6fb0, 1);
    }
    if (
      Math.hypot(p.m.position.x - px, p.m.position.z - pz) < (p.bs ? 4.5 : 0.9) &&
      heroOut()
    ) {
      DIEBY = "spitter";
      DIET = T;
      hurt(p.bs ? 5 : 1);
      p.t = 0;
      sparks(p.m.position.x, p.m.position.y, p.m.position.z, p.bs ? BCOL.l : 0xffb3d6, 8);
    }
    if (p.t <= 0) {
      scene.remove(p.m);
      PROJ.splice(i, 1);
    }
  }
  const w = gear.plasma
    ? [0x66f0ff, 0x1a8a9a]
    : gear.spear
      ? [0xffd36a, 0x4a3a10]
      : gear.sword
        ? [0xdfe6f5, 0]
        : gear.pipe
          ? [0x8a8f9c, 0]
          : null;
  if (w) {
    tb.material.color.setHex(w[0]);
    tb.material.emissive.setHex(w[1]);
  }
}
window.UNL = {};
const AID = { s: 0 };
const RU = {
  wood: "\u{1FAB5}",
  stone: "\u{1FAA8}",
  crystal: "\u{1F48E}",
  gland: "\u{1F9EA}",
  spore: "\u{1F344}",
  sample: "\u{1F9EC}",
};
[...$("craft").children].forEach((b, i) => {
  const r = rec[i];
  b.textContent =
    r.n +
    ": " +
    Object.entries(r.c)
      .map(([k, v]) => v + RU[k])
      .join(" ");
});
function unlock(id, name) {
  window.UNL[id] = 1;
  ui();
  say("Recipe unlocked: " + name);
  if (RDESC[id] && rec.some((q) => q.id == id)) showRecipe(id);
}
function talkAid(n) {
  const N = n.name;
  if (vaccinate(n, "aid")) return;
  if (AID.s == 0)
    talkLines(
      N,
      [
        "Alive and not coughing? Rare.",
        "I am Aid. Weapons are my trade. I know the recipes, you gather the materials.",
        "The pistol is in the display case here: " + prTxt(recC("pistol")) + ". Bring them and just take it.",
      ],
      () => {
        AID.s = 1;
      },
    );
  else if (AID.s == 1) {
    if (inv.gland >= 1)
      talkLines(
        N,
        [
          "A brute gland… sturdy. Good material for a real gun.",
          "I can teach you the shotgun: " + prTxt(recC("shotgun")) + ". Devastating up close. Shells are scarce, so make them count.",
        ],
        () => {
          AID.s = 2;
          unlock("shotgun", "shotgun");
        },
      );
    else talkLines(N, ["Want a shotgun? Kill a brute — the biggest alien — and bring me a gland."]);
  } else if (AID.s == 2) {
    if (inv.spore >= 1)
      talkLines(
        N,
        [
          "Spores… there is energy in them.",
          "And the assault rifle: " + prTxt(recC("rifle")) + ". Hold the button to fire.",
        ],
        () => {
          AID.s = 3;
          unlock("rifle", "assault rifle");
        },
      );
    else
      talkLines(N, [
        "The next weapon is the assault rifle. Bring spores. They come from the ones that spit acid from afar and from the swollen ones that blow up.",
      ]);
  } else talkLines(N, ["You have all the recipes. The rest is up to your hands."]);
}

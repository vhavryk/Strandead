// ---- interiors: Kenney Furniture Kit ----
const HSZ = {
  cryo: [14, 10],
  hospital: [16, 12],
  biolab: [16, 12],
  workshop: [17, 12],
  armory: [18, 12],
  demo: [16, 12],
  market: [20, 14],
  military: [18, 12],
  hq: [16, 12],
};
function intVis() {
  for (const key in TP) {
    const t = TP[key],
      c = INTC[key],
      s = HSZ[key],
      near = Math.abs(pl.position.x - c[0]) < s[0] && Math.abs(pl.position.z - c[1]) < s[1],
      ig = t.in && t.in.parent;
    if (ig && ig.parent === scene) {
      ig.visible = near;
      if (near && !ig.userData.dp) doorPut(ig, ig.userData.id);
      if (near && !ig.userData.fu) hallEnter(ig); // furniture (25n-halls.js)
      if (near && ig.userData.id == "cryoin" && !ig.userData.sl) cryoSleepers(ig);
    }
    const nn = NPCIN[key];
    if (nn) {
      const n = NPCS.find((q) => q.id == nn);
      if (n && !n.outside) n.m.visible = near; // (after the win they stand outside the building)
    }
  }
}
function cryoUpd(dt, px, pz) {
  intVis();
  for (const key in TP) {
    const t = TP[key];
    const P = [t.out, t.in];
    if (!P[0] || !P[1] || !inScene(P[0]) || !inScene(P[1])) continue;
    for (let i = 0; i < 2; i++) {
      const pad = P[i];
      pad.getWorldPosition(WV);
      const rw = pad.userData.rect,
        d = padD(pad, pl.position.x, pl.position.z),
        k = Math.max(0, Math.min(1, 1 - (d - 3) / 9));
      pad.material.emissive.setRGB(
        0.04 + 0.2 * k * (1 + 0.5 * Math.sin(T * 6)),
        0.16 + 0.75 * k * (1 + 0.3 * Math.sin(T * 6)),
        0.22 + 0.95 * k,
      );
      if (!rw) pad.scale.setScalar(1 + 0.12 * k * Math.sin(T * 6));
      else {
        const em = pad.material.emissive;
        em.r += 0.1;
        em.g += 0.4;
        em.b += 0.5;
      }
      if (pad.off && d > 2) pad.off = 0;
      // an interior hall sits right below the surface plane (y = UG): its exit pad must only work for a player who is
      // really inside, and the entrance pad only for a player on the surface
      const deep = !!INSIDE;
      // not from the plane: in flight the hero moves with it, and flying right over an entrance (a strip up to ~38 m
      // wide) took him inside for a frame (a black fade, then back out: a ~0.2 s black flash)
      if (d < 1.3 && !pad.off && !DRIVE && !FLYING && deep == (i == 1)) {
        arrive(P[1 - i]);
        yaw = i == 0 ? YAWIN[key] : P[0].userData.oy != null ? P[0].userData.oy : -Math.PI / 2;
        P[0].off = P[1].off = 1;
        INSIDE = i == 0;
        return;
      }
    }
  }
}
function furnish(g) {
  const id = g.userData.id;
  if (g.userData.fu) return;
  if (id == "housein") {
    if (STU.L) (g.userData.fu = 1), studioPut(g);
  } else if (id == "cryoin" && INSIDE) hallEnter(g);
  else if (/in$/.test(id) && STU.L && !hallPlan(id)) g.userData.fu = 1; // (the other halls when the hero comes in: intVis)
}
const DISP = [];
var RKTB = null;
function dispNear() {
  let b = null,
    bd = 3;
  for (const d of DISP) {
    if (gear[d.id] || !d.o.parent || !d.o.visible) continue;
    const q = Math.hypot(d.x - pl.position.x, d.z - pl.position.z);
    if (q < bd) {
      bd = q;
      b = d;
    }
  }
  return b;
}
function dispCan(id) {
  const r = rec.find((q) => q.id == id);
  return Object.keys(r.c).every((k) => (inv[k] || 0) >= r.c[k]);
}
const ARMT = {
  pistol: { c: { wood: 4, stone: 4 } },
  shotgun: { c: { stone: 6, crystal: 3, gland: 1 } },
  rifle: { c: { crystal: 5, spore: 2, stone: 6 } },
};
function armNeed(c) {
  return Object.entries(c)
    .map(([k, v]) => v + RU[k])
    .join(" ");
}
function armHave(c) {
  return Object.keys(c).every((k) => (inv[k] || 0) >= c[k]);
}
function dispUpd() {
  for (const d of DISP) {
    d.o.visible = !gear[d.id];
    if (gear[d.id]) continue;
    d.gl.visible = !window.UNL[d.id];
    d.gl.material.opacity = 0.3 + 0.15 * Math.sin(T * 4);
  }
}
function dispTake(d) {
  const id = d.id,
    r = rec.find((q) => q.id == id);
  if (!r || gear[id]) return;
  if (!armHave(r.c)) {
    window.UNL["t_" + id] = 1;
    ui();
    talkLines("Armorer", [
      "The " + r.n.toLowerCase() + " costs " + armNeed(r.c) + ".",
      "Come back when you have it and just take it.",
    ]);
    return;
  }
  const b = $("craft").children[rec.indexOf(r)];
  if (b) b.onclick();
}
function pickAt(g, id, lx, ly, lz) {
  const o = G(),
    h2 = G(),
    col = id == "pistol" ? 0xffe36a : id == "shotgun" ? 0x6aff9a : 0xff8a5a;
  o.add(h2);
  h2.position.y = ly;
  A(h2, Bx(0.8, 0.15, 0.2), 0x3a3a44, 0, 0.2, 0);
  const b = A(o, Cy(1.9, 1.9, 6.14, 20), col, 0, 3.07, 0, col);
  b.material.transparent = true;
  b.material.opacity = 0.4;
  o.position.set(lx, 0, lz);
  g.add(o);
  const it = { id, g: o, h: h2 };
  PKUP.push(it);
  const n = GMOD[id][0];
  if (kmodels[n]) {
    while (h2.children.length) h2.remove(h2.children[0]);
    const w = fitWorld(n, GMOD[id][2], "gun");
    w.position.y = 0.2;
    h2.add(w);
  }
  return it;
}
function ammoDrop() {
  if (GUN.pistol && R() < 0.45) GUN.ammo += 3;
  if (GUN.rifle && R() < 0.45) GUN.rammo += 5;
  if (GUN.shotgun && R() < 0.35) GUN.shells += 2;
}
function axeAnim(p) {
  const R = -0.202,
    cl = (v) => Math.max(0, Math.min(1, v)),
    lp = (a, b, t) => a + (b - a) * t,
    oc = (t) => 1 - Math.pow(1 - t, 3),
    ic = (t) => t * t * t,
    ss = (t) => t * t * (3 - 2 * t);
  // keyframes (pose = [pitch, x, y, z, roll]); the axe is 1.5x bigger, so the lift is slightly lower
  const REST = [R, 0.45, -0.4, -0.9, 0],
    TOP = [R + 1.95, 0.64, -0.17, -0.8, 0.26],
    HIT = [-0.55, 0.0, -0.12, -1.15, -0.1],
    UP = [0.65, 0.12, 0.02, -1.0, 0.1];
  const mix = (A, B, t) => A.map((v, k) => lp(v, B[k], t));
  let q;
  if (p < 0.22) q = mix(REST, TOP, oc(p / 0.22));
  else if (p < 0.3) q = mix(TOP, [TOP[0] + 0.08, TOP[1] + 0.02, TOP[2] + 0.02, TOP[3], TOP[4]], ss((p - 0.22) / 0.08));
  else if (p < 0.4) q = mix([TOP[0] + 0.08, TOP[1] + 0.02, TOP[2] + 0.02, TOP[3], TOP[4]], HIT, ic((p - 0.3) / 0.1));
  else if (p < 0.5) q = mix(HIT, UP, oc((p - 0.4) / 0.1));
  else q = mix(UP, REST, ss(cl((p - 0.5) / 0.5)));
  // the chop turns around the blade's normal, so the swing lies in the plane of the blade (edge leads)
  AXQ.setFromAxisAngle(AXN, q[0]);
  tool.quaternion.copy(AXQ).multiply(AXY);
  tool.position.set(q[1], q[2] - 0.15, q[3]);
}
const AXN = new THREE.Vector3(0.7071, -0.7071, 0),
  AXQ = new THREE.Quaternion(),
  AXY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
function crowdUpd() {
  const cx = cam.position.x,
    cz = cam.position.z,
    near = [];
  for (const f of foes) {
    if (f.dead > 0) continue;
    const p = f.m.position,
      dx = p.x - cx,
      dz = p.z - cz;
    if (dx * dx + dz * dz < 144) near.push(f);
  }
  for (const f of near) {
    const p = f.m.position,
      sc = f.m.scale.x || 1,
      rf = 0.5 * sc + 0.1,
      dx = p.x - cx,
      dz = p.z - cz,
      d = Math.hypot(dx, dz) || 0.01,
      md = Math.min(rf + 0.9, (f.reach || 1.4) - 0.15);
    if (d < md) {
      p.x = cx + (dx / d) * md;
      p.z = cz + (dz / d) * md;
    }
    for (const o of obstacles) {
      if (
        (o.v && (!o.v.visible || o.v.position.y < -5)) ||
        (o.n && o.n.t > 0) ||
        (DRIVE && VAN && o === VAN.ob) ||
        obHall(o)
      )
        continue;
      const ox = p.x - o.x;
      if (ox > 6 || ox < -6) continue;
      const oz = p.z - o.z;
      if (oz > 6 || oz < -6) continue;
      const od = Math.hypot(ox, oz),
        mm = o.r + rf;
      if (od < mm && od > 0.001) {
        p.x = o.x + (ox / od) * mm;
        p.z = o.z + (oz / od) * mm;
      }
    }
  }
  for (let i = 0; i < near.length; i++)
    for (let j = i + 1; j < near.length; j++) {
      const a = near[i].m.position,
        b = near[j].m.position,
        dx = b.x - a.x,
        dz = b.z - a.z,
        d = Math.hypot(dx, dz),
        m = 0.5 * ((near[i].m.scale.x || 1) + (near[j].m.scale.x || 1)) + 0.2;
      if (d < m && d > 0.001) {
        const k = ((m - d) / 2 / d) * 0.3; // apart over a few frames, not with a jerk
        a.x -= dx * k;
        a.z -= dz * k;
        b.x += dx * k;
        b.z += dz * k;
      }
    }
  // the hero cannot walk right up to a person or a character: he stops 1.2 m away (he is pushed back, they stay put)
  if (!DRIVE && !FLYING) {
    const keep = (m) => {
      if (!m || !m.visible || m.parent !== scene) return;
      const p = m.position,
        dx = pl.position.x - p.x,
        dz = pl.position.z - p.z,
        q = dx * dx + dz * dz;
      if (q >= 1.44 || Math.abs(p.y - pl.position.y) > 2) return;
      const d = Math.sqrt(q) || 0.01;
      pl.position.x = p.x + (dx / d) * 1.2;
      pl.position.z = p.z + (dz / d) * 1.2;
    };
    for (const s of SURV) if (!s.eat && !s.dead) keep(s.m);
    for (const q of NPCS) keep(q.m);
  }
}
function refTool() {
  if (GUN.cur == "magnet" && !(gear.collector || MAGT > 0)) GUN.cur = "melee";
  if (GUN.cur == "mine" && !hasMine()) GUN.cur = "melee";
  if (GUN.cur == "rocket" && !gear.launcher) GUN.cur = "melee";
  if (GUN.cur == "harv" && !gear.rh) GUN.cur = "melee";
  if (GUN.cur == "saw" && !gear.saw) GUN.cur = "melee";
  mineFix();
  magFix();
  harvFix();
  sawFix();
  const m = GUN.cur == "melee",
    mel = !!(gear.sword || gear.spear || gear.plasma);
  tool.visible =
    !DRIVE &&
    !FLYING &&
    !!(
      gear.pipe ||
      mel ||
      GUN.pistol ||
      GUN.shotgun ||
      GUN.rifle ||
      gear.collector ||
      MAGT > 0 ||
      hasMine() ||
      gear.launcher ||
      gear.rh ||
      gear.saw
    );
  th.visible = tb.visible = m && mel;
  TOOLX.axe.visible = m && !mel && !!gear.pipe;
  TOOLX.pistol.visible = GUN.cur == "pistol";
  TOOLX.shotgun.visible = GUN.cur == "shotgun";
  TOOLX.rifle.visible = GUN.cur == "rifle";
  TOOLX.magnet.visible = GUN.cur == "magnet";
  TOOLX.mine.visible = GUN.cur == "mine" && gear.bomb > 0;
  TOOLX.rocket.visible = GUN.cur == "rocket" && !!gear.launcher;
  TOOLX.harv.visible = GUN.cur == "harv" && !!gear.rh;
  TOOLX.saw.visible = GUN.cur == "saw" && !!gear.saw;
  const sw = $("sw");
  if (sw)
    sw.style.display =
      (GUN.pistol || GUN.shotgun || GUN.rifle || gear.collector || MAGT > 0 || hasMine() || gear.launcher || gear.rh || gear.saw) &&
      !DRIVE &&
      !FLYING &&
      !INSIDE &&
      !pIn(pl.position.x, pl.position.z)
        ? "block"
        : "none";
}
function setW(w) {
  if (
    (w == "pistol" && !GUN.pistol) ||
    (w == "shotgun" && !GUN.shotgun) ||
    (w == "rifle" && !GUN.rifle) ||
    (w == "magnet" && !(gear.collector || MAGT > 0)) ||
    (w == "mine" && !hasMine()) ||
    (w == "rocket" && !gear.launcher) ||
    (w == "harv" && !gear.rh) ||
    (w == "saw" && !gear.saw)
  )
    return;
  GUN.cur = w;
  ui();
  say(
    w == "saw"
      ? SAWT > 0
        ? "Chainsaw paused: " + Math.ceil(SAWT) + " s left. Press Use to start it"
        : "Chainsaw: press Use to run it for 60 s (" + (inv.fuel || 0) + " fuel)"
      : w == "harv"
      ? HVT > 0
        ? "Rock harvester paused: " + Math.ceil(HVT) + " s left. Press Use to resume"
        : "Rock harvester: press Use to run it for 45 s (" + (inv.batt || 0) + " batteries)"
      : w == "mine"
      ? MINES.length
        ? "Mine armed: " + mineLeft() + " s left"
        : "Mine: press Mine to throw it, 60 s to blast"
      : w == "magnet"
        ? MAGT > 0
          ? "Crystal collector paused: " + Math.ceil(MAGT) + " s left. Press Use to resume"
          : "Crystal collector: press Use to start it for 90 s"
        : w == "melee"
          ? "Melee"
          : w == "pistol"
            ? "Pistol (" + GUN.ammo + " rounds)"
            : w == "rifle"
              ? "Assault rifle, hold to fire (" + GUN.rammo + " rounds)"
              : "Shotgun (" + GUN.shells + " shells)",
  );
}
function swapW() {
  if (pIn(pl.position.x, pl.position.z)) return;
  // the axe is always in the swap (it used to leave it once the saw, harvester and collector were all owned);
  // autoTool still never switches to it by itself when a tool is owned
  const l = ["melee"];
  if (GUN.pistol) l.push("pistol");
  if (GUN.shotgun) l.push("shotgun");
  if (GUN.rifle) l.push("rifle");
  if (gear.collector || MAGT > 0) l.push("magnet");
  if (hasMine()) l.push("mine");
  if (gear.launcher) l.push("rocket");
  if (gear.rh) l.push("harv");
  if (gear.saw) l.push("saw");
  AIMW.hold = AIMW.KEEP; // (25r: not changed by the crosshair for a while)
  setW(l[(l.indexOf(GUN.cur) + 1) % l.length]);
}
addEventListener("keydown", (e) => {
  if (/^Digit[1-5]$/.test(e.code)) AIMW.hold = AIMW.KEEP;
  if (e.code == "Digit1") setW("melee");
  if (e.code == "Digit2") setW("pistol");
  if (e.code == "Digit3") setW("shotgun");
  if (e.code == "Digit4") setW("rifle");
  if (e.code == "Digit5") setW("rocket");
});
const swb = document.createElement("button");
swb.id = "sw";
swb.className = "p";
swb.textContent = "Swap";
swb.style.cssText =
  "display:none;position:fixed;right:300px;bottom:calc(env(safe-area-inset-bottom,0px) + 40px);width:62px;height:62px;border-radius:50%;background:var(--ac);color:#2a1b45;font-size:var(--tb);border:0;z-index:5";
swb.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  swapW();
});
document.body.appendChild(swb);
const hdb = document.createElement("button");
hdb.id = "hd";
hdb.className = "p";
hdb.textContent = "Hide";
hdb.style.cssText =
  "display:none;position:fixed;background:#4a8cff;color:#fff;font-weight:700;border:0;z-index:5";
hdb.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  cloakHide();
});
document.body.appendChild(hdb);

{
  const st = document.createElement("style");
  st.textContent =
    "#bt{position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);display:flex;flex-direction:row-reverse;align-items:flex-end;gap:6px;z-index:5;pointer-events:none}#bt button{position:static!important;width:clamp(56px,max(14vh,9vw),130px)!important;height:clamp(56px,max(14vh,9vw),130px)!important;min-height:0!important;border-radius:50%!important;font-size:var(--tb)!important;line-height:1.1!important;padding:0!important;pointer-events:auto;right:auto!important;bottom:auto!important}#bt #hit{width:clamp(84px,max(21vh,13vw),190px)!important;height:clamp(84px,max(21vh,13vw),190px)!important;font-size:var(--th)!important}#bt button{opacity:.78}" + // a little see-through: the held tool shows under the buttons
    // a wide screen: the places of the user's picture (Call of Duty Mobile, 2000 x 1200): the middle of each button in % of the screen
    // Run stands above the stick, their left edges in one line (--d: the stick's size, as in the template)
    "#run{--d:clamp(100px,max(25vh,15.6vw),228px);--s:clamp(50px,7.3vw,110px);width:var(--s)!important;height:var(--s)!important;min-height:0;left:10px!important;bottom:calc(env(safe-area-inset-bottom,0px) + 22px + var(--d))!important}" +
    "@media (min-aspect-ratio:1/1){#run{left:max(10px,calc(10.4vw - var(--d)/2))!important;bottom:calc(max(2px,calc(15.1vh - var(--d)/2)) + var(--d) + 12px)!important}}" +
    "@media (min-aspect-ratio:1/1){#bt{display:contents}#bt button{--s:clamp(50px,7.3vw,110px);--x:77.25vw;--y:88vh;position:fixed!important;width:var(--s)!important;height:var(--s)!important;" +
    "left:min(calc(var(--x) - var(--s)/2),calc(100vw - var(--s) - 6px))!important;top:min(calc(var(--y) - var(--s)/2),calc(100vh - var(--s) - 6px))!important;z-index:5}" +
    // Hit (Talk, Take, Spray...) always 120 px over the row of Heal, from edge to edge (the user, 19.12.2026); on a very low screen less, so as not to touch Debug
    "body.nodbg{--dbt:68px}body.nodbg #dbgb,body.nodbg #dbg{display:none!important}#bt #hit{--x:88.15vw;top:max(env(safe-area-inset-top,0px) + var(--dbt,124px),min(88vh - var(--s)/2,100vh - var(--s) - 6px) - 120px - var(--s))!important;width:var(--s)!important;height:var(--s)!important;font-size:var(--tb)!important}#bt #hit.sp b,#bt #hit.sp i{font-size:var(--tb);letter-spacing:-.02em}" +
    // the row: at least 12 px between the buttons on every screen (on a small phone they ran into each other)
    "#bt button{--st:max(8vw,var(--s) + 12px)}#bt #med{--x:calc(77.25vw - var(--st))}#bt #land,#bt #hd{--x:calc(77.25vw + var(--st))}}";
  document.head.appendChild(st);
  const bt = document.createElement("div");
  bt.id = "bt";
  for (const id of ["hit", "sw", "hd", "med", "exv", "land"]) {
    const b = document.getElementById(id);
    if (b) bt.appendChild(b);
  }
  document.body.appendChild(bt);
}
// ---- sparks, chips, spray and fireworks: small cubes that fly and fall, all of them one instanced mesh ----
// (25.12.2026: each was a mesh of its own, 100-180 draw calls in a fight, an explosion or fireworks, and new objects each time)
const TRC = [],
  BIT = { MAX: 900, F: 12, n: 0, m: null, D: null, c: new THREE.Color(), cd: false };
function bitInit() {
  if (BIT.m) return;
  const g = new THREE.BoxGeometry(0.1, 0.1, 0.1),
    // what the daylight made of a glowing cube before: right, left, top, bottom, front, back
    L = [[2.06, 1.93, 1.99], [1.67, 1.59, 1.72], [2.6, 2.47, 2.37], [1.4, 1.28, 1.51], [1.93, 1.82, 1.9], [1.67, 1.59, 1.72]],
    C = [];
  for (const l of L) for (let i = 0; i < 4; i++) C.push(...l);
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }), BIT.MAX);
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BIT.MAX * 3), 3);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.instanceColor.setUsage(THREE.DynamicDrawUsage);
  m.instanceMatrix.array.fill(0);
  for (let i = 0; i < BIT.MAX; i++) m.instanceMatrix.array[i * 16 + 15] = 1;
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.count = 0;
  m.visible = false;
  scene.add(m);
  BIT.D = new Float32Array(BIT.MAX * BIT.F);
  BIT.m = m;
}
// one cube at x, y, z: its speed, how long it lives, its size (1 = 10 cm), colour, gravity, drag, how it shrinks at the end (seconds)
function bit(x, y, z, vx, vy, vz, t, k, c, g, dr, tf) {
  if (!BIT.m) bitInit();
  if (BIT.n >= BIT.MAX) return;
  const i = BIT.n++,
    o = i * BIT.F,
    D = BIT.D;
  D[o] = x;
  D[o + 1] = y;
  D[o + 2] = z;
  D[o + 3] = vx;
  D[o + 4] = vy;
  D[o + 5] = vz;
  D[o + 6] = t;
  D[o + 7] = k;
  D[o + 8] = g;
  D[o + 9] = dr;
  D[o + 10] = tf;
  D[o + 11] = y < -100 ? UG + 0.05 : 0.05; // the floor under it (the halls are 500 m below)
  BIT.c.setHex(c).toArray(BIT.m.instanceColor.array, i * 3);
  BIT.cd = true;
  bitPut(i, tf ? k : 1);
}
function bitPut(i, s) {
  const A = BIT.m.instanceMatrix.array,
    a = i * 16,
    D = BIT.D,
    o = i * BIT.F;
  A[a] = A[a + 5] = A[a + 10] = s;
  A[a + 12] = D[o];
  A[a + 13] = D[o + 1];
  A[a + 14] = D[o + 2];
}
function bitUpd(dt) {
  const m = BIT.m;
  if (!m || (!BIT.n && !m.visible)) return;
  const D = BIT.D,
    F = BIT.F,
    C = m.instanceColor.array;
  for (let i = 0; i < BIT.n; i++) {
    let o = i * F;
    D[o + 6] -= dt;
    if (D[o + 6] <= 0) {
      // gone: the last one takes its place
      const l = --BIT.n;
      if (l == i) break;
      D.copyWithin(o, l * F, l * F + F);
      C.copyWithin(i * 3, l * 3, l * 3 + 3);
      BIT.cd = true;
      i--;
      continue;
    }
    const dr = 1 - D[o + 9] * dt;
    D[o + 4] -= D[o + 8] * dt;
    D[o + 3] *= dr;
    D[o + 5] *= dr;
    D[o] += D[o + 3] * dt;
    D[o + 1] += D[o + 4] * dt;
    D[o + 2] += D[o + 5] * dt;
    if (D[o + 1] < D[o + 11]) D[o + 1] = D[o + 11];
    bitPut(i, (D[o + 10] ? Math.min(1, D[o + 6] / D[o + 10]) : D[o + 6] / 0.4 + 0.2) * D[o + 7]);
  }
}
// right before the picture is drawn (01): only the cubes there are go to the graphics chip
function bitDraw() {
  const m = BIT.m;
  if (!m) return;
  const n = BIT.n;
  m.count = n;
  m.visible = n > 0;
  if (!n) return;
  m.instanceMatrix.updateRange.count = n * 16;
  m.instanceMatrix.needsUpdate = true;
  if (BIT.cd) {
    BIT.cd = false;
    m.instanceColor.updateRange.count = n * 3;
    m.instanceColor.needsUpdate = true;
  }
}
function sprayPuff(x, y, z) {
  for (let i = 0; i < 3; i++) bit(x, y, z, (Math.random() - 0.5) * 10, Math.random() * 2, (Math.random() - 0.5) * 10, 0.4, 10, 0xffffff, 14, 0, 0);
}
function sparks(x, y, z, c, n) {
  for (let i = 0; i < n; i++) bit(x, y, z, (Math.random() - 0.5) * 5, Math.random() * 4 + 1, (Math.random() - 0.5) * 5, 0.4, 1, c, 14, 0, 0);
}
const HFW = new THREE.Color(1, 1, 1);
// a hit alien is white for 0.06 s, at most every 0.33 s (it was 0.18 s: under the rifle, a shot every 0.11 s, it stayed white all the
// time and neither its colour nor its face was seen; at each shot it would flicker 9 times a second. The user, 25.12.2026)
const HITW = { T: 0.06, GAP: 0.33 };
function hitFx(f, kill) {
  if (kill || !(Math.abs(T - f._fw) < HITW.GAP)) {
    f._fw = T;
    f.fl = HITW.T;
    f.m.traverse((o) => {
      if (o.isMesh && o.material && !Array.isArray(o.material)) {
        if (!o.userData.fm) {
          o.material = o.material.clone();
          o.userData.fm = 1;
          o.userData.e0 = o.material.emissive ? o.material.emissive.getHex() : 0;
        }
        if (o.material.emissive) {
          // bright hit flash: the enemy colour pushed toward white, over-driven (was a dim 45% tint)
          o.material.emissive
            .setHex(EBC[f.type] || 0xffa040)
            .lerp(HFW, 0.25)
            .multiplyScalar(kill ? 1.4 : 1.0);
        }
      }
    });
  }
  f.ouch = FACE.OUCH; // the face in pain for a moment (25v)
  sparks(f.m.position.x, 1.1 * (f.m.scale.x || 1), f.m.position.z, EBC[f.type] || 0xffa040, kill ? 20 : 10);
  juiceHit(f, kill); // damage number, and a small camera kick + buzz on a kill
}
function fxUpd(dt) {
  cam.updateMatrixWorld(true);
  for (let i = TRC.length - 1; i >= 0; i--) {
    const r = TRC[i];
    r.t -= dt;
    if (r.t <= 0) {
      scene.remove(r.m);
      TRC.splice(i, 1);
      continue;
    }
    r.tw.updateMatrixWorld(true);
    const MZ = r.tw.localToWorld(new THREE.Vector3(0, r.y, r.z));
    r.m.position.copy(MZ).add(r.T2).multiplyScalar(0.5);
    r.m.scale.z = MZ.distanceTo(r.T2);
    r.m.lookAt(r.T2);
  }
  bitUpd(dt);
  for (const f of foes)
    if (f.fl > 0) {
      f.fl -= dt;
      if (f.fl <= 0)
        f.m.traverse((o) => {
          if (o.isMesh && o.userData.fm && o.material.emissive) o.material.emissive.setHex(o.userData.e0);
        });
    }
}
var FLTEX = null;
function flashTex() {
  if (FLTEX) return FLTEX;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d"),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,170,110,.8)");
  g.addColorStop(0.25, "rgba(255,80,30,.6)");
  g.addColorStop(0.6, "rgba(220,30,0,.3)");
  g.addColorStop(1, "rgba(180,10,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return (FLTEX = new THREE.CanvasTexture(c));
}
function muzzleFlash(t) {
  const tw = TOOLX[t];
  if (!tw) return;
  let fl = tw.userData.fl;
  const lh = tw.userData.mzL || 0.8;
  if (!fl) {
    fl = G();
    const bm = (c, o) =>
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: o,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.4),
      new THREE.MeshBasicMaterial({
        map: flashTex(),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    glow.position.z = 0.35;
    const spike = (L, W, c, o, rz) => {
      const sh = new THREE.Shape();
      sh.moveTo(-0.25, 0);
      sh.lineTo(L * 0.3, W);
      sh.lineTo(L, 0);
      sh.lineTo(L * 0.3, -W);
      sh.closePath();
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), bm(c, o)),
        g = G();
      m.rotation.y = -Math.PI / 2;
      g.rotation.z = rz;
      g.add(m);
      return g;
    };
    const sf = (n, r, c, o) => {
      const sh = new THREE.Shape();
      for (let i = 0; i < n * 2; i++) {
        const an = (i / (n * 2)) * Math.PI * 2,
          rr = i % 2 ? r * 0.3 : r;
        i ? sh.lineTo(Math.cos(an) * rr, Math.sin(an) * rr) : sh.moveTo(Math.cos(an) * rr, Math.sin(an) * rr);
      }
      sh.closePath();
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), bm(c, o));
      m.position.z = 0.25;
      return m;
    };
    fl.add(
      glow,
      spike(3.4, 0.34, 0xd81e08, 0.65, 0),
      spike(3.4, 0.34, 0xd81e08, 0.65, Math.PI / 2),
      spike(2.2, 0.28, 0xff6a1a, 0.6, Math.PI / 4),
      spike(2.2, 0.28, 0xff6a1a, 0.6, -Math.PI / 4),
      sf(8, 1.15, 0xff9a50, 0.6),
    );
    fl.renderOrder = 150;
    fl.traverse((o) => {
      o.renderOrder = 150;
    });
    fl.position.set(-0.15, MZY[t] || 0.04, lh + 3.3);
    tw.add(fl);
    tw.userData.fl = fl;
  }
  const k = lh * 0.04 * (t == "shotgun" ? 1.7 : t == "pistol" ? 5 : 1) * 1.6; // (1.6: bigger, the user 24.12.2026)
  fl.scale.set(k / tw.scale.x, k / tw.scale.y, k / tw.scale.z);
  fl.rotation.z = Math.random() * 6.28;
  fl.visible = true;
  clearTimeout(fl.userData.tm);
  fl.userData.tm = setTimeout(() => {
    fl.visible = false;
  }, 70);
}
function shoot() {
  const t = GUN.cur,
    sh = t == "shotgun",
    rf = t == "rifle";
  const emp = () => (sh ? GUN.shells < 1 : rf ? GUN.rammo < 1 : GUN.ammo < 1);
  if (emp()) {
    const aid = sh ? "shells" : rf ? "rammo" : "ammo",
      ar = rec.find((q) => q.id == aid);
    if (window.UNL[aid] && ar && armHave(ar.c)) {
      ui();
      const ab = $("craft").children[rec.indexOf(ar)];
      if (ab) ab.onclick();
    }
  }
  if (emp()) {
    cd = 0.35;
    sfx("click");
    say("Click… out of " + (sh ? "shells" : "ammo") + ". Kill aliens to scavenge more.");
    return;
  }
  if (sh) GUN.shells--;
  else if (rf) GUN.rammo--;
  else GUN.ammo--;
  cd = sh ? 0.9 : rf ? 0.11 : 0.35;
  swing = sh ? 0.25 : 0.08;
  sfx(sh ? "shotgun" : rf ? "rifle" : "pistol");
  const fx = -Math.sin(yaw),
    fz = -Math.cos(yaw),
    R0 = rf ? 70 : 45;
  let hits = [];
  for (const f of foes) {
    if (f.dead) continue;
    const dx = f.m.position.x - pl.position.x,
      dz = f.m.position.z - pl.position.z,
      al = dx * fx + dz * fz;
    if (al < 0.3 || al > R0) continue;
    const perp = Math.abs(dx * fz - dz * fx),
      rad = (sh ? 1.5 + al * 0.35 : gunRad(t, al)) * Math.max(1, f.m.scale.x);
    if (perp < rad) hits.push({ f, al });
  }
  hits.sort((a, b) => a.al - b.al);
  if (!sh) hits = hits.slice(0, 1);
  let reach = R0;
  // people in the line of fire (25h-people.js): a single shot stops at whoever is nearer, a monster or a person;
  // the shotgun kills people in its cone up to 24 m
  {
    const ph = pShot(fx, fz, R0, sh);
    if (sh) {
      for (const q of ph) if (q.al < 24) pKill(q.s, "gun");
    } else if (ph.length && (!hits.length || ph[0].al < hits[0].al)) {
      pKill(ph[0].s, "gun");
      reach = ph[0].al;
      hits = [];
    }
  }
  for (const { f, al } of hits) {
    const dm = sh ? (al < 15 ? 8 : al < 24 ? 5 : al < 35 ? 3 : 1) : rf ? (al < 40 ? 2 : 1) : al < 25 ? 2 : 1;
    f.hp -= dm;
    hitFx(f, f.hp <= 0);
    foePush(f, fx, fz, dm);
    if (!sh) reach = al;
    if (f.hp <= 0) {
      f.dead = 10;
      f.m.visible = false;
      dropFor(f);
    }
  }
  const n = sh ? 5 : 1;
  const tw = TOOLX[t];
  muzzleFlash(t);
  kickShot(t); // (25a)
  tw.updateMatrixWorld(true);
  cam.updateMatrixWorld(true);
  const MZ = tw
    .localToWorld(new THREE.Vector3(0, MZY[t] || 0.04, tw.userData.mzL || 0.8))
    .applyMatrix4(cam.matrixWorld);
  for (let i = 0; i < n; i++) {
    const a = yaw + Math.PI + (sh ? (i - 2) * 0.09 : rf ? (Math.random() - 0.5) * 0.04 : 0),
      len = Math.min(reach, sh ? 45 : rf ? 70 : 35),
      BD = tw
        .localToWorld(new THREE.Vector3(0, MZY[t] || 0.04, (tw.userData.mzL || 0.8) + 1))
        .applyMatrix4(cam.matrixWorld)
        .sub(MZ)
        .normalize()
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), a - (yaw + Math.PI)),
      T2 = MZ.clone().addScaledVector(BD, len),
      q0 = 0;
    if (!hits.length) sparks(T2.x, T2.y, T2.z, 0xc8c8c8, 3);
  }
  ui();
}
const SICK = [
  "Cough… stay away, I am sick.",
  "They come for the smell of sickness. Leave.",
  "The hospital is in the east… if you make it.",
  "Find a cure. Please.",
  "You cannot survive out here without a weapon.",
];
function nearSurv() {
  let b = null,
    bd = 3.2;
  for (const s of SURV)
    if (!s.eat && s.m.visible) {
      const d = Math.hypot(s.m.position.x - pl.position.x, s.m.position.z - pl.position.z);
      if (d < bd) {
        bd = d;
        b = s;
      }
    }
  return b;
}
const SMODELS = ["blocky-a", "blocky-b", "blocky-f", "blocky-i"];
function skinSurv(s) {
  const ks = SMODELS.filter((k) => kmodels[k]);
  if (!ks.length || s.skinned) return;
  s.skinned = 1;
  try {
    const kk = ks[Math.floor(R() * ks.length)],
      g = hum(kk, survH(s.m.position.x, s.m.position.z), s.sit ? "sit" : "walk", s.sit ? 1 : 0.4);
    s.mk = kk;
    while (s.m.children.length) s.m.remove(s.m.children[0]);
    s.m.add(g);
    s.mx = g.userData.mx;
  } catch (e) {
    kerr = "surv: " + e.message;
  }
}
// later: optional list; each person is then added to it as a function to run on its own frame
// (a person with a skeleton is an expensive copy: up to 4 at once froze a frame). Random values are drawn now
function sickSpawn(ch, rnd, later) {
  if (REC) return;
  const x0 = ch.cx * CS,
    z0 = ch.cz * CS;
  if (rnd() > 0.1875) return; // a quarter of the original (halved again: was 0.375)
  const nb = (1 + Math.floor(rnd() * 3)) * 1.5,
    n = Math.floor(nb) + (rnd() < nb % 1 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const x = x0 + 4 + rnd() * (CS - 8),
      z = z0 + 4 + rnd() * (CS - 8);
    if (nearPoi(x, z) || (Math.abs(x) < 34 && Math.abs(z) < 34)) continue;
    const col = [0x6a8fd1, 0xd16a8f, 0xd1c46a, 0x8f6ad1, 0x7aa87a][Math.floor(rnd() * 5)];
    let sit = rnd() < 0.4;
    if (sit) {
      for (const o of obstacles)
        if (
          Math.abs(o.x - x) < o.r + 3 &&
          Math.abs(o.z - z) < o.r + 3 &&
          Math.hypot(o.x - x, o.z - z) < o.r + 3
        ) {
          sit = false;
          break;
        }
      if (sit)
        for (const n of nodes)
          if (Math.hypot(n.x - x, n.z - z) < 4) {
            sit = false;
            break;
          }
    }
    const mk = () => {
      if (chunks.get(ch.key) !== ch) return; // the chunk was dropped before this person's turn
      const m = human(col, true);
      m.position.set(x, 0, z);
      scene.add(m);
      const s = { m, hx: x, hz: z, tx: x, tz: z, t: 0, eat: 0, c: ch.key, sit };
      SURV.push(s);
      skinSurv(s);
    };
    if (later) later.push(mk);
    else mk();
  }
}

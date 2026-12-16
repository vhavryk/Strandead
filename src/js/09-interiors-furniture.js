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
    if (ig && ig.parent === scene) ig.visible = near;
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
function ph(g, m) {
  (g.userData.ph = g.userData.ph || []).push(m);
  return m;
}
function furn(g, n, lx, lz, face, o) {
  o = o || {};
  const k = "fu-" + n;
  if (!kmodels[k]) return null;
  const m = kmodels[k].clone(true);
  m.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(m),
    c = b.getCenter(new THREE.Vector3());
  m.position.set(-c.x, -b.min.y, -c.z);
  const w = new THREE.Group();
  w.add(m);
  w.scale.setScalar(o.s || 2.1);
  const p = new THREE.Group();
  p.add(w);
  p.position.set(lx, o.y || 0, lz);
  p.rotation.y = Math.atan2(face[0], face[1]);
  g.add(p);
  if (o.r) ob(g, lx, lz, o.r, g.userData.id);
  return p;
}
function furnish(g) {
  if (g.userData.fu || !kmodels["fu-bedSingle"]) return;
  g.userData.fu = 1;
  const id = g.userData.id,
    F = (n, x, z, f, o) => furn(g, n, x, z, f, o);
  for (const m of g.userData.ph || []) g.remove(m);
  g.userData.ph = [];
  const N = [0, 1],
    S = [0, -1],
    E = [1, 0],
    W = [-1, 0];
  if (id == "hospitalin") {
    for (let i = 0; i < 6; i++) {
      const x = -10 + i * 3.6;
      F("bedSingle", x, -8.4, N, { r: 0 });
      F("cabinetBedDrawerTable", x + 1.2, -9.3, N);
    }
    F("lampRoundFloor", -12.8, -9, N);
    F("lampRoundFloor", 12.8, -9, N);
    F("bench", -12.8, 5.5, E, { r: 0.8 });
    F("bench", -12.8, 8, E);
    F("computerScreen", 5, 5, S, { y: 1.0, s: 1.6 });
    F("laptop", 7, 5, S, { y: 1.0, s: 1.6 });
    F("chairDesk", 6, 6.4, S);
    F("bookcaseClosedDoors", 13.2, -3, W, { r: 1.2 });
    F("kitchenFridge", 13.2, -5.4, W, { r: 0.9 });
    F("kitchenFridge", 13.2, -0.6, W, { r: 0.9 });
    F("pottedPlant", 13, 8.5, N);
    F("pottedPlant", -13, -5.5, N);
    F("trashcan", 12.5, -9, N);
  } else if (id == "biolabin") {
    for (const x of [-9, -3, 3, 9]) {
      F(x < 0 ? "laptop" : "computerScreen", x + 0.9, 8, S, { y: 1.0, s: 1.6 });
      F("chairDesk", x + 0.9, 6.6, N);
    }
    F("kitchenFridge", 13.2, -3, W, { r: 0.9 });
    F("kitchenFridge", 13.2, -0.8, W, { r: 0.9 });
    F("kitchenFridge", 13.2, 1.4, W, { r: 0.9 });
    for (const z of [-5, -2, 1]) F("bookcaseClosed", -13.2, z, E, { r: 1 });
    F("pottedPlant", -13, 9, N);
    F("pottedPlant", 13, 9, N);
    F("trashcan", -12.3, 8.7, N);
  } else if (id == "workshopin") {
    const FA = (n, x, z, yaw, sc, r, y) => {
      const k = "fa-" + n;
      if (!kmodels[k]) return null;
      const m = kmodels[k].clone(true),
        w = G();
      w.add(m);
      w.scale.setScalar(sc);
      w.position.set(x, y || 0, z);
      w.rotation.y = yaw || 0;
      g.add(w);
      if (r) ob(g, x, z, r, id);
      return w;
    };
    for (const x of [-9.9, -5.5, -1.1, 3.3]) {
      FA("conveyor-long", x, -6, 0, 2.2, 0);
      ob(g, x - 1.1, -6, 1.2, id);
      ob(g, x + 1.1, -6, 1.2, id);
    }
    FA("box-large", -9.9, -6, 0.2, 1.5, 0, 0.88);
    FA("box-small", -5.8, -6, -0.3, 1.5, 0, 0.88);
    FA("box-wide", -1.4, -6, 0.1, 1.5, 0, 0.88);
    FA("box-long", 3.2, -6, 0, 1.5, 0, 0.88);
    FA("robot-arm-a", -3.3, -3.4, 0, 2.4, 1.3, 0.48);
    FA("robot-arm-b", 1.1, -3.4, 3.14, 2.4, 1.3, 0.48);
    [
      ["machine", -11],
      ["machine-window", -8],
      ["machine-fortified", -5],
      ["machine-bed", -1.5],
    ].forEach(([n, x]) => FA(n, x, 7.2, Math.PI, 2.2, 1.7));
    FA("hopper-square", -12.4, -1.8, 0, 2.2, 1.3);
    FA("hopper-round", -12.4, 2.2, 0, 2.2, 1.3);
    FA("crane", 8, 5.5, 0, 1.2, 2.2);
    FA("piston-round", 12.6, -6.4, 0, 2.2, 1.1);
    FA("piston-round", 12.6, 6.8, 0, 2.2, 1.1);
    FA("warning-traffic", 11, -3, 0, 1.6, 0.5);
    FA("warning-traffic", 11, 3, 0, 1.6, 0.5);
    FA("warning-orange", -13.2, 8, 0, 1.6, 0);
    FA("screen-wide", 9.5, -7.4, Math.PI, 1.1, 0, 1.02);
    FA("lever-double", 8.3, -7.2, 0, 1.4, 0, 1.0);
    FA("cog-a", 10.6, -7.6, 0, 1.1, 0, 1.02);
    FA("scanner-high", 5.5, 0.5, Math.PI / 2, 1.8, 0.9);
    for (const x of [3.5, 5.5]) F("bookcaseOpen", x, 8.3, S, { r: 0.9 });
    F("table", -2, 2, N, { r: 1 });
    F("chair", -2, 0.8, N);
    F("lampSquareFloor", -13, -8, N);
    F("trashcan", 13, 8, N);
  } else if (id == "militaryin") {
    F("desk", -6, 3.6, N, { r: 1.2 });
    F("chairDesk", -6, 4.8, S);
    F("radio", -8, 2, N, { y: 1.1, s: 1.7 });
    for (const z of [-6, -2.5, 1]) F("bookcaseClosedDoors", -15.4, z, E, { r: 1 });
    F("bench", -6, -8, N);
    F("lampSquareFloor", -14, -9.2, N);
    F("lampSquareFloor", 14, 9.2, N);
    F("trashcan", -14.8, 9.2, N);
  } else if (id == "armoryin") {
    F("chairDesk", 3, -2.6, N);
    F("radio", -11, -3, N, { y: 1.1, s: 1.7 });
    for (const z of [-6, -2.5, 1, 4.5]) F("bookcaseClosedDoors", -15.4, z, E, { r: 1 });
    for (const z of [-5, -1.5, 2, 5.5]) F("bookcaseClosedDoors", 15.4, z, W, { r: 1 });
    F("bench", 9, -8, N);
    F("lampSquareFloor", -14, -9.2, N);
    F("lampSquareFloor", 14, -9.2, N);
    F("trashcan", 14.8, 9.2, N);
  } else if (id == "housein") {
    const [hx, hz] = HOUSE.hb,
      r = rng((HOUSE.cur ? HOUSE.cur.seed : 7) ^ 0x77);
    F("bedSingle", -hx + 2.2, -hz + 2.6, N, { r: 1.4 });
    F("cabinetBedDrawerTable", -hx + 3.9, -hz + 1.4, N);
    F("kitchenFridge", -hx + 1.3, hz - 1.3, S, { r: 0.9 });
    F("kitchenCabinet", -hx + 3, hz - 1.2, S, { r: 0.8 });
    F("kitchenCabinet", -hx + 4.7, hz - 1.2, S, { r: 0.8 });
    if (r() < 0.6) {
      F("table", -1, 0, N, { r: 1 });
      F("chair", -1, -1.5, N);
      F("chair", -1, 1.5, S);
    }
    if (hx >= 10) F("bookcaseClosedDoors", hx - 4, hz - 1.2, S, { r: 1 });
    F("bookcaseOpen", 2, -hz + 1.2, N, { r: 0.9 });
    F("lampSquareFloor", hx - 1.5, hz - 1.5, S);
    F("trashcan", hx - 1.5, -hz + 1.5, N);
  } else if (id == "cryoin") {
    F("desk", -10.8, 0, E, { r: 1 });
    F("computerScreen", -10.8, 0, E, { y: 0.75, s: 1.8 });
    F("chairDesk", -9.3, 0, W);
    F("kitchenFridge", -11.3, -6.9, E, { r: 0.9 });
    F("lampRoundFloor", -11.3, 6.8, N);
    F("lampRoundFloor", 11.3, -6.8, N);
    F("bench", 5, 7.2, S);
    F("pottedPlant", 6.5, -7.2, N);
    F("trashcan", 10.5, 7, N);
    F("bookcaseClosed", 3.2, -7.6, N, { r: 1 });
    F("bookcaseClosed", 5.2, -7.6, N, { r: 1 });
  }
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
        obI(o, p.x, p.z)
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
        const k = (m - d) / 2 / d;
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
  setW(l[(l.indexOf(GUN.cur) + 1) % l.length]);
}
addEventListener("keydown", (e) => {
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
  "display:none;position:fixed;right:300px;bottom:calc(env(safe-area-inset-bottom,0px) + 40px);width:62px;height:62px;border-radius:50%;background:var(--ac);color:#2a1b45;font-size:17.5px;border:0;z-index:5";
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
    "#bt{position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);display:flex;flex-direction:row-reverse;align-items:flex-end;gap:6px;z-index:5;pointer-events:none}#bt button{position:static!important;width:clamp(56px,max(14vh,9vw),130px)!important;height:clamp(56px,max(14vh,9vw),130px)!important;min-height:0!important;border-radius:50%!important;font-size:clamp(14px,max(2.4vh,1.5vw),23px)!important;line-height:1.1!important;padding:0!important;pointer-events:auto;right:auto!important;bottom:auto!important}#bt #hit{width:clamp(84px,max(21vh,13vw),190px)!important;height:clamp(84px,max(21vh,13vw),190px)!important;font-size:clamp(20px,max(3.5vh,2.4vw),38px)!important}#bt button{opacity:.78}";  // a little see-through: the held tool shows under the buttons
  document.head.appendChild(st);
  const bt = document.createElement("div");
  bt.id = "bt";
  for (const id of ["hit", "sw", "hd", "med", "exv", "land"]) {
    const b = document.getElementById(id);
    if (b) bt.appendChild(b);
  }
  document.body.appendChild(bt);
}
const FX = [],
  TRC = [],
  fxG = new THREE.BoxGeometry(0.1, 0.1, 0.1),
  FXM = {};
function sprayPuff(x, y, z) {
  const mt = FXM.spw || (FXM.spw = M(0xffffff, 0xffffff));
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(fxG, mt);
    m.position.set(x, y, z);
    scene.add(m);
    FX.push({
      m,
      vx: (Math.random() - 0.5) * 10,
      vy: Math.random() * 2,
      vz: (Math.random() - 0.5) * 10,
      t: 0.4,
      k: 10,
    });
  }
}
function sparks(x, y, z, c, n) {
  const mt = FXM[c] || (FXM[c] = M(c, c));
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(fxG, mt);
    m.position.set(x, y, z);
    scene.add(m);
    FX.push({
      m,
      vx: (Math.random() - 0.5) * 5,
      vy: Math.random() * 4 + 1,
      vz: (Math.random() - 0.5) * 5,
      t: 0.4,
    });
  }
}
const HFW = new THREE.Color(1, 1, 1);
function hitFx(f, kill) {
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
  f.fl = 0.18;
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
  for (let i = FX.length - 1; i >= 0; i--) {
    const p = FX[i];
    p.t -= dt;
    if (p.t <= 0) {
      scene.remove(p.m);
      FX.splice(i, 1);
      continue;
    }
    p.vy -= 14 * dt;
    p.m.position.x += p.vx * dt;
    p.m.position.y = Math.max(0.05, p.m.position.y + p.vy * dt);
    p.m.position.z += p.vz * dt;
    p.m.scale.setScalar((p.t / 0.4 + 0.2) * (p.k || 1));
  }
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
  const k = lh * 0.04 * (t == "shotgun" ? 1.7 : t == "pistol" ? 5 : 1);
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
    R0 = sh ? 45 : rf ? 70 : 35;
  let hits = [];
  for (const f of foes) {
    if (f.dead) continue;
    const dx = f.m.position.x - pl.position.x,
      dz = f.m.position.z - pl.position.z,
      al = dx * fx + dz * fz;
    if (al < 0.3 || al > R0) continue;
    const perp = Math.abs(dx * fz - dz * fx),
      rad = (sh ? 1.5 + al * 0.35 : 1.1 + al * 0.05) * Math.max(1, f.m.scale.x);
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
    f.vx = fx * (sh ? 10 : rf ? 5 : 3);
    f.vz = fz * (sh ? 10 : rf ? 5 : 3);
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
    bd = 2.6;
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

// ---- drone ----
const DR = { m: null, fire: 10, wait: 0, wa: null, ang: 0, t: 0, leave: 0, beam: null, flash: 0 };
function mkDrone() {
  if (!kmodels["ap-ufo"]) return mkDroneOld();
  const o = G(),
    c = kmodels["ap-ufo"].clone(true),
    w = G();
  c.traverse((q) => {
    if (q.isMesh) q.frustumCulled = false;
  });
  c.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(c),
    sz = b.getSize(new THREE.Vector3()),
    ct = b.getCenter(new THREE.Vector3());
  c.position.sub(ct);
  w.add(c);
  w.scale.setScalar(3.8 / Math.max(sz.x, sz.z, 0.01));
  o.add(w);
  const hh = (sz.y * w.scale.x) / 2;
  o.userData.eye = A(o, Ic(0.3), 0xff2a2a, 0, -hh - 0.1, 0, 0xff0000);
  o.userData.rs = [];
  o.userData.sp = w;
  return hillKind(o, "HRIG"); // (17d)
}
function mkDroneOld() {
  const o = G();
  A(o, Cy(1.1, 1.4, 0.6, 10), 0x3a3f48, 0, 0, 0);
  A(o, Bx(0.6, 0.4, 1.6), 0x2a2d33, 0, -0.3, 0);
  o.userData.eye = A(o, Ic(0.35), 0xff2a2a, 0, -0.4, 0.9, 0xff0000);
  const rs = [];
  for (const [x, z] of [
    [1.6, 1.6],
    [-1.6, 1.6],
    [1.6, -1.6],
    [-1.6, -1.6],
  ]) {
    A(o, Cy(0.12, 0.12, 0.8, 5), 0x555a64, x, 0.1, z);
    const r = A(o, Cy(0.9, 0.9, 0.05, 10), 0x9aa0ac, x, 0.55, z);
    r.material.transparent = true;
    r.material.opacity = 0.5;
    rs.push(r);
  }
  o.userData.rs = rs;
  return o;
}
function drBanner(t) {
  let e = document.getElementById("drt");
  if (!e) {
    e = document.createElement("div");
    e.id = "drt";
    e.id = "drt";
    e.style.cssText =
      "position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);transform:translateX(-50%);z-index:7;background:rgba(160,20,20,.85);color:#fff;font:700 var(--th)/50px sans-serif;height:50px;box-sizing:border-box;padding:0 16px;border-radius:14px;display:none;pointer-events:none;white-space:nowrap";
    document.body.appendChild(e);
  }
  if (t) {
    e.textContent = t;
    const c = document.getElementById("crt");
    e.style.top = "calc(env(safe-area-inset-top,0px) + " + (c && c.style.display != "none" ? 66 : 10) + "px)";
    e.style.display = "block";
  } else e.style.display = "none";
}
const _drv = new THREE.Vector3();
const DRONEK = 10; // kills within 1 km that call the drone
function droneKill() {
  drBanner("");
  if (DR.m) {
    scene.remove(DR.m);
    DR.m = null;
  }
  if (DR.beam) {
    scene.remove(DR.beam);
    DR.beam = null;
  }
  KILLP.length = 0;
  KILLS = 0;
  DR.leave = 0;
  DR.wait = 0;
  DR.wa = null;
}
const DRM = 3; // m a drone keeps from walls and trunks
// the obstacles a drone flies round: trees, and everything big but buildings (those: FPR)
function drOb(o, x, z) {
  if (o.v || obI(o, x, z)) return false;
  return o.n ? o.n.type == "wood" && !(o.n.t > 0) : o.r >= 1.4;
}
// out of every building's footprint and off every tree
function droneAvoid(p) {
  for (const r of FPR) {
    if (!r.g.parent) continue;
    const cx = r.g.position.x + r.lx,
      cz = r.g.position.z + r.lz,
      ex = r.hx + DRM,
      ez = r.hz + DRM,
      qx = p.x - cx,
      qz = p.z - cz;
    if (Math.abs(qx) >= ex || Math.abs(qz) >= ez) continue;
    if (ex - Math.abs(qx) < ez - Math.abs(qz)) p.x = cx + Math.sign(qx || 1) * ex;
    else p.z = cz + Math.sign(qz || 1) * ez;
  }
  for (const o of obstacles) {
    const mm = o.r + DRM,
      qx = p.x - o.x,
      qz = p.z - o.z;
    if (qx > mm || qx < -mm || qz > mm || qz < -mm || !drOb(o, p.x, p.z)) continue;
    const od = Math.hypot(qx, qz);
    if (od < mm && od > 0.001) {
      p.x = o.x + (qx / od) * mm;
      p.z = o.z + (qz / od) * mm;
    }
  }
}
const _drt = { x: 0, z: 0 },
  _dra = { x: 0, z: 0 };
// the drone has weight (the user, 31.12.2026: "it changes its way more softly"): the speed it wants comes in over DRV.A (a sixth of a
// second for two thirds of it, at most DRV.M m/s more in a second), so it speeds up, brakes and turns in a curve. Before, it took the new way in one frame
const DRV = { A: 6, M: 70 };
function drMove(m, wx, wz, dt) {
  const u = m.userData,
    k = 1 - Math.exp(-dt * DRV.A);
  let ax = (wx - (u.vx || 0)) * k,
    az = (wz - (u.vz || 0)) * k;
  const l = Math.hypot(ax, az),
    q = l > DRV.M * dt ? (DRV.M * dt) / l : 1;
  u.vx = (u.vx || 0) + ax * q;
  u.vz = (u.vz || 0) + az * q;
  m.position.x += u.vx * dt;
  m.position.z += u.vz * dt;
}
// one step of at most st metres towards (tx, tz), round the buildings (by their corners) and the trees in the way
function drGo(m, tx, tz, st, dt) {
  const p = m.position,
    u = m.userData;
  _drt.x = tx;
  _drt.z = tz;
  droneAvoid(_drt); // a goal inside a house: the spot beside it
  {
    // hardly any nearer for 1.5 s (a row of houses without a gap): up and over the roofs, straight to the goal
    const gx = _drt.x - p.x,
      gz = _drt.z - p.z,
      g = Math.hypot(gx, gz);
    if (u.over) {
      if (g < 2) u.over = 0;
      else if (p.y > 15) {
        const s = Math.min(g, Math.max(st, 14 * dt)) / (dt || 1);
        drMove(m, (gx / g) * s, (gz / g) * s, dt);
      } else drMove(m, 0, 0, dt);
      if (u.over) return;
    }
    u.pt = (u.pt || 0) + dt;
    if (u.pt > 1.5) {
      if (g > 5 && u.px !== undefined && Math.hypot(p.x - u.px, p.z - u.pz) < 1.5) u.over = 1;
      u.pt = 0;
      u.px = p.x;
      u.pz = p.z;
    }
  }
  u.wt = (u.wt || 0) - dt;
  if (u.wt <= 0) {
    u.wt = 0.15;
    u.wp = fprWay(p.x, p.z, _drt.x, _drt.z, DRM - 0.2);
  }
  let dx = (u.wp ? u.wp[0] : _drt.x) - p.x,
    dz = (u.wp ? u.wp[1] : _drt.z) - p.z,
    d = Math.hypot(dx, dz);
  if (d < 0.01) return drMove(m, 0, 0, dt);
  if (u.wp) {
    st = Math.max(st, 16 * dt); // (round a house: no slowing down at its corner)
    if (d < 1.5) u.wt = 0;
  }
  dx /= d;
  dz /= d;
  // the nearest tree on the way: past it on the side that is closer, keeping to that side
  let bo = null,
    bt = Math.min(10, d),
    bl = 0;
  for (const o of obstacles) {
    const qx = o.x - p.x,
      qz = o.z - p.z;
    if (qx > 16 || qx < -16 || qz > 16 || qz < -16) continue;
    const t = qx * dx + qz * dz,
      lat = qx * dz - qz * dx;
    if (t < 0 || t > bt || Math.abs(lat) > o.r + DRM + 0.3 || !drOb(o, p.x, p.z)) continue;
    bo = o;
    bt = t;
    bl = lat;
  }
  if (bo) {
    if (!u.sd) u.sd = bl > 0 ? -1 : 1;
    u.sdT = 0.4;
    const k = 1.4 * Math.max(0.2, 1 - Math.max(0, bt - bo.r - DRM) / 7),
      nx = dx + dz * u.sd * k,
      nz = dz - dx * u.sd * k,
      l = Math.hypot(nx, nz);
    dx = nx / l;
    dz = nz / l;
  } else if ((u.sdT = (u.sdT || 0) - dt) <= 0) u.sd = 0;
  const s = Math.min(d, st) / (dt || 1);
  drMove(m, dx * s, dz * s, dt);
  // too near a wall or a trunk: gently out of there (12 m/s at most), and no longer towards it; it used to jump out in one frame
  _dra.x = p.x;
  _dra.z = p.z;
  droneAvoid(_dra);
  const ox = _dra.x - p.x,
    oz = _dra.z - p.z,
    ol = Math.hypot(ox, oz);
  if (ol > 1e-4) {
    const f = Math.min(ol, 12 * dt) / ol,
      vn = Math.min(0, (u.vx * ox + u.vz * oz) / ol) * (1 - Math.exp(-dt * 14));
    p.x += ox * f;
    p.z += oz * f;
    u.vx -= (vn * ox) / ol;
    u.vz -= (vn * oz) / ol;
  }
}
// near a shot (DRS seconds before and after it) the drone turns slowly on the spot, one turn in 9 s; else it faces the hero
const DRS = 3;
function drTurn(m, dt, slow) {
  const u = m.userData,
    a = Math.atan2(pl.position.x - m.position.x, pl.position.z - m.position.z) - m.rotation.y,
    w = slow ? 0.7 : Math.max(-2, Math.min(2, Math.atan2(Math.sin(a), Math.cos(a)) * 3));
  u.w = (u.w || 0) + (w - (u.w || 0)) * Math.min(1, dt * 3); // speeds up and slows down smoothly
  m.rotation.y += u.w * dt;
}
// no drone for the kills: in the plane, while the ship's bomb counts down (13) and after it is destroyed
// the drones belong to the ship (the user, 25.12.2026): once it is destroyed (14) there are none at all, whoever sends them
const shipGone = () => Q.s >= 14;
function droneUpd(dt) {
  drSeen();
  if (shipGone()) {
    const U = window.UNL;
    if (U && U.t_drone != 2) U.t_drone = 2; // (the drill can not be done any more: the energy drink recipe is open)
    if (RV.on) {
      rvEnd();
      drBanner("");
    }
  }
  if (FLYING || Q.s == 13 || shipGone()) {
    if (DR.m) droneKill();
    return;
  }
  const px = pl.position.x,
    pz = pl.position.z,
    hid = pIn(px, pz) || cloakOn(),
    sn = NESTS.find((n) => n.id == "ship"),
    // the ship has its own drone within 1 km (ZN), a destroyed nest too (RV); a living monster nearby is enough
    nearShip = (sn && sn.alive && Math.hypot(px - sn.x, pz - sn.z) < 1000) || RV.on || bossNear();
  KILLS = 0;
  for (const k of KILLP) if (Math.hypot(k[0] - px, k[1] - pz) <= 1000) KILLS++;
  if (!DR.m) {
    if (KILLS >= DRONEK && !pIn(px, pz) && !nearShip) {
      const a = R() * 6.283;
      DR.m = mkDrone();
      {
        const dl = (R() - 0.5) * 1,
          f0 = -Math.sin(yaw),
          f1 = -Math.cos(yaw),
          ax = f0 * Math.cos(dl) - f1 * Math.sin(dl),
          az = f0 * Math.sin(dl) + f1 * Math.cos(dl);
        DR.m.position.set(px + ax * 700, 30, pz + az * 700);
      }
      scene.add(DR.m);
      DR.fire = 10;
      DR.leave = 0;
      DR.t = 0;
      DR.ang = a;
      DR.ph = 0;
    }
    return;
  }
  const D = DR,
    m = D.m;
  D.t += dt;
  if (nearShip && !D.leave) {
    D.leave = 1;
    KILLP.length = 0;
    KILLS = 0;
  }
  // in a building (its rooms lie elsewhere on the map) or under the cloak: it looks for him 5 to 10 s, then flies away
  if (hid && !D.leave) {
    if (!drSearch(D, dt)) return;
    D.leave = 1;
    KILLP.length = 0;
    KILLS = 0;
    droneDone();
  }
  if (!D.leave && D.wait > 0) {
    drFound(D);
    D.ph = 1;
    D.fire = 10;
  }
  if (D.leave) {
    m.visible = true;
    drBanner("");
    lzOff(m);
    m.position.y += dt * 18;
    m.position.x += dt * 10;
    if (m.position.y > 90) droneKill();
    else if (D.beam) D.beam.visible = false;
    return;
  }
  if (!D.ph) {
    const [tx, ty, tz] = drGoal(D.t),
      dd = Math.max(0.01, Math.hypot(tx - m.position.x, tz - m.position.z));
    drGo(m, tx, tz, 30 * dt, dt);
    m.position.y = Math.max(m.userData.over ? 18 : 0, ty + (30 - ty) * Math.min(1, dd / 300));
    drTurn(m, dt, 0);
    drBanner("DRONE INBOUND: " + Math.ceil(dd / 30) + " s");
    if (dd < 14) {
      D.ph = 1;
      D.fire = 10;
    }
    return;
  }
  drView(m, D.t, dt, D.fire < DRS || D.fire > 10 - DRS);
  D.fire -= dt;
  drBanner("DRONE LASER IN " + Math.max(0, Math.ceil(D.fire)) + " s");
  // laser: aiming for the last 1.5 s, then the shot (25f-laser.js)
  if (D.fire <= LZ.CHARGE && D.fire > 0) lzAim(m, 1 - D.fire / LZ.CHARGE);
  else lzOff(m);
  if (D.fire <= 0) {
    D.fire = 10;
    const sh = dSh();
    if (!sh) ((hp -= 100), (bleed = true));
    DIEBY = "drone";
    DIET = T;
    lzFire(m, !sh);
    ui();
    if (hp <= 0) die();
  }
}

// ---- shared by the three drones (this one, the nest revenge drone RV and the ship guard ZN) ----
// is the hero hidden in a building (the rooms lie elsewhere on the map)
function drIndoor() {
  return pIn(pl.position.x, pl.position.z);
}
// where a drone wants to be: 16 m along the camera's look (tilt included), a bit above the centre, swaying +-4 m
function drGoal(t) {
  cam.getWorldDirection(_drv);
  const hl = Math.hypot(_drv.x, _drv.z) || 1,
    fx = _drv.x / hl,
    fz = _drv.z / hl,
    lt = Math.sin(t * 0.6) * 4,
    tx = cam.position.x + fx * 16 - fz * lt,
    tz = cam.position.z + fz * 16 + fx * lt;
  return [tx, Math.max(H(tx, tz) + 3, cam.position.y + (_drv.y / hl) * 16 + 2 + Math.sin(t) * 0.3), tz];
}
// keeps drone m in view; it catches up fast, and very fast once it is more than ~35 deg off the view, but flies round
// trees and buildings on the way. slow: the slow turn around a shot
function drView(m, t, dt, slow) {
  const [tx, ty, tz] = drGoal(t),
    vx = m.position.x - cam.position.x,
    vy = m.position.y - cam.position.y,
    vz = m.position.z - cam.position.z,
    vl = Math.hypot(vx, vy, vz) || 1,
    off = (vx * _drv.x + vy * _drv.y + vz * _drv.z) / vl < 0.82, // cos 35 deg
    k = Math.min(1, dt * (off ? 4 : 2.2)), // (7 and 3 before it had weight: with that it would swing past its place)
    yy = m.userData.over ? Math.max(ty, 18) : ty,
    top = 40 + (DRIVE && VAN ? Math.abs(VAN.v) * 1.2 : 0); // m/s
  drGo(m, tx, tz, Math.min(top * dt, Math.hypot(tx - m.position.x, tz - m.position.z) * k), dt);
  const u = m.userData;
  u.vy = (u.vy || 0) + (((yy - m.position.y) * k) / (dt || 1) - (u.vy || 0)) * (1 - Math.exp(-dt * DRV.A));
  m.position.y += u.vy * dt;
  drTurn(m, dt, slow);
}
// ---- the hero is hidden (in a building or under the cloak): the drone does not give up at once. It comes to the place where it saw him last
// and circles there for 5 to 10 s (20 to 30 before: the user, 2.1.2027), round the house if he went into one, then it flies away; who shows himself before that is hunted on
// (the user, 1.1.2027; before, it flew away in the same moment). The same for all three drones ----
const DRW = { x: 0, z: 0, r: 9, b: null, on: 0 }; // where he was seen last; r: how wide the circle is; b: the building beside him
// each frame while there is a drone: where the hero is, as long as he is outside. The building is looked up before he goes in: in the same
// frame as he does, its place leaves the world
function drSeen() {
  if (drIndoor()) {
    if (!DRW.on && DRW.b) [DRW.x, DRW.z, DRW.r] = DRW.b;
    DRW.on = 1;
    return;
  }
  DRW.on = 0;
  DRW.r = 9;
  DRW.x = DRIVE && VAN ? VAN.x : pl.position.x;
  DRW.z = DRIVE && VAN ? VAN.z : pl.position.z;
  DRW.b = null;
  let bd = 14;
  for (const r of FPR) {
    if (!r.g.parent) continue;
    const x = r.g.position.x + r.lx,
      z = r.g.position.z + r.lz,
      d = Math.hypot(Math.max(0, Math.abs(DRW.x - x) - r.hx), Math.max(0, Math.abs(DRW.z - z) - r.hz));
    if (d < bd) (bd = d), (DRW.b = [x, z, Math.min(45, Math.hypot(r.hx, r.hz) + DRM + 2)]); // round its corners (a wide one: at most 45 m)
  }
}
// one frame of the search; D: the drone's state (D.m, D.wait = s left, D.wa = where on the circle). true: it gives up
function drSearch(D, dt) {
  const m = D.m,
    dx = m.position.x - DRW.x,
    dz = m.position.z - DRW.z,
    d = Math.hypot(dx, dz);
  lzOff(m);
  if (!(D.wait > 0)) (D.wait = 5 + R() * 5), (D.wa = null);
  m.visible = !drIndoor(); // (from a room one does not see it)
  if (D.wa == null) {
    // on its way: 30 m/s, the 5 to 10 s begin when it is there
    if (d > DRW.r + 12) {
      drGo(m, DRW.x, DRW.z, 30 * dt, dt);
      drBanner("Hidden: drone on its way");
    } else D.wa = Math.atan2(dx, dz);
  }
  const y = 13 + Math.sin(D.wait * 1.1) * 0.6;
  if (D.wa != null) {
    D.wait -= dt;
    D.wa += (11 / DRW.r) * dt; // 11 m/s round the circle
    drGo(m, DRW.x + Math.sin(D.wa) * DRW.r, DRW.z + Math.cos(D.wa) * DRW.r, 16 * dt, dt);
    drBanner("Hidden: drone circles " + Math.max(0, Math.ceil(D.wait)) + " s");
  }
  m.position.y += (Math.max(m.userData.over ? 18 : 0, D.wa == null ? Math.min(30, y + d * 0.06) : y) - m.position.y) * Math.min(1, dt * 1.5);
  // it looks about: a slow turn
  const u = m.userData;
  u.w = (u.w || 0) + (0.9 - (u.w || 0)) * Math.min(1, dt * 3);
  m.rotation.y += u.w * dt;
  if (D.wait > 0) return false;
  D.wa = null;
  D.wait = 0;
  m.visible = true;
  drBanner("");
  say("The drone lost you and flew away");
  return true;
}
// he is seen again (or nothing was searched)
function drFound(D) {
  if (!(D.wait > 0)) return;
  D.wait = 0;
  D.wa = null;
  if (D.m) D.m.visible = true;
  say("The drone found you!");
}
// flies up and to the side; true once it is gone (~5 s)
function drAway(m, dt) {
  m.position.y += dt * 18;
  m.position.x += dt * 10;
  return m.position.y > 90;
}

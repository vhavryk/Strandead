// ---- drone ----
const DR = { m: null, fire: 10, hide: 0, ang: 0, t: 0, leave: 0, beam: null, flash: 0 };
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
  return o;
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
      "position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);transform:translateX(-50%);z-index:7;background:rgba(160,20,20,.85);color:#fff;font:700 22.5px/50px sans-serif;height:50px;box-sizing:border-box;padding:0 16px;border-radius:14px;display:none;pointer-events:none;white-space:nowrap";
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
}
function droneAvoid(p) {
  // buildings: out of every footprint with 3 m to spare (it flies round them, never into them)
  if (typeof FPR != "undefined")
    for (const r of FPR) {
      if (!r.g.parent) continue;
      const cx = r.g.position.x + r.lx,
        cz = r.g.position.z + r.lz,
        ex = r.hx + 3,
        ez = r.hz + 3,
        qx = p.x - cx,
        qz = p.z - cz;
      if (Math.abs(qx) >= ex || Math.abs(qz) >= ez) continue;
      if (ex - Math.abs(qx) < ez - Math.abs(qz)) p.x = cx + Math.sign(qx || 1) * ex;
      else p.z = cz + Math.sign(qz || 1) * ez;
    }
  for (let it = 0; it < 2; it++)
    for (const o of obstacles) {
      if (o.n || o.v || o.r < 1.4 || obI(o, p.x, p.z)) continue;
      const qx = p.x - o.x,
        qz = p.z - o.z,
        mm = o.r + 3.2;
      if (qx > mm || qx < -mm || qz > mm || qz < -mm) continue;
      const od = Math.hypot(qx, qz);
      if (od < mm && od > 0.001) {
        p.x = o.x + (qx / od) * mm;
        p.z = o.z + (qz / od) * mm;
      }
    }
}
function droneUpd(dt) {
  if (FLYING || Q.s >= 13) {
    if (DR.m) droneKill();
    return;
  }
  const px = pl.position.x,
    pz = pl.position.z,
    hid = inInt(px, pz) || cloakOn(),
    nearShip = Math.hypot(px - SHIP.x, pz - SHIP.z) < 170;
  KILLS = 0;
  for (const k of KILLP) if (Math.hypot(k[0] - px, k[1] - pz) <= 1000) KILLS++;
  if (!DR.m) {
    if (KILLS >= DRONEK && !hid && !nearShip) {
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
      DR.hide = 0;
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
  // hiding loses the drone at once. Inside a building (the interior hall lies elsewhere on the map) it is simply
  // gone: it used to keep flying to 18 m ahead of the hero, i.e. into the room. Under the cloak it flies away
  const indoor = inInt(px, pz) || pIn(px, pz);
  if ((indoor || hid) && !D.leave) {
    // indoors (the room lies elsewhere on the map) or under the cloak: it stops following and flies away
    // from where it is, up and to the side (~5 s); seen by a hero who comes straight back out
    D.leave = 1;
    KILLP.length = 0;
    KILLS = 0;
    say("The drone lost you and flew away");
    droneDone();
  }
  D.hide = hid ? D.hide + dt : 0;
  if (D.leave) {
    drBanner("");
    lzOff(m);
    m.position.y += dt * 18;
    m.position.x += dt * 10;
    if (m.position.y > 90) droneKill();
    else if (D.beam) D.beam.visible = false;
    return;
  }
  // it stays in view: 16 m along where the camera looks (its tilt too), a little above the centre of the screen,
  // swaying +-4 m; it catches up fast, and very fast once it is more than ~35 deg off the view
  cam.getWorldDirection(_drv);
  const hl = Math.hypot(_drv.x, _drv.z) || 1,
    fx = _drv.x / hl,
    fz = _drv.z / hl,
    rx = -fz,
    rz = fx,
    lt = Math.sin(D.t * 0.6) * 4,
    tx = cam.position.x + fx * 16 + rx * lt,
    tz = cam.position.z + fz * 16 + rz * lt,
    ty = Math.max(H(tx, tz) + 3, cam.position.y + (_drv.y / hl) * 16 + 2 + Math.sin(D.t) * 0.3),
    vx = m.position.x - cam.position.x,
    vy = m.position.y - cam.position.y,
    vz = m.position.z - cam.position.z,
    vl = Math.hypot(vx, vy, vz) || 1,
    off = (vx * _drv.x + vy * _drv.y + vz * _drv.z) / vl < 0.82, // cos 35 deg
    k = Math.min(1, dt * (off ? 7 : 3));
  if (!D.ph) {
    const dx = tx - m.position.x,
      dz = tz - m.position.z,
      dd = Math.max(0.01, Math.hypot(dx, dz)),
      st = Math.min(dd, 30 * dt);
    m.position.x += (dx / dd) * st;
    m.position.z += (dz / dd) * st;
    m.position.y = ty + (30 - ty) * Math.min(1, dd / 300);
    droneAvoid(m.position);
    m.rotation.y = Math.atan2(dx, dz);
    drBanner("DRONE INBOUND: " + Math.ceil(dd / 30) + " s");
    if (dd < 14) {
      D.ph = 1;
      D.fire = 10;
    }
    return;
  }
  m.position.x += (tx - m.position.x) * k;
  m.position.z += (tz - m.position.z) * k;
  m.position.y += (ty - m.position.y) * k;
  droneAvoid(m.position);
  m.rotation.y = Math.atan2(px - m.position.x, pz - m.position.z);
  D.fire -= dt;
  drBanner(
    hid ? "Hidden: the drone is losing you" : "DRONE LASER IN " + Math.max(0, Math.ceil(D.fire)) + " s",
  );
  // laser: aiming for the last 1.5 s, then the shot (25f-laser.js)
  if (D.fire <= LZ.CHARGE && D.fire > 0 && !hid) lzAim(m, 1 - D.fire / LZ.CHARGE);
  else lzOff(m);
  if (D.fire <= 0) {
    D.fire = 10;
    if (!hid) {
      const sh = dSh();
      if (!sh) ((hp -= 100), (bleed = true));
      DIEBY = "drone";
      DIET = T;
      lzFire(m, !sh);
      ui();
      if (hp <= 0) die();
    }
  }
}

// ---- shared by the three drones (this one, the nest revenge drone RV and the ship guard ZN) ----
// is the hero hidden in a building (the rooms lie elsewhere on the map)
function drIndoor() {
  return inInt(pl.position.x, pl.position.z) || pIn(pl.position.x, pl.position.z);
}
// keeps drone m in view: 16 m along the camera's look (tilt included), a bit above the centre, swaying +-4 m
function drView(m, t, dt) {
  cam.getWorldDirection(_drv);
  const hl = Math.hypot(_drv.x, _drv.z) || 1,
    fx = _drv.x / hl,
    fz = _drv.z / hl,
    lt = Math.sin(t * 0.6) * 4,
    tx = cam.position.x + fx * 16 - fz * lt,
    tz = cam.position.z + fz * 16 + fx * lt,
    ty = Math.max(H(tx, tz) + 3, cam.position.y + (_drv.y / hl) * 16 + 2 + Math.sin(t) * 0.3),
    vx = m.position.x - cam.position.x,
    vy = m.position.y - cam.position.y,
    vz = m.position.z - cam.position.z,
    vl = Math.hypot(vx, vy, vz) || 1,
    off = (vx * _drv.x + vy * _drv.y + vz * _drv.z) / vl < 0.82,
    k = Math.min(1, dt * (off ? 7 : 3));
  m.position.x += (tx - m.position.x) * k;
  m.position.z += (tz - m.position.z) * k;
  m.position.y += (ty - m.position.y) * k;
  droneAvoid(m.position);
  m.rotation.y = Math.atan2(pl.position.x - m.position.x, pl.position.z - m.position.z);
}
// flies up and to the side; true once it is gone (~5 s)
function drAway(m, dt) {
  m.position.y += dt * 18;
  m.position.x += dt * 10;
  return m.position.y > 90;
}

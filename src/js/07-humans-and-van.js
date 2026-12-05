// ---- blocky humans + drivable van ----
let DRIVE = false,
  VAN = null,
  nearVanV = false,
  NEARV = null;
const VEH = [];
function hum(k, h, anim, ts) {
  const c = THREE.SkeletonUtils ? THREE.SkeletonUtils.clone(kmodels[k]) : kmodels[k].clone(true);
  c.traverse((o) => {
    if (o.isMesh) o.frustumCulled = false;
  });
  c.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(c),
    s = b.getSize(new THREE.Vector3());
  c.position.y -= b.min.y;
  const g = new THREE.Group();
  g.add(c);
  g.scale.setScalar(h / Math.max(s.y, 0.01));
  const cl = THREE.AnimationClip.findByName(kanim[k] || [], anim);
  if (cl) {
    const mx = new THREE.AnimationMixer(c),
      ac = mx.clipAction(cl);
    ac.time = R() * cl.duration;
    ac.timeScale = ts || 1;
    ac.play();
    mx.update(0);
    kmix.push(mx);
    g.userData.mx = mx;
    if (anim == "sit") {
      try {
        c.updateMatrixWorld(true);
        const sb = new THREE.Box3().setFromObject(c);
        if (isFinite(sb.min.y)) c.position.y -= sb.min.y;
      } catch (e) {}
    }
  }
  return g;
}
function enterVan() {
  VAN = NEARV;
  VAN.used = 1;
  USEDK[VAN.key] = 1;
  VAN.c = null;
  VAN.ob.c = null;
  DRIVE = true;
  yaw = VAN.th + Math.PI;
  pitch = 0;
  pl.position.set(VAN.x, 0, VAN.z);
  say(
    "Driving: stick/WASD moves the car where you look; drag to look around. Press the Exit button (or X) to get out.",
  );
}
function exitVan() {
  DRIVE = false;
  VAN.v = 0;
  pl.position.set(VAN.x - Math.cos(VAN.th) * 3.5, 0, VAN.z + Math.sin(VAN.th) * 3.5);
  yaw = VAN.th + Math.PI;
  pitch = 0;
}
function driveCam() {
  const V = VAN,
    f = -Math.sin(yaw) * Math.sin(V.th) - Math.cos(yaw) * Math.cos(V.th) >= 0 ? V.len * 0.48 : -V.len * 0.52;
  cam.position.set(V.x + Math.sin(V.th) * f, 1.9, V.z + Math.cos(V.th) * f);
  cam.rotation.set(Math.max(-1.2, Math.min(1.2, pitch)), yaw, 0);
}
function driveUpd(dt) {
  const V = VAN,
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    wr = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let ix = jx + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0),
    iz = jz + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  const l = Math.hypot(ix, iz);
  if (l > 1) {
    ix /= l;
    iz /= l;
  }
  const m = Math.min(1, l);
  let ref = 0,
    vt = 0,
    steer = false;
  if (m > 0.1) {
    const dx = c * ix + s * iz,
      dz = -s * ix + c * iz,
      diff = wr(Math.atan2(dx, dz) - V.th),
      cd = Math.cos(diff);
    if (cd < -0.35 && V.v < 4) {
      vt = -m * 12 * Math.min(1, -cd * 1.4);
      ref = wr(diff - Math.PI);
      steer = true;
    } else {
      vt = m * V.max * Math.max(0, cd);
      ref = diff;
      steer = cd >= -0.35;
    }
  }
  const turn = (2.4 * (0.4 + 0.6 * Math.min(1, Math.abs(V.v) / 8))) / (1 + Math.abs(V.v) / 25);
  if (steer) V.th += Math.max(-turn * dt, Math.min(turn * dt, ref));
  if (vt !== 0 && V.v * vt >= 0 && Math.abs(vt) > Math.abs(V.v)) {
    V.v += Math.sign(vt) * 4.5 * dt;
    if (Math.abs(V.v) > Math.abs(vt)) V.v = vt;
  } else {
    const dv = (m > 0.1 ? 10 : 6) * dt,
      tg = V.v * vt > 0 ? vt : 0;
    V.v = V.v > tg ? Math.max(tg, V.v - dv) : Math.min(tg, V.v + dv);
  }
  V.x += Math.sin(V.th) * V.v * dt;
  V.z += Math.cos(V.th) * V.v * dt;
  for (const o of obstacles) {
    if (
      (o.v && (!o.v.visible || o.v.position.y < -5)) ||
      o === V.ob ||
      o.v ||
      (o.n && (o.n.t > 0 || o.n.type != "wood")) ||
      (o.I === undefined ? (o.I = inInt(o.x, o.z)) : o.I)
    )
      continue;
    const dx = V.x - o.x,
      dz = V.z - o.z,
      d = Math.hypot(dx, dz),
      mm = o.r + V.len * 0.42;
    if (d < mm && d > 0) {
      LASTHIT = o;
      LASTT = T;
      if (o.n && Math.abs(V.v) > 7) {
        knockTree(o.n);
        V.v *= 0.85;
      } else {
        V.x = o.x + (dx / d) * mm;
        V.z = o.z + (dz / d) * mm;
        V.v *= 0.55;
      }
    }
  }
  V.g.position.set(V.x, 0, V.z);
  V.g.rotation.y = V.th;
  V.ob.x = V.x;
  V.ob.z = V.z;
  const spin = (V.v * dt) / (0.3 * V.k),
    sa = steer ? Math.max(-0.5, Math.min(0.5, ref * 0.6)) * (V.v < 0 ? -1 : 1) : 0;
  for (const w of V.wl) {
    w.sp.rotation.x += spin;
    if (w.front) w.p.rotation.y = sa;
  }
  pl.position.set(V.x, 0, V.z);
  if (Math.abs(V.v) > 8) {
    const rr = V.len * 0.55 * (V.len * 0.55);
    for (const f of foes) {
      if (f.dead) continue;
      const dx = f.m.position.x - V.x,
        dz = f.m.position.z - V.z;
      if (dx * dx + dz * dz < rr) {
        f.hp -= Math.abs(V.v) > 13 ? 6 : 3;
        f.vx = dx * 3;
        f.vz = dz * 3;
        if (f.hp <= 0) {
          f.dead = 10;
          f.m.visible = false;
          if (f.boss) bossDown(f);
          else warKill(f);
          KILLP.push([f.m.position.x, f.m.position.z]);
          if (KILLP.length > 40) KILLP.shift();
          ui();
        }
      }
    }
  }
}

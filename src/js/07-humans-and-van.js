// ---- blocky humans + drivable van ----
let DRIVE = false,
  VAN = null,
  nearVanV = false,
  NEARV = null;
const VEH = [],
  PB = { L: [], M: new Map() }; // the pieces of all people, drawn in batches (25u-people-batch.js)
// survivor height 1.75..2.2 m from a position/seed hash (no world RNG used)
function survH(a, b) {
  const v = Math.sin(a * 12.9898 + (b || 0) * 78.233 + 1.7) * 43758.5453;
  return 1.75 + 0.45 * (v - Math.floor(v));
}
function hum(k, h, anim, ts) {
  h *= 1.3; // every person in the game is 30% taller
  const c = THREE.SkeletonUtils ? THREE.SkeletonUtils.clone(kmodels[k]) : kmodels[k].clone(true);
  if (typeof pfaceAdd == "function") pfaceAdd(c); // a scared mouth, shown when aliens are near (25v)
  c.traverse((o) => {
    if (o.isMesh) {
      o.frustumCulled = false;
      if (!o.isSkinnedMesh && !Array.isArray(o.material)) {
        o.layers.set(31); // drawn by the batches, not on its own (25u)
        o.__pb = 0;
        PB.L.push(o);
      }
    }
  });
  c.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(c),
    s = b.getSize(new THREE.Vector3());
  c.position.y -= b.min.y;
  const g = new THREE.Group();
  g.userData.mk = k;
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
  VAN.yr = 0;
  CAMF.k = 1;
  CAMF.side = 1;
  yaw = VAN.th + Math.PI;
  pitch = 0;
  pl.position.set(VAN.x, 0, VAN.z);
  say(
    "Driving: stick/WASD moves the car where you look; drag to look around. Press the Exit button (or X) to get out.",
  );
}
// the hero gets out of a car or the plane at (x, z): to the nearest free place, r0 to 10 m away (the user, 19.12.2026). Free = no obstacle,
// no building, no water; first those with no wall between, the side of the door (right of h) before the others at the same distance
function outOf(x, z, h, r0, own) {
  const L = obstacles.filter((o) => o !== own && Math.abs(o.x - x) < 14 + (o.r || 0) && Math.abs(o.z - z) < 14 + (o.r || 0) && !(o.v && (!o.v.visible || o.v.position.y < -5)) && !(o.n && o.n.t > 0) && !obHall(o)),
    free = (a, b) =>
      !inWater(a, b) &&
      !L.some((o) => Math.hypot(o.x - a, o.z - b) < (o.r || 0) + 0.6) &&
      !FPR.some((q) => q.g.parent && Math.abs(q.g.position.x + q.lx - a) < q.hx + 0.8 && Math.abs(q.g.position.z + q.lz - b) < q.hz + 0.8);
  for (const wall of [true, false])
    for (let r = r0; r <= 10; r += 0.5)
      for (let i = 0; i < 24; i++) {
        const k = h + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12),
          a = x + Math.cos(k) * r,
          b = z - Math.sin(k) * r;
        if (free(a, b) && !(wall && aimWall(x, z, a, b))) return pl.position.set(a, 0, b);
      }
  pl.position.set(x + Math.cos(h) * r0, 0, z - Math.sin(h) * r0);
}
function exitVan() {
  DRIVE = false;
  VAN.v = 0;
  outOf(VAN.x, VAN.z, VAN.th + Math.PI, 3, VAN.ob);
  yaw = VAN.th + Math.PI;
  pitch = 0;
}
// The camera sits at the front bumper, or at the back one when you look back. Looking straight to the side (the stick
// held fully left/right) it used to flip between them on every small move: now it changes ends only ~15 degrees past
// the side, and glides there in 0.25 s. k: 1 = front, 0 = back.
const CAMF = { k: 1, side: 1 };
function driveCam(dt = 0.016) {
  const V = VAN,
    look = -Math.sin(yaw) * Math.sin(V.th) - Math.cos(yaw) * Math.cos(V.th);
  if (look > 0.25) CAMF.side = 1;
  else if (look < -0.25) CAMF.side = 0;
  CAMF.k = CAMF.side ? Math.min(1, CAMF.k + dt / 0.25) : Math.max(0, CAMF.k - dt / 0.25);
  const f = V.len * (CAMF.k * CAMF.k * (3 - 2 * CAMF.k) - 0.52);
  cam.position.set(V.x + Math.sin(V.th) * f, 1.9, V.z + Math.cos(V.th) * f);
  cam.rotation.set(Math.max(-1.2, Math.min(1.2, pitch)), yaw, 0);
}
const CARFLY = [];
function carFlyUpd(dt) {
  for (let i = CARFLY.length - 1; i >= 0; i--) {
    const a = CARFLY[i],
      m = a.f.m,
      p = m.position;
    a.t += dt;
    a.vy -= 24 * dt;
    p.x += a.vx * dt;
    p.y += a.vy * dt;
    p.z += a.vz * dt;
    m.rotation.x += 9 * dt;
    m.rotation.z += 7 * dt;
    if ((a.t > 0.25 && p.y <= H(p.x, p.z) + 0.2) || a.t > 1.6) {
      m.visible = false;
      m.rotation.x = m.rotation.z = 0;
      boom(p.x, p.z, null, 1.2);
      for (const g of foes)
        if (g.dead <= 0 && Math.hypot(g.m.position.x - p.x, g.m.position.z - p.z) < 3.5) {
          g.hp -= 4;
          if (g.hp <= 0 && !g.boss) {
            g.hp = 0;
            g.dead = 10;
            g.m.visible = false;
            dropFor(g);
          }
        }
      CARFLY.splice(i, 1);
    }
  }
}
// car condition: every enemy knocked down costs 5% and darkens the car more; low = blinks black, 0 = wrecked
// amt: the share of condition lost (a monster or a person 12%, a building 30%, a tree 2%, a rock 1%)
function carHurt(V, amt = 0.12) {
  const was = V.hp ?? 1;
  V.hp = Math.max(0, Math.round((was - amt) * 100) / 100);
  if (V.hp <= 0.2 && V.bx === undefined) {
    V.bx = T + 60;
    say("The car is about to blow up! Get away from it - 60 s");
  } else if (V.hp <= 0) {
    V.v = 0;
    say("The car is wrecked! Get out - it will not drive again");
  } else say("Car condition: " + Math.round(V.hp * 100) + "%");
}
// the blast of a car: its damage and the jolt of the screen fall in a straight line to nothing at CARBR metres
const CARBR = 50;
function carBoom(v) {
  v._ex = 1;
  v.hp = 0;
  v.bx = undefined;
  const inCar = DRIVE && VAN == v,
    d = inCar ? 0 : Math.hypot(pl.position.x - v.x, pl.position.z - v.z);
  const s0 = SHK;
  boom(v.x, v.z, 0xff7a1c, 2.6);
  SHK = Math.max(s0, 0.6 * (1 - d / CARBR)); // (in place of the jolt of boom)
  v.v = 0;
  if (inCar) exitVan();
  for (const f of foes) {
    if (f.dead) continue;
    const fd = Math.hypot(f.m.position.x - v.x, f.m.position.z - v.z);
    if (fd >= CARBR) continue;
    f.hp -= 200 * (1 - fd / CARBR);
    if (f.hp <= 0) {
      f.hp = 0;
      f.dead = 10;
      f.m.visible = false;
      if (f.boss) bossDown(f);
      else dropFor(f);
      KILLP.push([f.m.position.x, f.m.position.z]);
      if (KILLP.length > 40) KILLP.shift();
    }
  }
  if (DYING || INF || d >= CARBR) return;
  let dm = Math.round(200 * (1 - d / CARBR));
  if (gear.shield > 0) {
    gear.shield = 0;
    dm = Math.round(dm / 2);
    try {
      shFx();
    } catch (e) {}
  }
  DIEBY = "carboom";
  DIET = T;
  hp -= dm;
  bleed = true;
  say("The car exploded: -" + dm + " health");
  ui();
  if (hp <= 0) die();
}
function carMats(v) {
  if (v._mt) return v._mt;
  v._mt = [];
  v.g.traverse((o) => {
    if (!o.isMesh) return;
    const one = (mt) => {
      const c = mt.clone();
      v._mt.push([c, c.color ? c.color.clone() : null]);
      return c;
    };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
  });
  return v._mt;
}
function carVig() {
  let e = document.getElementById("cvig");
  if (!e) {
    e = document.createElement("div");
    e.id = "cvig";
    e.style.cssText =
      "position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;will-change:opacity;transform:translateZ(0);display:none;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 38%,rgba(0,0,0,.95) 100%)";
    document.body.appendChild(e);
  }
  // no dark screen any more: the car icon in the health panel blackens instead (see tdirUpd)
  if (e.style.display != "none") e.style.display = "none";
  return;
  const h = DRIVE && VAN ? (VAN.hp ?? 1) : 1;
  // the dark screen edges only when the car is badly hurt (30% and less): a full-screen layer over the game costs
  // a lot of FPS on phones, so it is not shown for light damage any more (the car itself still darkens)
  let o = h > 0.3 ? 0 : 0.45 + 0.55 * (1 - h / 0.3);
  if (h > 0 && h <= 0.3) o *= 0.6 + 0.4 * Math.sin(T * 7);
  // touch the style only when it changes visibly (every write re-composites the full-screen layer)
  const q = Math.round(o * 20) / 20;
  if (e._o === q) return;
  e._o = q;
  e.style.display = q > 0 ? "block" : "none";
  e.style.opacity = q;
}
// smoke from the bonnet from 40% down, thicker and darker towards 0%
const CSM = { list: [], tex: null, dt: 0 };
function carSmoke(v) {
  const k = Math.min(1, (0.4 - v.hp) / 0.4); // 0 at 40%, 1 at 0%
  v._sm = (v._sm || 0) + CSM.dt * (2 + 14 * k);
  if (!CSM.tex) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d"),
      gr = x.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    CSM.tex = new THREE.CanvasTexture(c);
  }
  while (v._sm >= 1 && CSM.list.length < 80) {
    v._sm -= 1;
    const g = v.g,
      h = g.rotation.y,
      sh = 0.75 - 0.6 * k,
      sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: CSM.tex, color: new THREE.Color(sh, sh, sh), transparent: true, depthWrite: false, opacity: 0.5 + 0.35 * k }));
    const fo = (v.len || 4) * 0.36; // over the bonnet
    sp.position.set(g.position.x + Math.sin(h) * fo + (Math.random() - 0.5) * 0.6, g.position.y + 1.3, g.position.z + Math.cos(h) * fo + (Math.random() - 0.5) * 0.6);
    sp.scale.setScalar(0.6 + 0.6 * k);
    scene.add(sp);
    CSM.list.push({ sp, t: 0, life: 1.6 + 1.2 * k, o0: sp.material.opacity, g: 0.9 + 1.4 * k, vx: (Math.random() - 0.5) * 0.4, vz: (Math.random() - 0.5) * 0.4 });
  }
  if (v._sm > 1) v._sm = 1;
}
function carSmokeUpd(dt) {
  CSM.dt = dt;
  for (let i = CSM.list.length - 1; i >= 0; i--) {
    const q = CSM.list[i];
    q.t += dt;
    const u = q.t / q.life;
    if (u >= 1) {
      scene.remove(q.sp);
      q.sp.material.dispose();
      CSM.list.splice(i, 1);
      continue;
    }
    q.sp.position.y += (1.4 + 0.8 * u) * dt;
    q.sp.position.x += q.vx * dt;
    q.sp.position.z += q.vz * dt;
    q.sp.scale.setScalar(q.sp.scale.x + q.g * dt);
    q.sp.material.opacity = q.o0 * (1 - u);
  }
}
function carFx() {
  carVig();
  for (const v of VEH) {
    if (v.bx !== undefined && !v._ex) {
      const left = v.bx - T;
      if (left <= 0) carBoom(v);
      else if (DRIVE && VAN == v && Math.floor(left) != v._lf && left < 11) {
        v._lf = Math.floor(left);
        if (v._lf == 10 || v._lf <= 5) say("Explosion in " + (v._lf + 1) + " s");
      }
    }
    if (v.hp !== undefined && v.hp <= 0.4 && v.g && v.g.visible && !v._ex) carSmoke(v);
    if (v.hp === undefined || v.hp >= 1 || !v.g || !v.g.visible) continue;
    const mt = carMats(v);
    // the more damaged, the darker; at 0% black
    let k = v._ex ? 0.03 : 0.04 + 0.96 * v.hp;
    for (const [m, c0] of mt) if (c0) m.color.copy(c0).multiplyScalar(k);
    if (v.hp <= 0 && !v._wr) {
      v._wr = 1;
      const w = v.g.children[0];
      w.rotation.z = 0.09;
      w.rotation.x = -0.05;
      w.position.y = -0.12;
      for (const q of v.wl) if (q.front) q.p.rotation.z = 0.35;
    }
  }
}
// top speed of car V: damage takes off at most half (was in proportion: at 28% condition a car topped out at
// 50 km/h, slower than the hero running with the energy drink at 65 km/h)
function vMax(V) {
  return V.max * (0.5 + 0.5 * Math.max(0, Math.min(1, V.hp ?? 1)));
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
  const m = Math.min(1, l),
    // throttle: full from 60% stick (on a phone the thumb rarely reaches the rim: at half the stick the car
    // used to run at half its top speed), nothing below 10%
    gas = Math.max(0, Math.min(1, (m - 0.1) / 0.5));
  let ref = 0,
    vt = 0,
    steer = false;
  if (m > 0.1) {
    const dx = c * ix + s * iz,
      dz = -s * ix + c * iz,
      diff = wr(Math.atan2(dx, dz) - V.th),
      cd = Math.cos(diff);
    if (cd < -0.35 && V.v < 4) {
      vt = -gas * vMax(V) * Math.min(1, -cd * 1.4);
      ref = wr(diff - Math.PI);
      steer = true;
    } else {
      vt = gas * vMax(V) * Math.max(0, cd);
      ref = diff;
      steer = cd >= -0.35;
    }
  }
  const turn = (2.4 * (0.4 + 0.6 * Math.min(1, Math.abs(V.v) / 8))) / (1 + Math.abs(V.v) / 25);
  // smooth steering: the turn rate V.yr (rad/s) builds up and fades over ~0.2 s instead of switching on and off, and
  // a stick tremble within 2 degrees does nothing
  const off = steer ? Math.sign(ref) * Math.max(0, Math.abs(ref) - 0.035) : 0,
    yrT = Math.max(-turn, Math.min(turn, off * 5)),
    yrD = (turn / 0.2) * dt,
    yr0 = V.yr || 0;
  V.yr = yr0 + Math.max(-yrD, Math.min(yrD, yrT - yr0));
  V.th += V.yr * dt;
  if (vt !== 0 && V.v * vt >= 0 && Math.abs(vt) > Math.abs(V.v)) {
    V.v += Math.sign(vt) * 6.75 * dt;
    if (Math.abs(V.v) > Math.abs(vt)) V.v = vt;
  } else {
    const dv = (m > 0.1 ? 10 : 6) * dt,
      tg = V.v * vt > 0 ? vt : 0;
    V.v = V.v > tg ? Math.max(tg, V.v - dv) : Math.min(tg, V.v + dv);
  }
  V.x += Math.sin(V.th) * V.v * dt;
  V.z += Math.cos(V.th) * V.v * dt;
  // collisions with the car's real footprint (a rectangle len x 0.46 len), not a big circle round it: a car fits
  // between a lamp and another car if it visibly fits. Other cars are three circles along their own length.
  const fX = Math.sin(V.th),
    fZ = Math.cos(V.th),
    hl = V.len * 0.5,
    hw = V.len * 0.23;
  const hitC = (px, pz, r) => {
    const dx = px - V.x,
      dz = pz - V.z,
      lf = dx * fX + dz * fZ,
      lr = dx * fZ - dz * fX,
      ef = lf - Math.max(-hl, Math.min(hl, lf)),
      er = lr - Math.max(-hw, Math.min(hw, lr)),
      d = Math.hypot(ef, er);
    if (d >= r) return false;
    if (d > 1e-4) {
      const p = r - d,
        wf = ef / d,
        wr = er / d;
      V.x -= (wf * fX + wr * fZ) * p;
      V.z -= (wf * fZ - wr * fX) * p;
    } else {
      // the point is inside the car: out along the shorter way
      const pf = hl - Math.abs(lf) + r,
        pr = hw - Math.abs(lr) + r;
      if (pr < pf) {
        const s = lr >= 0 ? -1 : 1;
        V.x += s * fZ * pr;
        V.z -= s * fX * pr;
      } else {
        const s = lf >= 0 ? -1 : 1;
        V.x += s * fX * pf;
        V.z += s * fZ * pf;
      }
    }
    return true;
  };
  const v0 = Math.abs(V.v); // speed before this frame's knocks
  for (const o of obstacles) {
    // a rock or crystal is driven over (it does not block), but it costs 1% once every 3 s per rock above 15 km/h
    if (o.n && o.n.type != "wood" && !(o.n.t > 0) && v0 > 4 && !(o.n._cd > T)) {
      const dx = o.x - V.x,
        dz = o.z - V.z;
      if (Math.abs(dx) < hl + o.r && Math.abs(dz) < hl + o.r) {
        const lf = dx * fX + dz * fZ,
          lr = dx * fZ - dz * fX;
        if (Math.hypot(lf - Math.max(-hl, Math.min(hl, lf)), lr - Math.max(-hw, Math.min(hw, lr))) < o.r) {
          o.n._cd = T + 3;
          carHurt(V, 0.01);
        }
      }
    }
    if (
      (o.v && (!o.v.visible || o.v.position.y < -5)) ||
      o === V.ob ||
      o.sm || // benches, tables, fences: hidden while driving, so they must not stop the car
      o.sg || // posts of the road sign gantries: a car drives under the sign
      o.v ||
      (o.n && (o.n.t > 0 || o.n.type != "wood")) ||
      (o.I === undefined ? (o.I = inInt(o.x, o.z)) : o.I)
    )
      continue;
    const dx0 = V.x - o.x,
      dz0 = V.z - o.z;
    if (Math.abs(dx0) > o.r + hl + 6 || Math.abs(dz0) > o.r + hl + 6) continue;
    if (o.vh) {
      // another car
      const w = o.vh;
      if (!w.g || !w.g.visible || w._gone) continue;
      const sx = Math.sin(w.th),
        sz = Math.cos(w.th),
        rr = w.len * 0.23;
      let hitAny = false;
      for (const t of [-0.3, 0, 0.3]) if (hitC(w.x + sx * t * w.len, w.z + sz * t * w.len, rr)) hitAny = true;
      if (hitAny) {
        LASTHIT = o;
        LASTT = T;
        V.v *= 0.55;
      }
      continue;
    }
    // a tree, stone or decoration that ended up on a road tile never blocks the road for a car
    if (o.r < 4 && !o.br && (!o.c || /^-?\d+,-?\d+$/.test(o.c) || /^[kp]:/.test(o.c)) && onRoad(o.x, o.z)) continue;
    if (o.n && Math.abs(V.v) > 7) {
      // a tree hit at speed is knocked over (test first, without pushing)
      const dx = o.x - V.x,
        dz = o.z - V.z,
        lf = dx * fX + dz * fZ,
        lr = dx * fZ - dz * fX;
      if (Math.hypot(lf - Math.max(-hl, Math.min(hl, lf)), lr - Math.max(-hw, Math.min(hw, lr))) < o.r) {
        LASTHIT = o;
        LASTT = T;
        {
          // it falls forward and to the side it stands on, out of the car's way (straight ahead its crown filled the view)
          const fw = 0.6 * Math.sign(V.v),
            sd = lr < 0 ? -1 : 1;
          knockTree(o.n, fX * fw + fZ * sd, fZ * fw - fX * sd);
        }
        V.v *= 0.85;
        carHurt(V, 0.02); // a tree: -2%
      }
      continue;
    }
    if (hitC(o.x, o.z, o.r)) {
      LASTHIT = o;
      LASTT = T;
      V.v *= 0.55;
      // a building (a wall of a house or a landmark) hit above 15 km/h: -30%, at most once every 1.5 s
      if (o.bld && v0 > 4 && T - (V._bh || -9) > 1.5) {
        V._bh = T;
        carHurt(V, 0.3);
      }
    }
  }
  V.g.position.set(V.x, 0, V.z);
  V.g.rotation.y = V.th;
  V.ob.x = V.x;
  V.ob.z = V.z;
  const spin = (V.v * dt) / (0.3 * V.k),
    sa = Math.max(-0.5, Math.min(0.5, (V.yr / turn) * 0.5)) * (V.v < 0 ? -1 : 1); // front wheels follow the turn
  for (const w of V.wl) {
    w.sp.rotation.x += spin;
    if (w.front) w.p.rotation.y = sa;
  }
  pl.position.set(V.x, 0, V.z);
  pCarHit(V); // people run over (25h-people.js)
  // the monster comes up to a car that stands or crawls: its blow
  if (Math.abs(V.v) <= 8)
    for (const f of BOSSES) if (!(f.dead > 0) && Math.hypot(f.m.position.x - V.x, f.m.position.z - V.z) < V.len * 0.5 + 2.6) bossCar(f, V, 14);
  if (Math.abs(V.v) > 8) {
    const rr = V.len * 0.55 * (V.len * 0.55);
    for (const f of foes) {
      if (f.dead) continue;
      const dx = f.m.position.x - V.x,
        dz = f.m.position.z - V.z;
      if (dx * dx + dz * dz < rr) {
        if (!f.boss) f.hp -= Math.abs(V.v) > 13 ? 6 : 3;
        if (f.boss) {
          // the boss is thrown away from the car, the harder the faster the car goes
          const kd = Math.hypot(dx, dz) || 1,
            kb = Math.abs(V.v) * 1.8;
          f.vx = (dx / kd) * kb;
          f.vz = (dz / kd) * kb;
        } else {
          f.vx = dx * 3;
          f.vz = dz * 3;
        }
        // boss: 50 damage to it and -90 % to the car, at most once in 3 s (bossCar, 25zf)
        if (f.boss && T - (f._ch || -9) >= 3) {
          f.hp -= 50;
          bossCar(f, V, Math.max(14, Math.abs(V.v) * 1.8));
        }
        if (f.hp <= 0) {
          f.dead = 10;
          if (f.boss) f.m.visible = false;
          else {
            const q = Math.hypot(dx, dz) || 1,
              sp = 9 + Math.abs(V.v) * 0.5;
            CARFLY.push({ f: f, vx: (dx / q) * sp + Math.sin(V.th) * V.v * 0.6, vy: 9 + Math.abs(V.v) * 0.25, vz: (dz / q) * sp + Math.cos(V.th) * V.v * 0.6, t: 0 });
          }
          if (f.boss) boom(f.m.position.x, f.m.position.z, null, 0.8);
          if (f.boss) bossDown(f);
          else {
            warKill(f);
            swCount(f);
          }
          if (!f.boss) carHurt(V);
          KILLP.push([f.m.position.x, f.m.position.z]);
          if (KILLP.length > 40) KILLP.shift();
          ui();
        }
      }
    }
  }
}

// ---- people who run, and the monsters (bosses) that hunt them (the user, 27.12.2026) ----
// A monster roams from one place with houses to the next near its nest. People see it from BH.SEE metres; after a moment of fright
// they run to the nearest door and hide. Whoever it catches falls down and dies of the wounds within a minute: that counts among the
// killed people (PKILL, 25h). Only people who are really there (within ~130 m of the hero) can be caught.
// Everybody who runs has the running clip and goes round houses, walls and trees (manStep), the freed people of the nests too (27)
const BH = { SEE: 30, HIT: 4.6, RUN: 6, HIDE: 40, DEAD: new Set() };
const manMx = (q) => q.mx || q.m.userData.mx;
// plays one clip of a person; go: it runs in the car too (people stand still for a driver, 01)
function manClip(q, n, once, ts, go) {
  const mx = manMx(q),
    cl = mx && THREE.AnimationClip.findByName(kanim[q.mk || q.m.userData.mk] || [], n);
  if (!cl) return false;
  mx.stopAllAction();
  mx.timeScale = 1;
  const a = mx.clipAction(cl);
  a.reset();
  a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
  a.clampWhenFinished = !!once;
  a.timeScale = ts || 1;
  a.play();
  mx.go = go ? 1 : 0;
  return true;
}
// out of houses and round things; true = something was in the way
function manPush(q, p) {
  let hit = false;
  for (const r of FPR) {
    if (!r.g.parent || Math.abs(r.g.position.y) > 5) continue;
    const x = p.x - r.g.position.x - r.lx,
      z = p.z - r.g.position.z - r.lz,
      hx = r.hx + 0.5,
      hz = r.hz + 0.5;
    if (Math.abs(x) >= hx || Math.abs(z) >= hz) continue;
    if (hx - Math.abs(x) < hz - Math.abs(z)) p.x += Math.sign(x || 1) * hx - x;
    else p.z += Math.sign(z || 1) * hz - z;
    hit = true;
  }
  for (const o of q.ob || []) {
    const x = p.x - o.x,
      z = p.z - o.z,
      d = Math.hypot(x, z),
      m = (o.r || 0) + 0.4;
    if (d >= m || d < 1e-3) continue;
    p.x = o.x + (x / d) * m;
    p.z = o.z + (z / d) * m;
    hit = true;
  }
  return hit;
}
function manNear(q, p, dt) {
  q.obT = (q.obT || 0) - dt;
  if (q.obT > 0) return false;
  q.obT = 0.4;
  q.ob = obstacles.filter((o) => Math.abs(o.x - p.x) < 9 + (o.r || 0) && Math.abs(o.z - p.z) < 9 + (o.r || 0) && !(o.n && o.n.t > 0) && !(o.v && (!o.v.visible || o.v.position.y < -5)) && !obHall(o));
  return true;
}
// one step of a person towards tx, tz; returns how far that still is
function manStep(q, tx, tz, sp, dt) {
  const p = q.m.position,
    L = Math.hypot(tx - p.x, tz - p.z);
  if (L < 0.3) return L;
  if (manNear(q, p, dt)) q.wp = fprWay(p.x, p.z, tx, tz, 0.4); // the corner of a house in the way
  if (q.wp && Math.hypot(q.wp[0] - p.x, q.wp[1] - p.z) < 0.8) q.wp = null, (q.obT = 0);
  const gx = q.wp ? q.wp[0] : tx,
    gz = q.wp ? q.wp[1] : tz,
    l = Math.hypot(gx - p.x, gz - p.z) || 1;
  let ux = (gx - p.x) / l,
    uz = (gz - p.z) / l,
    b = null,
    bt = 3.5,
    lat = 0;
  for (const o of q.ob || []) {
    const x = o.x - p.x,
      z = o.z - p.z,
      t = x * ux + z * uz - o.r,
      s = x * uz - z * ux;
    if (t < -o.r || t > bt || t > l || Math.abs(s) > o.r + 0.6) continue;
    bt = t;
    b = o;
    lat = s;
  }
  if (b) {
    // round it, always the same way till it is passed
    if (!q.sd) q.sd = lat > 0 ? -1 : 1;
    q.sdT = 0.6;
    const nx = ux + uz * q.sd * 1.8,
      nz = uz - ux * q.sd * 1.8,
      k = Math.hypot(nx, nz);
    ux = nx / k;
    uz = nz / k;
  } else if ((q.sdT = (q.sdT || 0) - dt) <= 0) q.sd = 0;
  const ox = p.x,
    oz = p.z;
  p.x += ux * Math.min(sp * dt, L);
  p.z += uz * Math.min(sp * dt, L);
  manPush(q, p);
  if (inWater(p.x, p.z) && !inWater(ox, oz)) p.set(ox, p.y, oz);
  p.y = H(p.x, p.z);
  let da = Math.atan2(ux, uz) - q.m.rotation.y;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  q.m.rotation.y += da * Math.min(1, dt * 10);
  return L;
}
// the nearest door to run to
function bhDoor(q) {
  if (q.door) return q.door;
  const p = q.m.position;
  let b = null,
    bd = 45;
  for (const e of HPADS) {
    if (!e.pad.parent || !inScene(e.pad)) continue;
    e.pad.getWorldPosition(HCV);
    const d = Math.hypot(HCV.x - p.x, HCV.z - p.z);
    if (d < bd) (bd = d), (b = [HCV.x, HCV.z]);
  }
  return b;
}
// a person near a monster; true = he is busy with it (the caller leaves him alone)
function bhMan(q, dt) {
  const s = q.bh;
  if (!s && !BOSSES.length) return false;
  const p = q.m.position;
  let B = null,
    d = 1e9;
  for (const f of BOSSES)
    if (!(f.dead > 0)) {
      const e = Math.hypot(f.m.position.x - p.x, f.m.position.z - p.z);
      if (e < d) (d = e), (B = f);
    }
  if (!s) {
    if (d > BH.SEE || (q.eat > 0)) return false;
    q.bh = { st: 0, t: 0.3 + Math.random() * 2.7 }; // the fright: some stand too long
    if (q.arms) for (const a of q.arms) a[0].rotation.z = a[2] || 0;
    p.y = H(p.x, p.z);
    q.m.rotation.z = 0;
    manClip(q, "idle", 0, 1, 1);
    return true;
  }
  if (s.st < 2 && d < BH.HIT) {
    // caught: he falls and lies wounded
    s.st = 3;
    s.t = 20 + Math.random() * 40;
    sparks(p.x, 1, p.z, 0xc0302a, 12);
    sfx("hurt");
    p.y = H(p.x, p.z);
    if (!manClip(q, "die", 1, 0.7, 1)) q.m.rotation.x = -Math.PI / 2;
    return true;
  }
  if (s.st == 0) {
    if (B) q.m.rotation.y = Math.atan2(B.m.position.x - p.x, B.m.position.z - p.z);
    if ((s.t -= dt) <= 0) {
      s.st = 1;
      s.t = 12;
      s.door = bhDoor(q);
      manClip(q, "sprint", 0, 1, 1);
    }
  } else if (s.st == 1) {
    let tx, tz;
    if (s.door) [tx, tz] = s.door;
    else if (B) {
      // no house near: away from it
      tx = p.x + ((p.x - B.m.position.x) / (d || 1)) * 12;
      tz = p.z + ((p.z - B.m.position.z) / (d || 1)) * 12;
    } else (tx = p.x), (tz = p.z);
    s.t -= dt;
    if (manStep(q, tx, tz, BH.RUN, dt) < 1.2 || (s.door && s.t <= 0) || (!s.door && d > BH.SEE + 15)) {
      if (s.door) {
        s.st = 2; // indoors
        s.t = BH.HIDE;
        q.m.visible = false;
      } else bhCalm(q);
    }
  } else if (s.st == 2) {
    q.m.visible = false;
    if ((s.t -= dt) <= 0) {
      if (d < 60) s.t = 5;
      else {
        q.m.visible = !FLYING;
        bhCalm(q);
      }
    }
  } else if ((s.t -= dt) <= 0) {
    q.gone = 1;
    if (q.key) BH.DEAD.add(q.key);
    pKill(q, "boss");
  }
  return true;
}
function bhCalm(q) {
  q.bh = null;
  const mx = manMx(q);
  if (mx) mx.go = 0;
  manClip(q, "idle", 0, 1);
  if (q.hx !== undefined) (q.tx = q.m.position.x), (q.tz = q.m.position.z), (q.nr = true); // (a sick one walks on: 24)
}
// what a monster goes for when it is not the hero: a person it sees, else the next place with houses. Sets f.bx, f.bz; false: the hero
function bhGoal(f, d) {
  const p = f.m.position;
  // held up by a wall for 1.5 s: it lets this person be for 8 s and runs somewhere else
  if (!(T - (f.kT || -9) < 1.5)) {
    if (T - (f.kT || -9) < 3 && f.goL && Math.hypot(p.x - f.kx0, p.z - f.kz0) < 2) (f.skip = T + 8), (f.gh = T + 1.5), (f.go = null); // (gh: caught between walls, it steps over them, 01)
    f.kT = T;
    f.kx0 = p.x;
    f.kz0 = p.z;
  }
  f.goL = false;
  let b = null,
    bd = Math.min(70, d);
  if (d > 14 && !(f.skip > T) && !inInt(pl.position.x, pl.position.z)) {
    const see = (q) => {
      if (!q.m || !q.m.visible || q.dead || q.eat > 0 || (q.bh && q.bh.st > 1)) return;
      const e = Math.hypot(q.m.position.x - p.x, q.m.position.z - p.z);
      if (e < bd) (bd = e), (b = q);
    };
    for (const o of HCEL.values()) for (const q of o.ppl) see(q);
    if (!REC) for (const q of SURV) see(q);
  }
  if (b) return bhWay(f, b.m.position.x, b.m.position.z);
  if (d < 100 && !cloakOn()) return false;
  if (!f.go || Math.hypot(f.go[0] - p.x, f.go[1] - p.z) < 8) {
    const n = f.nest || p,
      L = POIS.filter((q) => (/^(suburb|downtown|oldtown|park)/.test(q.id) || q.vil) && Math.hypot(q.x - n.x, q.z - n.z) < 1500 && q.x < RX(q.z) == p.x < RX(p.z)); // (on its own side of the river: it does not go into the water, 17e)
    L.sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z));
    // it runs about in a place, four times across it, before it goes on to one of the three next
    if (!f.pl || (f.plN = (f.plN || 0) - 1) <= 0) {
      f.pl = (f.pl ? L[1 + Math.floor(Math.random() * Math.min(3, L.length - 1))] : L[0]) || L[0] || n;
      f.plN = 5;
    }
    const a = Math.random() * 6.283;
    f.go = [f.pl.x + Math.cos(a) * 35, f.pl.z + Math.sin(a) * 35];
  }
  return bhWay(f, f.go[0], f.go[1]);
}
// round the houses in the way
function bhWay(f, x, z) {
  const p = f.m.position;
  f.goL = true;
  if (T - (f.wyT || -9) > 0.4 || T < f.wyT) (f.wyT = T), (f.wy = fprWay(p.x, p.z, x, z, 1.2));
  if (f.wy && Math.hypot(f.wy[0] - p.x, f.wy[1] - p.z) < 1.5) f.wyT = -9;
  [f.bx, f.bz] = f.wy || [x, z];
  return true;
}
// a monster hits the car the hero sits in: 90 % of its condition, at most once in 3 s (the user, 27.12.2026: it was 12 %)
function bossCar(f, V, kb) {
  if (T - (f._ch || -9) < 3) return;
  f._ch = T;
  const x = f.m.position.x - V.x,
    z = f.m.position.z - V.z,
    q = Math.hypot(x, z) || 1;
  f.vx = (x / q) * kb;
  f.vz = (z / q) * kb;
  SHK = Math.max(SHK, 0.12);
  vib(120);
  sfx("crack");
  carHurt(V, 0.9);
}

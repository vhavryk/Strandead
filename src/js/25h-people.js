// ---- people (the survivors in SURV) can be killed by a gun, a rocket or the car ----
// Every one counts; more than PKMAX in a game and the mission is lost (die() with "people", no revive).
// A person hit by the car flies off (like a knocked-down monster) and the car loses 12%.
var PKILL = 0;
const PKMAX = 50,
  PFLY = [];
function pMsg(t) {
  const e = $("msg");
  if (!e) return;
  e.textContent = t;
  e.style.opacity = 1;
  msgT = 3;
}
function pAlive(s) {
  return s && s.m && s.m.parent === scene && s.m.visible && !s.dead && !s.eat;
}
function pKill(s, how, fly) {
  if (!s || s.dead) return;
  s.dead = 1;
  const i = SURV.indexOf(s);
  if (i >= 0) SURV.splice(i, 1);
  const mx = s.mx || (s.m.userData && s.m.userData.mx);
  if (mx) {
    mx.stopAllAction();
    const q = kmix.indexOf(mx);
    if (q >= 0) kmix.splice(q, 1);
  }
  const p = s.m.position;
  if (fly) PFLY.push({ m: s.m, vx: fly[0], vy: fly[1], vz: fly[2], t: 0 });
  else {
    sparks(p.x, 1, p.z, 0xc0302a, 10);
    scene.remove(s.m);
  }
  PKILL++;
  if (PKILL > PKMAX) {
    DIEBY = "people";
    DIET = T;
    pMsg("More than " + PKMAX + " people were killed. The mission is lost.");
    die();
    return;
  }
  if (how == "boss") return pMsg("A person died of the monster's wounds (" + PKILL + "/" + PKMAX + "). Over " + PKMAX + " and the mission is lost.");
  pMsg("You killed a person (" + PKILL + "/" + PKMAX + "). Do not kill people: over " + PKMAX + " and the mission is lost.");
}
// people on a shot's line from the hero (fx, fz: the aim direction), nearest first; sh: the shotgun's wider cone
function pShot(fx, fz, R0, sh) {
  const L = [],
    hi = inInt(pl.position.x, pl.position.z);
  for (const s of SURV) {
    if (!pAlive(s)) continue;
    const dx = s.m.position.x - pl.position.x,
      dz = s.m.position.z - pl.position.z,
      al = dx * fx + dz * fz;
    if (al < 0.3 || al > R0) continue;
    if (inInt(s.m.position.x, s.m.position.z) != hi) continue;
    const perp = Math.abs(dx * fz - dz * fx),
      rad = sh ? 1.2 + al * 0.35 : 0.8 + al * 0.04;
    if (perp < rad) L.push({ s, al });
  }
  L.sort((a, b) => a.al - b.al);
  return L;
}
// a blast at (x, z): falls off in a straight line to nothing at R; a person dies from 20 damage
function pBlast(x, z, R, max, how) {
  for (const s of SURV.slice()) {
    if (!pAlive(s)) continue;
    const d = Math.hypot(s.m.position.x - x, s.m.position.z - z);
    if (d < R && max * (1 - d / R) >= 20) pKill(s, how);
  }
}
// the car runs a person over: called from driveUpd with the car V
function pCarHit(V) {
  if (Math.abs(V.v) < 5) return; // under 18 km/h people step aside
  const rr = (V.len * 0.55) ** 2;
  for (const s of SURV.slice()) {
    if (!pAlive(s)) continue;
    const dx = s.m.position.x - V.x,
      dz = s.m.position.z - V.z;
    if (dx * dx + dz * dz >= rr) continue;
    const q = Math.hypot(dx, dz) || 1,
      sp = 9 + Math.abs(V.v) * 0.5;
    carHurt(V, 0.12);
    pKill(s, "car", [
      (dx / q) * sp + Math.sin(V.th) * V.v * 0.6,
      9 + Math.abs(V.v) * 0.25,
      (dz / q) * sp + Math.cos(V.th) * V.v * 0.6,
    ]);
  }
}
// people thrown by the car: they fly, spin and are gone where they land
function pFlyUpd(dt) {
  for (let i = PFLY.length - 1; i >= 0; i--) {
    const a = PFLY[i],
      p = a.m.position;
    a.t += dt;
    a.vy -= 24 * dt;
    p.x += a.vx * dt;
    p.y += a.vy * dt;
    p.z += a.vz * dt;
    a.m.rotation.x += 9 * dt;
    a.m.rotation.z += 7 * dt;
    if ((a.t > 0.25 && p.y <= H(p.x, p.z) + 0.2) || a.t > 1.6) {
      sparks(p.x, 0.5, p.z, 0xc0302a, 8);
      scene.remove(a.m);
      PFLY.splice(i, 1);
    }
  }
}
// a nest blown up with people still in its capsules: they die, and each one counts
function podsDie(n) {
  const i = NESTS.indexOf(n);
  let k = 0;
  for (const p of POD.list)
    if (p.ni == i && p.hp > 0) {
      p.hp = 0;
      const pm = NPODM.get(p.key);
      if (pm) podOpen(pm);
      k++;
    }
  if (!k) return;
  PKILL += k - 1;
  pKill({ m: { position: { x: n.x, z: n.z } } }, "bomb"); // the last one runs the check and the message
}

// ---- the weapon that suits the enemy under the crosshair is taken by itself ----
// far (over 3 m): rifle, shotgun (up to 45 m); near: shotgun, rifle - whatever has ammo. The pistol only when both are empty.
// No ammo at all: within 20 m the chainsaw (fuel), the rock harvester (charge), then the axe.
// With a tool in hand (axe, chainsaw, harvester, collector) it is enough that an enemy within 20 m is in front (25 degrees to
// each side), also in the middle of a swing and right after Swap. Not while he walks with the collector, saw or harvester running (toolKeep).
// A gun taken by hand (Swap, keys) stays for AIMW.KEEP seconds; the rocket launcher with rockets and the mine are never put away
const AIMW = { NEAR: 3, BACK: 15, KEEP: 3, WAIT: 0.15, CONE: 0.9, hold: 0, t: 0, w: null, s: 0, n: 0, seen: -9 };
const aimAmmo = { rifle: ["rammo", "rammo"], shotgun: ["shells", "shells"], pistol: ["ammo", "ammo"] };
function aimHas(w) {
  if (!GUN[w]) return false;
  const [k, id] = aimAmmo[w];
  if (GUN[k] >= 1) return true;
  if (!window.UNL[id]) return false;
  // empty, but its ammo can be made: once in hand it is crafted by itself (autoCraft, shoot). Only the gun in hand counted
  // before, so an empty rifle never came back after the shotgun
  const r = rec.find((q) => q.id == id);
  return !!r && armHave(r.c);
}
// how far beside the crosshair a bullet still hits at the distance al (shoot() too). The pistol is wider: it fires 3 times a second and by
// itself it hardly ever caught a running enemy (the user, 19.12.2026)
const gunRad = (c, al) => (c == "pistol" ? 1.8 + al * 0.07 : 1.1 + al * 0.05);
// the distance to the enemy a bullet would hit now (the same corridor as in shoot()), or 0.
// wide: also the nearest one within AUTOR in front of the hero
function aimFoe(wide) {
  const fx = -Math.sin(yaw),
    fz = -Math.cos(yaw),
    px = pl.position.x,
    pz = pl.position.z;
  let bd = 70,
    r0 = 0;
  for (const f of foes) {
    if (f.dead || !f.m.visible) continue;
    const dx = f.m.position.x - px,
      dz = f.m.position.z - pz,
      al = dx * fx + dz * fz;
    if (al < 0.3 || al > bd) continue;
    if (Math.abs(dx * fz - dz * fx) > gunRad(GUN.cur, al) * Math.max(1, f.m.scale.x) && !(wide && al < AUTOR && al > AIMW.CONE * Math.hypot(dx, dz))) continue;
    if (aimWall(px, pz, f.m.position.x, f.m.position.z)) {
      AFIRE.wall = T;
      continue; // (one further away may be in the open)
    }
    bd = r0 = al;
  }
  return r0;
}
// is there a building between the hero and an enemy
function aimWall(px, pz, x, z) {
  for (const r of FPR) {
    if (!r.g.parent) continue;
    const cx = r.g.position.x + r.lx,
      cz = r.g.position.z + r.lz;
    if (Math.abs(cx - px) < 130 && Math.abs(cz - pz) < 130 && segRect(px, pz, x, z, cx, cz, r.hx, r.hz)) return true;
  }
  return false;
}
// would a shot of this gun kill a person: one nearer than the enemy at d; the shotgun kills people in its whole cone up to 24 m
function aimMan(c, d) {
  const p = pShot(-Math.sin(yaw), -Math.cos(yaw), AFIRE.R[c], c == "shotgun");
  return p.length > 0 && p[0].al <= (c == "shotgun" ? 24 : d);
}
// the rifle from the shotgun or the pistol: not for the 5 rounds an enemy drops (they were gone in half a second, then the shotgun again:
// the guns changed every few seconds), but with 15, or when ammo can be made, or when the shotgun has none
function aimRifle() {
  if (!aimHas("rifle")) return false;
  return (GUN.cur != "shotgun" && GUN.cur != "pistol") || GUN.rammo >= AIMW.BACK || GUN.rammo < 1 || !aimHas("shotgun");
}
function aimBest(d) {
  const near = d < AIMW.NEAR + (GUN.cur == "shotgun" ? 2 : 0); // (the shotgun stays up to 5 m: no flicker at 3)
  if (near) {
    // a person in the wide cone of the shotgun: the rifle, it hits only the enemy
    if (aimHas("shotgun") && !(aimHas("rifle") && aimMan("shotgun", d))) return "shotgun";
    if (aimHas("rifle")) return "rifle";
    if (aimHas("pistol")) return "pistol";
  } else {
    if (aimRifle()) return "rifle";
    if (aimHas("shotgun")) return d <= 45 ? "shotgun" : aimHas("rifle") ? "rifle" : null; // (null: out of reach yet)
    if (aimHas("pistol")) return d <= AFIRE.R.pistol ? "pistol" : null;
  }
  if (d > 20) return null;
  if (gear.saw && (SAWT > 0 || inv.fuel > 0)) return "saw";
  if (gear.rh && (HVT > 0 || inv.batt > 0)) return "harv";
  return "melee";
}
// the hero is on the move with the collector, the saw or the harvester in hand: he is gathering, the tool stays (the axe does not)
function toolKeep() {
  const c = GUN.cur;
  // only while it runs: one that stands still gave no gun to a hero on the move (the user, 19.12.2026)
  if (!((c == "saw" && SAWON) || (c == "harv" && HVON) || (c == "magnet" && MAGON))) return false;
  return Math.hypot(jx, jz) > 0.1 || !!(keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight);
}
function aimUpd(dt) {
  const A = AIMW;
  A.t -= dt;
  if (A.hold > 0) A.hold -= dt;
  if (A.t > 0) return;
  A.t = 0.1;
  const c = GUN.cur,
    tool = c == "melee" || c == "saw" || c == "harv" || c == "magnet",
    run = (c == "saw" && SAWON) || (c == "harv" && HVON) || (c == "magnet" && MAGON);
  if (DRIVE || FLYING || INSIDE || dlgOpen || DYING || toolKeep() || (!tool && (A.hold > 0 || swing > 0.04)) || (c == "rocket" && inv.rkt > 0) || (c == "mine" && hasMine())) {
    A.w = null;
    return;
  }
  const d = aimFoe(tool);
  if (d) A.seen = T;
  // a burst of the rifle is not broken off
  if (!d || (HELD && HOLDF && c == "rifle" && aimHas(c))) {
    A.w = null;
    return;
  }
  const w = aimBest(d);
  if (!w || w == c || (run && !aimAmmo[w])) {
    A.w = null;
    return;
  }
  if (A.w !== w) {
    // only after the crosshair has stayed on an enemy a moment
    A.w = w;
    A.s = 0;
    return;
  }
  A.s += 0.1;
  if (A.s < A.WAIT - 0.06) return;
  A.w = null;
  A.n++;
  ATW = ATK = null; // (autoTool: nothing to bring back; the tool is taken again once no enemy has been seen for 3 s)
  if (c == "melee") {
    swing = 0; // the swing is broken off
    AXP = false;
  }
  setW(w);
  refTool();
  ui();
}
// ---- auto fire (Settings -> Auto fire): the gun in hand fires by itself while the crosshair is on an enemy ----
// as far as the gun reaches (the distances of shoot()), never with a person in the line of fire, under the cloak or in a room
let AUTOF = true;
const AFIRE = { R: { shotgun: 45, pistol: 45, rifle: 70 }, WAIT: 0.15, s: 0, t: 0, n: 0, wall: -9, why: "", at: 0 };
function setAutoF(v, sync) {
  AUTOF = v;
  setSave();
  sync();
}
// (REC was a reason not to fire too: it stays on for good after the vaccine flight, so from stage 7 no gun fired by itself)
function autoFireOk() {
  const c = GUN.cur,
    R0 = AFIRE.R[c];
  const d = INSIDE || DRIVE || FLYING ? 0 : aimFoe(),
    no = (t) => {
      // the last reason not to fire at an enemy under the crosshair, for the stats dump
      AFIRE.why = t + " (" + c + ", " + d.toFixed(0) + " m)";
      AFIRE.at = T;
      return false;
    };
  if (!d) return AFIRE.wall == T ? no("a building in the way") : false;
  if (!R0 || !GUN[c]) return no("no gun in hand");
  if (dlgOpen || DYING || pIn(pl.position.x, pl.position.z)) return no("dialogue or room");
  if (cloakOn()) return no("under the cloak");
  if (GUN[aimAmmo[c][0]] < 1 && !aimHas(c)) return no("no ammo");
  if (d > R0) return no("out of reach");
  return aimMan(c, d) ? no("a person in the line of fire") : true;
}
// the axe in hand chops by itself whatever it reaches: an enemy, a tree, a stone, a crystal (the user, 19.12.2026; the same switch in
// Settings). The reach and the angle are those of meleeDmg() (01)
function autoAxe() {
  if (!TOOLX.axe.visible || swing > 0.04 || DRIVE || FLYING || INSIDE || dlgOpen || DYING || cloakOn()) return;
  const fx = -Math.sin(yaw),
    fz = -Math.cos(yaw),
    at = (x, z) => {
      const dx = x - pl.position.x,
        dz = z - pl.position.z,
        d = Math.hypot(dx, dz);
      return d < 4.6 && (d < 1.5 || (dx * fx + dz * fz) / d > 0.5);
    };
  if (!foes.some((f) => !f.dead && f.m.visible && at(f.m.position.x, f.m.position.z)) && !nodes.some((n) => n.t <= 0 && n.hp > 0 && n.m.visible && at(n.x, n.z))) {
    AFIRE.t = 0.05;
    return;
  }
  cd = 0.45;
  swing = 1;
  AXP = true; // the chop lands later (01)
}
function autoFire(dt) {
  const F = AFIRE;
  F.t -= dt;
  if (!AUTOF || cd > 0 || F.t > 0) return;
  if (GUN.cur == "melee") return autoAxe();
  if (!autoFireOk()) {
    F.s = 0;
    F.t = 0.05;
    return;
  }
  if (!F.s) F.s = T; // the crosshair must stay on it a moment; a better gun on its way is waited for
  if (T - F.s < (GUN.cur == "pistol" ? 0.06 : F.WAIT) || AIMW.w) return;
  if (AIMW.hold <= 0) {
    const w = aimBest(aimFoe()); // (a better gun is about to be taken: no shotgun shot at an enemy far away)
    if (w && w != GUN.cur) return;
  }
  F.n++;
  shoot();
}

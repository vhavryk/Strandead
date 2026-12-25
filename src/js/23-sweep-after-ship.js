// ---- sweep after the ship is destroyed: kill 50 enemies around every key place; a cleared place stays enemy-free within 300 m ----
var SWKILL = {},
  SWZ = null;
const SWP = [
  ["military", "police station"],
  ["biolab", "biolab"],
  ["hospital", "hospital"],
  ["armory", "armory"],
  ["workshop", "workshop"],
  ["cryo", "cryo center"],
  ["demo", "demolition shop"],
  ["market", "supermarket"],
];
function swInit() {
  if (SWZ) return;
  SWZ = [];
  for (const [id, nm] of SWP) {
    const p = POIS.find((q) => q.id == id);
    if (!p) continue;
    const k = SWKILL[id] || 0;
    SWZ.push({
      id,
      nm,
      x: p.x,
      z: p.z,
      R: 300,
      sw: 1,
      need: 50,
      killed: k,
      done: k >= 50,
      act: false,
      prev: false,
      sp: 0,
    });
  }
}
function inCleared(x, z) {
  if (!SWZ) return false;
  for (const q of SWZ) if (q.done && Math.hypot(q.x - x, q.z - z) < 300) return true;
  return false;
}
function swAllDone() {
  return !!SWZ && SWZ.length > 0 && SWZ.every((q) => q.done);
}
function swZoneAt(f) {
  if (Q.s != 14 || !SWZ) return null;
  const p = f.m.position;
  let b = null,
    bd = 1e9;
  for (const q of SWZ) {
    if (q.done) continue;
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < q.R + 60 && d < bd) ((b = q), (bd = d));
  }
  return b;
}
function swCount(f) {
  if (f.boss || f.ship) return;
  const G = f.gn ? (f.gn.sw ? f.gn : null) : swZoneAt(f);
  if (!G) return;
  if (f.gn) {
    f.dead = 1e9;
    if (f.cnt) return;
    f.cnt = 1;
  }
  G.killed++;
  SWKILL[G.id] = G.killed;
  if (G.killed >= G.need && !G.done) {
    G.done = true;
    for (const o of foes)
      if (o.gn === G) {
        o.dead = 1e9;
        o.m.visible = false;
      }
    const L = SWZ.filter((q) => !q.done),
      left = L.length,
      p = pl.position,
      nx = L.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    // (the last place: the story moves on and stageWatch shows its own banner)
    if (nx) tcbShow("TASK COMPLETE", "Cleared: " + G.nm + ". Next: " + nx.nm + ", " + left + (left == 1 ? " place left" : " places left"));
    say("Cleared: " + G.nm + ". No enemies within 300 m" + (left ? " · " + left + " places left" : ""));
  }
}
function swUpd() {
  if (Q.s != 14) return;
  swInit();
  for (const G of SWZ) {
    if (G.done) continue;
    const act = Math.hypot(pl.position.x - G.x, pl.position.z - G.z) < G.R + 130;
    G.act = act;
    if (act && !G.sp) {
      G.sp = 1;
      for (let i = G.killed; i < G.need; i++) {
        addFoe();
        const f = foes[foes.length - 1];
        assignType(f, foes.length - 1);
        f.gn = G;
        skinFoe(f);
        const q = far(f);
        f.m.position.set(q[0], H(q[0], q[1]) + 0.8, q[1]);
        f.m.visible = !FLYING;
      }
    }
    if (act !== G.prev) {
      G.prev = act;
      for (const f of foes) if (f.gn === G && !f.cnt) f.m.visible = act && !FLYING;
    }
  }
}
// guards around the other nests (same as the ship's): 10 enemies appear when the player comes within 260 m
function nestGuards() {
  for (const n of NESTS) {
    if (n.id == "ship") continue;
    const G = (n.gd = n.gd || { x: n.x, z: n.z, act: false, prev: false, sp: 0 });
    const act = !!n.alive && Math.hypot(pl.position.x - n.x, pl.position.z - n.z) < 260;
    G.act = act;
    if (act && !G.sp) {
      G.sp = 1;
      for (let i = 0; i < 10; i++) {
        addFoe();
        const f = foes[foes.length - 1];
        assignType(f, foes.length - 1);
        f.gn = G;
        skinFoe(f);
      }
    }
    if (act !== G.prev) {
      G.prev = act;
      for (const f of foes)
        if (f.gn === G) {
          const [x, z] = far(f);
          f.m.position.set(x, 0, z);
          f.dead = 0;
          f.hp = f.maxhp || 3;
          f.m.visible = act && !FLYING;
        }
    }
  }
}
function shipUpd(dt) {
  const px = pl.position.x,
    pz = pl.position.z,
    dS = Math.hypot(px - SHIP.x, pz - SHIP.z);
  SHIPACT = Q.s < 13 && dS < 260;
  if (SHIPACT && !SHIPFOES) {
    SHIPFOES = 1;
    for (let i = 0; i < 10; i++) {
      addFoe();
      const f = foes[foes.length - 1];
      assignType(f, foes.length - 1);
      f.ship = 1;
      skinFoe(f);
    }
  }
  if (SHIPACT !== SHIPPREV) {
    SHIPPREV = SHIPACT;
    for (const f of foes)
      if (f.ship && !f.gn) {
        const [x, z] = far(f);
        f.m.position.set(x, 0, z);
        if (f.ship) {
          f.dead = 0;
          f.hp = f.maxhp || 3;
          f.m.visible = SHIPACT && !FLYING;
        }
      }
  }
  nestGuards();
  if (Q.s == 13) {
    COUNT -= dt;
    if (BOMBM) BOMBM.children[1].material.emissive.setHex(Math.sin(T * 14) > 0 ? 0xffffff : 0xc02a10);
    if (COUNT <= 0) shipBoom();
  }
  swUpd();
  if (Q.s == 14 && swAllDone()) hatch();
  rktUpd(dt);
  if (SH2L) {
    SH2L.top.emissive.setHSL((T * 0.25) % 1, 1, 0.5);
    SH2L.bot.emissive.setHSL((0.08 + Math.sin(T * 1.5) * 0.06 + 1) % 1, 1, 0.5);
  }
}
// every place swept after the ship (only the bosses are left), or later
function allClear() {
  return Q.s >= 15 || (Q.s >= 14 && swAllDone());
}

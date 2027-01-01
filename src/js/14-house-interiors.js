// ---- house interiors: every town house has a teleport and an underground interior ----
const HN = [],
  HNL = [
    [
      "Thank you… I feel so much better. The sickness is gone.",
      "We hide in the houses. The aliens still roam outside.",
    ],
    [
      "That plane saved us. I saw the green mist from the window.",
      "Stay inside when the drones come. They only watch the streets.",
    ],
    ["There is a huge nest in the south-west. They are taking people there.", "Someone has to stop it."],
    ["Take what you need from the shelves. We will not need it now.", "Be careful out there."],
  ],
  HPADS = [],
  HOUSE = { cur: null, pin: null, lock: null, hb: [10, 7], lay: null, col: null },
  HLOOT = [],
  HTAKEN = {},
  HCX = 3000,
  HCZ = 3000;
// half-sizes of the flat behind entrance e (its plan: 25m-studios.js)
function houseDims(e) {
  const L = stPlan(e);
  return L ? [L.hx, L.hz] : [10, 7];
}
function hhash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}
function mkHouseEnt(g, d, id, side, t, lx, lz, face, inf) {
  const dist = Math.max(inf.dp + 1.6, 5.6),
    pd = mkPad(g, lx + face[0] * dist, lz + face[1] * dist),
    key = id + ":" + side + ":" + t,
    e = { key, pad: pd, face, seed: hhash(key), big: !!inf.nm && !inf.nm.startsWith("sub-"),
    // what kind of place it is decides what the cheering people say: a family home in town, a village house, a high-rise, a shop/office
    kind: !inf.nm || inf.nm.startsWith("sub-") ? (/^(suburb|oldtown)$/.test(id) || /^park/.test(id) ? "home" : "village") : inf.nm.startsWith("com-sky") ? "tower" : "shop" };
  const pa = Math.max(inf.dp + 0.1, 4.8);
  rectPad(
    pd,
    face[0] ? "x" : "z",
    lx + face[0] * pa,
    lz + face[1] * pa,
    inf.wd * 2,
    (face[0] || face[1]) * 1.6,
  );
  const r = rng(e.seed);
  e.med = r() < 0.3;
  e.ammo = r() < 0.3;
  e.person = r() < 0.3;
  // the plan and the colours of its flat: different for every house of the same town
  const hs = (g.userData.hs = g.userData.hs || []);
  e.lay = ((hhash(id) >>> 0) + hs.length * 7) % 50;
  e.col = ((hhash(id) >>> 5) + hs.length * 5) % 12;
  hs.push(e);
  HPADS.push(e);
}
// a medkit lies in every third house by chance; in each town, village and park at least in 2 (in 1 if there are fewer
// than 4 houses). Which houses get the missing ones is always the same for a place
function medMin(g) {
  const hs = g.userData.hs || [],
    no = hs.filter((e) => !e.med).sort((a, b) => (a.seed >>> 0) - (b.seed >>> 0));
  for (let n = Math.min(hs.length, hs.length < 4 ? 1 : 2) - (hs.length - no.length); n > 0; n--) no.shift().med = true;
}
function assignLoot(g, d) {
  if (d.noWeap) return;
  const hs = g.userData.hs || [];
  if (hs.length < 3) return;
  const r = rng(d.seed * 7 + 3),
    ix = hs.map((_, i) => i);
  for (let i = ix.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [ix[i], ix[j]] = [ix[j], ix[i]];
  }
  (g.userData.id == "downtown" ? ["pistol", "shotgun", "rifle"] : ["pistol"]).forEach((w, k) => {
    hs[ix[k]].weapon = w;
  });
}
function buildHouseIn(g) {
  const [hx, hz] = houseDims(HOUSE.cur);
  HOUSE.lay = stPlan(HOUSE.cur);
  HOUSE.col = stCol(HOUSE.cur);
  if (HOUSE.lay) INTLOOK.housein = HOUSE.col;
  HOUSE.hb = [hx, hz];
  MEDHB.housein = [hx, hz];
  hall(g, "housein", hx, hz, 1);
  doorGlass(g, "housein", "x", hx);
  const pd = rectPad(mkPad(g, hx - 2.4, 0), "x", hx - 0.3, 0, 4.4, -1.6); // (only at the door: furniture stands along the rest of that wall)
  pd.off = 1;
  HOUSE.pin = pd;
}
function enterHouse(e) {
  const p = POIS.find((q) => q.id == "housein"),
    wp = new THREE.Vector3();
  e.pad.getWorldPosition(wp);
  e.wx = wp.x;
  e.wz = wp.z;
  HOUSE.cur = e;
  if (p.g) {
    scene.remove(p.g);
    studioFree(p.g);
    p.g = null;
    for (let i = obstacles.length - 1; i >= 0; i--)
      if (obstacles[i].c == "poi:housein") obstacles.splice(i, 1);
  }
  arrDrop(HLOOT, (q) => !q.hall); // (the boxes of the armory, the police and the base stay)
  const [hx] = houseDims(e);
  pl.position.x = HCX + hx - 2.4;
  pl.position.z = HCZ;
  yaw = Math.PI / 2;
  INSIDE = true;
}
function exitHouse() {
  const e = HOUSE.cur;
  if (!e) return;
  pl.position.x = e.wx + (e.pad.userData.ax == "x" ? e.pad.userData.arr : 0);
  pl.position.z = e.wz + (e.pad.userData.ax == "z" ? e.pad.userData.arr : 0);
  yaw = Math.atan2(-e.face[0], -e.face[1]);
  HOUSE.lock = e.key;
  HOUSE.cur = null;
  INSIDE = false;
}
function padGlow(pad, d) {
  const k = Math.max(0, Math.min(1, 1 - (d - 3) / 9));
  pad.material.emissive.setRGB(
    0.04 + 0.2 * k * (1 + 0.5 * Math.sin(T * 6)),
    0.16 + 0.75 * k * (1 + 0.3 * Math.sin(T * 6)),
    0.22 + 0.95 * k,
  );
  pad.scale.setScalar(1 + 0.12 * k * Math.sin(T * 6));
}
function mkAmmoBox() {
  const o = G(),
    w = G(),
    bm = A(o, Cy(1, 1, 6, 16), 0x6aa0ff, 0, 2, 0, 0x2060d0);
  bm.material.transparent = true;
  bm.material.opacity = 0.28;
  beamify(bm); // fades out upwards, with a ring of light on the ground
  o.userData.bm = bm;
  const bx = boxMesh(AMG);
  if (bx) w.add(bx);
  else A(w, Bx(1, 0.6, 0.5), 0x5a6b3a, 0, 0, 0); // (the models are still loading)
  o.add(w);
  o.userData.w = w;
  return o;
}
function mkGunLoot(id) {
  const o = G(),
    w = G(),
    col = id == "pistol" ? 0xffe36a : id == "shotgun" ? 0x6aff9a : 0xff8a5a,
    bm = A(o, Cy(1, 1, 6, 16), col, 0, 2, 0, col);
  bm.material.transparent = true;
  bm.material.opacity = 0.3;
  beamify(bm); // fades out upwards, with a ring of light on the ground
  o.userData.bm = bm;
  const n = GMOD[id][0];
  if (kmodels[n]) w.add(fitWorld(n, GMOD[id][2] * 0.9, "gun"));
  else A(w, Bx(1, 0.2, 0.2), 0x3a3a44, 0, 0, 0);
  o.add(w);
  o.userData.w = w;
  return o;
}
function addHouseLoot(g) {
  g.userData.hl = 1;
  const e = HOUSE.cur;
  if (!e) return;
  const used = [],
    gx = g.position.x,
    gz = g.position.z,
    [hx, hz] = HOUSE.hb;
  let n = 0;
  const spot = () => {
    const c = [
      [0, 0],
      [-hx * 0.5, -hz * 0.3],
      [hx * 0.3, hz * 0.4],
      [-hx * 0.3, hz * 0.5],
    ][n++];
    const l = HOUSE.lay && HOUSE.lay.l[n - 1], // an open place found for this plan beforehand
      p = l || medSpot(g, "housein", c, used);
    used.push(p);
    return p;
  };
  if (e.med && !MEDTAKEN[e.key + "m"]) {
    const p = spot(),
      m = mkMedkit();
    m.position.set(p[0], 1, p[1]);
    g.add(m);
    MEDS.push({ m, k: e.key + "m", x: gx + p[0], z: gz + p[1], t: 0 });
  }
  if (e.ammo && !HTAKEN[e.key + "a"]) {
    const p = spot(),
      m = mkAmmoBox();
    m.position.set(p[0], 0.8, p[1]);
    g.add(m);
    HLOOT.push({ m, k: e.key + "a", type: "ammo", x: gx + p[0], z: gz + p[1], t: 1 });
  }
  if (REC && e.person) {
    const p = spot(),
      m = human([0x6a9fd1, 0xd1a06a, 0x9fd16a][e.seed & 3 ? (e.seed & 3) - 1 : 0], false);
    try {
      if (kmodels["blocky-a"]) {
        while (m.children.length) m.remove(m.children[0]);
        m.add(hum(["blocky-a", "blocky-f", "blocky-i", "blocky-b"][(e.seed >>> 3) & 3], survH(e.seed), "idle", 1));
      }
    } catch (er) {}
    m.position.set(p[0], 0, p[1]);
    m.rotation.y = Math.PI / 2;
    g.add(m);
    HN.push({ m, x: gx + p[0], z: gz + p[1], k: e.seed });
  }
  if (e.weapon && !HTAKEN[e.key + "w"]) {
    const p = spot(),
      m = mkGunLoot(e.weapon);
    m.position.set(p[0], 0.8, p[1]);
    g.add(m);
    HLOOT.push({ m, k: e.key + "w", type: e.weapon, x: gx + p[0], z: gz + p[1], t: 2 });
  }
}
// much ammo in the armory, the police station and the headquarters of the base (the user, 25.12.2026): 8 boxes in each, lying
// along the walls; without the beams of light (8 of them were a fence). Taken ones stay taken (HTAKEN is saved)
const AMMOPOS = {
    armoryin: [[-14, 6], [-14, 2], [14, 6], [14, 3], [-6, -7], [6, -7], [-10, 7], [10, 7]],
    militaryin: [[-14, 7], [-14, 3], [-14, -2], [-14, -7], [-6, 8], [0, 8], [6, 8], [13, 7]],
    hqin: [[-12, 7], [-12, 2], [-12, -4], [12, 7], [12, 3], [-5, 8], [5, 8], [11, -7]],
  },
  AMMOHB = { armoryin: [16, 10], militaryin: [16, 10], hqin: [14, 10] };
function addAmmo(g) {
  const id = g.userData.id,
    L = AMMOPOS[id];
  if (!L || g.userData.amb || !g.userData.fu) return;
  g.userData.amb = 1;
  const used = MEDS.filter((q) => q.m.parent === g).map((q) => [q.x - g.position.x, q.z - g.position.z]);
  L.forEach((p0, i) => {
    const k = "am_" + id + i,
      p = medSpot(g, id, p0, used);
    used.push(p);
    if (HTAKEN[k]) return;
    const m = mkAmmoBox();
    m.remove(m.userData.bm);
    m.position.set(p[0], 0.5, p[1]);
    g.add(m);
    HLOOT.push({ m, k, hall: 1, type: "ammo", x: g.position.x + p[0], z: g.position.z + p[1], t: i });
  });
}
function lootTake(q, i) {
  HTAKEN[q.k] = 1;
  q.m.parent.remove(q.m);
  HLOOT.splice(i, 1);
  if (q.type == "ammo") {
    GUN.ammo += 20;
    GUN.shells += 10;
    GUN.rammo += 15;
    say("Ammo found: +20 pistol, +10 shells, +15 rifle");
  } else {
    const id = q.type;
    gear[id] = 1;
    if (id == "pistol") {
      GUN.pistol = 1;
      GUN.ammo += 100;
      GUN.cur = "pistol";
    }
    if (id == "shotgun") {
      GUN.shotgun = 1;
      GUN.shells += 70;
      GUN.cur = "shotgun";
    }
    if (id == "rifle") {
      GUN.rifle = 1;
      GUN.rammo += 200;
      GUN.cur = "rifle";
    }
    say(
      "Found: " + (id == "rifle" ? "Assault rifle" : id == "shotgun" ? "Shotgun" : "Pistol") + " with ammo",
    );
    if (typeof refTool == "function") refTool();
  }
  ui();
}
function nearHN() {
  for (let i = HN.length - 1; i >= 0; i--) {
    const q = HN[i];
    if (!inScene(q.m)) {
      HN.splice(i, 1);
      continue;
    }
    if (Math.hypot(q.x - pl.position.x, q.z - pl.position.z) < 3.2) return q;
  }
  {
    const e = typeof nearEndP == "function" ? nearEndP() : null;
    if (e) return e;
  }
  if (typeof HCEL != "undefined")
    for (const o of HCEL.values())
      for (const c of o.ppl)
        if (Math.hypot(c.m.position.x - pl.position.x, c.m.position.z - pl.position.z) < 3) return { cel: 1, k: c.k, kind: c.kind };
  return null;
}
// thank-you lines after the clean-up, by the kind of house the people stand at
const HCL = {
  freed: [
    ["You broke the capsule! I thought I would die in there.", "Thank you! I am going home now."],
    ["They kept us asleep in those pods for weeks...", "You saved my life. Thank you, hero!"],
    ["I can breathe again! Thank you!", "Blow those nests up so they never take anyone again."],
    ["My family thinks I am dead. I have to find them.", "Thank you, thank you!"],
  ],
  end: [
    ["Look, it is the hero who saved us all!", "Thank you! The town is alive again."],
    ["No more nests, no more monsters. We can walk in the woods again!", "We will never forget you."],
    ["It is a beautiful day for a walk, thanks to you.", "Thank you, hero!"],
    ["The kids are playing outside again!", "You gave us our lives back."],
  ],
  home: [
    ["You did it! You cured us and drove the monsters away.", "Thank you, hero. We can finally live again."],
    ["Our kids are playing in the yard again. Thank you!", "The fever is gone. You gave us our home back."],
    ["We hid in the basement for weeks. Now we can open the windows.", "Come by for dinner when this is over, hero."],
    ["My wife is on her feet again. We owe you everything.", "Only the big ones are left out there. Be careful."],
  ],
  village: [
    ["Our village was empty for so long. Now there is smoke from the chimneys.", "Thank you for the medicine, stranger."],
    ["You walked all this way for a few of us. Thank you.", "The animals are calm again, and so are we."],
    ["We were sick and hiding, and now we are free.", "Thank you. We will never forget you."],
    ["You came back for us. Thank you!", "Only the big ones are left out there. Be careful."],
  ],
  tower: [
    ["We watched from the roof as you drove them off.", "The whole building says thank you!"],
    ["No more screaming in the stairwell. Thank you.", "Look at the streets, no aliens anywhere!"],
    ["The lifts are still dead, but we are alive. Thanks to you.", "Thank you for the vaccine and for saving our town."],
    ["Every floor is cheering for you, hero.", "Only the big ones are left out there. Be careful."],
  ],
  shop: [
    ["The shop is open again, thanks to you.", "Take a breath, you earned it. Thank you."],
    ["We kept the lights on for anyone who survived.", "You cured us and drove the monsters away. Thank you!"],
    ["Business can wait. We are alive, and that is because of you.", "Thank you for the vaccine, hero."],
    ["Nobody left in the office, they all went home well.", "Only the big ones are left out there. Be careful."],
  ],
};
function talkHN(q) {
  if (q.cel) {
    const L = HCL[q.kind] || HCL.village;
    return talkLines("Survivor", L[(((q.k >>> 0) % L.length) + L.length) % L.length]);
  }
  const i = (q.k >>> 2) & 3;
  // (no drones once the ship is destroyed)
  talkLines("Survivor", i == 1 && shipGone() ? [HNL[1][0], "No more drones over the roofs. I slept a whole night."] : HNL[i]);
}
function houseUpd(dt) {
  if (HOUSE.cur && Math.hypot(pl.position.x - HCX, pl.position.z - HCZ) > 150) {
    HOUSE.cur = null;
    HOUSE.lock = null;
  }
  if (DRIVE || FLYING) return; // (flying over a house door went into the house)
  for (let i = HPADS.length - 1; i >= 0; i--) {
    const e = HPADS[i];
    if (!inScene(e.pad)) {
      HPADS.splice(i, 1);
      continue;
    }
    const d = padD(e.pad, pl.position.x, pl.position.z);
    padGlow(e.pad, d);
    if (HOUSE.lock === e.key) {
      if (d > 2) HOUSE.lock = null;
      else e.off = 1;
    }
    if (e.off && d > 2) e.off = 0;
    if (d < 1.3 && !e.off && !HOUSE.cur) {
      enterHouse(e);
      return;
    }
  }
  const P = HOUSE.pin;
  if (P && inScene(P)) {
    const d = padD(P, pl.position.x, pl.position.z);
    padGlow(P, d);
    if (P.off && d > 2) P.off = 0;
    if (d < 1.3 && !P.off && HOUSE.cur) {
      exitHouse();
      return;
    }
  }
  for (const p of POIS)
    if (p.id == "housein" && p.g && p.g.userData.fu && !p.g.userData.hl) addHouseLoot(p.g);
  for (let i = HLOOT.length - 1; i >= 0; i--) {
    const q = HLOOT[i];
    if (!inScene(q.m)) {
      HLOOT.splice(i, 1);
      continue;
    }
    q.t += dt;
    q.m.userData.w.rotation.y = q.t * 1.5;
    const bb = Math.sin(q.t * 2) * 0.12;
    q.m.userData.w.position.y = 0.3 + bb;
    if (Math.hypot(q.x - pl.position.x, q.z - pl.position.z) < 2.6) {
      lootTake(q, i);
    }
  }
}
const TOWND = {
  suburb: {
    axis: "x",
    seed: 11,
    models: SUBM,
  },
  downtown: { axis: "z", seed: 23, models: ["com-a", "com-c", "com-sky-b", "com-c", "com-tower-e"] },
  oldtown: { axis: "x", seed: 37, models: ["sub-a", "sub-h", "com-a", "com-c", "com-c"] },
  lisne: { axis: "x", seed: 61, models: ["sub-a", "sub-c", "sub-g", "sub-h", "sub-k"], noWeap: 1 },
};
// where the houses stand along the street: 10 m between neighbouring houses. The random numbers are drawn in exactly the
// order buildTown draws them; the house size comes from its original slot, and houses that no longer fit in the street are dropped
const HGAP = 10;
// Which house of the kit Suburban it is and its colours: subDeal (13b), not the model drawn here. A village (d.own): villLay, 13b
function townLay(d, px, pz) {
  if (d.own) return villLay(d, px, pz);
  const rnd = rng(d.seed),
    deal = subDeal(px, pz),
    slots = d.slots || [-48, -32, -16, 0, 16, 32, 48],
    ax = d.axis == "x",
    M = new Map(),
    S = { "-1": [], 1: [] };
  for (const side of [-1, 1])
    slots.forEach((t, i) => {
      if (rnd() < 0.2) return;
      const nm = d.models[Math.floor(rnd() * d.models.length)],
        lat = side * (24 + (rnd() < 0.3 ? 4 : 0)),
        fb = nm.startsWith("com-sky") ? 14 : 12,
        kb = szH(px + (ax ? t : lat), pz + (ax ? lat : t)),
        h = { i, t, nm, lat, kb, w: fb * kb, T: null };
      S[side].push(h);
      M.set(side + ":" + i, h);
      if (nm.startsWith("sub-") && kmodels[nm] && kmodels["sub-fence"]) rnd();
      if (rnd() < 0.7) for (let q = 0; q < 6; q++) rnd();
      if (rnd() < 0.9) rnd();
    });
  const lo = slots[0] - 8,
    hi = slots[slots.length - 1] + 8;
  for (const side of [-1, 1]) {
    let pos = lo,
      end = lo;
    const L = S[side];
    for (const h of L) {
      if (pos + h.w > hi) continue;
      h.T = pos + h.w / 2;
      end = pos + h.w;
      pos = end + HGAP;
    }
    for (const h of L) if (h.T != null && h.nm.startsWith("sub-")) [h.nm, h.sc] = deal();
    const sh = (hi - end) / 2; // centre the row in the street
    for (const h of L) if (h.T != null) h.T += sh;
  }
  M.rnd = rnd; // the random numbers go on from here in townDecor, as in buildTown
  return M;
}
// the trees buildTown puts behind the houses (name, position): for the far mockups
function townDecor(d, px, pz) {
  const M = townLay(d, px, pz),
    rnd = M.rnd,
    ax = d.axis == "x",
    out = [];
  if (M.tr) return M.tr;
  for (const side of [-1, 1])
    for (const t of d.decor || [-40, -8, 24, 56]) {
      if (rnd() < 0.4) continue;
      out.push([NG[Math.floor(rnd() * 3)], ax ? t : side * 34, ax ? side * 34 : t]);
    }
  return out;
}
// the houses buildTown places (name, position, facing, footprint): used for far mockups
function townPlan(d, px, pz) {
  const ax = d.axis == "x",
    out = [];
  for (const [k, h] of townLay(d, px, pz)) {
    if (h.T == null || !kmodels[h.nm]) continue;
    const side = +k.split(":")[0],
      lx = ax ? h.T : h.lat,
      lz = ax ? h.lat : h.T,
      face = ax ? [0, -side] : [-side, 0],
      fb = h.nm.startsWith("com-sky") ? 14 : 12,
      sh = (h.kb - 1) * fb * 0.35;
    out.push([h.nm, lx - face[0] * sh, lz - face[1] * sh, face, fb * h.kb, h.sc]);
  }
  return out;
}
function buildTown(g, d) {
  const rnd = rng(d.seed),
    slots = d.slots || [-48, -32, -16, 0, 16, 32, 48],
    ax = d.axis == "x",
    id = g.userData.id,
    LAY = townLay(d, g.position.x, g.position.z);
  for (const side of [-1, 1])
    for (let si = 0; si < slots.length; si++) {
      const t0 = slots[si];
      const h = LAY.get(side + ":" + si);
      if (d.own ? !h : rnd() < 0.2) continue;
      const nm0 = d.models[Math.floor(rnd() * d.models.length)],
        lat0 = side * (24 + (rnd() < 0.3 ? 4 : 0)),
        nm = h && h.T != null ? h.nm : nm0,
        lat = d.own ? h.lat : lat0,
        on = h && h.T != null,
        t = on ? h.T : t0,
        lx = ax ? t : lat,
        lz = ax ? lat : t,
        face = ax ? [0, -side] : [-side, 0];
      let inf = null;
      if (on) {
        const fb = nm.startsWith("com-sky") ? 14 : 12,
          kb = h.kb,
          sh = (kb - 1) * fb * 0.35,
          lx2 = lx - face[0] * sh,
          lz2 = lz - face[1] * sh;
        inf = bld(g, nm, lx2, lz2, face, fb * kb, undefined, h.sc);
        if (inf) mkHouseEnt(g, d, id, side, t0, lx2, lz2, face, inf); // the key keeps the slot: saves stay valid
        if (nm.startsWith("sub-")) yard(g, id, lx2, lz2, face, inf, Math.abs(lat) + sh, rnd);
      } else if (nm.startsWith("sub-") && kmodels[nm] && kmodels["sub-fence"]) rnd(); // the yard's random number
      if (rnd() < 0.7) {
        const cn = CNAMES[Math.floor(rnd() * CNAMES.length)],
          cl = side * (11 + rnd() * 2.5),
          co = (rnd() - 0.5) * 6,
          ct = t + (co < 0 ? -1 : 1) * (5 + Math.abs(co)),
          y1 = rnd() < 0.5 ? 0 : Math.PI,
          y2 = rnd() - 0.5,
          y3 = rnd() < 0.3 ? 2.5 : 0.3;
        if (on) carAt(g, cn, ax ? ct : cl, ax ? cl : ct, (ax ? Math.PI / 2 : 0) + y1 + y2 * y3);
      }
      if (rnd() < 0.9) {
        // half as many people: the random numbers are used as before (the town layout stays the same), every second one is skipped
        const sx = ax ? t + (rnd() - 0.5) * 8 : side * 17.5,
          sz = ax ? side * 17.5 : t + (rnd() - 0.5) * 8;
        if (on && (Math.floor(Math.abs(sx * 13 + sz * 7 + g.position.x + g.position.z)) & 1) == 0) sickAt(g, sx, sz);
      }
    }
  for (const [nm, lx, lz] of LAY.tr || []) bld(g, nm, lx, lz, [0, 1], treeTW(nm, g.position.x + lx, g.position.z + lz), 0);
  for (const side of LAY.tr ? [] : [-1, 1])
    for (const t of d.decor || [-40, -8, 24, 56]) {
      if (rnd() < 0.4) continue;
      const nm = NG[Math.floor(rnd() * 3)],
        lx = ax ? t : side * 34,
        lz = ax ? side * 34 : t;
      bld(g, nm, lx, lz, [0, 1], treeTW(nm, g.position.x + lx, g.position.z + lz), 0);
    }
  assignLoot(g, d);
  medMin(g);
}
// ---- when the streets are cleared (only bosses left) people come out and cheer by their houses ----
const HCEL = new Map(),
  HCV = new THREE.Vector3();
let HCT = 0;
function hcelDrop(k) {
  const o = HCEL.get(k);
  if (!o) return;
  for (const q of o.ppl) {
    scene.remove(q.m);
    const mx = q.m.userData.mx,
      i = mx ? kmix.indexOf(mx) : -1;
    if (i >= 0) kmix.splice(i, 1);
  }
  HCEL.delete(k);
}
function hcelUpd(dt) {
  HCT += dt;
  const on = allClear() && !FLYING && !HOUSE.cur && !pIn(pl.position.x, pl.position.z),
    px = pl.position.x,
    pz = pl.position.z;
  if (!on) {
    for (const k of [...HCEL.keys()]) hcelDrop(k);
    return;
  }
  const live = new Set();
  for (const e of HPADS) {
    if (!inScene(e.pad) || !e.pad.parent) continue;
    e.pad.getWorldPosition(HCV);
    const d = Math.hypot(HCV.x - px, HCV.z - pz);
    if (d > 130) continue;
    live.add(e.key);
    if (HCEL.has(e.key) || HCEL.size >= 30 || d < 20) continue; // never pop up right next to the player
    const r = rng(e.seed ^ 0x77c3),
      n = e.big ? 3 : r() < 0.5 ? 1 : 2,
      ks = SMODELS.filter((q) => kmodels[q]),
      o = { ppl: [] };
    if (!ks.length) continue;
    const fx = e.face[0],
      fz = e.face[1];
    for (let i = 0; i < n; i++) {
      if (BH.DEAD.has(e.key + "#" + i)) continue; // (killed by a monster, 25zf)
      // beside the door pad, a little further out, so the pad stays free
      const side = (i == 0 ? 1 : i == 1 ? -1 : 0) * (2 + r() * 0.8) + (i == 2 ? 0.3 : 0),
        out = i == 2 ? 3.4 : 1.6,
        l = new THREE.Vector3(e.pad.position.x + fx * out - fz * side, 0, e.pad.position.z + fz * out + fx * side);
      e.pad.parent.localToWorld(l);
      try {
        const m = hum(ks[Math.floor(r() * ks.length)], 1.7 + r() * 0.4, "static", 1);
        if (m.userData.mx) m.userData.mx.stopAllAction();
        const gy = H(l.x, l.z);
        m.position.set(l.x, gy, l.z);
        const arms = [];
        m.traverse((a) => {
          if (a.name == "arm-left" || a.name == "arm-right") arms.push([a, a.position.x >= 0 ? 1 : -1, a.rotation.z]);
        });
        scene.add(m);
        o.ppl.push({ m, arms, y: gy, ph: r() * 6.283, sp: 4.5 + r() * 1.5, k: e.seed + i, kind: e.kind, key: e.key + "#" + i, door: [HCV.x, HCV.z] });
      } catch (x) {}
    }
    HCEL.set(e.key, o);
  }
  for (const k of [...HCEL.keys()]) if (!live.has(k)) hcelDrop(k);
  for (const o of HCEL.values())
    for (const q of o.ppl.slice()) {
      const p = q.m.position;
      if (bhMan(q, dt)) {
        if (q.gone) o.ppl.splice(o.ppl.indexOf(q), 1);
        else if (!q.bh) (q.y = p.y), (q.t = 20), (q.calm = 0);
        continue;
      }
      // they cheer for 20 s after you show up, then just stand and watch
      q.t = (q.t || 0) + dt;
      if (q.t < 20) {
        p.y = q.y + Math.max(0, Math.sin(HCT * q.sp + q.ph)) * 0.45;
        for (const [a, s] of q.arms) a.rotation.z = s * (2.5 + 0.5 * Math.sin(HCT * 11 + q.ph));
      } else if (!q.calm) {
        q.calm = 1;
        p.y = q.y;
        for (const [a, , r0] of q.arms) a.rotation.z = r0;
      }
      q.m.rotation.y = Math.atan2(px - p.x, pz - p.z);
    }
}

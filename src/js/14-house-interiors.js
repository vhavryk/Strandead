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
  HOUSE = { cur: null, pin: null, lock: null, hb: [10, 7] },
  HLOOT = [],
  HTAKEN = {},
  HCX = 3000,
  HCZ = 3000;
function houseDims(s) {
  const r = rng(s ^ 0x51ed);
  return [8 + Math.floor(r() * 5), 6 + Math.floor(r() * 3)];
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
    e = { key, pad: pd, face, seed: hhash(key) };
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
  (g.userData.hs = g.userData.hs || []).push(e);
  HPADS.push(e);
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
  const s = HOUSE.cur ? HOUSE.cur.seed : 7,
    [hx, hz] = houseDims(s);
  HOUSE.hb = [hx, hz];
  MEDHB.housein = [hx, hz];
  hall(g, "housein", hx, hz, 1);
  doorGlass(g, "housein", "x", hx);
  const pd = rectPad(mkPad(g, hx - 2.4, 0), "x", hx - 0.3, 0, hz * 2, -1.6);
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
    p.g = null;
    for (let i = obstacles.length - 1; i >= 0; i--)
      if (obstacles[i].c == "poi:housein") obstacles.splice(i, 1);
  }
  HLOOT.length = 0;
  const [hx] = houseDims(e.seed);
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
  o.userData.bm = bm;
  A(w, Bx(0.9, 0.5, 0.6), 0x5a6b3a, 0, 0, 0);
  A(w, Bx(0.92, 0.12, 0.62), 0xffd24a, 0, 0, 0, 0x806010);
  A(w, Bx(0.3, 0.08, 0.2), 0x2a2d33, 0, 0.3, 0);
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
    const p = medSpot(g, "housein", c, used);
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
        m.add(hum(["blocky-a", "blocky-f", "blocky-i", "blocky-b"][(e.seed >>> 3) & 3], 1.75, "idle", 1));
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
  return null;
}
function talkHN(q) {
  talkLines("Survivor", HNL[(q.k >>> 2) & 3]);
}
function houseUpd(dt) {
  if (HOUSE.cur && Math.hypot(pl.position.x - HCX, pl.position.z - HCZ) > 150) {
    HOUSE.cur = null;
    HOUSE.lock = null;
  }
  if (DRIVE) return;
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
    models: [
      "sub-a",
      "sub-b",
      "sub-c",
      "sub-d",
      "sub-e",
      "sub-f",
      "sub-g",
      "sub-h",
      "sub-i",
      "sub-j",
      "sub-k",
      "sub-l",
      "sub-m",
      "sub-n",
      "sub-o",
      "sub-p",
      "sub-q",
      "sub-r",
      "sub-s",
      "sub-t",
      "sub-u",
    ],
  },
  downtown: { axis: "z", seed: 23, models: ["com-a", "com-c", "com-sky-b", "com-c", "com-low-b"] },
  oldtown: { axis: "x", seed: 37, models: ["sub-a", "sub-h", "com-a", "com-c", "com-c"] },
};
function townPlan(d) {
  const rnd = rng(d.seed),
    slots = d.slots || [-48, -32, -16, 0, 16, 32, 48],
    ax = d.axis == "x",
    out = [];
  for (const side of [-1, 1])
    for (const t of slots) {
      if (rnd() < 0.2) continue;
      const nm = d.models[Math.floor(rnd() * d.models.length)],
        lat = side * (24 + (rnd() < 0.3 ? 4 : 0)),
        lx = ax ? t : lat,
        lz = ax ? lat : t,
        face = ax ? [0, -side] : [-side, 0];
      const ok = !!kmodels[nm];
      if (ok) out.push([nm, lx, lz, face, nm.startsWith("com-sky") ? 14 : 12]);
      if (nm.startsWith("sub-") && ok && kmodels["sub-fence"]) rnd();
      if (rnd() < 0.7) {
        rnd();
        rnd();
        rnd();
        rnd();
        rnd();
        rnd();
      }
      if (rnd() < 0.6) rnd();
    }
  return out;
}
function buildTown(g, d) {
  const rnd = rng(d.seed),
    slots = d.slots || [-48, -32, -16, 0, 16, 32, 48],
    ax = d.axis == "x",
    id = g.userData.id;
  for (const side of [-1, 1])
    for (const t of slots) {
      if (rnd() < 0.2) continue;
      const nm = d.models[Math.floor(rnd() * d.models.length)],
        lat = side * (24 + (rnd() < 0.3 ? 4 : 0)),
        lx = ax ? t : lat,
        lz = ax ? lat : t,
        face = ax ? [0, -side] : [-side, 0];
      const inf = bld(g, nm, lx, lz, face, nm.startsWith("com-sky") ? 14 : 12);
      if (inf) mkHouseEnt(g, d, id, side, t, lx, lz, face, inf);
      if (nm.startsWith("sub-")) yard(g, id, lx, lz, face, inf, Math.abs(lat), rnd);
      if (rnd() < 0.7) {
        const cn = CNAMES[Math.floor(rnd() * CNAMES.length)],
          cl = side * (11 + rnd() * 2.5),
          co = (rnd() - 0.5) * 6,
          ct = t + (co < 0 ? -1 : 1) * (5 + Math.abs(co));
        carAt(
          g,
          cn,
          ax ? ct : cl,
          ax ? cl : ct,
          (ax ? Math.PI / 2 : 0) + (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * (rnd() < 0.3 ? 2.5 : 0.3),
        );
      }
      if (rnd() < 0.6)
        sickAt(g, ax ? t + (rnd() - 0.5) * 8 : side * 17.5, ax ? side * 17.5 : t + (rnd() - 0.5) * 8);
    }
  for (const side of [-1, 1])
    for (const t of d.decor || [-40, -8, 24, 56]) {
      if (rnd() < 0.4) continue;
      bld(g, NG[Math.floor(rnd() * 3)], ax ? t : side * 34, ax ? side * 34 : t, [0, 1], 4.5, 0);
    }
  assignLoot(g, d);
}

// ---- hearts heal +3 ----
const HEARTS = [];
function mkHeart(x, z, parent) {
  return;
  if (!kmodels.heart) return;
  const g = kc("heart", 0.9);
  g.position.set(x, 1.1, z);
  parent.add(g);
  HEARTS.push({ m: g, x, z, t: R() * 6 });
}
function addHearts(ch) {
  return;
  if (ch.hr || !kmodels.heart) return;
  ch.hr = 1;
  const r = rng(ch.seed ^ 0x1234567);
  if (r() < 0.35) {
    const x = ch.cx * CS + 4 + r() * (CS - 8),
      z = ch.cz * CS + 4 + r() * (CS - 8);
    if (!inPoi(x, z) && !onRoad(x, z)) mkHeart(x, z, ch.grp);
  }
}
const MEDS = [],
  MEDTAKEN = {},
  MEDPOS = {
    cryoin: [
      [-10, 6],
      [-10, -6],
      [8, 6],
    ],
    hospitalin: [
      [10, 7],
      [2, 7],
      [11, -7],
    ],
    biolabin: [
      [-12, 8],
      [12, 8],
      [0, 7],
    ],
    workshopin: [
      [6, 0],
      [-8, 2.5],
      [12, 8],
    ],
    armoryin: [
      [-14, -8],
      [14, -8],
      [13, 0],
    ],
  };
function mkMedkit() {
  const o = G(),
    w = G();
  const bm = A(o, Cy(1, 1, 6, 16), 0x6aff9a, 0, 2, 0, 0x20c060);
  o.userData.bm = bm;
  bm.material.transparent = true;
  bm.material.opacity = 0.28;
  A(w, Bx(0.7, 0.5, 0.45), 0xf4f4f4, 0, 0, 0);
  A(w, Bx(0.5, 0.14, 0.48), 0xd1292f, 0, 0, 0, 0x801010);
  A(w, Bx(0.14, 0.36, 0.48), 0xd1292f, 0, 0, 0, 0x801010);
  A(w, Bx(0.28, 0.1, 0.2), 0x9aa0ab, 0, 0.3, 0);
  o.add(w);
  o.userData.w = w;
  return o;
}
const MEDHB = {
  cryoin: [12, 8],
  hospitalin: [14, 10],
  biolabin: [14, 10],
  workshopin: [14, 9],
  armoryin: [16, 10],
};
function medSpot(g, id, p, used) {
  const hb = MEDHB[id],
    gx = g.position.x,
    gz = g.position.z;
  let best = null,
    bd = 1e9;
  for (let dx = -9; dx <= 9; dx += 0.75)
    for (let dz = -9; dz <= 9; dz += 0.75) {
      const x = p[0] + dx,
        z = p[1] + dz;
      if (Math.abs(x) > hb[0] - 2.5 || Math.abs(z) > hb[1] - 2.5) continue;
      let ok = true;
      for (const o of obstacles) {
        if (o.c !== "poi:" + id) continue;
        if (Math.hypot(gx + x - o.x, gz + z - o.z) < o.r + 0.9) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      for (const u of used)
        if (Math.hypot(u[0] - x, u[1] - z) < 3) {
          ok = false;
          break;
        }
      if (!ok) continue;
      const d = dx * dx + dz * dz;
      if (d < bd) {
        bd = d;
        best = [x, z];
      }
    }
  return best || p;
}
function addMeds(g) {
  const id = g.userData.id,
    L = MEDPOS[id];
  if (!L || g.userData.med || !g.userData.fu) return;
  g.userData.med = 1;
  const used = [];
  L.forEach((p0, i) => {
    const k = id + i;
    const p = medSpot(g, id, p0, used);
    used.push(p);
    if (MEDTAKEN[k]) return;
    const m = mkMedkit();
    m.position.set(p[0], 1, p[1]);
    g.add(m);
    MEDS.push({ m, k, x: g.position.x + p[0], z: g.position.z + p[1], t: i });
  });
}
let medMsgT = 0;
const CUBES = [],
  CUBEN = { medkit: "Medkit (3 crystals)", collector: "Crystal collector", magcharge: "Magnet charge" },
  CDROP = [];
var COLT = 0;
function dropCollector() {
  const f = pl.position,
    x = f.x - Math.sin(yaw) * 3.6,
    z = f.z - Math.cos(yaw) * 3.6,
    by = inInt(f.x, f.z) ? UG : H(x, z),
    o = G();
  let mdl;
  if (kmodels["pk-lgun"]) mdl = kc("pk-lgun", 1.3);
  else if (kmodels["fa-hopper-round"]) mdl = kc("fa-hopper-round", 0.9);
  else {
    mdl = G();
    A(mdl, Cy(0.45, 0.2, 0.7, 10), 0xffd24a, 0, 0.35, 0);
  }
  o.add(mdl);
  const bm = A(o, Cy(1, 1, 6, 16), 0xffd24a, 0, 3, 0, 0xc09010);
  bm.material.transparent = true;
  bm.material.opacity = 0.26;
  o.userData.mdl = mdl;
  o.position.set(x, by + 7, z);
  scene.add(o);
  CDROP.push({ o, x, z, by, fy: 6, vy: 0, t: 0 });
}
function cdropUpd(dt) {
  for (let i = CDROP.length - 1; i >= 0; i--) {
    const q = CDROP[i];
    q.t += dt;
    if (q.fy !== undefined) {
      q.vy -= 16 * dt;
      q.fy += q.vy * dt;
      if (q.fy <= 0) {
        q.fy = 0;
        if (q.vy < -4) {
          q.vy = -q.vy * 0.35;
          sparks(q.x, q.by + 0.4, q.z, 0xffd24a, 6);
        } else {
          q.fy = undefined;
          q.vy = 0;
        }
      }
    }
    const bb = q.fy !== undefined ? 0 : Math.sin(q.t * 2) * 0.12;
    q.o.position.y = q.by + 0.3 + bb + (q.fy || 0);
    q.o.userData.mdl.rotation.y = q.t * 1.5;
    if (q.fy === undefined && Math.hypot(q.x - pl.position.x, q.z - pl.position.z) < 2.4) {
      gear.collector = 1;
      COLCR = 0;
      scene.remove(q.o);
      CDROP.splice(i, 1);
      inv.magc = (inv.magc || 0) + 1;
      GUN.cur = "magnet";
      refTool();
      say("Crystal collector ready: it is in your weapon slot. Press Use to start it for 90 s");
      ui();
    }
  }
}
var MINES = [];
function bombHurt(x, z) {
  if (DYING) return;
  const d = Math.hypot(pl.position.x - x, pl.position.z - z),
    dm = d < 25 ? 300 : d < 50 ? 200 : d < 100 ? 100 : 0;
  if (!dm) return;
  let dm2 = dm;
  if (gear.shield > 0) {
    gear.shield = 0;
    dm2 = Math.round(dm / 2);
    try {
      shFx();
    } catch (e) {}
  }
  DIEBY = "bomb";
  DIET = T;
  hp -= dm2;
  bleed = true;
  say(
    dm2 < dm
      ? "The blast destroyed your shield: -" + dm2 + " health"
      : "The blast hit you: -" + dm2 + " health",
  );
  ui();
  if (hp <= 0) die();
}
function hasMine() {
  return gear.bomb > 0 || MINES.length > 0;
}
function mineLeft() {
  let t = 99;
  for (const m of MINES) t = Math.min(t, m.t);
  return Math.ceil(t);
}
function mineLabel() {
  if (MINES.length) return mineLeft() + "s";
  if (gear.bomb > 0) return "Mine" + (gear.bomb > 1 ? " x" + gear.bomb : "");
  return "Empty";
}
function useMine() {
  if (!(gear.bomb > 0)) {
    cd = 0.3;
    return;
  }
  if (inInt(pl.position.x, pl.position.z) || inWater(pl.position.x, pl.position.z)) {
    cd = 0.3;
    say("Cannot plant a mine here");
    return;
  }
  gear.bomb--;
  cd = 0.5;
  swing = 1;
  const b = mkBombM();
  let tx = pl.position.x - Math.sin(yaw) * 3,
    tz = pl.position.z - Math.cos(yaw) * 3;
  if (inWater(tx, tz) || inInt(tx, tz)) {
    tx = pl.position.x;
    tz = pl.position.z;
  }
  const sx = pl.position.x,
    sz = pl.position.z,
    sy = pl.position.y + 1.3;
  b.position.set(sx, sy, sz);
  scene.add(b);
  MINES.push({ x: tx, z: tz, t: 60, b, th: 0, sx, sy, sz });
  refTool();
  ui();
  say("Mine planted! RUN! 60 seconds");
}
function mineUpd(dt) {
  for (let i = MINES.length - 1; i >= 0; i--) {
    const m = MINES[i];
    m.t -= dt;
    if (m.th < 1) {
      m.th = Math.min(1, m.th + dt / 0.45);
      const k = m.th,
        gy = H(m.x, m.z);
      m.b.position.set(
        m.sx + (m.x - m.sx) * k,
        gy + (m.sy - gy) * (1 - k) + Math.sin(k * Math.PI) * 1.6,
        m.sz + (m.z - m.sz) * k,
      );
      m.b.rotation.y = k * 6;
    }
    const e = m.b.children[1];
    if (e) e.material.emissive.setHex(Math.sin(T * (m.t < 10 ? 22 : 8)) > 0 ? 0xffffff : 0xc02a10);
    if (m.t <= 0) {
      MINES.splice(i, 1);
      scene.remove(m.b);
      boom(m.x, m.z, 0xffa21c, 11);
      for (let k = 0; k < 6; k++)
        setTimeout(
          () =>
            sparks(
              m.x + (Math.random() - 0.5) * 14,
              1 + Math.random() * 4,
              m.z + (Math.random() - 0.5) * 14,
              [0xffd24a, 0xff7a2a, 0xffffff][k % 3],
              10,
            ),
          k * 120,
        );
      for (const f of foes) {
        if (f.dead) continue;
        const dx = f.m.position.x - m.x,
          dz = f.m.position.z - m.z;
        if (dx * dx + dz * dz < 100 * 100) {
          {
            const dd = Math.sqrt(dx * dx + dz * dz);
            f.hp -= f.boss ? (dd < 25 ? 300 : dd < 50 ? 200 : 100) : 99;
          }
          if (f.hp <= 0) {
            f.dead = 10;
            f.m.visible = false;
            if (f.boss) bossDown(f);
            else {
              dropFor(f);
              warKill(f);
            }
            KILLP.push([f.m.position.x, f.m.position.z]);
            if (KILLP.length > 40) KILLP.shift();
          }
        }
      }
      for (const n of NESTS) if (n.alive && !n.hatched && Math.hypot(n.x - m.x, n.z - m.z) < 100) nestBoom(n);
      if (!inInt(pl.position.x, pl.position.z)) bombHurt(m.x, m.z);
      refTool();
      ui();
    }
  }
}
var MAGON = false,
  MAGT = 0,
  MAGC = 0,
  MAGF = [],
  MAGGM = null,
  MAGMM = null;
(function () {
  const st = document.createElement("style");
  st.textContent =
    "#hit.mg{background:#7a94ee!important;color:#fff!important;text-shadow:0 0 3px #1a2060}#hit.mo{background:#ff8a1c!important;color:#fff!important;text-shadow:0 0 3px #000}";
  document.head.appendChild(st);
})();
function magLabel() {
  return MAGT > 0 && MAGON ? Math.ceil(MAGT) + "s" : MAGT > 0 || inv.magc > 0 ? "Use" : "Empty";
}
function useMagnet() {
  if (MAGT > 0) {
    cd = 0.3;
    MAGON = !MAGON;
    MAGC = 0;
    ui();
    say(MAGON ? "Crystal collector on" : "Crystal collector stopped. " + Math.ceil(MAGT) + " s left");
    return;
  }
  if (!gear.collector) return;
  if (!(inv.magc > 0)) {
    cd = 0.25;
    cwOpen("c");
    return;
  }
  inv.magc--;
  MAGT = 90;
  MAGON = true;
  MAGC = 0;
  cd = 0.4;
  refTool();
  ui();
  say("Crystal collector on for 90 s");
}
var MAGW = -1,
  MAGDM = null;
function magPaint() {
  const w = MAGON ? 1 : 0;
  if (w === MAGW || !kmodels["pk-lgun"]) return;
  MAGW = w;
  if (!MAGDM) {
    MAGDM = [];
    kmodels["pk-lgun"].traverse((o) => {
      if (o.isMesh)
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          if (m.name == "Detail" && !MAGDM.some((q) => q.m === m))
            MAGDM.push({ m, c: m.color.clone(), e: m.emissive ? m.emissive.clone() : null });
    });
  }
  for (const q of MAGDM) {
    if (w) {
      q.m.color.setHex(0x7088d8);
      if (q.m.emissive) q.m.emissive.setHex(0x1a2a60);
    } else {
      q.m.color.copy(q.c);
      if (q.e && q.m.emissive) q.m.emissive.copy(q.e);
    }
  }
}
function magnetUpd(dt) {
  if (GUN.cur != "magnet") MAGON = false;
  magPaint();
  if (MAGT > 0 && MAGON) {
    MAGT -= dt;
    if (MAGT <= 0) {
      MAGT = 0;
      MAGON = false;
      refTool();
      ui();
    }
  }
  const px = pl.position.x,
    pz = pl.position.z;
  for (let i = MAGF.length - 1; i >= 0; i--) {
    const f = MAGF[i];
    f.t += dt;
    const k = Math.min(1, f.t / f.d),
      e = k * k * (3 - 2 * k);
    f.m.position.set(
      f.x + (px - f.x) * e,
      f.y + (pl.position.y + 1.1 - f.y) * e + Math.sin(k * Math.PI) * 0.9,
      f.z + (pz - f.z) * e,
    );
    f.m.rotation.y += dt * 9;
    f.m.scale.setScalar(1 - 0.5 * k);
    if (k >= 1) {
      scene.remove(f.m);
      MAGF.splice(i, 1);
      inv.crystal += f.g;
      sparks(px, pl.position.y + 1.1, pz, 0x6affff, 6);
      ui();
    }
  }
  if (MAGT <= 0 || !MAGON || DRIVE || FLYING) return;
  MAGC -= dt;
  if (MAGC > 0) return;
  MAGC = 0.2;
  for (const n of nodes) {
    if (n.type != "crystal" || n.t > 0 || !n.m.visible) continue;
    const dx = n.x - px,
      dz = n.z - pz,
      d2 = dx * dx + dz * dz;
    if (d2 > 1225) continue;
    n.m.visible = false;
    n.t = 30;
    n.hp = n.max;
    if (!MAGGM) {
      MAGGM = new THREE.OctahedronGeometry(0.4, 0);
      MAGMM = new THREE.MeshBasicMaterial({ color: 0x6affff });
    }
    const m = new THREE.Mesh(MAGGM, MAGMM);
    m.scale.y = 1.7;
    const y = H(n.x, n.z) + 1;
    m.position.set(n.x, y, n.z);
    scene.add(m);
    MAGF.push({ m, x: n.x, y, z: n.z, t: 0, d: 0.35 + Math.sqrt(d2) / 45, g: n.gain });
    sparks(n.x, 1, n.z, 0x6affff, 6);
  }
}
function colUpd(dt) {
  if (1) return;
  COLT -= dt;
  if (COLT > 0) return;
  COLT = 0.15;
  const px = pl.position.x,
    pz = pl.position.z;
  for (const n of nodes) {
    if (n.type != "crystal" || n.t > 0 || !n.m.visible) continue;
    const dx = n.x - px,
      dz = n.z - pz;
    if (dx * dx + dz * dz > 16) continue;
    inv.crystal += n.gain;
    n.m.visible = false;
    n.t = 30;
    n.hp = n.max;
    sparks(n.x, 1, n.z, 0x6affff, 8);
    say("+" + n.gain + " crystal");
    ui();
  }
}
function mkCube(g, x, y, z, id, col) {
  if ((window.UNL || {})[id]) return;
  const root = G(),
    sp = G(),
    c = G(),
    bx = (s) => new THREE.BoxGeometry(s, s, s);
  c.add(new THREE.Mesh(bx(0.32), new THREE.MeshBasicMaterial({ color: 0xffffff })));
  c.add(
    new THREE.Mesh(
      bx(0.6),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false }),
    ),
  );
  c.add(
    new THREE.LineSegments(new THREE.EdgesGeometry(bx(0.6)), new THREE.LineBasicMaterial({ color: col })),
  );
  c.rotation.set(0.62, 0, 0.78);
  sp.add(c);
  sp.position.y = 0.75;
  root.add(sp);
  const rg = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.03, 6, 28),
    new THREE.MeshBasicMaterial({ color: col }),
  );
  rg.rotation.x = Math.PI / 2;
  rg.position.y = 0.08;
  root.add(rg);
  const bm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 5, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  bm.position.y = 2.5;
  root.add(bm);
  root.position.set(x, y, z);
  g.add(root);
  CUBES.push({ id, root, sp, rg, t: Math.random() * 6 });
}
const RDESC = {
    canister: [
      "\u{1F9EA}",
      "A refill of spray for the plane. When the spray runs out in flight, the plane takes one canister from your supplies.",
    ],
    energy: ["\u{26A1}", "Drink it to run 3 times faster than walking for 90 seconds."],
    medkit: ["\u{1FA79}", "Stops bleeding or restores 20% of your health. You can carry one at a time."],
    magcharge: [
      "\u{1F50B}",
      "A charge for the crystal collector. One charge runs the magnet for 90 seconds. Craft more when it runs out.",
    ],
    collector: [
      "\u{1F9F2}",
      "A magnet in your weapon slot (Swap). Press Use: it pulls every crystal within 35 m to you for 90 s of running time. Swap or pressing the timer pauses it.",
    ],
  },
  RIC = {
    wood: "\u{1FAB5}",
    stone: "\u{1FAA8}",
    crystal: "\u{1F48E}",
    gland: "\u{1F9EA}",
    spore: "\u{1F344}",
    sample: "\u{1F9EC}",
  },
  RNM = {
    wood: "Wood",
    stone: "Stone",
    crystal: "Crystal",
    gland: "Brute gland",
    spore: "Spores",
    sample: "Tissue sample",
  };
function showRecipe(id) {
  const r = rec.find((q) => q.id == id);
  if (!r) return;
  const d = RDESC[id] || ["\u{1F4A0}", ""];
  MENUON = true;
  $("rc-i").textContent = d[0];
  $("rc-n").textContent = r.n;
  $("rc-d").textContent = d[1];
  $("rc-ing").innerHTML = Object.entries(r.c)
    .map(([k, v]) => {
      const hv = inv[k] || 0;
      return (
        '<div class="ig ' +
        (hv >= v ? "ok" : "no") +
        '">' +
        (RIC[k] || "") +
        " " +
        (RNM[k] || k) +
        " <b>" +
        v +
        "</b><small>(have " +
        hv +
        ")</small></div>"
      );
    })
    .join("");
  $("rc").style.display = "flex";
  const c = $("rc-card");
  c.style.animation = "none";
  void c.offsetWidth;
  c.style.animation = "";
}
function rcClose() {
  $("rc").style.display = "none";
  MENUON = false;
}
function cubeUpd(dt) {
  for (let i = CUBES.length - 1; i >= 0; i--) {
    const c = CUBES[i];
    if (!inScene(c.root)) {
      CUBES.splice(i, 1);
      continue;
    }
    if ((window.UNL || {})[c.id]) {
      c.root.parent.remove(c.root);
      CUBES.splice(i, 1);
      continue;
    }
    c.t += dt;
    c.sp.rotation.y = c.t * 1.4;
    c.sp.position.y = 0.75 + Math.sin(c.t * 2) * 0.08;
    c.rg.scale.setScalar(1 + Math.sin(c.t * 3) * 0.1);
    c.root.getWorldPosition(WV);
    if (
      Math.hypot(WV.x - pl.position.x, WV.z - pl.position.z) < 2.8 &&
      Math.abs(WV.y - 1 - pl.position.y) < 3
    ) {
      sparks(WV.x, WV.y + 0.8, WV.z, 0x5affc8, 18);
      unlock(c.id, CUBEN[c.id] || c.id);
      showRecipe(c.id);
      c.root.parent.remove(c.root);
      CUBES.splice(i, 1);
    }
  }
}
function dropMed() {
  const f = pl.position,
    x = f.x - Math.sin(yaw) * 3.6,
    z = f.z - Math.cos(yaw) * 3.6,
    by = inInt(f.x, f.z) ? UG : H(x, z),
    m = mkMedkit();
  m.position.set(x, by + 7, z);
  scene.add(m);
  MEDS.push({ m, k: "craft", craft: 1, x, z, t: 0, by, fy: 6, vy: 0 });
}
function takeMed(q, i) {
  if (q.craft && MEDCR > 0) MEDCR--;
  MED = 1;
  MEDTAKEN[q.k] = 1;
  q.m.parent.remove(q.m);
  MEDS.splice(i, 1);
  say("Medkit picked up. Press the Heal button (H)");
  ui();
}
function medNear() {
  for (let i = 0; i < MEDS.length; i++) {
    const q = MEDS[i];
    if (inScene(q.m) && MED < 1 && Math.hypot(q.x - pl.position.x, q.z - pl.position.z) < 3.2) return [q, i];
  }
  return null;
}
function medUpd(dt) {
  medMsgT -= dt;
  for (const p of POIS) if (p.g && MEDPOS[p.id] && !p.g.userData.med && p.g.userData.fu) addMeds(p.g);
  const px = pl.position.x,
    pz = pl.position.z;
  for (let i = MEDS.length - 1; i >= 0; i--) {
    const q = MEDS[i];
    if (!inScene(q.m)) {
      MEDS.splice(i, 1);
      continue;
    }
    q.t += dt;
    q.m.userData.w.rotation.y = q.t * 1.5;
    if (q.fy !== undefined) {
      q.vy -= 16 * dt;
      q.fy += q.vy * dt;
      if (q.fy <= 0) {
        q.fy = 0;
        if (q.vy < -4) {
          q.vy = -q.vy * 0.35;
          sparks(q.x, q.by + 0.4, q.z, 0x6aff9a, 6);
        } else {
          q.fy = undefined;
          q.vy = 0;
        }
      }
    }
    {
      const bb = q.fy !== undefined ? 0 : Math.sin(q.t * 2) * 0.12;
      q.m.position.y = (q.by || 0) + 1 + bb + (q.fy || 0);
      q.m.userData.bm.position.y = 2 - bb;
    }
    if (q.fy === undefined && Math.hypot(q.x - px, q.z - pz) < 2.6) {
      if (MED < 1) {
        takeMed(q, i);
      } else if (medMsgT <= 0) {
        say("You can only carry one medkit");
        medMsgT = 3;
      }
    }
  }
  $("med").style.display = MED && !DRIVE && !FLYING ? "block" : "none";
  $("exv").style.display = DRIVE || FLYING ? "block" : "none";
  $("exv").textContent = FLYING ? (FLY.home ? "Man" : "Home") : "Exit";
  $("hp").style.background = bleed ? "#e0182c" : "#ff6b8a";
}
function useMed() {
  if (MED < 1) {
    say("No medkit");
    return;
  }
  if (bleed) {
    bleed = false;
    MED = 0;
    say("Bleeding stopped");
  } else if (hp >= MAXHP) {
    say("Health is full");
    return;
  } else {
    hp = Math.min(MAXHP, hp + MAXHP * 0.2);
    MED = 0;
    say("+20% health");
  }
  ui();
}
addEventListener("keydown", (e) => {
  if (e.code == "KeyH") useMed();
});
$("med").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  useMed();
});
$("land").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  goLand();
});
$("exv").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (FLYING) homeBtn();
  else if (DRIVE) exitVan();
});
addEventListener("keydown", (e) => {
  if (e.code == "KeyX") {
    if (FLYING) homeBtn();
    else if (DRIVE) exitVan();
  }
});
function heartsUpd(dt) {
  medUpd(dt);
  const px = pl.position.x,
    pz = pl.position.z;
  for (let i = HEARTS.length - 1; i >= 0; i--) {
    const h = HEARTS[i];
    if (h.m.parent !== scene && (!h.m.parent || !h.m.parent.parent)) {
      HEARTS.splice(i, 1);
      continue;
    }
    h.t += dt;
    h.m.rotation.y = h.t * 2;
    h.m.position.y = 1.1 + Math.sin(h.t * 3) * 0.15;
    if (hp < 10 && Math.hypot(h.x - px, h.z - pz) < 1.8) {
      hp = Math.min(10, hp + 3);
      h.m.parent.remove(h.m);
      HEARTS.splice(i, 1);
      ui();
      say("+3 health");
    }
  }
}

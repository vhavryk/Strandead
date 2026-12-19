// ---- autosave (localStorage) ----
const SAVEK = "stranded_save_v1";
let SAVEOK = true;
var SAVEHOLD = false;
function saveGame(dead) {
  if (!SAVEOK || SAVEHOLD || (DYING && !dead)) return;
  try {
    const fl = DYING ? [PLANE.x + 8, PLANE.z + 6] : [pl.position.x, pl.position.z],
      us = VEH.filter((v) => v.used && v.key);
    const s = {
      v: 1,
      SWK: SWKILL,
      PK: PKILL, // people the hero killed (25h-people.js)
      NST: NESTS.map((n) => (n.alive ? 0 : 1)),
      NSD: NESTS.map((n) => (n.done ? 1 : 0)),
      POD: Object.keys(POD.freed).map(Number),
      BSS: NESTS.map((n) =>
        n.boss && n.boss.dead <= 0 && n.boss.hp > 0
          ? { h: Math.round(n.boss.hp), x: +n.boss.m.position.x.toFixed(1), z: +n.boss.m.position.z.toFixed(1) }
          : 0,
      ),
      Q: Q.s == 13 ? 12 : Q.s == 15 ? 14 : Q.s,
      WAR: { left: WAR.left, kt: WAR.kt, jb: WAR.jb || 0, kts: WAR.kts || 0 },
      JOHN: JOHN.s,
      GBLK: { r: GBLK.r.slice(), pw: GBLK.pw, seen: GBLK.seen },
      RHQ,
      inv: { ...inv },
      gear: { ...gear },
      GUN: { ...GUN },
      MED,
      hp: Math.max(1, hp),
      PV,
      REC,
      REX,
      AID: AID.s,
      UNL: { ...window.UNL },
      TALKED,
      TOLD,
      VAC,
      MEDTAKEN,
      HTAKEN,
      MAGTAKEN,
      MAGT: Math.round(MAGT * 10) / 10,
      FLY: {
        cells: FLY.cells ? [...FLY.cells] : null,
        area: FLY.area || 0,
        tank: FLY.tank,
        used: FLY.used || 1,
        ord: FLY.ord || null,
      },
      pos: fl,
      ins: !!INSIDE,
      hx:
        HOUSE.cur && HOUSE.cur.pad
          ? [
              +(HOUSE.cur.wx + (HOUSE.cur.pad.userData.ax == "x" ? HOUSE.cur.pad.userData.arr : 0)).toFixed(
                1,
              ),
              +(HOUSE.cur.wz + (HOUSE.cur.pad.userData.ax == "z" ? HOUSE.cur.pad.userData.arr : 0)).toFixed(
                1,
              ),
            ]
          : null,
      yaw,
      dead: !!dead,
      cars: us.map((v) => ({
        k: v.key,
        n: v.name,
        x: +v.x.toFixed(1),
        z: +v.z.toFixed(1),
        th: +v.th.toFixed(3),
        len: v.len,
      })),
      drive: DRIVE && VAN ? us.indexOf(VAN) : -1,
      parked: PARKED ? { x: PARKED.x, z: PARKED.z, yaw: PARKED.yaw } : null,
      plf: PLFIND ? 1 : 0, // the task of Tess: find the plane
      fly:
        FLYING && !DYING && FLY.m
          ? { x: +FLY.m.position.x.toFixed(1), z: +FLY.m.position.z.toFixed(1), h: FLY.h, alt: FLY.alt }
          : null,
    };
    localStorage.setItem(SAVEK, JSON.stringify(s));
    WS.tg.push("autosave");
  } catch (e) {
    SAVEOK = false;
  }
}
function applySave(s) {
  try {
    Q.s = s.Q;
    if (s.SWK) SWKILL = s.SWK;
    PKILL = s.PK || 0;
    if (s.NST)
      s.NST.forEach((v, i) => {
        if (NESTS[i] && v) NESTS[i].alive = false;
      });
    if (s.NSD)
      s.NSD.forEach((v, i) => {
        if (NESTS[i] && v) {
          NESTS[i].done = 1;
          NESTS[i].hatched = true; // its monster is already dead
        }
      });
    // monsters that were alive keep their health and place: spawnBoss() picks this up
    PENDB = {};
    if (s.BSS)
      s.BSS.forEach((v, i) => {
        if (NESTS[i] && v && !NESTS[i].done && isFinite(v.h) && isFinite(v.x) && isFinite(v.z)) PENDB[NESTS[i].id] = v;
      });
    if (s.POD) for (const k of s.POD) POD.freed[k] = 1;
    if (s.WAR) {
      WAR.left = s.WAR.left;
      Object.assign(WAR.kt, s.WAR.kt);
      WAR.jb = s.WAR.jb || 0;
      // older saves at stage 11 already had the kill task running
      WAR.kts = s.WAR.kts != null ? s.WAR.kts : Q.s >= 11 && KTYPES.some((k) => (WAR.kt[k] || 0) > 0) ? 1 : 0;
    } else if (Q.s >= 13) Q.s = 14;
    if (s.gear && s.gear.cannon && !s.gear.bomb) gear.bomb = 1;
    if (Q.s >= 7) {
      WAR.left = Math.min(WAR.left, Q.s >= 14 ? WAR.left : 1000);
      warBoost();
    }
    Object.assign(inv, s.inv);
    Object.assign(gear, s.gear);
    if (gear.shield > SHMAX) gear.shield = SHMAX;
    Object.assign(GUN, s.GUN);
    MED = Math.min(3, +s.MED || 0);
    hp = s.dead ? MAXHP : Math.max(1, s.hp);
    PV = s.PV;
    REC = s.REC;
    REX = s.REX;
    AID.s = s.AID;
    Object.assign(window.UNL, s.UNL);
    Object.assign(TALKED, s.TALKED);
    Object.assign(TOLD, s.TOLD);
    Object.assign(VAC, s.VAC);
    if (gear.rocket) {
      gear.rocket = 0;
      gear.launcher = 1;
      inv.rkt = (inv.rkt || 0) + 1;
      window.UNL.rktTaken = 1;
    }
    if (Q.s >= 3) window.UNL.medkit = 1;
    Object.assign(MEDTAKEN, s.MEDTAKEN);
    Object.assign(HTAKEN, s.HTAKEN);
    MAGTAKEN = s.MAGTAKEN;
    if (s.JOHN != null) JOHN.s = s.JOHN;
    else if (Q.s >= 10) JOHN.s = 2;
    if (s.GBLK) Object.assign(GBLK, s.GBLK);
    else if (Q.s >= 10) GBLK = { r: [0, 0, 0], pw: 0, seen: 1 };
    RHQ = s.RHQ || 0;
    {
      const bp = POIS.find((p) => p.id == "base");
      if (bp && bp.g) blkSync(bp.g);
    }
    MAGT = s.MAGT > 0 ? s.MAGT : 0;
    MAGON = false;
    if (s.FLY && s.FLY.cells) {
      FLY.cells = new Set(s.FLY.cells.filter((k) => SPT.some((t) => t.id == k)));
      FLY.area = FLY.cells.size;
      FLY.tank = s.FLY.tank;
      FLY.used = s.FLY.used;
      FLY.ord = s.FLY.ord || null;
    }
    if (gear.pipe && PICK.m) {
      scene.remove(PICK.m);
      PICK.m = null;
    }
    if (s.pos && !s.dead && isFinite(s.pos[0]) && isFinite(s.pos[1])) {
      pl.position.x = s.pos[0];
      pl.position.z = s.pos[1];
      INSIDE = s.ins === undefined ? inInt(s.pos[0], s.pos[1]) : !!s.ins;
      if (Math.abs(pl.position.x - HCX) < 60 && Math.abs(pl.position.z - HCZ) < 60) {
        const h = s.hx && isFinite(s.hx[0]) ? s.hx : [-984, 0];
        pl.position.x = h[0];
        pl.position.z = h[1];
        INSIDE = false;
      }
      if (isFinite(s.yaw)) yaw = s.yaw;
    }
    if (!s.dead) {
      try {
        PENDC = { cars: s.cars || [], drive: s.drive };
        for (const c of PENDC.cars) USEDK[c.k] = 1;
        restoreCars();
        if (s.parked && !FLYING) {
          if (PARKED) scene.remove(PARKED.m);
          const pm = mkPlane();
          pm.position.set(s.parked.x, 0, s.parked.z);
          pm.rotation.y = s.parked.yaw;
          scene.add(pm);
          PARKED = { m: pm, x: s.parked.x, z: s.parked.z, yaw: s.parked.yaw };
          PLFIND = !!s.plf;
          if (PLFIND) ACTV = "plane";
          if (PLANE.g) PLANE.g.visible = false;
        }
        if (s.fly && isFinite(s.fly.x) && !FLYING && !DRIVE) {
          pl.position.x = s.fly.x;
          pl.position.z = s.fly.z;
          startFlight();
          FLY.take = 4;
          FLY.h = s.fly.h;
          FLY.alt = Math.max(45, s.fly.alt || 45);
          FLY.m.position.set(s.fly.x, FLY.alt, s.fly.z);
        }
      } catch (e) {}
    }
    if (typeof refTool == "function") refTool();
    ui();
    setTimeout(
      () =>
        say(
          s.dead
            ? "Progress loaded. You woke up in the cryo center"
            : "Progress loaded. You are where you stopped",
        ),
      400,
    );
  } catch (e) {}
}
function loadGame() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVEK) || "null");
    if (!s || s.v != 1) return;
    SAVEHOLD = true;
    const o = document.createElement("div");
    o.style.cssText =
      "position:fixed;inset:0;background:rgba(10,12,22,.92);color:#fff;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font:600 var(--th) sans-serif;text-align:center;padding:20px";
    const NM = [
        "Talk to survivors",
        "Find Dr. Mira",
        "Bring tissue samples",
        "Deliver vaccine doses",
        "Mass vaccine",
        "Sprayer for the plane",
        "Vaccine flight",
        "Alien ship intel",
        "Find the sapper",
        "Get the detonator",
        "Build the bomb",
        "Cloak: kill 10 of each type",
        "Plant the bomb",
        "Run!",
        "Kill all enemies",
        "Kill the monster",
        "Free the captives",
        "Blow up the nests",
        "You won",
      ],
      st = s.gear && s.gear.pipe ? NM[s.Q] || "" : "Find the axe";
    o.innerHTML =
      (s.dead ? "You died" : "Strandead") +
      '<div style="font-size:var(--tb);font-weight:400;opacity:.85">Saved game found' +
      (st ? ": " + st : "") +
      "</div>";
    const mkb = (t, f, c) => {
      const b = document.createElement("button");
      b.textContent = t;
      b.style.cssText =
        "font:600 var(--th) sans-serif;padding:14px 34px;border:0;border-radius:14px;background:" +
        c +
        ";color:#fff;min-width:230px";
      b.onclick = () => {
        o.remove();
        f();
      };
      o.appendChild(b);
    };
    mkb(
      "Continue",
      () => {
        applySave(s);
        SAVEHOLD = false;
      },
      "#2a9d4a",
    );
    mkb(
      "New game",
      () => {
        try {
          localStorage.removeItem(SAVEK);
        } catch (e) {}
        SAVEHOLD = false;
        say("New game. Find an axe near the cryo center");
      },
      "#d1292f",
    );
    document.body.appendChild(o);
  } catch (e) {
    SAVEHOLD = false;
  }
}
try {
  localStorage.setItem("stranded_t", "1");
  localStorage.removeItem("stranded_t");
} catch (e) {
  SAVEOK = false;
}

var MENUON = true,
  SENS = 1,
  QLOW = false,
  DBIG = false;
const SETK = "stranded_settings";
SAVEHOLD = true;
try {
  const o = JSON.parse(localStorage.getItem(SETK) || "null");
  if (o) {
    SENS = +o.sens || 1;
    QLOW = !!o.low;
    DBIG = !!o.big;
    AUTOF = o.af !== false; // (25r; on unless it was switched off)
  }
} catch (e) {}
document.body.classList.toggle("dbig", DBIG);
const TIPS = [
  "Cryo chamber #7 lost pressure. You are not alone out there.",
  "Find an axe first. Everything else is built from wood, stone and crystal.",
  "Bleeding stops only with a medkit. Keep one in reserve.",
  "Roads lead to every important place. Follow them.",
  "Cars hit hard, but a car kill leaves no loot.",
  "The plane can land on any road.",
  "Keep an eye on your health bar. The world is not friendly.",
];
const MSTAGE = [
  "Talk to survivors",
  "Find Dr. Mira",
  "Bring tissue samples",
  "Deliver vaccine doses",
  "Mass vaccine",
  "Sprayer for the plane",
  "Vaccine flight",
  "Alien ship intel",
  "Find the sapper",
  "Get the detonator",
  "Build the bomb",
  "Cloak: kill 10 of each type",
  "Plant the bomb",
  "Run!",
  "Kill all enemies",
  "Kill the monster",
  "Free the captives",
  "Blow up the nests",
  "You won",
];
function setSave() {
  try {
    localStorage.setItem(SETK, JSON.stringify({ sens: SENS, low: QLOW, big: DBIG, af: AUTOF }));
  } catch (e) {}
}
function setDBig(v, sync) {
  DBIG = v;
  document.body.classList.toggle("dbig", DBIG);
  setSave();
  sync();
}
// render pixel ratio: in the plane it never goes below 50% of the full device resolution
function pxRatio(fly) {
  const dm = Math.min(devicePixelRatio, 3);
  // Low quality: 1 device pixel per CSS pixel on the ground (adaptive), 75% of that in the plane
  if (QLOW) return fly ? 0.75 * Math.min(dm, 1) : AQS;
  // flight: a fixed 65% of the full resolution (75% was too much: 50 FPS);
  // no adaptive steps in the air
  return (fly ? Math.min(dm, Math.max(1, dm * (JT.on && JT.hi ? 0.8 : 0.65))) : AQS * dm) * (JT.on && JT.low ? 0.5 : 1);
}
// the canvas is re-created (and cleared: a black frame on some phones) only when the ratio really changes
function applyQ() {
  const r = pxRatio(FLYING);
  if (r === ren.getPixelRatio()) return;
  WS.rsz = (WS.rsz || 0) + 1; // canvas re-creations, shown in the Debug dump
  ren.setPixelRatio(r);
  ren.setSize(innerWidth, innerHeight);
}
function peekSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVEK) || "null");
    return s && s.v == 1 ? s : null;
  } catch (e) {
    return null;
  }
}
function mkSnow(box, n) {
  for (let i = 0; i < n; i++) {
    const d = document.createElement("i"),
      z = 2 + Math.random() * 3;
    d.style.cssText =
      "left:" +
      Math.random() * 100 +
      "%;width:" +
      z +
      "px;height:" +
      z +
      "px;animation-duration:" +
      (8 + Math.random() * 10) +
      "s;animation-delay:-" +
      Math.random() * 14 +
      "s;--dx:" +
      (Math.random() - 0.5) * 120 +
      "px;opacity:" +
      (0.35 + Math.random() * 0.5);
    box.appendChild(d);
  }
}
function mkStars() {
  const g = document.getElementById("stars");
  if (!g) return;
  let a = 12345;
  const r = () => (a = (a * 1664525 + 1013904223) >>> 0) / 4294967296;
  let t = "";
  for (let i = 0; i < 70; i++) {
    t +=
      '<circle class="tw" style="animation-delay:-' +
      (r() * 5).toFixed(2) +
      's" cx="' +
      (r() * 1600).toFixed(0) +
      '" cy="' +
      (r() * 520).toFixed(0) +
      '" r="' +
      (0.8 + r() * 1.8).toFixed(1) +
      '" fill="#fff"/>';
  }
  g.innerHTML = t;
}
function fadeOut(el, ms, cb) {
  el.style.opacity = 0;
  setTimeout(() => {
    el.style.display = "none";
    if (cb) cb();
  }, ms);
}
function showIntro() {
  const i = $("intro");
  i.style.display = "flex";
  i.style.opacity = 1;
  setTimeout(() => {
    i.style.opacity = 0;
    setTimeout(() => (i.style.display = "none"), 2100);
  }, 7000);
}
function startNew() {
  try {
    localStorage.removeItem(SAVEK);
  } catch (e) {}
  SAVEHOLD = false;
  MENUON = false;
  $("cfg").style.display = "flex";
  fadeOut($("mm"), 600);
  showIntro();
  say("New game. Find an axe near the cryo center");
}
function startCont(s) {
  SAVEHOLD = false;
  MENUON = false;
  $("cfg").style.display = "flex";
  fadeOut($("mm"), 600);
  applySave(s);
}
function menuState() {
  const s = peekSave();
  $("mm-c").disabled = !s;
  $("mm-sub").textContent = s
    ? "Saved: " + (s.gear && s.gear.pipe ? MSTAGE[s.Q] || "In progress" : "Find the axe")
    : "No saved game yet";
  return s;
}
function showMenu() {
  menuState();
  const m = $("mm");
  m.style.display = "flex";
  requestAnimationFrame(() => requestAnimationFrame(() => (m.style.opacity = 1)));
}
function wireMenu() {
  const n = $("mm-n");
  let ar = 0;
  $("mm-c").onclick = () => {
    const s = peekSave();
    if (s) startCont(s);
  };
  n.onclick = () => {
    if (peekSave()) {
      $("cf").style.display = "flex";
      return;
    }
    startNew();
  };
  $("cf-n").onclick = () => {
    $("cf").style.display = "none";
  };
  $("cf-y").onclick = () => {
    $("cf").style.display = "none";
    startNew();
  };
  const qh = $("q-hi"),
    ql = $("q-lo"),
    sl = $("sens"),
    dl = $("st-del");
  let da = 0;
  const sync = () => {
    qh.classList.toggle("on", !QLOW);
    ql.classList.toggle("on", QLOW);
    $("d-sm").classList.toggle("on", !DBIG);
    $("d-lg").classList.toggle("on", DBIG);
    $("af-on").classList.toggle("on", AUTOF);
    $("af-off").classList.toggle("on", !AUTOF);
    sl.value = SENS;
    $("sensv").textContent = SENS.toFixed(1) + "x";
    dl.disabled = !peekSave();
    dl.textContent = da ? "Tap again to delete" : "Delete saved game";
  };
  $("mm-s").onclick = () => {
    da = 0;
    sync();
    $("st").style.display = "flex";
  };
  $("st-x").onclick = () => {
    $("st").style.display = "none";
    menuState();
  };
  $("d-sm").onclick = () => setDBig(false, sync);
  $("d-lg").onclick = () => setDBig(true, sync);
  $("af-on").onclick = () => setAutoF(true, sync);
  $("af-off").onclick = () => setAutoF(false, sync);
  qh.onclick = () => {
    QLOW = false;
    setSave();
    applyQ();
    sync();
  };
  ql.onclick = () => {
    QLOW = true;
    setSave();
    applyQ();
    sync();
  };
  sl.oninput = () => {
    SENS = +sl.value;
    setSave();
    sync();
  };
  dl.onclick = () => {
    if (!da) {
      da = 1;
      sync();
      setTimeout(() => {
        da = 0;
        sync();
      }, 3500);
      return;
    }
    try {
      localStorage.removeItem(SAVEK);
    } catch (e) {}
    da = 0;
    sync();
    menuState();
  };
}

function cwFit() {
  const c = document.querySelector(".cwc");
  if (!c) return;
  c.style.transform = "none";
  const w = c.offsetWidth || 640,
    h = c.offsetHeight || 560,
    z = Math.max(1, Math.min(1.5, (innerWidth * 0.97) / w, (innerHeight * 0.97) / h));
  c.style.transform = z > 1.005 ? "scale(" + z.toFixed(3) + ")" : "none";
}
addEventListener("resize", () => {
  if ($("cw") && $("cw").style.display == "flex") cwFit();
});
// the buttons of the game open the menu when the finger comes down; lifting it made a click on whatever of the menu lay under it (a recipe
// was crafted at once). So a click counts in the menu only after a touch that began in the menu
var CWG = false;
addEventListener("pointerdown", (e) => e.target.closest && e.target.closest("#cw") && (CWG = false), true);
addEventListener(
  "click",
  (e) => {
    if (!CWG || !e.isTrusted || !e.detail || !e.target.closest || !e.target.closest("#cw")) return;
    e.stopPropagation();
    e.preventDefault();
  },
  true,
);
function cwOpen(t) {
  if (MENUON || DYING) return;
  MENUON = CWG = true;
  $("cw").style.display = "flex";
  cwTab(t || "t");
  cwFit();
}
var CRAFTEL = null;
function craftHome() {
  const c = CRAFTEL || (CRAFTEL = $("craft"));
  if (c.parentNode !== $("top")) $("top").appendChild(c);
  c.style.display = "none";
  return c;
}
function cwClose() {
  OUTW = null;
  craftHome();
  $("cw").style.display = "none";
  MENUON = false;
}
var PORT = {};
function foePortrait(t) {
  if (PORT[t]) return PORT[t];
  try {
    const f = foes.find((q) => q.type == t && q.ch && q.m.children[0]);
    if (!THREE.SkeletonUtils) return "";
    const EN = (ENMAP[t] || [ENEMY])[0];
    if (!f && !kmodels[EN]) return "";
    const cv = document.createElement("canvas");
    cv.width = cv.height = 192;
    const rd = new THREE.WebGLRenderer({
      canvas: cv,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    rd.setSize(192, 192, false);
    rd.setClearColor(0x000000, 0);
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xffffff, 0x556070, 0.9));
    const dl = new THREE.DirectionalLight(0xffffff, 0.9);
    dl.position.set(2, 4, 3);
    sc.add(dl);
    let m;
    if (f) m = THREE.SkeletonUtils.clone(f.m.children[0]);
    else {
      // no skinned enemy of this type in the pool yet: build from the model, tinted like skinFoe()
      const c = THREE.SkeletonUtils.clone(kmodels[EN]),
        TN = ETINT[t];
      c.traverse((o) => {
        if (o.isMesh && o.material && !Array.isArray(o.material)) {
          o.material = o.material.clone();
          if (TN) o.material.color.setHex(TN[0]);
        }
      });
      c.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(c);
      c.position.y -= bb.min.y;
      m = new THREE.Group();
      m.add(c);
      m.scale.setScalar(2 / Math.max(bb.getSize(new THREE.Vector3()).y, 0.01));
    }
    m.traverse((o) => {
      o.visible = true; // foeLod() may have hidden the far/behind enemy
    });
    m.rotation.y = 0.5;
    sc.add(m);
    const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    cam.position.set(0, 1.15, 4.6);
    cam.lookAt(0, 1, 0);
    rd.render(sc, cam);
    PORT[t] = cv.toDataURL("image/png");
    rd.dispose();
    if (rd.forceContextLoss) rd.forceContextLoss();
  } catch (e) {
    return "";
  }
  return PORT[t] || "";
}
function dirTag(x, z) {
  if (x == null || z == null) return "";
  const px = pl.position.x,
    pz = pl.position.z,
    ex = x - px,
    ez = z - pz,
    d = Math.hypot(ex, ez);
  let fx, fz, sp, ic;
  if (FLYING && FLY.m) {
    fx = Math.sin(FLY.h);
    fz = Math.cos(FLY.h);
    sp = 75;
    ic = "✈️";
  } else if (DRIVE && VAN) {
    fx = Math.sin(VAN.th);
    fz = Math.cos(VAN.th);
    sp = 25;
    ic = "\u{1F697}";
  } else {
    fx = -Math.sin(yaw);
    fz = -Math.cos(yaw);
    sp = EN > 0 ? HRUN : HWALK;
    ic = "\u{1F6B6}";
  }
  const a = d < 4 ? 0 : Math.atan2(-ex * fz + ez * fx, ex * fx + ez * fz),
    t = Math.max(1, Math.round(d / sp)),
    tt = t < 90 ? t + " s" : Math.round(t / 60) + " min";
  return (
    ' <span class="dr">' +
    (d < 4
      ? "\u{1F4CD} here"
      : '<b style="display:inline-block;transform:rotate(' +
        a.toFixed(2) +
        'rad)">↑</b> ' +
        (d >= 1000 ? (d / 1000).toFixed(1) + " km" : Math.round(d) + " m") +
        " · " +
        ic +
        " ~" +
        tt) +
    "</span>"
  );
}
(function () {
  const st = document.createElement("style");
  st.textContent =
    ".dr{display:inline-block;margin-left:6px;opacity:.9;font-size:1em;white-space:nowrap;color:#9fe3ff}";
  document.head.appendChild(st);
})();
// ---- active task: chosen with the target button in the Tasks tab; its direction is shown at the top centre ----
var ACTV = "story";
function storyTarget() {
  const names = ["Find the axe"].concat(MSTAGE),
    idx = gear.pipe ? Math.min(names.length - 1, Q.s + 1) : 0;
  let x = null,
    z = null;
  if (Q.s == 9 && gear.pipe) {
    // Get the detonator: always towards Captain John
    x = -385; // the headquarters door at the military base
    z = -5062;
  } else if (Q.s == 4 && gear.pipe) {
    // Mass vaccine: always towards Oleg's biolab (also while you are still collecting the components)
    x = 0;
    z = 1017;
  } else {
    const pf = PLFIND;
    PLFIND = false; // the plane is a target of its own
    const o = obj();
    PLFIND = pf;
    if (o && o[1] != null) (x = o[1]), (z = o[2]);
  }
  return { id: "story", n: names[idx], x, z };
}
// every open task that has a place to go to
function taskTargets() {
  const L = [storyTarget()],
    U = window.UNL;
  if (PLFIND && planeAway()) L.push({ id: "plane", n: "Find the plane", x: PARKED.x, z: PARKED.z });
  if (Q.s == 3 && gear.pipe) {
    const PN = { aid: "Vaccinate Aid", oleg: "Vaccinate Oleg", tess: "Vaccinate Tess" },
      VP = { aid: [496, 48], oleg: [0, 1017], tess: [-83, -40] };
    for (const k in PN) if (!VAC[k]) L.push({ id: "vac_" + k, n: PN[k], x: VP[k][0], z: VP[k][1] });
  }
  if (U.t_drone == 2 && !U.energy) L.push({ id: "energy", n: "Supermarket", x: 2000, z: -40 });
  if (Q.s >= 7 && !gear.rh) L.push({ id: "gift", n: "Gift from Tess", x: -83, z: -40 });
  for (const id of ["pistol", "shotgun", "rifle"])
    if (U["t_" + id] && !gear[id]) L.push({ id: "arm_" + id, n: "Armory: " + id, x: 496, z: 48 });
  if (U.t_rocket && !U.rktTaken && !gear.launcher) L.push({ id: "rocket", n: "Rocket launcher", x: 496, z: 48 });
  if (Q.s == 6 && FLY.cells) for (const t of sprayOrd()) if (!FLY.cells.has(t.id)) L.push({ id: "spray_" + t.id, n: "Spray " + t.id, x: t.x, z: t.z });
  return L;
}
function activeTarget() {
  const L = taskTargets();
  return L.find((q) => q.id == ACTV) || L[0];
}
function tgB(id) {
  return '<button class="tg' + (ACTV == id ? " on" : "") + '" data-a="' + id + '" title="Make active">\u{1F3AF}</button>';
}
(function () {
  const st = document.createElement("style");
  st.textContent =
    ".tk{position:relative;padding-right:62px!important}.tg{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:46px;height:40px;border-radius:10px;border:2px solid #ffcf5a55;background:#ffffff10;font-size:20px;line-height:1;opacity:.75;text-decoration:none}" +
    ".tg.on{background:#ffcf5a;border-color:#ffcf5a;opacity:1}.tk.d .tg{display:none}" +
    "#hdir{display:flex;align-items:center;gap:6px}#hdir img{display:block;flex:0 0 auto}#hdir i{font-style:normal;min-width:3.1em;white-space:nowrap;font-variant-numeric:tabular-nums}" +
    "#hmode{align-items:center;gap:5px;font:700 var(--tb)/34px system-ui,sans-serif;white-space:nowrap;text-shadow:0 1px 3px #000c}#hmode svg,#hmode img{display:block}#hmode i{font-style:normal}#hmode i.spd{margin-left:8px;opacity:.85;min-width:84px}";
  document.head.appendChild(st);
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".tg");
    if (!b) return;
    e.stopPropagation();
    ACTV = b.dataset.a;
    const a = activeTarget();
    say("Active task: " + (a ? a.n : ""));
    cwTab("t");
  });
})();
// in the health panel after the number: the mode icon - car + condition, plane + altitude (nothing on foot)
const ICAR =
    '<img src="data:image/png;base64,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" width="33" height="24" alt="">',
  IPLANE =
    '<img src="data:image/png;base64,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" width="30" height="26" alt="">';
// next to the health number: an arrow towards the active task. The target direction is taken every frame,
// the arrow itself turns to it smoothly (about 3 s for a full turn to settle)
var TDA = null,
  TDL = 0;
const IARROW = '<img src="data:image/png;base64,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" width="28" height="28" alt="">';
function tdirArrow() {
  const ar = $("hdir");
  if (!ar) return;
  const now = performance.now(),
    dt = Math.min(0.1, (now - (TDL || now)) / 1000);
  TDL = now;
  const a = activeTarget();
  if (!(a && a.x != null && !(HOUSE && HOUSE.cur) && !pIn(pl.position.x, pl.position.z))) {
    if (ar._h !== "") {
      ar._h = "";
      ar.innerHTML = "";
      ar.style.display = "none";
    }
    TDA = null;
    return;
  }
  const ya = FLYING && FLY.m ? FLY.h + Math.PI : yaw,
    sx = a.x - pl.position.x,
    sz = a.z - pl.position.z,
    ff = -sx * Math.sin(ya) - sz * Math.cos(ya),
    rr = sx * Math.cos(ya) - sz * Math.sin(ya),
    tg = Math.atan2(rr, ff);
  if (TDA == null) TDA = tg;
  else {
    const d = Math.atan2(Math.sin(tg - TDA), Math.cos(tg - TDA));
    TDA += d * (1 - Math.exp(-dt / 0.75)); // ~95% of the turn done in 3 s
  }
  if (!ar.firstChild || ar._h === "") {
    ar.innerHTML = IARROW + "<i></i>"; // the arrow and the metres to the target
    ar._h = "a";
    ar._m = "";
    ar._r = null;
    ar.style.display = "";
  }
  const r = Math.round(TDA * 100) / 100;
  if (ar._r !== r) {
    ar._r = r;
    ar.firstChild.style.transform = "rotate(" + r + "rad)";
  }
  // metres to the target: to 1 m, from 1000 m to 10 m; once in 2 s (the user, 18.12.2026), at once for another task
  const k = a.n || a.id || "";
  if (!(now - ar._mt < 2000) || !ar._m || ar._k !== k) {
    const d = Math.hypot(sx, sz),
      m = (d < 1000 ? Math.round(d) : Math.round(d / 10) * 10) + " m";
    ar._mt = now;
    ar._k = k;
    if (ar._m !== m) ar.lastChild.textContent = ar._m = m;
  }
}
// on foot: the walking figure, light blue with a dark outline
const IWALK = '<img src="data:image/png;base64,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" width="18" height="28" alt="">';
function tdirUpd() {
  tdirArrow();
  // the heart and the car icon go darker, down to black, as health / the car's condition drop
  {
    const hb = $("bar"),
      kh = Math.round((0.12 + 0.88 * Math.max(0, Math.min(1, hp / MAXHP))) * 20) / 20;
    if (hb && hb._k !== kh) {
      hb._k = kh;
      hb.style.filter = kh >= 1 ? "" : "brightness(" + kh + ")";
    }
  }
  const md = $("hmode");
  if (!md) return;
  const m =
    FLYING && FLY.m
      ? IPLANE + "<i>" + Math.round(Math.max(0, FLY.alt || 0)) + " m</i>"
      : DRIVE && VAN
        ? ICAR + "<i>" + Math.round((VAN.hp ?? 1) * 100) + "%</i><i class=\"spd\">" + Math.round(Math.abs(VAN.v || 0) * 3.6 / 2) * 2 + " km/h</i>"
        : IWALK;
  if (md._h !== m) {
    md._h = m;
    md.innerHTML = m;
    md.style.display = m ? "flex" : "none";
  }
  const ic = md.firstChild,
    kc = DRIVE && VAN ? Math.round((0.1 + 0.9 * Math.max(0, Math.min(1, VAN.hp ?? 1))) * 20) / 20 : 1;
  if (ic && ic.style && ic._k !== kc) {
    ic._k = kc;
    ic.style.filter = kc >= 1 ? "" : "brightness(" + kc + ")";
  }
}
function cwTab(t) {
  const b = $("cw-body");
  craftHome();
  for (const x of document.querySelectorAll(".tabs button[data-t]"))
    x.classList.toggle("on", x.dataset.t == t);
  if (t == "t") {
    const o = obj0(),
      names = ["Find the axe"].concat(MSTAGE),
      idx = gear.pipe ? Math.min(names.length - 1, Q.s + 1) : 0;
    // the way to go: the task's own place, else the active target's
    let tx = o ? o[1] : null,
      tz = o ? o[2] : null;
    if (tx == null) {
      const a = activeTarget();
      if (a && a.x != null) {
        tx = a.x;
        tz = a.z;
      }
    }
    const pr = Math.max(0, Math.min(1, idx / Math.max(1, names.length - 1)));
    let s =
      '<div class="now"><small>Current task</small>' +
      (o && o[0] ? o[0] : "Survive") +
      (tx != null ? "<div>" + dirTag(tx, tz) + "</div>" : "") +
      "</div>" +
      // the story so far: a bar and "Chapter n of N"
      '<div class="stp"><span>Chapter ' +
      (idx + 1) +
      " of " +
      names.length +
      '</span><div><i style="width:' +
      Math.round(pr * 100) +
      '%"></i></div></div>' +
      // the standing rule: do not kill people (more than 50 and the mission is lost)
      '<div class="tk ' + (PKILL > 40 ? "no" : "c") + '">Do not kill people: ' + PKILL + " / " + PKMAX + " killed</div>";
    if (PLFIND && planeAway()) s += '<div class="tk c">▶ Find the plane' + dirTag(PARKED.x, PARKED.z) + tgB("plane") + "</div>";
    const stg = storyTarget();
    for (let i = 0; i < names.length && i <= idx; i++)
      s +=
        '<div class="tk ' +
        (i < idx ? "d" : "c") +
        '">' +
        (i < idx ? "✓ " : "▶ ") +
        names[i] +
        (i == idx && stg.x != null ? dirTag(stg.x, stg.z) + tgB("story") : "") +
        "</div>";
    if (Q.s == 3 && gear.pipe) {
      const PN = { aid: "Aid at the armory", oleg: "Oleg at the biolab", tess: "Tess at the workshop" },
        VP = { aid: [496, 48], oleg: [0, 1017], tess: [-83, -40] };
      let first = 1;
      for (const k of ["aid", "oleg", "tess"]) {
        const dn = VAC[k];
        s +=
          '<div class="tk ' +
          (dn ? "d" : first ? "c" : "f") +
          '">' +
          (dn ? "✓ " : first ? "▶ " : "○ ") +
          "Vaccinate " +
          PN[k] +
          (dn ? "" : dirTag(VP[k][0], VP[k][1]) + tgB("vac_" + k)) +
          "</div>";
        if (!dn) first = 0;
      }
    }
    if (idx < names.length - 1) s += '<div class="tk f">○ ???</div>';
    if (window.UNL.t_drone == 1)
      s +=
        '<div class="tk c">▶ Drone drill: ' +
        (DR.m
          ? "the drone is coming, hide indoors!"
          : "kills " + Math.min(DRONEK, KILLS) + "/" + DRONEK + " within 1 km, then hide indoors") +
        "</div>";
    else if (window.UNL.t_drone == 2)
      s +=
        '<div class="tk d">✓ Drone drill: hid from the drone</div>' +
        (window.UNL.energy
          ? '<div class="tk d">✓ Supermarket: energy drink recipe</div>'
          : '<div class="tk c">▶ Visit the supermarket: energy drink recipe' + dirTag(2000, -40) + tgB("energy") + "</div>");
    if (Q.s >= 7)
      s += gear.rh
        ? '<div class="tk d">✓ Gift from Tess: rock harvester</div>'
        : '<div class="tk c">▶ Gift from Tess: rock harvester (' + rhHave() + ")" + dirTag(-83, -40) + tgB("gift") + "</div>";
    for (const id of ["pistol", "shotgun", "rifle"]) {
      if (!window.UNL["t_" + id]) continue;
      const r = rec.find((q) => q.id == id);
      s += gear[id]
        ? '<div class="tk d">✓ Armory: ' + r.n + "</div>"
        : '<div class="tk c">▶ Armory: bring ' +
          armNeed(r.c) +
          " for the " +
          r.n.toLowerCase() +
          dirTag(496, 48) +
          tgB("arm_" + id) +
          "</div>";
    }
    if (window.UNL.t_rocket && !window.UNL.rktTaken && !gear.launcher)
      s +=
        '<div class="tk c">▶ Rocket launcher on the table next to Aid: 100 crystals (' +
        Math.min(100, inv.crystal) +
        "/100)" +
        dirTag(496, 48) +
        tgB("rocket") +
        "</div>";
    if (tankTask()) s += '<div class="tk c">▶ Craft a spray canister: ' + tankNeed() + "</div>";
    if (Q.s == 6 && FLY.cells) {
      const nt = sprayNext();
      for (const t of sprayOrd())
        s +=
          '<div class="tk ' +
          (FLY.cells.has(t.id) ? "d" : t === nt ? "c" : "f") +
          '">' +
          (FLY.cells.has(t.id) ? "✓ " : t === nt ? "▶ " : "○ ") +
          "Spray " +
          t.id +
          (FLY.cells.has(t.id) ? "" : dirTag(t.x, t.z) + tgB("spray_" + t.id)) +
          "</div>";
    }
    {
      const k = s.indexOf('<div class="tk'),
        it = k < 0 ? [] : s.slice(k).match(/<div class="tk [cdf]">.*?<\/div>/g) || [],
        od = { c: 0, f: 1, d: 2 };
      const so = it
        .map((x, i) => [x, i])
        .sort((a, b) => od[a[0][15]] - od[b[0][15]] || a[1] - b[1])
        .map((q) => q[0]);
      if (k >= 0) s = s.slice(0, k) + so.join("");
    }
    b.innerHTML = s;
  } else if (t == "c") {
    b.innerHTML = "";
    const c = CRAFTEL;
    c.style.display = "flex";
    b.appendChild(c);
    ui();
  } else if (t == "e") {
    const AM = " Sometimes ammo too: +3 pistol, +5 rifle, +2 shells.";
    const E = [
      [
        "\u{1F577}\uFE0F",
        "Crawler",
        "Small, fast, hunts in packs",
        "HP 6",
        "Pounce: lunges at you from up to 7 m, then retreats into the pack. Kill them before they close in.",
        "1 tissue sample (for the vaccine)." + AM,
      ],
      [
        "\u{1F47B}",
        "Phantom",
        "Fast, ghostly, hard to pin down",
        "HP 7",
        "Blink: every few seconds it vanishes and reappears 3 to 4 m from you, often at your back. Keep moving and turn fast.",
        "1 tissue sample (for the vaccine)." + AM,
      ],
      [
        "\u{1F9A3}",
        "Brute",
        "Huge, slow and very tough",
        "HP 24",
        "Ground slam: stops, shakes for a moment, then smashes the ground. A tall shockwave wall rolls across the ground to about 9 m. If it catches you, you take 2 damage. Keep your distance or dodge during the wind-up.",
        "1 brute gland (shotgun, bomb)." + AM,
      ],
      [
        "\u{1F9EA}",
        "Spitter",
        "Keeps its distance and shoots",
        "HP 9",
        "Acid spit: fires glowing pink bolts from afar and backs away if you get close. Every third shot is a three-way volley.",
        "1 spore (vaccine, assault rifle)." + AM,
      ],
      [
        "\u{1F4A5}",
        "Burster",
        "Swollen runner that blows up",
        "HP 10",
        "Detonation: runs at you, swells and flashes yellow-orange for about a second, then explodes in a big fireball with smoke and a screen shake for 2 damage within 6 m. Kill it before it blows, or you get no spores.",
        "1 spore (vaccine, assault rifle)." + AM,
      ],
    ];
    const EK = ["crawler", "phantom", "brute", "spitter", "burster"];
    b.innerHTML = E.map((e, i) => {
      const im = foePortrait(EK[i]);
      return (
        '<div class="en"><h4>' +
        (im ? '<img class="ep" src="' + im + '">' : "<i>" + e[0] + "</i>") +
        e[1] +
        "<b>" +
        e[3] +
        "</b></h4><p>" +
        e[2] +
        "</p><p>" +
        e[4] +
        '</p><p class="dr">You get: ' +
        e[5] +
        "</p></div>"
      );
    }).join("");
  } else if (t == "r") {
    const R = [
      ["\u{1FAB5}", "Wood", inv.wood],
      ["\u{1FAA8}", "Stone", inv.stone],
      ["\u{1F48E}", "Crystal", inv.crystal],
      ["\u{1F9EC}", "Tissue samples", inv.sample || 0],
      ["\u{1F9EA}", "Brute glands", inv.gland || 0],
      ["\u{1F344}", "Spores", inv.spore || 0],
      ["\u{1F489}", "Vaccine doses", inv.dose || 0],
      [wI("medkit", "\u{1FA79}"), "Medkits", MED || 0],
    ];
    if (gear.rh) R.push(["\u{26CF}", "Rock harvester", 1]);
    if (inv.batt > 0) R.push(["\u{1F50B}", "Harvester battery", inv.batt]);
    if (inv.fuel > 0) R.push(["\u26FD", "Chainsaw fuel", inv.fuel]);
    if (GUN.pistol) R.push([wI("ammo", "\u{1F52B}"), "Pistol ammo", GUN.ammo]);
    if (GUN.shotgun) R.push([wI("shells", "\u{1F4A5}"), "Shells", GUN.shells]);
    if (GUN.rifle) R.push([wI("rammo", "\u{1F3AF}"), "Rifle ammo", GUN.rammo]);
    if (inv.mag) R.push(["\u{1F4E6}", "Det. magazine", 1]);
    if (gear.bomb) R.push([wI("bomb", "\u{1F4A3}"), "Bomb", 1]);
    if (gear.cloak > 0) R.push(["\u{1F9E5}", "Invisibility cloaks", gear.cloak]);
    if (gear.launcher) R.push([wI("rocket", "\u{1F680}"), "Rockets", inv.rkt || 0]);
    if (gear.collector) R.push([wI("collector", "\u{1F9F2}"), "Collector charges", inv.magc || 0]);
    if (inv.tank > 0 || window.UNL.canister) R.push([wI("canister", "\u{1F9EA}"), "Spray canisters", inv.tank || 0]);
    b.innerHTML =
      '<div class="rg">' +
      R.map(
        (r) =>
          '<div class="rt' +
          (r[2] ? "" : " z") +
          '"><span>' +
          r[0] +
          "</span>" +
          r[1] +
          "<b>" +
          (r[2] || 0) +
          "</b></div>",
      ).join("") +
      "</div>" +
      (bleed
        ? '<div class="now" style="margin-top:10px;border-color:#a45bff">You are bleeding. Use a medkit.</div>'
        : "");
  } else {
    b.innerHTML =
      '<div class="row">Sound<div class="seg"><button id="c-son">On</button><button id="c-soff">Off</button></div></div><div class="row" style="margin-top:14px">Graphics quality<div class="seg"><button id="c-hi">High</button><button id="c-lo">Low</button></div></div><div class="row" style="margin-top:14px">Text size<div class="seg"><button id="c-ds">Small</button><button id="c-dl">Large</button></div></div><div class="row" style="margin-top:14px">Auto fire<div class="seg"><button id="c-afon">On</button><button id="c-afoff">Off</button></div></div><div class="row" style="margin-top:14px"><span>Look sensitivity <b id="c-sv"></b></span><input type="range" id="c-sens" min="0.4" max="2" step="0.1"></div><div class="row" style="margin-top:18px;justify-content:center"><button class="mb" id="c-del">Delete saved game</button></div>';
    const qh = $("c-hi"),
      ql = $("c-lo"),
      sl = $("c-sens"),
      sync = () => {
        qh.classList.toggle("on", !QLOW);
        ql.classList.toggle("on", QLOW);
        $("c-ds").classList.toggle("on", !DBIG);
        $("c-dl").classList.toggle("on", DBIG);
        $("c-afon").classList.toggle("on", AUTOF);
        $("c-afoff").classList.toggle("on", !AUTOF);
        sl.value = SENS;
        $("c-sv").textContent = SENS.toFixed(1) + "x";
        $("c-son").classList.toggle("on", AUD.on);
        $("c-soff").classList.toggle("on", !AUD.on);
      };
    $("c-son").onclick = () => (audSet(true), sync());
    $("c-soff").onclick = () => (audSet(false), sync());
    $("c-ds").onclick = () => setDBig(false, sync);
    $("c-dl").onclick = () => setDBig(true, sync);
    $("c-afon").onclick = () => setAutoF(true, sync);
    $("c-afoff").onclick = () => setAutoF(false, sync);
    qh.onclick = () => {
      QLOW = false;
      setSave();
      applyQ();
      sync();
    };
    ql.onclick = () => {
      QLOW = true;
      setSave();
      applyQ();
      sync();
    };
    sl.oninput = () => {
      SENS = +sl.value;
      setSave();
      sync();
    };
    sync();
    {
      const db = $("c-del");
      let d2 = 0;
      db.onclick = () => {
        if (!d2) {
          d2 = 1;
          db.textContent = "Tap again to delete";
          setTimeout(() => {
            d2 = 0;
            db.textContent = "Delete saved game";
          }, 3500);
          return;
        }
        try {
          localStorage.removeItem(SAVEK);
        } catch (e) {}
        DYING = true;
        location.reload();
      };
    }
  }
}
// rewarded ad: uses the CrazyGames SDK when it is on the page, otherwise a short placeholder countdown
function showRewardedAd(done) {
  try {
    const ad = window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.ad;
    if (ad && ad.requestAd) {
      ad.requestAd("rewarded", { adFinished: () => done(true), adError: () => done(false), adStarted: () => {} });
      return;
    }
  } catch (e) {}
  let o = document.getElementById("adov");
  if (!o) {
    o = document.createElement("div");
    o.id = "adov";
    document.body.appendChild(o);
  }
  let n = 3;
  const draw = () => {
    o.innerHTML = "<div>Ad</div><div style='font-size:var(--tb);opacity:.7'>Placeholder: reward in " + n + "</div>";
  };
  o.style.display = "flex";
  draw();
  const iv = setInterval(() => {
    n--;
    if (n <= 0) {
      clearInterval(iv);
      o.style.display = "none";
      done(true);
    } else draw();
  }, 1000);
}
let REVB = false;
function reviveAd() {
  if (REVB || !DYING) return;
  REVB = true;
  showRewardedAd((ok) => {
    REVB = false;
    if (!ok) return;
    DYING = false;
    MENUON = false;
    hp = MAXHP;
    bleed = false;
    inv_t = 5;
    const o = $("dead");
    o.classList.remove("on");
    o.style.display = "none";
    for (const f of foes) {
      if (f.dead > 0) continue;
      const dx = f.m.position.x - pl.position.x,
        dz = f.m.position.z - pl.position.z,
        d = Math.hypot(dx, dz) || 1;
      if (d < 14) {
        f.m.position.x = pl.position.x + (dx / d) * 14;
        f.m.position.z = pl.position.z + (dz / d) * 14;
      }
    }
    ui();
    saveGame();
  });
}
function wireCfg() {
  craftHome();
  $("dd-rev").onclick = reviveAd;
  $("dd-again").onclick = () => {
    try {
      sessionStorage.setItem("stranded_auto", "1");
    } catch (e) {}
    location.reload();
  };
  $("dd-menu").onclick = () => {
    try {
      sessionStorage.removeItem("stranded_auto");
    } catch (e) {}
    location.reload();
  };
  $("rc-x").onclick = rcClose;
  $("cfg").onclick = () => cwOpen("t");
  $("cw-x").onclick = cwClose;
  if ($("cw-c")) $("cw-c").onclick = cwClose;
  for (const x of document.querySelectorAll(".tabs button[data-t]")) x.onclick = () => cwTab(x.dataset.t);
  $("cw").onpointerdown = (e) => {
    if (e.target === $("cw")) cwClose();
  };
  addEventListener("keydown", (e) => {
    if (e.code == "Escape") {
      if ($("cw").style.display == "flex") cwClose();
      else if (!MENUON) cwOpen("t");
    }
  });
}

function bootFlow() {
  applyQ();
  wireCfg();
  mkSnow($("ld-snow"), 40);
  mkSnow($("mm-snow"), 50);
  mkStars();
  wireMenu();
  let auto = false;
  try {
    auto = sessionStorage.getItem("stranded_auto") == "1";
    sessionStorage.removeItem("stranded_auto");
  } catch (e) {}
  const t0 = performance.now(),
    tot = KD.i.length,
    bar = $("ld-bar"),
    pc = $("ld-pc"),
    tp = $("ld-tip");
  let cur = 0,
    ti = 0;
  tp.textContent = TIPS[0];
  const tt = setInterval(() => {
    ti = (ti + 1) % TIPS.length;
    tp.style.opacity = 0;
    setTimeout(() => {
      tp.textContent = TIPS[ti];
      tp.style.opacity = 0.8;
    }, 300);
  }, 3500);
  const iv = setInterval(() => {
    const done = typeof kl !== "undefined" && kl ? tot - kleft : tot,
      p = tot ? done / tot : 1;
    cur += (p - cur) * 0.2;
    bar.style.width = (cur * 100).toFixed(0) + "%";
    pc.textContent = Math.round(cur * 100) + "%";
    const el = performance.now() - t0;
    if ((p >= 1 && cur > 0.985 && el > 1800) || el > 45000) {
      clearInterval(iv);
      clearInterval(tt);
      bar.style.width = "100%";
      pc.textContent = "100%";
      setTimeout(() => {
        if (auto) fadeOut($("ld"), 700, startNew);
        else {
          menuState();
          const m = $("mm");
          m.style.transition = "none";
          m.style.display = "flex";
          m.style.opacity = 1;
          requestAnimationFrame(() => {
            m.style.transition = "";
            fadeOut($("ld"), 700);
          });
        }
      }, 300);
    }
  }, 100);
}
bootFlow();
setInterval(() => saveGame(false), 3000);
addEventListener("pagehide", () => saveGame(false));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) saveGame(false);
});

// the first frame starts at the very end of the script (99-start.js), once every file has declared its variables

window.ERRL = [];
var RUNB = null;
function useDrink() {
  // pressed while running: a pause, the seconds left wait in inv.enp (saved with the game); pressed again: on with them
  if (EN > 0) {
    inv.enp = EN;
    EN = 0;
    say("Run paused: " + Math.ceil(inv.enp) + " s left");
    ui();
    return;
  }
  if (inv.enp > 0) {
    EN = inv.enp;
    inv.enp = 0;
    ui();
    return;
  }
  if (!(inv.drink > 0)) {
    outMenu("energy"); // x0 (01)
    return;
  }
  inv.drink--;
  EN = 90;
  say("Energy drink! You run twice as fast for 90 s");
  if (!(inv.drink > 0) && autoMake("energy")) say("Energy drink! 90 s. A new one was crafted");
  ui();
}
function runBtn() {
  if (!RUNB) {
    const b = document.createElement("button");
    b.style.cssText =
      "position:fixed;left:calc(18px + clamp(100px,max(25vh,15.6vw),228px));bottom:calc(env(safe-area-inset-bottom,0px) + 10px);z-index:50;width:clamp(56px,max(14vh,9vw),130px);height:clamp(56px,max(14vh,9vw),130px);padding:0;border:0;border-radius:50%;background:#ffcf5a;color:#2a1b45;font-weight:700;font-size:var(--tb);line-height:1;text-align:center;flex-direction:column;align-items:center;justify-content:center;padding:0;gap:0;display:none";
    b.id = "run";
    // pointerdown like the other buttons: a click does not come while another finger holds the stick
    b.onpointerdown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      useDrink();
    };
    document.body.appendChild(b);
    RUNB = b;
  }
  const n = inv.drink || 0,
    on = EN > 0,
    left = inv.enp || 0,
    show = (n > 0 || on || left > 0 || (window.UNL || {}).energy) && !DRIVE && !FLYING,
    t = on ? "Stop" : "Run\nx" + (n + (left > 0 ? 1 : 0)); // the started one counts, as with the tools
  if (RUNB._s !== show) {
    RUNB._s = show;
    RUNB.style.display = show ? "flex" : "none";
  }
  if (RUNB._t !== t) {
    RUNB._t = t;
    const q = t.split("\n");
    RUNB.innerHTML =
      '<span style="font-size:var(--tb);line-height:1.1">' +
      q[0] +
      "</span>" +
      (q[1] ? '<span style="font-size:var(--tb);line-height:1.1">' + q[1] + "</span>" : "");
  }
}
addEventListener("error", (e) => {
  window.ERRL.push((e.message || "error") + " @" + (e.lineno || "?"));
  if (window.ERRL.length > 20) window.ERRL.shift();
});
(function () {
  const b = document.createElement("button");
  // top right, left of the menu button, in the same style as the other top buttons
  b.innerHTML =
    '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:auto"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
  b.title = "Fullscreen (F)";
  b.id = "fsb";
  b.style.cssText =
    "position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);right:68px;z-index:6;width:50px;height:50px;min-height:50px;border-radius:14px;padding:0;display:flex;align-items:center;justify-content:center;flex:none";
  const de = document.documentElement,
    fs = () => document.fullscreenElement || document.webkitFullscreenElement;
  const tog = () => {
    try {
      if (fs()) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      } else {
        const r = de.requestFullscreen || de.webkitRequestFullscreen;
        if (!r) {
          say("Fullscreen is not supported here. On iPhone: Share > Add to Home Screen");
          return;
        }
        const p = r.call(de);
        if (p && p.catch) p.catch(() => say("Fullscreen is blocked here. Open the game link in its own tab"));
      }
    } catch (e) {
      say("Fullscreen is blocked here. Open the game link in its own tab");
    }
  };
  b.onclick = (e) => {
    e.stopPropagation();
    tog();
  };
  b.ontouchstart = (e) => e.stopPropagation();
  document.body.appendChild(b);
  // on the main menu it sits in the top right corner, above the menu
  setInterval(() => {
    const mm = $("mm"),
      on = mm && mm.style.display != "none" && getComputedStyle(mm).display != "none" && +getComputedStyle(mm).opacity > 0;
    const z = on ? "46" : "6",
      r = on ? "10px" : "68px";
    if (b.style.zIndex !== z) b.style.zIndex = z;
    if (b.style.right !== r) b.style.right = r;
  }, 300);
  addEventListener("keydown", (e) => {
    if (e.code == "KeyF" && !e.repeat && !e.ctrlKey && !e.metaKey) {
      const t = e.target && e.target.tagName;
      if (t == "INPUT" || t == "TEXTAREA") return;
      tog();
    }
  });
})();

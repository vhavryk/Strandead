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
function cwOpen(t) {
  if (MENUON || DYING) return;
  MENUON = true;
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
    "#hmode{align-items:center;gap:5px;font:700 var(--tb)/34px system-ui,sans-serif;color:#fff;white-space:nowrap;text-shadow:0 1px 3px #000c}#hmode svg,#hmode img{display:block}#hmode i{font-style:normal}#hmode i.spd{margin-left:8px;opacity:.85;min-width:84px}";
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
  if (!(inv.drink > 0)) autoMake("energy");
  if (!(inv.drink > 0)) return;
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
    show = (n > 0 || on || left > 0 || canMake("energy")) && !DRIVE && !FLYING,
    t = on ? "Stop" : left > 0 ? "Run" : "Run\nx" + n;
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

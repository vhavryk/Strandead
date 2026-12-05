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
      NST: NESTS.map((n) => (n.alive ? 0 : 1)),
      Q: Q.s == 13 ? 12 : Q.s == 15 ? 14 : Q.s,
      WAR: { left: WAR.left, kt: WAR.kt },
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
      fly:
        FLYING && !DYING && FLY.m
          ? { x: +FLY.m.position.x.toFixed(1), z: +FLY.m.position.z.toFixed(1), h: FLY.h, alt: FLY.alt }
          : null,
    };
    localStorage.setItem(SAVEK, JSON.stringify(s));
  } catch (e) {
    SAVEOK = false;
  }
}
function applySave(s) {
  try {
    Q.s = s.Q;
    if (s.SWK) SWKILL = s.SWK;
    if (s.NST)
      s.NST.forEach((v, i) => {
        if (NESTS[i] && v) NESTS[i].alive = false;
      });
    if (s.WAR) {
      WAR.left = s.WAR.left;
      Object.assign(WAR.kt, s.WAR.kt);
    } else if (Q.s >= 13) Q.s = 14;
    if (s.gear && s.gear.cannon && !s.gear.bomb) gear.bomb = 1;
    if (Q.s >= 7) {
      WAR.left = Math.min(WAR.left, Q.s >= 14 ? WAR.left : 1000);
      warBoost();
    }
    Object.assign(inv, s.inv);
    Object.assign(gear, s.gear);
    if (gear.shield === 1 || gear.shield > 5) gear.shield = 5;
    Object.assign(GUN, s.GUN);
    MED = s.MED;
    hp = s.dead ? MAXHP : Math.max(1, s.hp);
    PV = s.PV;
    REC = s.REC;
    REX = s.REX;
    AID.s = s.AID;
    Object.assign(window.UNL, s.UNL);
    Object.assign(TALKED, s.TALKED);
    Object.assign(TOLD, s.TOLD);
    Object.assign(VAC, s.VAC);
    Object.assign(MEDTAKEN, s.MEDTAKEN);
    Object.assign(HTAKEN, s.HTAKEN);
    MAGTAKEN = s.MAGTAKEN;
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
      "position:fixed;inset:0;background:rgba(10,12,22,.92);color:#fff;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font:600 27.5px sans-serif;text-align:center;padding:20px";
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
        "Monster dead",
      ],
      st = s.gear && s.gear.pipe ? NM[s.Q] || "" : "Find the axe";
    o.innerHTML =
      (s.dead ? "You died" : "Strandead") +
      '<div style="font-size:18.8px;font-weight:400;opacity:.85">Saved game found' +
      (st ? ": " + st : "") +
      "</div>";
    const mkb = (t, f, c) => {
      const b = document.createElement("button");
      b.textContent = t;
      b.style.cssText =
        "font:600 25px sans-serif;padding:14px 34px;border:0;border-radius:14px;background:" +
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
  QLOW = false;
const SETK = "stranded_settings";
SAVEHOLD = true;
try {
  const o = JSON.parse(localStorage.getItem(SETK) || "null");
  if (o) {
    SENS = +o.sens || 1;
    QLOW = !!o.low;
  }
} catch (e) {}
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
  "Monster dead",
];
function setSave() {
  try {
    localStorage.setItem(SETK, JSON.stringify({ sens: SENS, low: QLOW }));
  } catch (e) {}
}
function applyQ() {
  ren.setPixelRatio(AQS * (QLOW || FLYING ? 1 : Math.min(devicePixelRatio, 2)));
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
  if (PORT[t] !== undefined) return PORT[t];
  PORT[t] = "";
  try {
    const f = foes.find((q) => q.type == t && q.ch && q.m.children[0]);
    if (!f || !THREE.SkeletonUtils) return "";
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
    const m = THREE.SkeletonUtils.clone(f.m.children[0]);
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
    PORT[t] = "";
  }
  return PORT[t];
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
    sp = EN > 0 ? 18 : 6;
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
    ".dr{display:inline-block;margin-left:6px;opacity:.9;font-size:.86em;white-space:nowrap;color:#9fe3ff}";
  document.head.appendChild(st);
})();
function cwTab(t) {
  const b = $("cw-body");
  craftHome();
  for (const x of document.querySelectorAll(".tabs button[data-t]"))
    x.classList.toggle("on", x.dataset.t == t);
  if (t == "t") {
    const o = obj0(),
      names = ["Find the axe"].concat(MSTAGE),
      idx = gear.pipe ? Math.min(names.length - 1, Q.s + 1) : 0;
    let s =
      '<div class="now"><small>Current task</small>' +
      (o && o[0] ? o[0] : "Survive") +
      (o ? "<div>" + dirTag(o[1], o[2]) + "</div>" : "") +
      "</div>";
    for (let i = 0; i < names.length && i <= idx; i++)
      s += '<div class="tk ' + (i < idx ? "d" : "c") + '">' + (i < idx ? "✓ " : "▶ ") + names[i] + "</div>";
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
          (dn ? "" : dirTag(VP[k][0], VP[k][1])) +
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
          : "kills " + Math.min(3, KILLS) + "/3 in one place, then hide indoors") +
        "</div>";
    else if (window.UNL.t_drone == 2) s += '<div class="tk d">✓ Drone drill: hid from the drone</div>';
    for (const id in ARMT) {
      if (!window.UNL["t_" + id]) continue;
      const r = rec.find((q) => q.id == id);
      s += window.UNL[id]
        ? '<div class="tk d">✓ Armory: ' + r.n + " recipe</div>"
        : '<div class="tk c">▶ Armory: bring ' +
          armNeed(ARMT[id].c) +
          " (" +
          r.n +
          " recipe)" +
          dirTag(496, 48) +
          "</div>";
    }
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
          (FLY.cells.has(t.id) ? "" : dirTag(t.x, t.z)) +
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
    const E = [
      [
        "\u{1F577}\uFE0F",
        "Crawler",
        "Small, fast, hunts in packs",
        "HP 6",
        "Pounce: lunges at you from up to 7 m, then retreats into the pack. Kill them before they close in.",
        "Tissue sample (vaccine)",
      ],
      [
        "\u{1F47B}",
        "Phantom",
        "Fast, ghostly, hard to pin down",
        "HP 7",
        "Blink: every few seconds it vanishes and reappears 3 to 4 m from you, often at your back. Keep moving and turn fast.",
        "Tissue sample (vaccine)",
      ],
      [
        "\u{1F9A3}",
        "Brute",
        "Huge, slow and very tough",
        "HP 24",
        "Ground slam: stops, shakes for a moment, then smashes the ground. A tall shockwave wall rolls across the ground to about 9 m. If it catches you, you take 2 damage. Keep your distance or dodge during the wind-up.",
        "Brute gland (shotgun, vaccine)",
      ],
      [
        "\u{1F9EA}",
        "Spitter",
        "Keeps its distance and shoots",
        "HP 9",
        "Acid spit: fires glowing pink bolts from afar and backs away if you get close. Every third shot is a three-way volley.",
        "Spores (vaccine, plasma blade, rifle)",
      ],
      [
        "\u{1F4A5}",
        "Burster",
        "Swollen runner that blows up",
        "HP 10",
        "Detonation: runs at you, swells and flashes yellow-orange for about a second, then explodes in a big fireball with smoke and a screen shake for 2 damage within 6 m. Kill it before it blows, or you get no spores.",
        "Spores (vaccine, plasma blade, rifle)",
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
        '</p><p class="dr">Drops: ' +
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
      ["\u{1FA79}", "Medkits", MED || 0],
    ];
    if (GUN.pistol) R.push(["\u{1F52B}", "Pistol ammo", GUN.ammo]);
    if (GUN.shotgun) R.push(["\u{1F4A5}", "Shells", GUN.shells]);
    if (GUN.rifle) R.push(["\u{1F3AF}", "Rifle ammo", GUN.rammo]);
    if (inv.mag) R.push(["\u{1F4E6}", "Det. magazine", 1]);
    if (gear.bomb) R.push(["\u{1F4A3}", "Bomb", 1]);
    if (gear.rocket) R.push(["\u{1F680}", "Rocket", 1]);
    if (gear.collector) R.push(["\u{1F9F2}", "Crystal collector", 1]);
    if (inv.magc) R.push(["\u{1F50B}", "Magnet charges", inv.magc]);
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
      '<div class="row">Graphics quality<div class="seg"><button id="c-hi">High</button><button id="c-lo">Low</button></div></div><div class="row" style="margin-top:14px"><span>Look sensitivity <b id="c-sv"></b></span><input type="range" id="c-sens" min="0.4" max="2" step="0.1"></div><div class="row" style="margin-top:18px;justify-content:center"><button class="mb" id="c-del">Delete saved game</button></div>';
    const qh = $("c-hi"),
      ql = $("c-lo"),
      sl = $("c-sens"),
      sync = () => {
        qh.classList.toggle("on", !QLOW);
        ql.classList.toggle("on", QLOW);
        sl.value = SENS;
        $("c-sv").textContent = SENS.toFixed(1) + "x";
      };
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
function wireCfg() {
  craftHome();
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
  $("rc-c").onclick = () => {
    rcClose();
    cwOpen("c");
  };
  $("cfg").onclick = () => cwOpen("t");
  $("cw-x").onclick = cwClose;
  $("cw-c").onclick = cwClose;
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
    tot = Object.keys(KD).length,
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

loop();

window.ERRL = [];
var RUNB = null;
function useDrink() {
  if (EN > 0 || !(inv.drink > 0)) return;
  inv.drink--;
  EN = 90;
  say("Energy drink! You run 3x faster for 90 s");
  ui();
}
function runBtn() {
  if (!RUNB) {
    const b = document.createElement("button");
    b.style.cssText =
      "position:fixed;left:194px;bottom:calc(env(safe-area-inset-bottom,0px) + 68px);z-index:50;width:82px;height:82px;padding:0;border:0;border-radius:50%;background:#ffcf5a;color:#2a1b45;font-weight:700;font-size:18px;line-height:1;text-align:center;flex-direction:column;align-items:center;justify-content:center;padding:0;gap:2px;display:none";
    b.onclick = (e) => {
      e.stopPropagation();
      useDrink();
    };
    b.ontouchstart = (e) => e.stopPropagation();
    b.onmousedown = (e) => e.stopPropagation();
    document.body.appendChild(b);
    RUNB = b;
  }
  const n = inv.drink || 0,
    on = EN > 0,
    show = (n > 0 || on) && !DRIVE && !FLYING,
    t = on ? Math.ceil(EN) + "s" + (n > 0 ? "\nx" + n : "") : "Run\nx" + n;
  if (RUNB._s !== show) {
    RUNB._s = show;
    RUNB.style.display = show ? "flex" : "none";
  }
  if (RUNB._t !== t) {
    RUNB._t = t;
    const q = t.split("\n");
    RUNB.innerHTML =
      '<span style="font-size:22px;line-height:24px">' +
      q[0] +
      "</span>" +
      (q[1] ? '<span style="line-height:20px">' + q[1] + "</span>" : "");
  }
  if (RUNB._d !== on) {
    RUNB._d = on;
    RUNB.disabled = on;
    RUNB.style.opacity = on ? 0.55 : 1;
  }
}
addEventListener("error", (e) => {
  window.ERRL.push((e.message || "error") + " @" + (e.lineno || "?"));
  if (window.ERRL.length > 20) window.ERRL.shift();
});
(function () {
  const b = document.createElement("button");
  b.textContent = "\u26F6";
  b.title = "Fullscreen (F)";
  b.style.cssText =
    "position:fixed;left:6px;bottom:6px;z-index:50;width:34px;height:34px;border:0;border-radius:8px;background:rgba(0,0,0,.35);color:#fff;font-size:25px;opacity:.6;padding:0";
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
  addEventListener("keydown", (e) => {
    if (e.code == "KeyF" && !e.repeat && !e.ctrlKey && !e.metaKey) {
      const t = e.target && e.target.tagName;
      if (t == "INPUT" || t == "TEXTAREA") return;
      tog();
    }
  });
})();

// Debug only: which functions use the frame. Turned on with the Debug panel; the dump lists the biggest ones.
// Each listed global function gets a timing wrapper; "self" time excludes the wrapped functions it calls.
const PROF = {
  on: 0,
  fr: 0,
  f: {},
  st: [],
  list: ("fxUpd nearObs inInt ui runBtn meleeDmg axeAnim bobApply die foeLod animNear cmpUpd storyUpd combatUpd kzAdd retype bossTick phA sparks boom slam hurt swCount warKill sfx fprWay shBlock dmgMsg crowdUpd thrUpd flyCam flyFxOff shUI craftHave useDrink nodeHitFx hitFx dropFor deathStart obj0 streamIn mkPlane villageEnsure cryoUpd houseUpd hcelUpd flightUpd droneUpd zoneUpd cloakUpd shipUpd nestUpd endgameUpd rvUpd magUpd gateUpd harvUpd sawUpd cloakTableUpd rhUpd gshUpd fadeWatch audUpd resWatch deathFxUpd stageWatch nodeWobUpd sporeUpd envUpd deathFxReset questMarkUpd autoTool dispUpd poiFar carsClear furnish dressExt addMeds intVis carSmokeUpd carFx nearHN medNear dispNear rktNear nearSurv emptyRec survPose obj tdirUpd heartsUpd boomUpd carFlyUpd waveUpd cubeUpd cdropUpd colUpd magnetUpd mineUpd driveUpd riverGuard shoot mkProj assignType bossAnimUpd swZoneAt segRect shFx flyFx flyFxInit cloudsGround wIcon autoMake blkSync juiceHit bossDown deathBoom objStage nearestBoss decoCull restoreCars lampsFly signLod fscUpd farRoads farShow roadFlyMat hideSmall showPpl hidePpl buildRoads dropChunk genChunk chunkScan mkPlaneOld mkCube villageEnsure2 vilDesc buildVillage cleanArea padD padGlow enterHouse exitHouse addHouseLoot lootTake hcelDrop hum goManual roadNear landRoad landFlight sprayPuff endFlight droneKill mkDrone drBanner droneAvoid dSh zoneKill addFoe nestGuards shipBoom swUpd hatch rktUpd nestBoom crBanner endNpcUpd podsInit nestSpawn freedUpd walkersUpd rvEnd sawCut harvRock fellUpd crdUpd stoneUpd bhGoal bitUpd bitDraw splUpd heldUpd heldDraw hndUpd cabUpd cabShow sawPrep cloakObj rhObj gshInit gshPut fadeFlash audLoop envAt rainFx setW poiFar0 mergeFar furn bld rectPad signTex medSpot mkMedkit carVig carBoom carSmoke carMats tdirArrow medUpd showRecipe autoCraft magPaint bombHurt carHurt mineFix magFix harvFix sawFix muzzleFlash bossPlay cloudMode" + " signsForChunk segInfo junctionsNear ksBoard mergeTiles tileCell mkBridge poiHit buildRiver tilePick poiBuild poiUnload poiFreeUpd hideDecor hideSmall decoFlush ypFlush ypPump enterVan exitVan sickSpawn human skinSurv deco addNode kskin kput tintObj treeNodeFor").split(" "),
};
function profOn() {
  if (PROF.on) return;
  PROF.on = 1;
  for (const n of PROF.list) {
    const o = window[n];
    if (typeof o != "function" || o.__p) continue;
    const r = (PROF.f[n] = { o, s: 0, c: 0, a: 0, n: 0 });
    const w = function () {
      const st = PROF.st;
      st.push(0);
      const t0 = performance.now();
      try {
        return o.apply(this, arguments);
      } finally {
        const el = performance.now() - t0,
          ch = st.pop();
        r.s += el - ch;
        r.c++;
        if (st.length) st[st.length - 1] += el;
      }
    };
    w.__p = 1;
    window[n] = w;
  }
}
// once a frame, right after the JS update is timed
function profFrame() {
  if (!PROF.on) return;
  PROF.fr++;
  // the biggest function of each frame, kept for the last 120 frames: the dump names it for the worst frame
  let tn = "",
    tv = 0;
  for (const n in PROF.f)
    if (PROF.f[n].s > tv) {
      tv = PROF.f[n].s;
      tn = n;
    }
  (PROF.w || (PROF.w = [])).push([WS.u, tn, tv]);
  if (PROF.w.length > 120) PROF.w.shift();
  for (const n in PROF.f) {
    const r = PROF.f[n];
    r.a = r.a * 0.95 + r.s * 0.05;
    r.n = r.n * 0.95 + r.c * 0.05;
    r.s = r.c = 0;
    // called very often per frame: the wrapper itself would cost time, so its time goes to the caller
    if (PROF.fr == 40 && r.n > 120) {
      window[n] = r.o;
      delete PROF.f[n];
    }
  }
}
function profTop(k) {
  let sum = 0;
  const L = [];
  for (const n in PROF.f) {
    sum += PROF.f[n].a;
    L.push([n, PROF.f[n].a, PROF.f[n].n]);
  }
  L.sort((p, q) => q[1] - p[1]);
  return {
    sum,
    txt: L.slice(0, k)
      .filter((x) => x[1] >= 0.05)
      .map((x) => x[0] + " " + x[1].toFixed(2) + (x[2] > 1.5 ? " (x" + Math.round(x[2]) + ")" : ""))
      .join(", "),
  };
}
function profWorst() {
  let b = null;
  for (const w of PROF.w || []) if (!b || w[0] > b[0]) b = w;
  return b ? "worst frame " + b[0].toFixed(1) + " ms, biggest part " + (b[1] || "-") + " " + b[2].toFixed(1) + " ms" : "";
}

// the wrappers cost time on every call: they run only for a minute after the stats button (PROF.until)
function profOff() {
  if (!PROF.on) return;
  for (const n in PROF.f) window[n] = PROF.f[n].o;
  PROF.f = {};
  PROF.st.length = 0;
  PROF.w = [];
  PROF.fr = 0;
  PROF.on = 0;
}
// ---- FPS + jerk watch (Debug button): under FPSMIN in a second, or on a jerk, the full report of that moment is copied ----
// The browser may refuse a clipboard write that no tap started: then the report waits and is copied at the next tap.
const FPSMIN = 57; // 60 Hz screens normally read 59-60; 57 skips timer jitter
let FPSPEND = null;
function fpsWatch(n) {
  const w = WS.aw || (WS.aw = { t: n, f: 0, next: 0 });
  w.f++;
  if (n - w.t < 1000) return;
  const fps = ((w.f - 1) * 1000) / (n - w.t);
  w.t = n;
  w.f = 0;
  if (JT.on || n < JT.hold || fps >= FPSMIN || n < w.next || document.hidden) return;
  watchCopy(n, fps.toFixed(0) + " FPS");
}
// builds the full report of this moment and copies it; why: "45 FPS" or "jerk: ..."
function watchCopy(n, why) {
  WS.aw.next = n + 15000; // one report per 15 s at most
  if (!WS.box) {
    const b = document.createElement("pre");
    b.style.display = "none";
    document.body.appendChild(b);
    WS.box = b;
  }
  WS.shown = 0;
  wsShow();
  WS.tg.push("log copy");
  fpsCopy(new Date().toISOString() + "  WATCH: " + why + "\n" + WS.box.textContent, why);
}
function fpsCopy(txt, why) {
  const wait = () => {
    FPSPEND = [txt, why];
    say("Debug: " + why + ", log ready: copied at your next tap");
  };
  try {
    navigator.clipboard.writeText(txt).then(() => say("Debug: " + why + ", full log copied"), wait);
  } catch (e) {
    wait();
  }
}
// the next tap anywhere copies a waiting report (a tap lets the page write to the clipboard). On a phone the browser
// counts the finger going UP as the tap, so both are tried; the report waits until one of them works.
function pendCopy() {
  if (!FPSPEND) return;
  const p = FPSPEND,
    done = () => {
      if (FPSPEND === p) FPSPEND = null;
      say("Debug: " + p[1] + ", full log copied");
    };
  try {
    const a = document.createElement("textarea");
    a.value = p[0];
    a.readOnly = true; // no on-screen keyboard
    a.style.cssText = "position:fixed;left:-9999px";
    document.body.appendChild(a);
    a.select();
    const r = document.execCommand("copy");
    a.remove();
    if (r) done();
    else navigator.clipboard.writeText(p[0]).then(done, () => {});
  } catch (e) {}
}
addEventListener("pointerdown", pendCopy, true);
addEventListener("pointerup", pendCopy, true);

// ---- jerk tracker: once a frame, after the camera is placed. Three kinds of jerk, in the car, the plane and on foot:
//   turn  - the turn rate changed too much in one frame (degrees per second; smooth steering stays under ~10 at 60 FPS)
//   jump  - the camera moved further in one frame than the speed allows (metres over)
//   frame - one frame took over 34 ms and twice the usual time
// Not counted: the autopilot, take-off, teleports (doors, Debug), standing still.
const JRK = { mode: "", x: 0, z: 0, h: 0, r: 0, rate: 0, avg: 16.7, skip: 0, n: 0, log: [], t: 0, a: [0, 0, 0], b: [0, 0, 0] };
function jerkUpd(dt, dtRaw) {
  jtGuard();
  const J = JRK,
    D = 180 / Math.PI,
    ms = dtRaw * 1000,
    mode = FLYING ? "plane" : DRIVE && VAN ? "car" : "foot",
    h = mode == "plane" ? FLY.m.rotation.y : mode == "car" ? VAN.th : 0,
    x = cam.position.x,
    z = cam.position.z,
    dh = Math.atan2(Math.sin(h - J.h), Math.cos(h - J.h)),
    step = Math.hypot(x - J.x, z - J.z),
    rate = dt > 0 ? (dh / dt) * D : 0;
  if (mode != J.mode || ms > 1000 || dt <= 0 || (mode == "plane" && (FLY.home || FLY.take < 4))) J.skip = 3;
  const turn = Math.abs(rate - J.r),
    st = Math.min(1, Math.hypot(jx, jz)),
    moving = mode == "plane" || (mode == "car" ? Math.abs(VAN.v) > 1 || st > 0.1 : st > 0.1 || step > 0.02),
    // the longest honest camera step of this frame
    ok =
      mode == "plane"
        ? 120 * dt + 28 * Math.abs(dh)
        : mode == "car"
          ? Math.abs(VAN.v) * dt + VAN.len * (0.52 * Math.abs(dh) + 6 * dt)
          : (EN > 0 ? HRUN : HWALK) * Math.min(0.1, dtRaw),
    over = step - ok,
    tele = step > (mode == "foot" ? 8 : 60);
  J.mode = mode;
  J.x = x;
  J.z = z;
  J.h = h;
  J.r = J.rate = rate;
  if (J.skip > 0 || tele) {
    if (J.skip > 0) J.skip--;
    J.r = rate;
    return;
  }
  // the biggest values of the last 5-10 s
  if (T - J.t > 5) {
    J.t = T;
    J.b = J.a;
    J.a = [0, 0, 0];
  }
  if (moving) {
    J.a[0] = Math.max(J.a[0], turn);
    J.a[1] = Math.max(J.a[1], over);
    J.a[2] = Math.max(J.a[2], ms);
  }
  const why = !moving
    ? ""
    : turn > Math.max(20, 700 * dt)
      ? "turn " + turn.toFixed(0) + " deg/s in one frame"
      : over > (mode == "foot" ? 0.3 : 0.5)
        ? "jump " + over.toFixed(1) + " m"
        : ms > 34 && ms > J.avg * 2
          ? // WS.u, WS.r and WS.pt still belong to the frame that was long
            "frame " + ms.toFixed(0) + " ms (JS " + WS.u.toFixed(0) + " + draw " + WS.r.toFixed(0) + " + page " + WS.pgT.toFixed(0) + " + late " +
            (WS.late || 0).toFixed(0) + " + waiting for the screen " + Math.max(0, ms - WS.u - WS.r - WS.pgT - (WS.late || 0)).toFixed(0) + "; did: " + (WS.pt.join(", ") || "nothing special") + ")"
          : "";
  J.avg = J.avg * 0.95 + Math.min(100, ms) * 0.05;
  if (JT.on) jtFrame(ms, ms > 34 && ms > J.avg * 2);
  if (!why) return;
  J.n++;
  J.log.push(
    mode + " " + why + " (T " + T.toFixed(1) + ", x " + x.toFixed(0) + " z " + z.toFixed(0) +
      (mode == "car" ? ", " + Math.round(Math.abs(VAN.v) * 3.6) + " km/h" : "") + ", stick " + st.toFixed(1) + ")",
  );
  if (J.log.length > 8) J.log.shift();
  const n = performance.now();
  if (WS.auto && !JT.on && n > JT.hold && WS.aw && n >= WS.aw.next && !document.hidden) watchCopy(n, "jerk: " + mode + " " + why);
}
// where the game runs and which build it is: inside the claude.ai page a finger on the screen makes frames late, in a
// tab of its own it does not
function whereTxt() {
  let h = "";
  try {
    h = location.host || location.protocol;
  } catch (e) {}
  return "WHERE: " + (self === top ? "own tab" : "INSIDE ANOTHER PAGE (jerks with a finger on the screen are expected here)") + ", " + h + ", build @@BUILD@@";
}
function steerTxt() {
  const st = Math.min(1, Math.hypot(jx, jz));
  return (
    "STEER " + JRK.mode + ": turn rate " + JRK.rate.toFixed(0) + " deg/s, max jump " + Math.max(JRK.a[0], JRK.b[0]).toFixed(1) +
    " deg/s per frame; stick " + (st > 0.02 ? ((Math.atan2(jx, -jz) * 180) / Math.PI).toFixed(0) + " deg, " + Math.round(st * 100) + "%" : "free")
  );
}
function jerkTxt() {
  return (
    "JERK count " + JRK.n + "; last 5-10 s: camera jump " + Math.max(0, JRK.a[1], JRK.b[1]).toFixed(2) + " m, longest frame " +
    Math.max(JRK.a[2], JRK.b[2]).toFixed(0) + " ms; events: " + (JRK.log.slice().reverse().join(" | ") || "none")
  );
}

// the browser's own work after the game's frame code (layout, painting the HUD): a message sent at the end of the frame
// arrives once that work is done. WS.pgT = its time in ms.
WS.pgT = 0;
const PGC = typeof MessageChannel == "function" ? new MessageChannel() : null;
let PGT0 = 0;
if (PGC) PGC.port1.onmessage = () => (WS.pgT = performance.now() - PGT0);
function pageProbe() {
  if (!PGC) return;
  PGT0 = performance.now();
  PGC.port2.postMessage(0);
}

// ---- jerk test (Debug button): 15 s parts, each with one suspect switched off; the number of long frames in each part
// shows which one makes them. The result is copied to the clipboard. On foot the
// suspect is the finger: without it there were no jerks at all. ----
const JTP = [
  ["1 normal", {}],
  ["2 HUD hidden", { hud: 1 }],
  ["3 world not loading", { still: 1 }],
  ["4 sharper: 80% resolution", { hi: 1 }],
  ["5 picture not drawn", { freeze: 1 }],
];
const JTF = [
  ["1 finger on the stick", {}],
  ["2 finger, old stick of the page", { dom: 1 }],
  ["3 finger, HUD invisible", { inv: 1 }],
  ["4 NO finger, runs by himself", { auto: 1 }],
  ["5 finger again, as part 1", {}],
];
// long press, tap and the like are not recognised by the browser while the touch is taken by the page
const jtNoGest = (e) => {
  if (e.cancelable && !(e.target.closest && e.target.closest("button,input"))) e.preventDefault();
};
const JTC = [
  ["1 normal", {}],
  ["2 old drawing order", { ord: 1 }],
  ["3 half resolution", { low: 1 }],
  ["4 picture not drawn", { freeze: 1 }],
];
const JT = { hi: 0, pd: 0, step: 0, ev: 0, knob: 0, tev: 0, last: "", hold: 0, auto: 0, ord: 0, on: 0, mode: "", L: [], i: 0, t: 0, res: [], hud: 0, still: 0, low: 0, freeze: 0 };
function jtStart() {
  if (JT.on) return;
  if (FLYING && (FLY.home || FLY.take < 4)) return say("Debug: start the test once you fly by hand");
  JT.mode = jtMode();
  JT.L = FLYING ? JTP : DRIVE ? JTC : JTF;
  const st = document.createElement("style");
  st.id = "jtst";
  st.textContent = "body.jt>*:not(canvas):not(script):not(style){display:none!important}body.ji>*:not(canvas):not(script):not(style){opacity:0!important}";
  if (!$("jtst")) document.head.appendChild(st);
  JT.res = [];
  JT.on = 1;
  jtPart(0);
}
const jtMode = () => (FLYING ? (FLY.home ? "home" : "plane") : DRIVE ? "car" : "foot");
function jtPart(i) {
  const o = (JT.L[i] || ["", {}])[1];
  JT.i = i;
  JT.hud = o.hud || 0;
  JT.still = o.still || 0;
  JT.low = o.low || 0;
  JT.hi = o.hi || 0;
  JT.freeze = o.freeze || 0;
  document.body.classList.toggle("jt", !!JT.hud);
  if (JT.hud || JT.auto) jx = jz = 0; // the stick is hidden too
  JT.auto = o.auto || 0;
  JT.knob = o.knob || 0;
  if (STKG.dom !== (o.dom || 0)) stickDom(o.dom || 0); // (25q)
  if (JT.tev !== (o.tev || 0)) {
    JT.tev = o.tev || 0;
    stickTouch(JT.tev);
    rel(); // lift the finger and press again
  }
  if (JT.pd !== (o.pd || 0)) {
    JT.pd = o.pd || 0;
    for (const n of ["touchstart", "touchmove"])
      JT.pd ? document.addEventListener(n, jtNoGest, { passive: false }) : document.removeEventListener(n, jtNoGest);
  }
  JT.step = o.step || 0;
  document.body.classList.toggle("ji", !!o.inv);
  JT.ev = 0;
  if (JT.ord !== (o.ord || 0)) {
    // the ground drawn first, as it was before
    JT.ord = o.ord || 0;
    GORD = JT.ord ? 0 : 0.5;
    GMAT.polygonOffset = !JT.ord;
    for (const ch of chunks.values()) if (ch.tm) ch.tm.renderOrder = GORD;
  }
  if (i >= JT.L.length) JT.on = 0;
  applyQ();
  if (!JT.on) return;
  JT.t = performance.now();
  JT.res[i] = { n: 0, jk: 0, max: 0, sum: 0, pg: 0, late: 0 };
  say("Debug: " + (JT.mode == "foot" && i && !JT.auto ? "LIFT the finger and press again. " : "") + "Jerk test " + JT.L[i][0] + " (" + (i + 1) + "/" + JT.L.length + ")");
}
function jtFrame(ms, jerk) {
  const t = performance.now() - JT.t;
  if (t > 2500) {
    // the first 2.5 s of a part are not counted (the switch itself costs a frame or two)
    const r = JT.res[JT.i];
    r.n++;
    r.sum += ms;
    r.max = Math.max(r.max, ms);
    r.pg += WS.pgT;
    r.late += WS.late || 0;
    if (jerk) r.jk++;
    r.ev = JT.ev / (t / 1000);
  }
  if (t < 15000) return;
  jtPart(JT.i + 1);
  if (JT.on) return;
  const txt =
    "JERK TEST " + JT.mode + " " + new Date().toISOString() + ", resolution " + Math.round(AQS * 100) + "%, " + (self === top ? "own tab" : "inside another page") + ", " + navigator.userAgent.replace(/^Mozilla\/5.0 /, "") + "\n" +
    JT.res
      .map((r, i) => {
        const n = Math.max(1, r.n);
        return (
          "  " + JT.L[i][0] + ": jerks " + r.jk + " in " + (r.sum / 1000).toFixed(1) + " s, worst frame " + r.max.toFixed(0) + " ms, FPS " +
          ((1000 * r.n) / Math.max(1, r.sum)).toFixed(0) + ", page " + (r.pg / n).toFixed(1) + " ms, late " + (r.late / n).toFixed(1) + " ms, finger events " + (r.ev || 0).toFixed(0) + "/s"
        );
      })
      .join("\n") +
    "\n" + jerkTxt();
  JT.last = txt.split("\n").slice(0, -1).join("\n");
  JT.hold = performance.now() + 60000; // the watch does not overwrite the result in the clipboard for a minute
  fpsCopy(txt, "jerk test done");
}
// landed, crashed or left the plane in the middle of the test: everything back to normal
function jtGuard() {
  if (JT.on && JT.auto && !dlgOpen) ((jx = 0), (jz = -1));
  if (!JT.on || jtMode() == JT.mode) return;
  jtPart(JT.L.length);
  say("Debug: jerk test stopped (you changed plane / car / foot)");
}

// the graphics chip's own time for one frame in 15 (31.12.2026: "late" frames did not tell whether the chip or the browser is slow).
// Not every phone gives it: then the dump says so
const GPUT = { e: null, q: null, run: 0, n: 0, l: [] };
function gpuBegin() {
  try {
    const g = ren.getContext();
    if (GPUT.e === null) GPUT.e = (g.createQuery && g.getExtension("EXT_disjoint_timer_query_webgl2")) || 0;
    if (!GPUT.e) return;
    if (GPUT.q) {
      if (!g.getQueryParameter(GPUT.q, g.QUERY_RESULT_AVAILABLE)) return;
      if (!g.getParameter(GPUT.e.GPU_DISJOINT_EXT)) {
        GPUT.l.push(g.getQueryParameter(GPUT.q, g.QUERY_RESULT) / 1e6);
        if (GPUT.l.length > 40) GPUT.l.shift();
      }
      g.deleteQuery(GPUT.q);
      GPUT.q = null;
    }
    if (++GPUT.n % 15) return;
    GPUT.q = g.createQuery();
    g.beginQuery(GPUT.e.TIME_ELAPSED_EXT, GPUT.q);
    GPUT.run = 1;
  } catch (e) {
    GPUT.e = 0;
  }
}
function gpuEnd() {
  if (!GPUT.run) return;
  GPUT.run = 0;
  ren.getContext().endQuery(GPUT.e.TIME_ELAPSED_EXT);
}
function gpuText() {
  if (!GPUT.e) return "not given by this browser";
  if (!GPUT.l.length) return "no numbers yet";
  const a = GPUT.l.slice().sort((x, y) => x - y);
  return (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) + " ms (middle " + a[a.length >> 1].toFixed(1) + ", worst " + a[a.length - 1].toFixed(1) + " of the last " + a.length + ")";
}

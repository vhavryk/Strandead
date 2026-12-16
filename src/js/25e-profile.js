// Debug only: which functions use the frame. Turned on with the Debug panel; the dump lists the biggest ones.
// Each listed global function gets a timing wrapper; "self" time excludes the wrapped functions it calls.
const PROF = {
  on: 0,
  fr: 0,
  f: {},
  st: [],
  list: ("fxUpd nearObs inInt ui runBtn meleeDmg axeAnim bobApply die foeLod animNear cmpUpd storyUpd combatUpd kzAdd retype bossTick phA sparks boom slam hurt swCount warKill sfx fprWay shBlock dmgMsg crowdUpd thrUpd flyCam flyFxOff shUI craftHave useDrink nodeHitFx hitFx dropFor deathStart obj0 streamIn mkPlane villageEnsure cryoUpd houseUpd hcelUpd flightUpd droneUpd zoneUpd cloakUpd shipUpd nestUpd endgameUpd rvUpd magUpd gateUpd harvUpd sawUpd cloakTableUpd rhUpd gshUpd fadeWatch audUpd resWatch deathFxUpd stageWatch nodeWobUpd sporeUpd envUpd deathFxReset questMarkUpd autoTool dispUpd poiFar carsClear furnish dressExt addMeds intVis carSmokeUpd carFx nearHN medNear dispNear rktNear nearSurv emptyRec survPose obj tdirUpd heartsUpd boomUpd carFlyUpd waveUpd cubeUpd cdropUpd colUpd magnetUpd mineUpd driveUpd riverGuard shoot mkProj assignType bossAnimUpd swZoneAt segRect shFx flyFx flyFxInit cloudsGround wIcon autoMake blkSync juiceHit bossDown deathBoom objStage nearestBoss decoCull restoreCars lampsFly signLod fscUpd farRoads farShow roadFlyMat hideSmall showPpl hidePpl buildRoads dropChunk genChunk chunkScan mkPlaneOld mkCube villageEnsure2 vilDesc buildVillage cleanArea padD padGlow enterHouse exitHouse addHouseLoot lootTake hcelDrop hum goManual roadNear landRoad landFlight sprayPuff endFlight droneKill mkDrone drBanner droneAvoid dSh zoneKill addFoe nestGuards shipBoom swUpd hatch rktUpd nestBoom crBanner endNpcUpd podsInit nestSpawn freedUpd walkersUpd rvEnd sawCut harvRock sawFell sawPrep cloakObj rhObj gshInit gshPut fadeFlash audLoop envAt rainFx setW poiFar0 mergeFar furn bld rectPad signTex medSpot mkMedkit carVig carBoom carSmoke carMats tdirArrow medUpd showRecipe autoCraft magPaint bombHurt carHurt mineFix magFix harvFix sawFix muzzleFlash bossPlay cloudMode" + " signsForChunk segInfo junctionsNear ksBoard mergeTiles tileCell mkBridge poiHit buildRiver tilePick poiBuild poiUnload poiFreeUpd hideDecor hideSmall decoFlush ypFlush ypPump enterVan exitVan sickSpawn human skinSurv deco addNode kskin kput tintObj treeNodeFor").split(" "),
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
// ---- FPS watch (Debug button): each second's average FPS; under FPSMIN the full report of that moment is copied ----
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
  if (fps >= FPSMIN || n < w.next || document.hidden) return;
  w.next = n + 15000; // one report per 15 s at most
  if (!WS.box) {
    const b = document.createElement("pre");
    b.style.display = "none";
    document.body.appendChild(b);
    WS.box = b;
  }
  WS.shown = 0;
  wsShow();
  const txt = new Date().toISOString() + "  FPS WATCH: " + fps.toFixed(0) + " FPS this second\n" + WS.box.textContent;
  fpsCopy(txt, fps);
}
function fpsCopy(txt, fps) {
  const ok = () => say("Debug: " + fps.toFixed(0) + " FPS, full log copied");
  try {
    navigator.clipboard.writeText(txt).then(ok, () => {
      FPSPEND = [txt, fps];
      say("Debug: " + fps.toFixed(0) + " FPS, log ready: copied at your next tap");
    });
  } catch (e) {
    FPSPEND = [txt, fps];
  }
}
// the next tap anywhere copies a waiting report (a tap lets the page write to the clipboard)
addEventListener(
  "pointerdown",
  () => {
    if (!FPSPEND) return;
    const [txt, fps] = FPSPEND;
    FPSPEND = null;
    try {
      const a = document.createElement("textarea");
      a.value = txt;
      a.readOnly = true; // no on-screen keyboard
      a.style.cssText = "position:fixed;left:-9999px";
      document.body.appendChild(a);
      a.select();
      const r = document.execCommand("copy");
      a.remove();
      if (r) say("Debug: " + fps.toFixed(0) + " FPS, full log copied");
      else navigator.clipboard.writeText(txt).then(() => say("Debug: " + fps.toFixed(0) + " FPS, full log copied"), () => {});
    } catch (e) {}
  },
  true,
);

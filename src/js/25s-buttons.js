// ---- the look of the buttons on the screen: dark and see-through, text, rim and ring light grey #c8cbd2 (so the user chose, 18.12.2026), with a ring that empties where something runs out ----
(function () {
  const st = document.createElement("style"),
    R = "#bt button,#run",
    T = "#top>button,#fsb";
  st.textContent =
    R + "," + T + "{background:rgba(18,10,34,.6)!important;color:#c8cbd2!important;border:2px solid rgba(200,203,210,.85)!important;text-shadow:0 0 3px #000,0 1px 3px #000!important;box-shadow:0 0 0 1px rgba(0,0,0,.22)!important}" +
    "#bt button{opacity:1!important}" +
    // the panel with the health: the colours and the rim of the buttons. Only the heart has a colour (the user, 19.12.2026)
    "#hud{background:rgba(18,10,34,.6)!important;box-shadow:inset 0 0 0 2px rgba(200,203,210,.85),0 0 0 1px rgba(0,0,0,.22)!important}#hud #hpn,#hdir,#hmode{color:#c8cbd2}" +
    R.replace(/(button|run)/g, "$1:active") + "," + T.replace(/(button|fsb)/g, "$1:active") + "{background:rgba(255,255,255,.4)!important}" +
    "#top>button svg,#fsb svg{filter:drop-shadow(0 0 1.5px #000)}" +
    // pictures instead of words (the user, 18.12.2026): data-i = which one, data-n = the number under it. The word stays in the
    // button unseen: the code reads it
    ":is(#bt button,#run)[data-i]{color:transparent!important;text-shadow:none!important}" +
    ":is(#bt button,#run)[data-i]::after{content:attr(data-n);position:absolute;inset:0;pointer-events:none;background:var(--ico) center/46% 46% no-repeat;color:#c8cbd2;font:700 calc(var(--s,83px)*.17)/1 system-ui,sans-serif;text-shadow:0 0 3px #000,0 1px 3px #000;filter:drop-shadow(0 0 1.5px rgba(0,0,0,.7))}" +
    ":is(#bt button,#run)[data-i][data-n]::after{display:flex;align-items:flex-end;justify-content:center;padding-bottom:11%;box-sizing:border-box;background-position:50% 22%}" +
    // everything goes with the size of the button --s: one size for all the pictures, the number 17 % / 23 % (Text size)
    "body.dbig :is(#bt button,#run)[data-n]::after{font-size:calc(var(--s,83px)*.23)}" +
    // pictures that reach into the corners would touch the ring above a number: smaller and a little lower
    "#bt button:not(.pg):is([data-i=bullet],[data-i=rocket],[data-i=hide],[data-i=bomb])[data-n]::after{background-size:36% 36%;background-position:50% 27%}" +
    ":is(#bt button,#run)[data-i=stop]::after{background-size:36% 36%}" +
    "#bt button[data-i=car]::after,#bt button[data-i=plane]::after{background-size:54% auto}" +
    // the ring: --p = percent left. A band of its own around a smaller dark circle, with a see-through gap between them, like the
    // yellow spray button had until 17.12 (the user, 19.12.2026, for all the buttons with a ring)
    "#bt button.pg,#run.pg{--in:rgba(18,10,34,.6);border-color:transparent!important;box-shadow:none!important;background:radial-gradient(closest-side,var(--in) 78%,transparent 79.5%)!important}" +
    "#bt button.pg:active,#run.pg:active{--in:rgba(255,255,255,.4)}" +
    // the circle inside is 78 % of the button: a picture with a number is smaller and both stand nearer to the middle
    ":is(#bt button,#run).pg[data-i][data-n]::after{background-size:34% 34%;background-position:50% 29%;padding-bottom:16%}" +
    ".pg::before{content:'';position:absolute;inset:-2px;border-radius:50%;pointer-events:none;background:conic-gradient(#c8cbd2 calc(var(--p,100)*1%),rgba(20,16,40,.45) 0);" +
    "-webkit-mask:radial-gradient(closest-side,transparent 85%,#000 86.5%);mask:radial-gradient(closest-side,transparent 85%,#000 86.5%)}" +
    "@media (max-aspect-ratio:1/1){#bt button.pg{position:relative!important}}";
  document.head.appendChild(st);
})();
// magazines, only shown: one = what one crafting gives (06: 12, 6, 30). The ring = rounds in the magazine, the number = magazines left
// with it (x0 = no rounds at all). Shots empty the magazine, then the next one goes in by itself; rounds picked up go to the spare ones.
// Rockets have no ring (the user, 19.12.2026), only their number
const AMMOF = {
    pistol: [12, () => GUN.ammo],
    shotgun: [6, () => GUN.shells],
    rifle: [30, () => GUN.rammo]
  },
  GMAG = {}; // weapon -> { n: all the rounds seen last, m: rounds in the magazine }
function gmagUpd() {
  for (const c of ["pistol", "shotgun", "rifle"]) {
    const z = AMMOF[c][0],
      n = AMMOF[c][1]() || 0,
      g = GMAG[c] || (GMAG[c] = { n, m: n % z || Math.min(z, n) });
    if (n < g.n) g.m -= g.n - n;
    if (g.m <= 0) g.m = n <= 0 ? 0 : g.n - n > z ? n % z || Math.min(z, n) : Math.min(z, n, g.m + z);
    g.m = Math.min(g.m, n);
    g.n = n;
  }
}
const magLeft = (c) => Math.ceil((GMAG[c].n - GMAG[c].m) / AMMOF[c][0]) + (GMAG[c].m > 0 ? 1 : 0); // with the one in the weapon: x0 = no rounds at all
// p: 0..100 or null = no ring. Written only when a whole percent changes
function btnRing(b, p) {
  if (!b) return;
  setCl(b, "pg", p !== null);
  if (p === null) return;
  p = Math.max(0, Math.min(100, Math.round(p)));
  if (b._p !== p) b.style.setProperty("--p", (b._p = p));
}
// which picture a word has; Use = the tool in hand
const BWORD = { Hit: "hit", Fire: "hit", Run: "run", Stop: "stop", Spray: "spray", Land: "land", Heal: "heal", Exit: "exit", Home: "home", User: "user", Drive: "car", Board: "plane", Hide: "hide", Swap: "swap", Mine: "bomb", Plant: "bomb", Take: "take", Talk: "talk", Break: "break" },
  BHIT = { melee: "axe", pistol: "bullet", shotgun: "bullet", rifle: "bullet" }, // Hit by the weapon in hand
  BTOOL = { saw: "tree", magnet: "gem", harv: "diamond" },
  // Empty = it has run out: the picture of the thing itself with x0 (the user, 19.12.2026). A press opens the Craft tab (outMenu, 01)
  BOUT = { ...BHIT, ...BTOOL, rocket: "rocket", mine: "bomb" };
function btnIco(b) {
  if (!b) return;
  const t = b.textContent,
    g = t == "Hit" && GMAG[GUN.cur] ? "x" + magLeft(GUN.cur) : "", // magazines left
    out = /^(Craft|Empty)/.test(t),
    k = t + GUN.cur + g + (out && FLYING ? "f" : "");
  if (b._it === k) return;
  b._it = k;
  const m = /^(Hit|Fire|Run|Stop|Spray|Land|Heal|Exit|Home|User|Use|Drive|Board|Hide|Swap|Mine|Plant|Craft|Empty|Take|Talk|Break)\s*(x\d+)?/.exec(t),
    i = !m ? "" : out ? (FLYING ? "spray" : BOUT[GUN.cur] || "") : m[1] == "Use" ? BTOOL[GUN.cur] || "" : m[1] == "Fire" ? (GUN.cur == "rocket" ? "rocket" : "bomb") : (m[1] == "Hit" && BHIT[GUN.cur]) || BWORD[m[1]],
    n = out ? "x0" : g || (m && m[2] && !/^Hit/.test(t) ? m[2] : "");
  if (b._i !== i) {
    b._i = i;
    if (i) {
      b.dataset.i = i;
      b.style.setProperty(
        "--ico",
        i == "hit"
          ? "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><circle cx='16' cy='16' r='14.5' fill='none' stroke='%23c8cbd2' stroke-width='3'/><circle cx='16' cy='16' r='6' fill='%23c8cbd2'/></svg>\")"
          : i == "car" || i == "plane"
            ? "url(" + (i == "car" ? ICAR : IPLANE).match(/src="([^"]+)"/)[1] + ")" // the pictures of the health panel (26), made grey
            : "url(data:image/png;base64," + BICO[i] + ")",
      );
    } else delete b.dataset.i;
  }
  if (n) b.dataset.n = n;
  else delete b.dataset.n;
}
// no seconds and per cent on the buttons, the ring shows them. All that a press stops (run, tools, the spray, the cloak) says Stop: a tool at work (a press stops it), a mine that is set Mine
function btnWord(t) {
  return /^\d+s$/.test(t) ? (GUN.cur == "mine" ? "Mine" : "Stop") : t.startsWith("Drill") ? "Stop" : t;
}
function btnRings() {
  const h = $("hit"),
    c = GUN.cur;
  gmagUpd();
  for (const id of ["hit", "med", "exv", "land", "sw", "hd"]) btnIco($(id));
  btnIco(RUNB);
  if (!FLYING) {
    let p = null;
    if (h.classList.contains("mg"))
      p = c == "saw" ? SAWT / 0.6 : c == "magnet" ? MAGT / 0.9 : harvLabel().startsWith("Drill") ? HV.p * 100 : HVT / 0.45;
    else if (h.classList.contains("mo") && MINES.length) p = mineLeft() / 0.6;
    // weapons: rounds left in the magazine (0 = a dark ring); not while the button says Talk, Open...
    else if (AMMOF[c] && /^(Hit|Fire|Empty|Craft)/.test(h.textContent)) {
      btnRing(h, ((GMAG[c] ? GMAG[c].m : AMMOF[c][1]()) / AMMOF[c][0]) * 100);
      p = -1;
    }
    if (p !== -1) btnRing(h, p > 0 ? p : null);
  } else {
    setCl(h, "pg", true); // the tank of the plane: --p is set with the text (24)
    h._p = -1;
  }
  btnRing(RUNB, EN > 0 ? EN / 0.9 : inv.enp > 0 ? inv.enp / 0.9 : null);
  btnRing(document.getElementById("hd"), CLK > 0 ? CLK / 0.45 : inv.clp > 0 ? inv.clp / 0.45 : null);
}
// health under 30 % (60 of 200): a violet strip of 14 px along the left and the right edge of the screen (the user, 19.12.2026)
const LEDGE = { e: null, on: false };
function lowEdge(on) {
  if (LEDGE.on === on) return;
  LEDGE.on = on;
  if (!LEDGE.e)
    LEDGE.e = ["left", "right"].map((k) => {
      const d = document.createElement("div");
      d.className = "ledge";
      d.style.cssText = "position:fixed;top:0;bottom:0;" + k + ":0;width:14px;background:#8a3ffc;z-index:0;pointer-events:none";
      document.body.prepend(d); // under the panel and the buttons
      return d;
    });
  for (const d of LEDGE.e) d.style.display = on ? "block" : "none";
}

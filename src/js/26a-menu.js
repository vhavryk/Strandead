// ---- the menu (the user chose it on 19.12.2026): tabs with pictures on top, a list on the left, the chosen thing on the right with one
// big button. Nearly the whole screen, the same on a phone and a tablet. Only the list scrolls (the right side too when its text is long).
// Yellow = only what is chosen. #craft (01) stays hidden: its buttons hold the rules and do the crafting, here they are only shown
const MN = { tab: "t", sel: { t: null, c: null, r: null, e: null }, ord: [], done: 0 };
const MNI = {
  t: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
  r: '<path d="M6 8h12l1 12H5zM9 8V6a3 3 0 0 1 6 0v2"/>',
  c: '<path d="M14 4l6 6-3 3-6-6zM12 9L4 17l3 3 8-8"/>',
  e: '<path d="M12 3c5 0 8 3 8 8 0 4-4 10-8 10S4 15 4 11c0-5 3-8 8-8zM7.5 11l3 2M16.5 11l-3 2"/>',
  s: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const mnSvg = (k) => '<svg viewBox="0 0 24 24">' + MNI[k] + "</svg>";
{
  const st = document.createElement("style");
  st.textContent =
    "#cw{--ts:11px}body.dbig #cw{--ts:16px}" + // the small lines: the sizes of the Craft tab
    ".cwc{width:min(1180px,calc(100vw - 20px))!important;height:min(760px,calc(100vh - 16px))!important;height:min(760px,calc(100dvh - 16px))!important;max-height:none;padding:8px;gap:8px}" +
    ".tabs{gap:6px}.tabs button{min-height:46px;padding:6px 4px;border:0!important;display:flex;align-items:center;justify-content:center;gap:8px;background:transparent;color:#c8cbd2;font-weight:600}.tabs button.on{background:#ffffff2e!important;color:#fff!important}.tabs #cw-x{flex:0 0 54px;padding:0;background:#ffffff14}" +
    ".tabs svg{width:22px;height:22px;flex:none;stroke:currentColor;fill:none;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}" +
    "@media (max-width:760px){body.dbig .tabs button[data-t] svg{display:none}}" +
    "#cw-body{display:flex;gap:8px;overflow:hidden!important}.ml,.ms{flex:1 1 0;min-width:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:flex;flex-direction:column;gap:8px;padding:2px}" +
    ".mr{flex:0 0 clamp(236px,34%,400px);min-height:0;background:#ffffff0c;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px}.mrs{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;display:flex;flex-direction:column;gap:8px;font:500 var(--tb)/1.4 system-ui,sans-serif}.mrs p{margin:0;color:#cfd2e2}" +
    ".mh{display:flex;align-items:center;gap:12px}.mh h3{margin:0;font:800 var(--th)/1.15 system-ui,sans-serif}.mh small,.mi small{display:block;font:500 var(--ts)/1.35 system-ui,sans-serif;color:#9ccbe8}.mh .wi,.mh .ep{width:56px;height:56px;margin:0;flex:none}.mh i,.mi i{font-style:normal;font-size:30px;line-height:1;flex:none}" +
    ".mq{display:flex;justify-content:space-between;gap:8px;background:#ffffff12;border-radius:10px;padding:7px 12px;font:600 var(--tb)/1.3 system-ui,sans-serif}.mq b{color:#ff8d7a}.mq b.ok{color:#86e0a6}" +
    ".mg{flex:none;min-height:48px;border:0!important;border-radius:13px;background:#ffcf5a!important;color:#2a1b45!important;font:700 var(--tb) system-ui,sans-serif}.mg.gh,.mg:disabled{background:#ffffff16!important;color:#e6e8ee!important}.mg:disabled{opacity:.55}" +
    ".mi{position:relative;flex:none;display:flex;align-items:center;gap:11px;width:100%;min-height:54px;margin:0;padding:8px 12px;box-sizing:border-box;border:0!important;border-radius:13px;background:#ffffff12;color:#e9ebf1;text-align:left;font:700 var(--tb)/1.25 system-ui,sans-serif;cursor:pointer}.mi>span{flex:1 1 auto;min-width:0}.mi.on{box-shadow:inset 4px 0 0 #e9ebf1,inset 0 0 0 1px #ffffff40;background:#ffffff26}.mi.off{opacity:.45}.mi.off.on{opacity:.75}.mi .wi{width:36px;height:36px;margin:0;flex:none}.mi .ep{width:46px;height:46px}.mi u{text-decoration:none;color:#9ccbe8;flex:none}" +
    ".mi .tg{position:static;transform:none;flex:none;width:44px;height:42px;border:0;color:#c8cbd2;opacity:1}.mi .tg.on{color:#2a1b45;background:#e9ebf1!important}.mi .tg svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:2.2}" +
    ".md{flex:none;opacity:.6;background:none;border:0!important;text-align:left;padding:8px 12px;min-height:40px;font:600 var(--tb) system-ui,sans-serif;color:#c8cbd2}.mo{opacity:.5;padding:0 12px;font:500 var(--tb)/1.5 system-ui,sans-serif}" +
    "#cw .dr{margin:0;color:inherit;font-size:1em}#cw .stp{margin:0;padding:2px 4px}" +
    ".ms .row{flex:none;flex-direction:row;align-items:center;justify-content:space-between;gap:14px;background:#ffffff12;border-radius:13px;padding:8px 8px 8px 14px;margin:0;min-height:58px;box-sizing:border-box}.ms .row>.seg,.ms .row>input{flex:0 0 52%;width:52%;box-sizing:border-box;margin:0}.ms .mb,.ms>div{flex:none}.ms .seg button.on{background:#e9ebf1!important;color:#2a1b45!important;border-color:transparent!important}.ms .seg button:not(.on){border-color:transparent!important;background:#ffffff14!important}.ms .mb{font-size:var(--tb)!important;border-color:transparent;background:#ffffff14;width:100%}";
  document.head.appendChild(st);
  for (const b of document.querySelectorAll(".tabs button[data-t]")) b.innerHTML = mnSvg(b.dataset.t) + "<span>" + b.textContent + "</span>";
  $("cw-x").innerHTML = mnSvg("x");
  $("st-x").innerHTML = mnSvg("x"); // the Settings of the start screen: the same window (26)
  $("st-tab").innerHTML = mnSvg("s") + "<span>Settings</span>";
}
// "wood 0/6, stone 2/6" in a task's text -> the text without it and the rows [name, have, of]
function mnSplit(t) {
  const q = [],
    nm = { crystals: "Crystals", glands: "Brute glands", gland: "Brute glands", spores: "Spores", spore: "Spores", sample: "Tissue samples", tissue: "Tissue samples" };
  t = t.replace(/(?:[:,(]|\band\b|^)?\s*([A-Za-z]+) (\d+)\/(\d+)/g, (m, a, h, n) => (q.push([nm[a] || a[0].toUpperCase() + a.slice(1), +h, +n]), ""));
  t = t.replace(/[:,]?\s*(\d+)\/(\d+) (crystals|spores|glands|tissue|wood|stone)\b/g, (m, h, n, a) => (q.push([nm[a] || a[0].toUpperCase() + a.slice(1), +h, +n]), ""));
  return [t.replace(/\s+/g, " ").replace(/[\s:,(]+$/, "").replace(/\s+([.,)])/g, "$1"), q];
}
const mnNeed = (c) => Object.keys(c).map((k) => [RNM[k] || k, inv[k] || 0, c[k]]);
const mnRows = (q) => q.map(([n, h, m]) => '<div class="mq"><span>' + n + '</span><b class="' + (h >= m ? "ok" : "") + '">' + h + " / " + m + "</b></div>").join("");
// every task: id (also of its target), n name, d text, q what to bring, x z the place, s: c now, f later, d done
function mnTasks() {
  const L = [],
    U = window.UNL,
    names = ["Find the axe"].concat(MSTAGE),
    idx = gear.pipe ? Math.min(names.length - 1, Q.s + 1) : 0,
    stg = storyTarget(),
    pf = PLFIND;
  PLFIND = false; // the plane has a row of its own
  const o = obj0();
  PLFIND = pf;
  const [d, q] = mnSplit((o && o[0]) || "Survive");
  L.push({ id: "story", n: names[idx], d, q, x: stg.x, z: stg.z, s: "c" });
  if (PLFIND && planeAway()) L.unshift({ id: "plane", n: "Find the plane", d: "You left the plane away from the runway. Go back to it to fly again.", x: PARKED.x, z: PARKED.z, s: "c" });
  if (tankTask()) L.push({ id: "tank", n: "Craft a spray canister", d: "The plane is out of spray. Craft a canister or ask Tess.", q: mnNeed(TKC), s: "c", craft: "canister" });
  if (Q.s == 3 && gear.pipe)
    for (const [k, n, x, z] of [
      ["aid", "Aid at the armory", 496, 48],
      ["oleg", "Oleg at the biolab", 0, 1017],
      ["tess", "Tess at the workshop", -83, -40],
    ])
      L.push({ id: "vac_" + k, n: "Vaccinate " + n, d: "Bring a dose of the vaccine.", q: [["Vaccine doses", inv.dose || 0, 1]], x, z, s: VAC[k] ? "d" : "c" });
  if (U.t_drone == 1)
    L.push({ id: "drone", n: "Drone drill", d: DR.m ? "The drone is here. Hide indoors and wait 20 to 30 s till it flies away." : "Kill enemies within 1 km, then hide indoors 20 to 30 s, till the drone flies away.", q: [["Kills", Math.min(DRONEK, KILLS), DRONEK]], s: "c" });
  else if (U.t_drone == 2) {
    L.push({ id: "drone", n: "Drone drill: hid from the drone", s: "d" });
    L.push({ id: "energy", n: "Energy drink recipe", d: "Visit the supermarket, the recipe is there.", x: 2000, z: -40, s: U.energy ? "d" : "c" });
  }
  if (Q.s >= 7) L.push({ id: "gift", n: "Gift from Tess", d: "A rock harvester is waiting in her workshop.", q: mnNeed(RHN), x: -83, z: -40, s: gear.rh ? "d" : "c" });
  for (const id of ["pistol", "shotgun", "rifle"])
    if (U["t_" + id]) {
      const r = rec.find((v) => v.id == id);
      L.push({ id: "arm_" + id, n: r.n + " from the armory", d: "Bring the materials to Aid at the armory.", q: mnNeed(r.c), x: 496, z: 48, s: gear[id] ? "d" : "c" });
    }
  if (U.t_rocket && !U.rktTaken && !gear.launcher) L.push({ id: "rocket", n: "Rocket launcher", d: "It lies on the table next to Aid at the armory.", q: mnNeed(PRC.launcher), x: 496, z: 48, s: "c" });
  if (U.t_cloak && (U.clkT || Q.s != 11)) L.push({ id: "cloak", n: "Invisibility cloak", d: "It is next to Tess in her workshop.", q: mnNeed(PRC.cloak), x: -83, z: -40, s: U.clkT ? "d" : "c" });
  if (U.t_saw) L.push({ id: "saw", n: "Chainsaw", d: "It lies on the workbench in Tess's workshop.", q: mnNeed(PRC.saw), x: -83, z: -40, s: gear.saw ? "d" : "c" });
  if (Q.s == 6 && FLY.cells)
    for (const t of sprayOrd())
      L.push({ id: "spray_" + t.id, n: "Spray " + t.id, d: "Fly over it with the spray on, not higher than 60 m.", x: t.x, z: t.z, s: FLY.cells.has(t.id) ? "d" : t === sprayNext() ? "c" : "f" });
  L.push({ id: "people", n: "Keep people alive", d: "Do not kill people and keep the monsters away from them. More than " + PKMAX + " killed and the mission is lost.", sub: PKILL + " of " + PKMAX, s: "c" });
  for (let i = idx - 1; i >= 0; i--) L.push({ id: "old" + i, n: names[i], s: "d" });
  return { L, idx, of: names.length };
}
// the order of the recipes: first those one can make now. Set when the tab opens, so that nothing jumps under the finger
function mnOrder() {
  const K = [...$("craft").children];
  MN.ord = rec.map((r, i) => i).filter((i) => K[i].style.display != "none");
  MN.ord.sort((a, b) => K[a].disabled - K[b].disabled || a - b);
}
// the big button of a recipe. Opened by x0 (outMenu, 01): what had run out is made, the menu closes and the thing starts at once
function mnMake(id) {
  const b = $("craft").children[rec.findIndex((r) => r.id == id)];
  if (!b || b.disabled) return;
  sfx("craft");
  if (OUTW != id) {
    b.onclick();
    if (MENUON && $("cw").style.display == "flex") cwTab("c", 1);
    return;
  }
  cwClose();
  if (id == "medkit" || id == "energy") {
    if (autoMake(id)) id == "medkit" ? useMed() : useDrink();
    return;
  }
  b.onclick();
  if (id == "canister") FLYING && sprayOn(true);
  else if (id == "fuel") sawHit();
  else if (id == "batt") harvHit();
  else if (id == "magcharge") useMagnet();
}
const mnList = (h) => '<div class="ml">' + h + "</div>"; // one column everywhere (the user, 19.12.2026)
const mnSide = (h, g) => '<div class="mr"><div class="mrs">' + h + "</div>" + (g || "") + "</div>";
const mnHead = (pic, n, sub) => '<div class="mh">' + (pic || "") + "<div><h3>" + n + "</h3>" + (sub ? "<small>" + sub + "</small>" : "") + "</div></div>";
const mnItem = (id, on, off, pic, n, sub, end) =>
  '<div class="mi' + (on ? " on" : "") + (off ? " off" : "") + '" role="button" data-m="' + id + '">' + (pic || "") + "<span>" + n + (sub ? "<small>" + sub + "</small>" : "") + "</span>" + (end || "") + "</div>";
// keep: the same tab drawn again (the list stays where it was scrolled)
function cwTab(t, keep) {
  const b = $("cw-body"),
    ol = b.querySelector(".ml"),
    sc = ol && (keep || MN.tab == t) ? ol.scrollTop : 0;
  craftHome();
  if (t == "c" && !keep) {
    ui();
    mnOrder();
  }
  if (!keep && t != "t") MN.done = 0;
  MN.tab = t;
  for (const x of document.querySelectorAll(".tabs button[data-t]")) x.classList.toggle("on", x.dataset.t == t);
  if (t == "t") {
    const { L, idx, of } = mnTasks(),
      open = L.filter((q) => q.s != "d").sort((p, q) => (p.s == "f") - (q.s == "f") || (p.id == "people") - (q.id == "people")),
      done = L.filter((q) => q.s == "d"),
      at = activeTarget(),
      act = at ? at.id : "story";
    let c = open.find((q) => q.id == MN.sel.t) || open.find((q) => q.id == act) || open[0];
    MN.sel.t = c.id;
    const go = c.x != null,
      isA = c.id == act;
    b.innerHTML =
      mnList(
        '<div class="stp"><span>Chapter ' + (idx + 1) + " of " + of + '</span><div><i style="width:' + Math.round((idx / Math.max(1, of - 1)) * 100) + '%"></i></div></div>' +
          open
            .map((q) =>
              mnItem(q.id, q === c, q.s == "f" && q !== c, "", q.n, q.x != null ? dirTag(q.x, q.z) : q.sub || "", q.x != null ? '<button class="tg' + (q.id == act ? " on" : "") + '" data-a="' + q.id + '" title="Make active">' + mnSvg("t") + "</button>" : ""),
            )
            .join("") +
          '<button class="md" data-d="1">Done: ' + done.length + (MN.done ? " \u25B4" : " \u25BE") + "</button>" +
          (MN.done ? done.map((q) => '<div class="mo">\u2713 ' + q.n + "</div>").join("") : ""),
      ) +
      mnSide(
        mnHead("", c.n, go ? dirTag(c.x, c.z) : c.sub) + (c.d && c.d != c.n ? "<p>" + c.d + "</p>" : "") + mnRows(c.q || []),
        c.craft ? '<button class="mg" data-c="' + c.craft + '">Open the recipe</button>' : go ? '<button class="mg" data-g="' + c.id + '">' + (isA ? "Go" : "Show the way") + "</button>" : "",
      );
  } else if (t == "c") {
    const K = $("craft").children,
      O = MN.ord.length ? MN.ord : [4];
    let i = rec.findIndex((r) => r.id == MN.sel.c);
    if (!O.includes(i)) i = O[0];
    const r = rec[i],
      D = RDESC[r.id] || ["", ""],
      hv = craftHave(r.id);
    MN.sel.c = r.id;
    b.innerHTML =
      mnList(
        MN.ord
          .map((k) => {
            const h = craftHave(rec[k].id);
            return mnItem(rec[k].id, k == i, K[k].disabled, wI(rec[k].id, "<i>" + (RDESC[rec[k].id] || [""])[0] + "</i>"), rec[k].n.replace(/ \(.*/, ""), h != null ? "have " + h : "");
          })
          .join("") || '<div class="mo">No recipes yet</div>',
      ) +
      (MN.ord.length
        ? mnSide(mnHead(wI(r.id, "<i>" + D[0] + "</i>"), r.n, hv != null ? "have " + hv : "") + mnRows(mnNeed(r.c)) + "<p>" + D[1] + "</p>", '<button class="mg" data-k="' + r.id + '"' + (K[i].disabled ? " disabled" : "") + ">Craft</button>")
        : "");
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
    const EK = ["crawler", "phantom", "brute", "spitter", "burster"],
      pic = (i) => {
        const im = foePortrait(EK[i]);
        return im ? '<img class="ep" src="' + im + '">' : "<i>" + E[i][0] + "</i>";
      };
    let i = Math.max(0, EK.indexOf(MN.sel.e));
    const e = E[i];
    b.innerHTML =
      mnList(E.map((q, k) => mnItem(EK[k], k == i, 0, pic(k), q[1], q[2], "<u>" + q[3] + "</u>")).join("")) +
      mnSide(mnHead(pic(i), e[1], e[3]) + "<p>" + e[4] + "</p><p>You get: " + e[5] + "</p>");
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
    let c = R.find((q) => q[1] == MN.sel.r) || R[0];
    const k = { Wood: "wood", Stone: "stone", Crystal: "crystal", "Tissue samples": "sample", "Brute glands": "gland", Spores: "spore" }[c[1]],
      use = k ? rec.filter((r, i) => r.c[k] && $("craft").children[i].style.display != "none").map((r) => r.n.replace(/ \(.*/, "")) : [];
    b.innerHTML =
      mnList(R.map((q) => mnItem(q[1], q === c, !q[2] && q !== c, /^</.test(q[0]) ? q[0] : "<i>" + q[0] + "</i>", q[1], "", "<u>" + (q[2] || 0) + "</u>")).join("")) +
      mnSide(mnHead(/^</.test(c[0]) ? c[0] : "<i>" + c[0] + "</i>", c[1], "have " + (c[2] || 0)) + "<p>" + (MNR[c[1]] || "") + "</p>" + (use.length ? "<p>Needed for: " + use.join(", ") + "</p>" : "") + (bleed ? "<p>You are bleeding. Use a medkit.</p>" : ""));
  } else {
    b.innerHTML =
      '<div class="ml ms"><div class="row">Sound<div class="seg"><button id="c-son">On</button><button id="c-soff">Off</button></div></div><div class="row">Music<div class="seg"><button id="c-mon">On</button><button id="c-moff">Off</button></div></div><div class="row">Graphics quality<div class="seg"><button id="c-hi">High</button><button id="c-lo">Low</button></div></div><div class="row">Tree shadows<div class="seg"><button id="c-tson">On</button><button id="c-tsoff">Off</button></div></div><div class="row">Text size<div class="seg"><button id="c-ds">Small</button><button id="c-dl">Large</button></div></div><div class="row">Auto fire<div class="seg"><button id="c-afon">On</button><button id="c-afoff">Off</button></div></div><div class="row"><span>Look sensitivity <b id="c-sv"></b></span><input type="range" id="c-sens" min="0.4" max="2" step="0.1"></div><div class="row"><button class="mb" id="c-del">Delete saved game</button></div></div>';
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
        $("c-tson").classList.toggle("on", TREESH);
        $("c-tsoff").classList.toggle("on", !TREESH);
        sl.value = SENS;
        $("c-sv").textContent = SENS.toFixed(1) + "x";
        $("c-son").classList.toggle("on", AUD.on);
        $("c-soff").classList.toggle("on", !AUD.on);
        $("c-mon").classList.toggle("on", MUS.on);
        $("c-moff").classList.toggle("on", !MUS.on);
      };
    $("c-son").onclick = () => (audSet(true), sync());
    $("c-soff").onclick = () => (audSet(false), sync());
    $("c-mon").onclick = () => (musSet(true), sync());
    $("c-moff").onclick = () => (musSet(false), sync());
    $("c-ds").onclick = () => setDBig(false, sync);
    $("c-dl").onclick = () => setDBig(true, sync);
    $("c-afon").onclick = () => setAutoF(true, sync);
    $("c-afoff").onclick = () => setAutoF(false, sync);
    $("c-tson").onclick = () => setTreeSh(true, sync);
    $("c-tsoff").onclick = () => setTreeSh(false, sync);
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
  const nl = b.querySelector(".ml");
  if (nl && sc) nl.scrollTop = sc;
  const on = nl && !keep && nl.querySelector(".mi.on");
  if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest" });
}
// where the things in the bag come from
const MNR = {
  Wood: "Cut trees with the axe or the chainsaw.",
  Stone: "Break stones with the axe or the rock harvester.",
  Crystal: "Break crystals with the axe or pull them with the crystal collector.",
  "Tissue samples": "Left by crawlers and phantoms.",
  "Brute glands": "Left by brutes.",
  Spores: "Left by spitters and bursters.",
  "Vaccine doses": "Made by Dr. Mira at the hospital.",
  Medkits: "Stops bleeding or restores 20% of your health.",
  "Rock harvester": "Takes every stone you walk over and drills hard rock. Runs on batteries.",
  "Harvester battery": "45 s of work for the rock harvester.",
  "Chainsaw fuel": "60 s of work for the chainsaw.",
  "Pistol ammo": "Dropped by enemies, or craft it.",
  Shells: "For the shotgun. Dropped by enemies, or craft them.",
  "Rifle ammo": "Dropped by enemies, or craft it.",
  "Det. magazine": "For the bomb.",
  Bomb: "Put it down with Plant.",
  "Invisibility cloaks": "Hides you from monsters and guards for 45 s.",
  Rockets: "For the rocket launcher.",
  "Collector charges": "90 s of work for the crystal collector.",
  "Spray canisters": "The plane takes one when its spray runs out.",
};
$("cw-body").addEventListener("click", (e) => {
  const q = (s) => e.target.closest && e.target.closest(s);
  if (q(".tg")) return; // (its own handler, 26)
  const g = q(".mg"),
    m = q(".mi");
  if (g) {
    const D = g.dataset;
    if (D.k) mnMake(D.k);
    else if (D.c) {
      MN.sel.c = D.c;
      cwTab("c");
    } else if (D.g) {
      ACTV = D.g;
      cwClose();
    }
  } else if (q(".md")) {
    MN.done = !MN.done;
    cwTab("t", 1);
  } else if (m && MN.sel[MN.tab] != m.dataset.m) {
    MN.sel[MN.tab] = m.dataset.m;
    cwTab(MN.tab, 1);
  }
});

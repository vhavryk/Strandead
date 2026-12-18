// ---- story: cryo start, quests, survivors, POIs ----
const Q = { s: 0 };
inv.sample = 0;
let INF = false,
  nestCore = null,
  dq = [],
  dcb = null,
  dlgOpen = false,
  nearNpcV = null,
  ambush = false;
const ob = (g, dx, dz, r, id) =>
  obstacles.push({ x: g.position.x + dx, z: g.position.z + dz, r, c: "poi:" + id });
const glass = new THREE.MeshPhongMaterial({
  color: 0x5aa8d8,
  transparent: true,
  opacity: 0.28,
  flatShading: true,
  shininess: 90,
  specular: 0xffffff,
  depthWrite: false,
});
function human(col, sick) {
  const o = G();
  A(o, Bx(0.8, 1.1, 0.5), col, 0, 1, 0);
  A(o, Ic(0.4), sick ? 0xc9d6a8 : 0xffe0c0, 0, 1.95, 0);
  for (const s of [-1, 1]) {
    A(o, Bx(0.25, 0.7, 0.25), 0x4a4a6a, s * 0.2, 0.35, 0);
    A(o, Bx(0.2, 0.8, 0.2), col, s * 0.55, 1, 0);
  }
  return o;
}
$("intro").onpointerdown = () => {
  $("intro").style.opacity = 0;
  setTimeout(() => ($("intro").style.display = "none"), 2100);
};
$("endb").onclick = () => ($("end").style.display = "none");

// named survivors
const NPCS = [
  { id: "mira", name: "Dr. Mira", x: 1006, z: -70, col: 0xf2f2f2 },
  { id: "oleg", name: "Biochemist Oleg", x: 70, z: 1017, col: 0x7ec850 },
  { id: "tess", name: "Engineer Tess", x: -83, z: -110, col: 0xff9f45 },
  { id: "aid", name: "Armorer Aid", x: 560, z: -29, col: 0xb0443a },
  { id: "rex", name: "Sergeant Rex", x: -496, z: -119, col: 0x4a6a3a },
  { id: "sapper", name: "Sapper Bohdan", x: -540, z: 1862, col: 0x7a6a3a },
  { id: "john", name: "Captain John", x: -400, z: -5197, col: 0x556b2f }, // in the headquarters hall
];
for (const n of NPCS) {
  n.m = human(n.col, true);
  n.m.position.set(n.x, 0, n.z);
  scene.add(n.m);
  obstacles.push({ x: n.x, z: n.z, r: 0.5, v: n.m });
  const d = document.createElement("div");
  d.className = "tag";
  d.textContent = n.name;
  document.body.appendChild(d);
  n.tag = d;
}
// sick wandering survivors in the park (aliens hunt them)
const SURV = [
  [-8, -6, 0x6a8fd1],
  [8, -8, 0xd16a8f],
  [0, -11, 0x7aa87a],
].map(([x, z, c]) => {
  const m = human(c, true);
  m.position.set(x, 0, z);
  scene.add(m);
  return { m, hx: x, hz: z, tx: x, tz: z, t: 0, eat: 0 };
});

// dialogue
const DRH = [
  "By the way: kill ten of them within a kilometre and a drone comes. Hide inside a building and it loses you.",
  "Listen, the aliens send a drone when someone makes noise. Three kills in one spot is enough. Get indoors fast.",
  "Do not fight too long in one area. After ten kills within a kilometre a drone flies in. Houses hide you from it.",
  "A drone hunts whoever kills a lot of them nearby. Run into any building and wait a few seconds.",
];
function droneDone() {
  const U = window.UNL;
  if (U.t_drone != 1) return;
  U.t_drone = 2;
  say("New task: visit the supermarket, it has a recipe for you");
}
function talkLines(name, lines, cb) {
  if (Q.s < 13 && name != "Me") {
    const U = window.UNL;
    U.talks = (U.talks || 0) + 1;
    if ((U.t_drone == null && U.talks >= 3) || (U.t_drone == 1 && Math.random() < 0.15)) {
      lines = lines.concat([DRH[Math.floor(Math.random() * DRH.length)]]);
      if (U.t_drone == null) {
        U.t_drone = 1;
        const c0 = cb;
        cb = () => {
          say("Task: kill 10 enemies within 1 km, then hide indoors from the drone");
          if (c0) c0();
        };
      }
    }
  }
  // characters and healthy people remind you of the current task (talks that give a task have a callback: no reminder)
  if (!cb && name != "Me" && Q.s < 18)
    try {
      let T = openTasks();
      if (T.length > 1) T = T.filter((x) => x != window.LREM); // not the same reminder twice in a row
      const t = T[Math.floor(Math.random() * T.length)];
      window.LREM = t;
      if (t) lines = lines.concat(["Don't forget your task: " + t.charAt(0).toLowerCase() + t.slice(1)]);
    } catch (e) {}
  dq = lines.slice();
  dcb = cb || null;
  dlgOpen = true;
  $("dn").textContent = name;
  $("dlg").style.display = "block";
  document.body.classList.add("dl"); // (only the Hit button stays beside the window)
  dlgNext();
}
function dlgNext() {
  if (dq.length) {
    $("dt").textContent = dq.shift();
  } else {
    dlgOpen = false;
    $("dlg").style.display = "none";
    document.body.classList.remove("dl");
    const c = dcb;
    dcb = null;
    if (c) c();
  }
}
$("dlg").addEventListener("pointerdown", (e) => {
  e.stopPropagation();
  dlgNext();
});
const nearNpc = () => nearNpcV;
const VAC = { aid: 0, oleg: 0, tess: 0 },
  TOLD = {},
  TALKED = {};
inv.dose = 0;
let PV = 0,
  REC = false,
  KILLS = 0;
const KILLP = [];
const VACL = {
  aid: [
    "Mira sent you with a dose? Then the virus really can be beaten.",
    "…It burns a little. But the cough is gone. I feel strong again.",
    "I will make you the weapons you need. Come to me whenever you have the parts.",
    "And look at the table on my right. A rocket launcher. When the big monster hatches, only a rocket will bring it down. It costs 100 crystals. Take it when you have them.",
  ],
  oleg: [
    "A dose… from Mira? Then she succeeded.",
    "Hold still. …There. The haze in my head is gone.",
    "Now I can work properly. Come to me when all of us are vaccinated.",
  ],
  tess: [
    "A vaccine? Give it here, quickly.",
    "…Done. My hands stopped shaking. I can work again.",
    "Once the mass batch is ready, I will mount a sprayer on my old plane.",
  ],
};
function vaccinate(n, k) {
  if (Q.s >= 3 && inv.dose > 0 && !VAC[k]) {
    talkLines(n.name, VACL[k], () => {
      VAC[k] = 1;
      inv.dose--;
      ui();
      const c = VAC.aid + VAC.oleg + VAC.tess;
      say(n.name + " is vaccinated (" + c + "/3)");
      if (k == "oleg")
        setTimeout(() => {
          dropCollector();
          COLCR++;
          ui();
        }, 1600);
      if (c == 3 && Q.s == 3) {
        Q.s = 4;
        setTimeout(() => say("All three are vaccinated. Now Oleg can make the mass vaccine"), 2800);
      }
    });
    return true;
  }
  return false;
}
const SURVL = [
  [
    "Cough… You are awake? Nobody wakes up from the cryo vaults anymore.",
    "The virus they made to cure cancer killed the cancer — and kept going. Everyone grows weak and sick.",
  ],
  [
    "Something came from the sky. The aliens smell sickness and eat the sick. I only live because I hide.",
    "Keep that axe close. The small ones leap at you in packs, and the ghostly ones blink right behind you.",
  ],
  [
    "There was a doctor, Mira. She works in the hospital far to the east. She is trying to make a cure.",
    "Follow the road east. About a kilometer.",
  ],
  [
    "The hospital is white, with a red cross on the roof. East along the road.",
    "If anyone can end this, it is Mira. Hurry.",
  ],
];
function talkSurv(sv) {
  let k = SURV.indexOf(sv) % 4;
  if (k < 0) k = 0;
  talkLines("Sick survivor", SURVL[k], () => {
    if (Q.s == 0 && !TALKED[k]) {
      TALKED[k] = 1;
      const n = Object.keys(TALKED).length;
      if (n >= 3) {
        Q.s = 1;
        say("You learned where the hospital is: east, Dr. Mira");
      } else say("People talked to: " + n + "/3");
    }
  });
}
// plane left away from the workshop: Tess sends the player to find it, at every talk and at any stage (the user, 19.12.2026):
// one can fly off before the sprayer is mounted (stage 6) too. The task is a target of its own (taskTargets, 26) and becomes the active one
var PLFIND = false;
function planeAway() {
  return !!PARKED && !FLYING && Math.hypot(PARKED.x - PLANE.x, PARKED.z - PLANE.z) > 30;
}
function compass(dx, dz) {
  // east = +x, south = +z
  const a = Math.round((Math.atan2(dx, -dz) / Math.PI) * 4);
  return ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west", "north"][(a + 8) % 8];
}
function talk(n) {
  const N = n.name;
  if (n.id == "tess" && planeAway() && !(Q.s == 3 && !VAC.tess)) {
    const dx = PARKED.x - pl.position.x,
      dz = PARKED.z - pl.position.z;
    return talkLines(
      N,
      [
        PLFIND ? "Still no plane on the runway." : "The plane is not on the runway. You left it somewhere out there.",
        "It is about " + Math.round(Math.hypot(dx, dz)) + " m to the " + compass(dx, dz) + ". Go and find it - I marked the way.",
      ],
      () => {
        PLFIND = true;
        ACTV = "plane"; // the arrow by the health leads there
        say("Task: find the plane");
      },
    );
  }
  if (Q.s >= 18 && talkEnd(n)) return;
  if (n.id == "tess" && talkTessRH(n)) return;
  if (n.id == "aid") return talkAid(n);
  if (n.id == "rex") return talkRex(n);
  if (n.id == "sapper") return talkSapper(n);
  if (n.id == "john") return talkJohn(n);
  if (n.id == "mira") {
    if (Q.s <= 1)
      talkLines(
        N,
        [
          "You… you breathe evenly. No cough. That should be impossible.",
          "My name is Mira, I am a doctor. They froze you so you could be cured of cancer. But the virus made for that killed the cancer — and kept going.",
          "People grow weak and the aliens come for the smell of sickness. You are healthy, so I can make a vaccine.",
          "I need alien tissue. Kill three of them and bring me the samples.",
        ],
        () => {
          Q.s = 2;
          say("Task: 3 alien samples");
        },
      );
    else if (Q.s == 2) {
      if (inv.sample >= 3)
        talkLines(
          N,
          [
            "Excellent… I can see the weak spot of the virus now.",
            "Hold out your arm. …Done. You are vaccinated.",
            "Here are three more doses. One each for the armorer Aid, the biochemist Oleg and the engineer Tess. They can help us if they are healthy.",
          ],
          () => {
            inv.sample -= 3;
            inv.dose = 3;
            PV = 1;
            Q.s = 3;
            ui();
            say("You are vaccinated. Take 3 doses to Aid, Oleg and Tess");
            setTimeout(() => unlock("medkit", "Medkit"), 2600);
          },
        );
      else talkLines(N, ["I need three alien tissue samples. So far you have " + inv.sample + "."]);
    } else if (Q.s == 3)
      talkLines(N, [
        "Doses left: " +
          inv.dose +
          ". Aid is at the armory on the east road, Oleg at the biolab in the south, Tess at the workshop in the west.",
      ]);
    else if (REC)
      talkLines(N, [
        "People are getting better. Thank you.",
        "But the aliens are still taking the weak. Find where they are taking them.",
      ]);
    else talkLines(N, ["Keep going. We are counting on you."]);
  } else if (n.id == "oleg") {
    if (vaccinate(n, "oleg")) return;
    if (Q.s < 3)
      talkLines(N, [
        "Quiet… who are you? I cough, but I am still alive.",
        "Dr. Mira in the east is the only one working on a cure. Talk to her first.",
      ]);
    else if (Q.s == 3)
      talkLines(N, [
        "Thank you for the dose. Vaccinate the others as well; then we will make enough for everyone.",
      ]);
    else if (Q.s == 4) {
      if (inv.crystal >= 4 && inv.gland >= 2 && inv.spore >= 2)
        talkLines(
          N,
          [
            "There they are. Give me a minute…",
            "Done. The mass vaccine is harmless to people and cures the sick.",
            "Take it to Tess. She is mounting a sprayer on her old plane at the workshop.",
          ],
          () => {
            inv.crystal -= 4;
            inv.gland -= 2;
            inv.spore -= 2;
            Q.s = 5;
            ui();
            say("Mass vaccine ready. Take it to Tess");
          },
        );
      else if (!TOLD.oleg)
        talkLines(
          N,
          [
            "The vaccine works for the four of us. To cure everyone I need a mass batch that can be sprayed from the air.",
            "I need four crystals, two brute glands and two spores. The glands and spores only come from the creatures.",
          ],
          () => {
            TOLD.oleg = 1;
          },
        );
      else
        talkLines(N, [
          "Needed: crystals " + inv.crystal + "/4, glands " + inv.gland + "/2, spores " + inv.spore + "/2.",
        ]);
    } else if (REC)
      talkLines(N, ["It worked. I can hear people laughing in the street… for the first time in a year."]);
    else talkLines(N, ["Take the vaccine to Tess. The plane is at the workshop."]);
  } else {
    if (vaccinate(n, "tess")) return;
    if (Q.s < 3) talkLines(N, ["Mira in the east is our only hope. Go to her."]);
    else if (Q.s < 5)
      talkLines(N, [
        "I am fixing an old crop-duster plane on the runway behind the workshop. When the mass vaccine is ready, I will mount a sprayer on it.",
      ]);
    else if (Q.s == 5) {
      if (inv.wood >= 6 && inv.stone >= 6)
        talkLines(
          N,
          [
            "Wood, stone… that will do. Give me a minute.",
            "Done. The sprayer is installed. The plane is ready.",
            "Here is the first spray canister, the plane fills up from it by itself. I am also teaching you the recipe for spray canisters, so you will not have to come back to me. Climb in: stand by the plane next to the workshop and press Hit. You fly it yourself. Fly over every known place and spray it. One tank lasts a few minutes. When it runs dry, bring me materials and I will make spray canisters.",
          ],
          () => {
            inv.wood -= 6;
            inv.stone -= 6;
            inv.tank = (inv.tank || 0) + 1;
            Q.s = 6;
            unlock("canister", "Spray canister");
            ui();
            say("Board the plane on the runway behind the workshop");
          },
        );
      else
        talkLines(N, [
          "The sprayer needs six wood and six stone. You have: wood " +
            inv.wood +
            ", stone " +
            inv.stone +
            ".",
        ]);
    } else if (Q.s == 6) {
      const nn = Math.min(
        3,
        Math.floor(Math.min(inv.wood / TKC.wood, inv.stone / TKC.stone, inv.crystal / TKC.crystal)),
      );
      if (nn >= 1)
        talkLines(
          N,
          [
            "Out of spray? I can make spray canisters. Give me a minute…",
            "Done: " +
              nn +
              " canister" +
              (nn > 1 ? "s" : "") +
              ". The plane takes a canister from your supplies by itself when the spray runs out. One canister is one refill of spray.",
          ],
          () => {
            inv.wood -= TKC.wood * nn;
            inv.stone -= TKC.stone * nn;
            inv.crystal -= TKC.crystal * nn;
            inv.tank = (inv.tank || 0) + nn;
            ui();
            say("Received " + nn + " spray canister" + (nn > 1 ? "s" : ""));
          },
        );
      else
        talkLines(N, [
          "One canister costs " +
            TKC.wood +
            " wood, " +
            TKC.stone +
            " stone and " +
            TKC.crystal +
            " crystals. You have wood " +
            inv.wood +
            ", stone " +
            inv.stone +
            ", crystals " +
            inv.crystal +
            ". You have " +
            (inv.tank || 0) +
            " canister" +
            ((inv.tank || 0) == 1 ? "" : "s") +
            ".",
        ]);
    } else if (Q.s >= 11 && !window.UNL.clkT) {
      talkLines(N, [
        "The cloak is right here, next to me. It hides you from the ship guards.",
        "Tuning it eats alien material: 10 crystals, 10 spores, 10 glands and 10 tissue samples. Bring them and take it - with three charges.",
      ]);
    } else if (Q.s >= 12) talkLines(N, ["Stay alive out there. The cloak will not stop a monster."]);
    else talkLines(N, ["They are recovering! The plane did it. Rex knows what comes next."]);
  }
}
function obj() {
  const a = obj0();
  if (a && a[1] != null)
    for (const s of OBJSH) {
      const ic = INTC[s.k];
      if (
        Math.hypot(a[1] - s.ex[0], a[2] - s.ex[1]) < 20 &&
        Math.hypot(pl.position.x - ic[0], pl.position.z - ic[1]) < 45
      )
        return [a[0], a[1] + ic[0] - s.ex[0], a[2] + ic[1] - s.ex[1]];
    }
  return a;
}
const OBJSH = [
  { k: "hospital", ex: [1000, 0] },
  { k: "biolab", ex: [0, 1016] },
  { k: "workshop", ex: [-80, -40] },
  { k: "armory", ex: [496, 48] },
  { k: "demo", ex: [-540, 1941] },
  { k: "military", ex: [-496, -48] },
  { k: "hq", ex: [-385, -5062] },
];
// the runway behind the workshop (w x l metres, along z); the plane stands at its south end, nose to the north
const STRIP = { x: -125, z: -115, w: 18, l: 200 };
// is x, z on the runway or within m metres of it
const onStrip = (x, z, m = 0) => Math.abs(x - STRIP.x) < STRIP.w / 2 + m && Math.abs(z - STRIP.z) < STRIP.l / 2 + m;
// the way in and out of the runway: no trees within CLR.w metres of its middle line, on it and for CLR.l metres past both ends
const CLR = { w: 40, l: 500 };
const onApproach = (x, z) => Math.abs(x - STRIP.x) < CLR.w && Math.abs(z - STRIP.z) < STRIP.l / 2 + CLR.l;
const PLANE = { x: -125, z: -30, h: Math.PI, g: null },
  LISNE = { x: -496, z: 2048 };
var NOOVR = false;
function obj0() {
  if (PLFIND && !planeAway()) PLFIND = false;
  if (NOOVR) return objStage();
  if (PLFIND)
    return ["Find the plane · " + Math.round(Math.hypot(PARKED.x - pl.position.x, PARKED.z - pl.position.z)) + " m", PARKED.x, PARKED.z];
  if (CRS && CRS.on && BOSSES.length) {
    const b0 = nearestBoss();
    if (b0)
      return [
        "Kill the monster" + (BOSSES.length > 1 ? "s: " + BOSSES.length + " alive" : bossNo()) + (Q.s >= 7 ? "" : " · people left " + Math.ceil(CRS.ppl)),
        b0.m.position.x,
        b0.m.position.z,
      ];
  }
  if (!gear.pipe) return ["Find an axe near the cryo center", PICK.x, PICK.z];
  return objStage();
}
// all tasks open right now (side tasks + the story task split per target); reminders pick one at random
function openTasks() {
  const L = [];
  if (PLFIND) L.push("Find the plane");
  if (BOSSES.length) L.push("Kill the monster" + (BOSSES.length > 1 ? "s: " + BOSSES.length + " alive" : ""));
  if (!gear.pipe) L.push("Find an axe near the cryo center");
  if (Q.s == 3) {
    const PL = { aid: "Aid at the armory (east road)", oleg: "Oleg at the biolab (south)", tess: "Tess at the workshop (west)" };
    for (const k in PL) if (!VAC[k]) L.push("Take a vaccine dose to " + PL[k]);
  } else {
    NOOVR = true;
    try { const o = objStage(); if (o && o[0] && Q.s != 13) L.push(o[0]); } catch (e) {}
    NOOVR = false;
  }
  if (Q.s == 16 && NESTS.some((n) => n.alive && nestEmpty(n))) L.push("Blow up the empty nest");
  // side tasks from the Tasks tab
  try {
    const U = window.UNL || {};
    if (Q.s >= 7 && !gear.rh)
      L.push("Take the rock harvester at Tess's workshop: 15 wood, 10 stone, 5 crystals");
    if (U.t_drone == 1) L.push("Drone drill: kill 10 enemies within 1 km, then hide indoors");
    else if (U.t_drone == 2 && !U.energy) L.push("Visit the supermarket for the energy drink recipe");
    for (const id of ["pistol", "shotgun", "rifle"])
      if (U["t_" + id] && !gear[id]) {
        const r = rec.find((q) => q.id == id);
        if (r) L.push("Bring " + armNeed(r.c) + " to Aid at the armory for the " + r.n.toLowerCase());
      }
    if (U.t_rocket && !U.rktTaken && !gear.launcher) L.push("Collect 100 crystals for the rocket launcher next to Aid (" + Math.min(100, inv.crystal) + "/100)");
    if (tankTask()) L.push("Craft a spray canister: " + tankNeed());
  } catch (e) {}
  return L.filter((t, i) => L.indexOf(t) == i);
}
function objStage() {
  switch (Q.s) {
    case 0:
      return ["Look around: talk to the people in the park (" + Object.keys(TALKED).length + "/3)", null];
    case 1:
      return ["Go east to the hospital and find Dr. Mira", 1006, 0];
    case 2:
      return inv.sample >= 3
        ? ["Bring the 3 samples to Dr. Mira", 1006, 0]
        : ["Tissue samples (crawlers and phantoms): " + inv.sample + "/3", null];
    case 3: {
      const T3 = [
        ["aid", 496, 48],
        ["oleg", 0, 1017],
        ["tess", -83, -40],
      ]
        .filter((t) => !VAC[t[0]])
        .sort(
          (a, b) =>
            Math.hypot(a[1] - pl.position.x, a[2] - pl.position.z) -
            Math.hypot(b[1] - pl.position.x, b[2] - pl.position.z),
        )[0];
      const PL = {
        aid: "Aid at the armory (east road)",
        oleg: "Oleg at the biolab (south)",
        tess: "Tess at the workshop (west)",
      };
      return [
        T3
          ? "Take a vaccine dose to " + PL[T3[0]] + " (" + (VAC.aid + VAC.oleg + VAC.tess) + "/3)"
          : "Deliver vaccine doses",
        T3 ? T3[1] : null,
        T3 ? T3[2] : null,
      ];
    }
    case 4:
      return inv.crystal >= 4 && inv.gland >= 2 && inv.spore >= 2
        ? ["Take the components to Oleg", 0, 1017]
        : [
            "Mass vaccine: crystals " +
              inv.crystal +
              "/4, glands " +
              inv.gland +
              "/2, spores " +
              inv.spore +
              "/2",
            null,
          ];
    case 5:
      return ["Tess at the workshop: wood " + inv.wood + "/6, stone " + inv.stone + "/6", -83, -40];
    case 6: {
      if (tankTask()) return ["Out of spray: craft a spray canister (" + tankNeed() + ") or ask Tess", null];
      if (planeAway()) return ["The plane is not on the runway: ask Tess at the workshop", -83, -40];
      if (!FLYING)
        return ["Board the plane on the runway behind the workshop and spray every known place", PLANE.x, PLANE.z];
      const nt = sprayNext(),
        nd = nt ? Math.hypot(nt.x - pl.position.x, nt.z - pl.position.z) : 0;
      return [
        "Spray " +
          (nt ? nt.id + " · " + Math.round(nd) + " m" : "done") +
          " · tank " +
          Math.round((FLY.tank / TANK) * 100) +
          "%" +
          (FLY.sp ? " (spraying)" : ""),
        nt ? nt.x : PLANE.x,
        nt ? nt.z : PLANE.z,
      ];
    }
    case 7:
      return ["Talk to Sergeant Rex at the police station", -496, -50];
    case 8:
      return ["Go to the village of Diana (2 km south) and find Sapper Bohdan", -540, 1941];
    case 9:
      if (JOHN.s == 0 && GBLK.seen && (blkRocksLeft() || GBLK.pw)) {
        if (!gear.rh) return ["Take the rock harvester at Tess's workshop: " + rhHave(), -83, -40];
        if (blkRocksLeft()) {
          if (!(inv.batt > 0) && !(HVT > 0)) return ["Craft a harvester battery (2 crystals, 2 stone)", null];
          return ["Drill the rubble at the base gate: rock harvester (Swap), press Use next to it", -457, -5040];
        }
        return ["Cut the fence power: the switch on the base gate pillar", -456, -5034];
      }
      return JOHN.s == 0
        ? ["Find Captain John in the military base headquarters (5 km north of the police station)", -385, -5062]
        : (WAR.jb || 0) >= 20
          ? ["Go back to Captain John in the base headquarters", -385, -5062]
          : ["Kill brutes for Captain John: " + (WAR.jb || 0) + "/20", -385, -5062]; // the arrow points to John
    case 10:
      return [
        "Bring Bohdan crystals " + inv.crystal + "/5 and wood " + inv.wood + "/4 (shop in Diana)",
        -540,
        1941,
      ];
    case 11:
      return [
        "Take the cloak at Tess's: " +
          Object.keys(CLKN)
            .map((k) => Math.min(inv[k] || 0, CLKN[k]) + "/" + CLKN[k] + " " + (k == "sample" ? "tissue" : k + "s"))
            .join(", "),
        -83,
        -40,
      ];
      return ktDone()
        ? ["Bring the materials to Engineer Tess", -83, -40]
        : [
            "Kill 10 of each: crawler " +
              WAR.kt.crawler +
              " · phantom " +
              WAR.kt.phantom +
              " · brute " +
              WAR.kt.brute +
              " · spitter " +
              WAR.kt.spitter +
              " · burster " +
              WAR.kt.burster,
            null,
          ];
    case 12:
      return ["Plant the bomb in the alien ship (2 km east of the supermarket)", 4000, -40];
    case 13:
      return ["RUN! The bomb detonates in " + Math.ceil(COUNT) + " s", null];
    case 14: {
      swInit();
      const L = SWZ.filter((z) => !z.done).sort(
        (a, b) =>
          Math.hypot(a.x - pl.position.x, a.z - pl.position.z) -
          Math.hypot(b.x - pl.position.x, b.z - pl.position.z),
      );
      if (!L.length) return ["Kill all enemies", null];
      const z = L[0];
      return [
        "Clear the " + z.nm + ": " + z.killed + "/" + z.need + " killed · " + L.length + " places left",
        z.x,
        z.z,
      ];
    }
    case 15: {
      const b = nearestBoss();
      return [
        "Kill the monster" + bossNo() + (b ? " · HP " + Math.max(0, Math.round((b.hp / b.maxhp) * 100)) + "%" : ""),
        b ? b.m.position.x : null,
        b ? b.m.position.z : null,
      ];
    }
    case 16: {
      // nearest closed capsule
      let b = null,
        bd = 1e9;
      for (const p of POD.list)
        if (p.hp > 0) {
          const d = Math.hypot(p.x - pl.position.x, p.z - pl.position.z);
          if (d < bd) {
            bd = d;
            b = p;
          }
        }
      const tot = POD.list.length;
      const em = NESTS.some((n) => n.alive && nestEmpty(n));
      return [
        "Free the captives: break the capsules in the nests · " + (tot - podsLeft()) + "/" + tot + (em ? " · an empty nest can be blown up" : ""),
        b ? b.x : null,
        b ? b.z : null,
      ];
    }
    case 17: {
      const L = NESTS.filter((n) => n.alive).sort(
        (a, b) => Math.hypot(a.x - pl.position.x, a.z - pl.position.z) - Math.hypot(b.x - pl.position.x, b.z - pl.position.z),
      );
      const n = L[0];
      return [
        "Blow up the nests: " + L.length + " left · " + (gear.bomb > 0 ? "bombs " + gear.bomb : "craft a bomb"),
        n ? n.x : null,
        n ? n.z : null,
      ];
    }
    default:
      return ["You won! The people are free.", null];
  }
}

// points of interest (fixed places in the endless world)

// ---- the look of every interior hall (cryo, hospital, biolab, workshop, demolition shop, armory, military, HQ,
// supermarket, houses): a tiled (or planked) floor, a darker panel along the bottom of the walls with a skirting
// board, a ceiling that is not tinted purple by the sky light, and soft glows around the ceiling lamps ----
const INTLOOK = {
  // per hall: floor tint, wall, lower wall panel, ceiling; planks for houses
  hospitalin: { f: 0xdde7ee, w: 0xeef1f4, p: 0x7fb3c6, c: 0xf2f4f6 },
  cryoin: { f: 0x717781, w: 0x7c8492, p: 0x2f4a70, c: 0xe8ecf2 },
  biolabin: { f: 0xdcece2, w: 0xe8f2ec, p: 0x4f9e72, c: 0xeef4f0 },
  workshopin: { f: 0xa59c90, w: 0xd9d2c6, p: 0xc07e3a, c: 0xd8d2c8 },
  demoin: { f: 0x958e82, w: 0xd6cfc4, p: 0xaa4636, c: 0xd4cec4 },
  militaryin: { f: 0x8c8c78, w: 0xcfd0c0, p: 0x56663a, c: 0xd2d2c4 },
  hqin: { f: 0x8c8c78, w: 0xcfd0c0, p: 0x56663a, c: 0xd2d2c4 },
  armoryin: { f: 0x94949a, w: 0xd2d2d8, p: 0x6a3a3a, c: 0xd6d6dc },
  marketin: { f: 0xeeeae2, w: 0xf2f0ea, p: 0x3a86d6, c: 0xf4f2ee },
  housein: { f: 0xb98a62, w: 0xe8dcc6, p: 0x8a6a48, c: 0xf0e8dc, wood: 1 },
  def: { f: 0xbcc0c8, w: 0xd6dae0, p: 0x6e7690, c: 0xe2e4e8 },
};
const INTH = 8; // m from the floor to the ceiling in every interior hall (was 4)
// the bright colours of the rooms are darker (the user, 1.1.2027: they dazzled): what is lighter than SOFT.A of white is pressed together, so
// white comes out at 72 % and a dark colour stays as it is. Used for the halls (intLook) and for the furniture and walls of the flats (stRGB, 25m)
const SOFT = { A: 0.45, K: 0.5, m: new Map(), out: new Set(), c: new THREE.Color() };
function softH(h) {
  if (SOFT.out.has(h)) return h; // (darkened already)
  let r = SOFT.m.get(h);
  if (r !== undefined) return r;
  const c = SOFT.c.setHex(h),
    l = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
  if (l > SOFT.A) c.multiplyScalar((SOFT.A + (l - SOFT.A) * SOFT.K) / l);
  r = c.getHex();
  SOFT.m.set(h, r);
  SOFT.out.add(r);
  return r;
}
const INTSOFT = new Map();
function intLook(id) {
  const L = INTLOOK[id] || INTLOOK.def;
  let q = INTSOFT.get(L);
  if (!q) {
    q = {};
    for (const k in L) q[k] = k == "wood" ? L[k] : softH(L[k]);
    INTSOFT.set(L, q);
  }
  return q;
}
// textures, drawn once
let INTT = null;
function intTex() {
  if (INTT) return INTT;
  const mk = (draw) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    draw(cv.getContext("2d"));
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  INTT = {
    // 4 x 4 tiles with grout, each tile a touch lighter or darker
    tile: mk((x) => {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const v = 228 + Math.floor(Math.random() * 22);
          x.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
          x.fillRect(i * 64, j * 64, 64, 64);
        }
      x.strokeStyle = "rgba(90,94,104,0.28)";
      x.lineWidth = 2;
      for (let k = 0; k <= 4; k++) {
        x.beginPath();
        x.moveTo(k * 64, 0);
        x.lineTo(k * 64, 256);
        x.stroke();
        x.beginPath();
        x.moveTo(0, k * 64);
        x.lineTo(256, k * 64);
        x.stroke();
      }
    }),
    // floor boards with staggered joints and a little grain
    wood: mk((x) => {
      for (let r = 0; r < 8; r++) {
        const v = 200 + Math.floor(Math.random() * 40);
        x.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
        x.fillRect(0, r * 32, 256, 32);
        x.fillStyle = "rgba(60,40,20,0.5)";
        x.fillRect(0, r * 32, 256, 2);
        const j = ((r * 97) % 200) + 20;
        x.fillRect(j, r * 32, 2, 32);
        x.strokeStyle = "rgba(90,60,30,0.12)";
        for (let g = 0; g < 5; g++) {
          x.beginPath();
          const y = r * 32 + 5 + Math.random() * 22;
          x.moveTo(0, y);
          x.bezierCurveTo(80, y + 3, 170, y - 3, 256, y);
          x.stroke();
        }
      }
    }),
    // a soft round light (lamp halo on the ceiling, light pool on the floor)
    glow: (() => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 64;
      const x = cv.getContext("2d"),
        g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,250,235,1)");
      g.addColorStop(0.4, "rgba(255,248,225,0.45)");
      g.addColorStop(1, "rgba(255,245,220,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(cv);
    })(),
  };
  return INTT;
}
const INTGLOWM = {};
function intGlowMat(op) {
  return (
    INTGLOWM[op] ||
    (INTGLOWM[op] = new THREE.MeshBasicMaterial({
      map: intTex().glow,
      transparent: true,
      opacity: op,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }))
  );
}
let INTWARM = null;
function intWarm() {
  if (!INTWARM) {
    INTWARM = intGlowMat(0.12).clone();
    INTWARM.opacity = 0.2;
    INTWARM.color.setHex(0xffd9a6);
  }
  return INTWARM;
}
// floor of a hall: hx x hz half-sizes, tiles about 1.6 m (boards for houses)
function intFloor(g, id, hx, hz) {
  const L = intLook(id),
    T0 = intTex(),
    t = (L.wood ? T0.wood : T0.tile).clone();
  t.needsUpdate = true;
  t.repeat.set((hx * 2) / (L.wood ? 4 : 6.4), (hz * 2) / (L.wood ? 4 : 6.4));
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(hx * 2, 0.1, hz * 2),
    new THREE.MeshLambertMaterial({ color: new THREE.Color(L.f).multiplyScalar(0.58), map: t }),
  );
  m.position.set(0, 0.05, 0);
  g.add(m);
  return m;
}
// ceiling (a little self-light, so the purple ground light of the sky does not tint it) and the lamps with their glows
function intCeiling(g, id, hx, hz) {
  const L = intLook(id);
  const c = A(g, Bx(hx * 2 + 1, 0.4, hz * 2 + 1), L.c, 0, INTH + 0.2, 0);
  if (c.material.emissive) {
    c.material.color.setHex(L.c).multiplyScalar(0.25);
    c.material.emissive.setHex(L.c).multiplyScalar(0.72);
  }
  const halo = new THREE.PlaneGeometry(2.6, 1.8),
    pool = new THREE.PlaneGeometry(6, 5);
  halo.rotateX(Math.PI / 2);
  pool.rotateX(-Math.PI / 2);
  for (let x = -hx + 4; x < hx; x += 6) {
    A(g, Bx(1.6, 0.15, 0.6), 0xffffff, x, INTH - 0.05, 0, 0xfff0d6); // warm lamps (was a cold 0xdfe9ff; the user, 24.12.2026)
    const h = new THREE.Mesh(halo, intGlowMat(0.3));
    h.position.set(x, INTH - 0.14, 0);
    g.add(h);
    const p = new THREE.Mesh(pool, intWarm()); // a warm pool of light under each lamp
    p.position.set(x, 0.115, 0);
    g.add(p);
  }
}
// a lower panel (1.1 m) and a dark skirting board on both faces of a wall
function intWallTrim(g, id, L, a, cx, cz) {
  const S = intLook(id),
    // (6-8 cm apart: the white line 1 cm in front of the panel flickered on phones)
    // (each a little longer than the wall, by a different amount: cut level with it, their ends next to the door shared
    // one plane and flickered white)
    pn = A(g, Bx(L + 0.1, 1.1, 0.56), S.p, cx, 0.55, cz),
    sk = A(g, Bx(L + 0.22, 0.16, 0.68), 0x2c2a30, cx, 0.08, cz),
    ln = A(g, Bx(L + 0.16, 0.06, 0.64), 0xffffff, cx, 1.13, cz);
  ln.material.color.setHex(0xa8a8a8);
  pn.rotation.y = sk.rotation.y = ln.rotation.y = -a;
}
// pickup beams (medkits, ammo boxes, the axe): a glow that fades out upwards instead of a solid see-through tube
let BEAMT = null;
// k: brightness (1 = as before; medkits use less, they were glaring everywhere)
function beamify(bm, k = 1) {
  if (!BEAMT) {
    const cv = document.createElement("canvas");
    cv.width = 4;
    cv.height = 128;
    const x = cv.getContext("2d"),
      g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.7, "rgba(255,255,255,0.45)");
    g.addColorStop(1, "rgba(255,255,255,1)");
    x.fillStyle = g;
    x.fillRect(0, 0, 4, 128);
    BEAMT = new THREE.CanvasTexture(cv);
  }
  const p = bm.geometry.parameters || {};
  bm.geometry = new THREE.CylinderGeometry(p.radiusTop || 1, p.radiusBottom || 1, p.height || 6, 20, 1, true);
  const col = bm.material.color.clone();
  bm.material = new THREE.MeshBasicMaterial({
    color: col,
    map: BEAMT,
    transparent: true,
    opacity: 0.45 * k,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  // and a ring of light on the ground at its foot
  const r = new THREE.Mesh(
    new THREE.RingGeometry((p.radiusBottom || 1) * 0.75, (p.radiusBottom || 1) * 1.05, 32),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7 * k, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  r.rotation.x = -Math.PI / 2;
  r.position.y = -(p.height || 6) / 2 + 0.06;
  bm.add(r);
  return bm;
}

// ---- craft list: how many of a crafted thing you already carry (null: nothing to count) ----
function craftHave(id) {
  const m = {
    medkit: () => MED,
    magcharge: () => inv.magc || 0,
    batt: () => inv.batt || 0,
    fuel: () => inv.fuel || 0,
    rocket: () => inv.rkt || 0,
    energy: () => inv.drink || 0,
    canister: () => inv.tank || 0,
    bomb: () => gear.bomb || 0,
    cloak: () => gear.cloak || 0,
    shield: () => gear.shield || 0,
    ammo: () => GUN.ammo,
    shells: () => GUN.shells,
    rammo: () => GUN.rammo,
  }[id];
  return m ? m() : null;
}
(function () {
  const st = document.createElement("style");
  st.textContent =
    // the Craft tab has sizes of its own: names 14 / 20, the rest 11 / 16
    "#craft{--th:14px;--tb:11px;font-size:var(--tb)}body.dbig #craft{--th:20px;--tb:16px}" +
    "#craft button{text-align:left!important;padding:10px 16px!important;border-color:transparent!important;background:#ffffff12!important;border-radius:12px!important}#cw-body #craft{gap:8px}" +
    "#craft button .ri{display:inline-flex;vertical-align:middle;margin-right:10px;min-width:40px;justify-content:center}" +
    "#craft button .rn{font-size:var(--th);line-height:1.2;display:inline-block;vertical-align:middle;max-width:calc(100% - 230px)}" +
    "#craft button .rn small{display:block;font-size:var(--tb);opacity:.7;font-weight:600;margin-top:2px}" +
    "#craft button .rc{float:right;margin-top:6px;white-space:nowrap}" +
    "#craft button .rc b{font-weight:800}#craft button .rc b.ok{color:#6fae86}#craft button .rc b.no{color:#ff6b6b}";
  document.head.appendChild(st);
})();
(function () {
  const st = document.createElement("style");
  st.textContent =
    ".stp{display:flex;align-items:center;gap:12px;margin:10px 2px 6px;font:700 var(--tb) system-ui,sans-serif;color:#cfc7ff;opacity:.9}" +
    ".stp div{flex:1;height:8px;border-radius:4px;background:#ffffff18;overflow:hidden}" +
    ".stp i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#ffcf5a,#ff9a3a)}";
  document.head.appendChild(st);
})();
// ---- posters on the walls, one theme per building (drawn once per theme) ----
const POSTT = {};
function posterTex(id) {
  if (POSTT[id]) return POSTT[id];
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 176;
  const x = cv.getContext("2d"),
    W = 256,
    H = 176,
    word = (t, col, y, sz) => {
      x.fillStyle = col;
      x.font = "900 " + (sz || 30) + "px system-ui,sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(t, W / 2, y);
    },
    bg = (c) => {
      x.fillStyle = c;
      x.fillRect(0, 0, W, H);
    };
  const k = id == "hqin" ? "militaryin" : id;
  if (k == "hospitalin") {
    bg("#f4f6f8");
    x.fillStyle = "#d62a32";
    x.fillRect(W / 2 - 18, 22, 36, 96);
    x.fillRect(W / 2 - 48, 52, 96, 36);
    word("FIRST AID", "#d62a32", 146, 28);
  } else if (k == "biolabin") {
    bg("#f2c230");
    x.strokeStyle = "#1a1a1a";
    x.lineWidth = 9;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
      x.beginPath();
      x.arc(W / 2 + Math.cos(a) * 22, 72 + Math.sin(a) * 22, 22, 0, Math.PI * 2);
      x.stroke();
    }
    x.beginPath();
    x.arc(W / 2, 72, 9, 0, Math.PI * 2);
    x.fillStyle = "#1a1a1a";
    x.fill();
    word("BIOHAZARD", "#1a1a1a", 150, 28);
  } else if (k == "armoryin") {
    bg("#efe6d6");
    for (let r = 5; r > 0; r--) {
      x.fillStyle = r % 2 ? "#c8262c" : "#f6f0e4";
      x.beginPath();
      x.arc(W / 2, 74, r * 12, 0, Math.PI * 2);
      x.fill();
    }
    word("RANGE", "#3a2a20", 152, 28);
  } else if (k == "militaryin") {
    bg("#56663a");
    x.fillStyle = "#e8e2c4";
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2,
        r = i % 2 ? 22 : 52;
      x.lineTo(W / 2 + Math.cos(a) * r, 74 + Math.sin(a) * r);
    }
    x.closePath();
    x.fill();
    word("STAY ALERT", "#e8e2c4", 150, 26);
  } else if (k == "workshopin") {
    bg("#e08a3a");
    x.fillStyle = "#2c2a30";
    x.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2,
        r = i % 2 ? 44 : 54;
      x.lineTo(W / 2 + Math.cos(a) * r, 72 + Math.sin(a) * r);
    }
    x.closePath();
    x.fill();
    x.fillStyle = "#e08a3a";
    x.beginPath();
    x.arc(W / 2, 72, 18, 0, Math.PI * 2);
    x.fill();
    word("WORKSHOP", "#2c2a30", 150, 28);
  } else if (k == "demoin") {
    bg("#f2c230");
    x.fillStyle = "#1a1a1a";
    for (let i = -8; i < 20; i++) {
      x.beginPath();
      x.moveTo(i * 24, 0);
      x.lineTo(i * 24 + 12, 0);
      x.lineTo(i * 24 + 12 + 40, 40);
      x.lineTo(i * 24 + 40, 40);
      x.closePath();
      x.fill();
    }
    word("DANGER", "#c8262c", 96, 46);
    word("EXPLOSIVES", "#1a1a1a", 146, 24);
  } else if (k == "marketin") {
    bg("#3a86d6");
    word("SALE", "#ffffff", 70, 64);
    word("-50% EVERYTHING", "#ffd84a", 140, 22);
  } else if (k == "cryoin") {
    bg("#1f3a66");
    x.strokeStyle = "#cfe8ff";
    x.lineWidth = 7;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      x.beginPath();
      x.moveTo(W / 2, 72);
      x.lineTo(W / 2 + Math.cos(a) * 48, 72 + Math.sin(a) * 48);
      x.stroke();
    }
    word("CRYO SLEEP", "#cfe8ff", 150, 26);
  } else {
    // houses: a little landscape picture
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#8cc8f0");
    g.addColorStop(1, "#e8f4ff");
    bg("#000");
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    x.fillStyle = "#ffd84a";
    x.beginPath();
    x.arc(190, 50, 22, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#5aa84a";
    x.beginPath();
    x.moveTo(0, H);
    x.quadraticCurveTo(70, 80, 140, 130);
    x.quadraticCurveTo(200, 100, 256, 120);
    x.lineTo(256, H);
    x.closePath();
    x.fill();
  }
  // frame
  x.strokeStyle = "rgba(20,20,26,0.85)";
  x.lineWidth = 8;
  x.strokeRect(4, 4, W - 8, H - 8);
  return (POSTT[id] = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: 0xb4b4b4 }));
}
// three posters high on the walls without a door in the middle: two on the back wall, one on the front wall
function intPosters(g, id, hx, hz) {
  if ((id == "housein" && HOUSE.lay) || HALLC[id]) return; // the flats and the planned halls have their own pictures
  const geo = new THREE.PlaneGeometry(1.7, 1.17),
    mat = posterTex(id),
    put = (x, z, ry) => {
      const p = new THREE.Mesh(geo, mat);
      p.position.set(x, 2.9, z);
      p.rotation.y = ry;
      g.add(p);
    };
  put(-hx / 2, hz - 0.27, Math.PI);
  put(hx / 2, hz - 0.27, Math.PI);
  put(-hx / 2, -hz + 0.27, 0);
}

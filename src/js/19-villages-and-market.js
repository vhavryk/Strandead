// ---- villages every ~1 km on a road lattice + supermarket 2 km from the centre ----
const VSET = new Set();
// the layout of a village (also used by its far mockup, so both match)
function vilDesc(i, j, ax) {
  ax = ax || "x";
  return {
    axis: ax,
    seed: ((i * 73856093) ^ (j * 19349663) ^ (ax == "z" ? 0x5bd1e995 : 0)) >>> 0,
    models: SUBM,
    own: 1, // how many houses, which and where: villLay (13b)
    noWeap: 1,
    slots: [-48, -32, -16, 0, 16, 32, 48], // (names of the places: a house keeps its medkit in old saves)
  };
}
function buildVillage(g, i, j, ax) {
  ax = ax || "x";
  buildTown(g, vilDesc(i, j, ax));
  for (const [x, z] of [
    [-24, 12],
    [24, 12],
    [-24, -12],
    [24, -12],
  ])
    PF.lamp &&
      (() => {
        const o = PF.lamp();
        o.position.set(ax == "z" ? z : x, 0, ax == "z" ? x : z);
        o.rotation.y = (ax == "z" ? Math.PI / 2 : 0) + (z > 0 ? 0 : Math.PI); // the head is over the street
        g.add(o);
        ob(g, o.position.x, o.position.z, 0.35, g.userData.id); // cars and the hero bump into it
      })();
}
// a lattice park joins the places (vil: the road may come near it, see latCell)
function parkPush(P) {
  POIS.push({ id: P[0], x: P[1], z: P[2], r: 58, vil: 1, vg: 1, build: (g) => buildPark(g, P[0], P[3], P[4]) });
  cleanArea(P[1], P[2], 84);
}
function villageEnsure2(px, pz) {
  const a0 = Math.round((px - 496) / 992),
    b0 = Math.round((pz - 496) / 992);
  for (let da = -1; da <= 1; da++)
    for (let db = -1; db <= 1; db++) {
      const a = a0 + da,
        b = b0 + db,
        k = "v2_" + a + "," + b;
      if (VSET.has(k)) continue;
      VSET.add(k);
      const x = 992 * a + 496,
        z = 992 * b + 496;
      if (Math.abs(x) < 400 && Math.abs(z) < 400) continue;
      if (parkNode(x, z)) {
        parkPush(parkNode(x, z));
        continue;
      }
      if (POIS.some((p) => !p.vg && Math.hypot(p.x - x, p.z - z) < 170)) continue;
      POIS.push({
        id: "vil2_" + (a < 0 ? "m" + -a : a) + "_" + (b < 0 ? "m" + -b : b),
        x,
        z,
        r: villR(vilDesc(a + 7, b + 7, "z"), x, z),
        vil: 1,
        vg: 1,
        td: vilDesc(a + 7, b + 7, "z"),
        build: (g) => buildVillage(g, a + 7, b + 7, "z"),
      });
      cleanArea(x, z, POIS[POIS.length - 1].r + 2);
    }
}
function villageEnsure(px, pz) {
  villageEnsure2(px, pz);
  const a0 = Math.round(px / 992),
    b0 = Math.round(pz / 992);
  for (let da = -1; da <= 1; da++)
    for (let db = -1; db <= 1; db++) {
      const a = a0 + da,
        b = b0 + db,
        k = a + "," + b;
      if (VSET.has(k)) continue;
      VSET.add(k);
      const x = 992 * a,
        z = 992 * b;
      if (Math.abs(x) < 400 && Math.abs(z) < 400) continue;
      if (parkNode(x, z)) {
        parkPush(parkNode(x, z));
        continue;
      }
      if (POIS.some((p) => !p.vg && Math.hypot(p.x - x, p.z - z) < 170)) continue;
      POIS.push({
        id: "vil_" + (a < 0 ? "m" + -a : a) + "_" + (b < 0 ? "m" + -b : b),
        x,
        z,
        r: villR(vilDesc(a, b), x, z),
        vil: 1,
        vg: 1,
        td: vilDesc(a, b),
        build: (g) => buildVillage(g, a, b),
      });
      cleanArea(x, z, POIS[POIS.length - 1].r + 2);
    }
}
function signTex(txt, w, h2, bg, fg) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h2;
  const x = c.getContext("2d");
  x.fillStyle = bg;
  x.fillRect(0, 0, w, h2);
  x.fillStyle = fg;
  x.font = "bold " + Math.floor(h2 * 0.62) + "px sans-serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(txt, w / 2, h2 / 2 + 3);
  const t = new THREE.CanvasTexture(c);
  return t;
}
function buildMarket(g0) {
  // the entrance, sign and car park face north (-z); everything visual lives in group h turned 180 deg,
  // obstacles, cars and the entrance pad use mirrored coordinates
  const h = new THREE.Group(),
    g = h,
    id = "market",
    O = (x, z, r) => ob(g0, -x, -z, r, id),
    t = (TP.market = TP.market || {});
  h.rotation.y = Math.PI;
  g0.add(h);
  const W = 36,
    D = 22,
    HT = 17;
  let shell = null;
  if (kmodels["com-k"]) {
    const c = kmodels["com-k"].clone(true);
    comVar(c, 0, 0, true); // Variation A colours
    c.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(c),
      sz = b.getSize(new THREE.Vector3()),
      ct = b.getCenter(new THREE.Vector3());
    c.position.set(-ct.x, -b.min.y, -ct.z);
    const w = new THREE.Group();
    w.add(c);
    w.scale.set(W / Math.max(sz.x, 0.01), HT / Math.max(sz.y, 0.01), D / Math.max(sz.z, 0.01));
    g.add(w);
    w.rotation.y = Math.PI; // the building model itself is turned 180 deg
    shell = w;
  }
  if (!shell) A(g, Bx(W, HT, D), 0xe9e4d6, 0, HT / 2, 0);
  A(g, Bx(W + 1, 0.8, D + 1), 0x2f6f4a, 0, HT + 0.4, 0);
  // walls on three sides; the whole front (entrance) wall is the entrance zone, so it has no obstacles
  // (the circles lie inside the walls: on their line they stopped a car 2.4-3.7 m before the building)
  const WI = W / 2 - 2.6,
    DI = D / 2 - 2.6;
  for (let x = -WI; x <= WI + 0.1; x += WI / 4) O(x, -DI, 2.4);
  for (let z = -DI + 3.5; z <= DI + 0.1; z += 3.2) {
    O(-WI, z, 2.4);
    O(WI, z, 2.4);
  }
  A(g, Bx(12, 0.5, 3), 0xd1292f, 0, 4.3, D / 2 + 1.4);
  const sg = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 4),
    new THREE.MeshBasicMaterial({ map: signTex("SUPERMARKET", 512, 80, "#d1292f", "#ffffff") }),
  );
  // the sign stays on the south side (towards the road); in group h that is -z
  sg.position.set(0, HT + 2.8, -(D / 2 + 0.4));
  sg.rotation.y = Math.PI;
  g.add(sg);
  A(g, Bx(27, 4.4, 0.4), 0x2a2d33, 0, HT + 2.8, -(D / 2 + 0.15));
  // car park (in front of the entrance)
  // 52 m wide, from the access road tiles (x=-28) to x=+24, so nothing overlaps the road tiles
  A(g, Bx(52, 0.05, 20), 0x3b3b42, 2, 0.03, D / 2 + 13);
  // access road: the same Kenney road tiles as every other road; leaves the main road (edge at z=+32) and runs
  // along the west side to the car park
  let tp = tilePick([1, 0, 1, 0]);
  if (tp && !kmodels[tp[0]]) tp = null;
  if (tp) {
    for (let z = 24; z >= -24; z -= 16) {
      const c = tileCell(tp[0], tp[1]);
      c.position.set(-36, 0.01, z);
      g0.add(c);
    }
  } else {
    A(g0, Bx(10, 0.05, 66), 0x3b3b42, -36, 0.035, 0);
    A(g0, Bx(10, 0.05, 4), 0x3b3b42, -36, 0.03, 33);
  }
  for (let k = -3; k <= 3; k++) A(g, Bx(0.25, 0.06, 6), 0xf4f4f4, k * 6, 0.07, D / 2 + 13);
  // cars stand in the far part of the car park, so the strip in front of the entrance and around the building stays free
  [
    [-15, D / 2 + 16, 0],
    [-5, D / 2 + 19, Math.PI],
    [9, D / 2 + 16.5, 0.15],
    [17, D / 2 + 20, Math.PI],
  ].forEach(([x, z, yw], n) => carAt(g0, CNAMES[(n * 3 + 2) % CNAMES.length], -x, -z, yw + Math.PI / 2 + Math.PI));
  for (const x of [-23, 23])
    PF.lamp &&
      (() => {
        const o = PF.lamp();
        o.position.set(x, 0, D / 2 + 6);
        o.rotation.y = Math.PI; // over the car park
        g.add(o);
        O(x, D / 2 + 6, 0.35); // mirrored like the other market obstacles
      })();
  t.out = rectPad(mkPad(g0, 0, -(D / 2 + 4.2)), "z", 0, -(D / 2 + 0.1), W + 2, -1.6);
  // footprint: the drone and the aliens stay out of the building (the hero walks onto the entrance pad first)
  if (typeof FPR != "undefined") FPR.push({ g: g0, lx: 0, lz: 0, hx: W / 2, hz: D / 2, id, nh: 1 });
  t.out.userData.oy = 0;
}
const MKIN = [18, 12];
// the things of the supermarket: Kenney's Mini Shop (tools/shop_pack.py -> ic-shop). [thing, x, z, turn, size, hue of the goods];
// each group is one mesh with vertex colours. MKOB: collisions [x, z, r], they fit the things
const MKPUT = [],
  MKOB = [],
  MKGEO = [];
{
  const H = Math.PI / 2,
    S = 2.6;
  // four double shelves of 5 pieces along z, with a shelf across at each end
  [-12, -4, 4, 12].forEach((x, r) => {
    const L = [];
    for (let k = 0; k < 5; k++)
      L.push([(k + r) % 2 ? "shelf-bags" : "shelf-boxes", x, 1 + (k - 2) * 0.8 * S, H, S, ((r * 3 + k * 2) % 8) / 8]);
    L.push(["shelf-end", x, 1 - 5.2 - 0.4 * S, Math.PI, S, r / 4], ["shelf-end", x, 1 + 5.2 + 0.4 * S, 0, S, r / 4 + 0.4]);
    MKPUT.push(L);
    for (let z = -4.7; z <= 6.8; z += 1.14) MKOB.push([x, z, 0.75]);
  });
  // the west wall: fridges; chest freezers between the shelves
  const W = [];
  for (let k = 0; k < 6; k++) {
    const z = -5 + k * 2.7;
    W.push(["freezers-standing", -16.45, z, H, 2.7]);
    for (const t of [-0.9, 0, 0.9]) MKOB.push([-17.1, z + t, 0.55]);
  }
  for (const x of [-8, 8])
    for (let k = 0; k < 3; k++) {
      const z = -1.1 + k * 2.1;
      W.push(["freezer", x, z, H, S]);
      for (const t of [-0.6, 0.45]) MKOB.push([x, z + t, 0.62]);
    }
  MKPUT.push(W);
  // the checkouts, the belt along the way out
  const C = [];
  for (const x of [-14.4, -11, -5, 5, 11]) {
    const sf = x > 0;
    C.push([sf ? "cash-register-self" : "cash-register", x, -8.6, sf ? Math.PI : H, 2.5]);
    for (const t of [-0.55, 0.55]) MKOB.push(sf ? [x + t, -8.6, 0.6] : [x, -8.6 + t, 0.7]);
  }
  for (let k = 0; k < 5; k++) {
    C.push(["shopping-cart", 16.6, -9.2 + k * 0.75, 0, 2.4]);
    MKOB.push([16.6, -9.2 + k * 0.75, 0.42]);
  }
  for (let k = 0; k < 3; k++) C.push(["shopping-basket", 14.6 - k * 0.15, -8.6 + k * 0.1, k * 0.3, 2.4, 0, k * 0.16]);
  MKOB.push([14.5, -8.5, 0.35]);
  // the east wall: fruit, bread, flowers
  for (let k = 0; k < 3; k++) {
    C.push(["display-fruit", 16.6, -3.6 + k * 1.9, k, 2.5]);
    MKOB.push([16.6, -3.6 + k * 1.9, 0.7]);
    C.push(["display-bread", 16.7, 2.4 + k * 1.95, -H, S]);
    for (const t of [-0.45, 0.45]) MKOB.push([16.8, 2.4 + k * 1.95 + t, 0.6]);
  }
  C.push(["display-flowers", 15.9, 9.9, -H, 2.2]);
  MKOB.push([15.9, 9.9, 1.2]);
  // the south wall: clothes, the bottle machine, cans, sweets
  C.push(
    ["clothing-rack", -14.4, 10.6, 0, S], ["clothing-rack", -11.8, 10.6, Math.PI, S], ["mannequin", -10, 10.7, Math.PI, 2.3],
    ["clothing-table", -5.6, 10.6, Math.PI, S], ["bottle-return", -2.6, 11, Math.PI, 2.3], ["display-cans", 0, 10.5, 0, S],
    ["gacha-machine", 2.4, 11, Math.PI, 2.2], ["gacha-machine", 3.6, 11, Math.PI, 2.2], ["hand-truck", 11, 10.6, 2.6, 2.4],
  );
  MKOB.push([-15, 10.6, 0.55], [-13.9, 10.6, 0.55], [-12.4, 10.6, 0.55], [-11.2, 10.6, 0.55], [-10, 10.7, 0.45], [-6.1, 10.6, 0.65],
    [-5.1, 10.6, 0.65], [-2.6, 11, 0.5], [0, 10.5, 0.95], [2.4, 11, 0.45], [3.6, 11, 0.45], [11, 10.6, 0.6]);
  MKPUT.push(C);
}
function shopFill(g) {
  for (const o of MKOB) ob(g, o[0], o[1], o[2], "marketin");
  if (!kmodels["ic-shop"]) return;
  if (!MKGEO.length) {
    const src = {};
    kmodels["ic-shop"].traverse((o) => o.isMesh && (src[o.name] = o.geometry));
    for (const L of MKPUT) MKGEO.push(shopGeo(src, L));
  }
  for (const q of MKGEO) g.add(new THREE.Mesh(q, RACKM)); // (flat shaded, vertex colours)
}
function shopGeo(src, L) {
  const P = [],
    C = [],
    I = [],
    c = new THREE.Color(),
    hsl = {};
  for (const [n, x, z, ry, S, hue, y] of L)
    for (const gd of [0, 1]) {
      const q = src[n + (gd ? "_g" : "")];
      if (!q) continue;
      const p = q.attributes.position,
        k = q.attributes.color.array,
        b = P.length / 3,
        cs = Math.cos(ry) * S,
        sn = Math.sin(ry) * S;
      for (let i = 0; i < p.count; i++) {
        const a = p.getX(i),
          d = p.getZ(i);
        P.push(x + a * cs + d * sn, 0.05 + (y || 0) + p.getY(i) * S, z - a * sn + d * cs);
        c.setRGB(k[i * 4] / 255, k[i * 4 + 1] / 255, k[i * 4 + 2] / 255);
        if (gd && hue) {
          c.getHSL(hsl);
          if (hsl.s > 0.3) c.setHSL((hsl.h + hue) % 1, hsl.s, hsl.l);
        }
        c.setHex(softH(c.getHex())); // (bright colours darker, 03z)
        C.push(c.r, c.g, c.b);
      }
      for (const i of q.index.array) I.push(b + i);
    }
  const r = new THREE.BufferGeometry();
  r.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  r.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  r.setIndex(I);
  return r;
}
function buildMarketIn(g) {
  hallN(g, "marketin", MKIN[0], MKIN[1]);
  shopFill(g);
  [
    [-8, 9],
    [8, 9],
    [-8, -8.5],
    [8, -8.5],
    [0, 5],
  ].forEach((p, n) => {
    const k = "market" + n;
    if (MEDTAKEN[k]) return;
    const m = mkMedkit();
    m.position.set(p[0], 1, p[1]);
    g.add(m);
    MEDS.push({ m, k, x: g.position.x + p[0], z: g.position.z + p[1], t: n });
  });
  mkCube(g, 0, 0, 0, "energy", 0xffe14a);
  doorGlass(g, "marketin", "z", -12);
  (TP.market = TP.market || {}).in = rectPad(mkPad(g, 0, -9.4), "z", 0, -11.7, 36, 1.6);
}
function buildTileDemo(g) {
  const N = [
    ["tile-s", "roadTile_062", "Straight"],
    ["tile-b", "roadTile_269", "Bend"],
    ["tile-t", "roadTile_278", "T-junction"],
    ["tile-x", "roadTile_290", "Crossroad"],
    ["tile-e", "roadTile_291", "Dead end"],
  ];
  const add = () => {
    N.forEach((n, i) => {
      const x = -40 + i * 20;
      if (kmodels[n[0]]) {
        const c = tileCell(n[0], 0);
        c.position.x = x;
        c.position.z = 0;
        g.add(c);
      }
      const cv = document.createElement("canvas");
      cv.width = 512;
      cv.height = 200;
      const q = cv.getContext("2d");
      q.fillStyle = "#1d5a3a";
      q.fillRect(0, 0, 512, 200);
      q.strokeStyle = "#fff";
      q.lineWidth = 6;
      q.strokeRect(4, 4, 504, 192);
      q.fillStyle = "#fff";
      q.textAlign = "center";
      q.textBaseline = "middle";
      q.font = "bold 64px sans-serif";
      q.fillText(n[0], 256, 50);
      q.font = "bold 50px sans-serif";
      q.fillText(n[1], 256, 105);
      q.font = "44px sans-serif";
      q.fillText(n[2], 256, 155);
      const b = new THREE.Mesh(
        new THREE.PlaneGeometry(8, 3.1),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }),
      );
      b.position.set(x, 4.2, -10.5);
      b.rotation.y = Math.PI;
      g.add(b);
      A(g, Cy(0.12, 0.12, 3, 6), 0x555a64, x, 1.5, -10.5);
    });
  };
  const ready = () => kmodels["tile-x"] && kmodels["ks-hwr"] && kmodels["ks-hw"];
  const add2 = () => {
    add();
    const lab = (t, x, z) => {
      const cv = document.createElement("canvas");
      cv.width = 512;
      cv.height = 96;
      const q = cv.getContext("2d");
      q.fillStyle = "#222";
      q.fillRect(0, 0, 512, 96);
      q.fillStyle = "#fff";
      q.font = "bold 44px sans-serif";
      q.textAlign = "center";
      q.textBaseline = "middle";
      q.fillText(t, 256, 50);
      const b = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 1.12),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }),
      );
      b.position.set(x, 0.8, z);
      b.rotation.y = Math.PI;
      g.add(b);
    };
    const R = [
      ["ks-stop", "road-sign-stop", 7],
      ["ks-street", "road-sign-street", 7],
      ["ks-warning", "road-sign-warning", 7],
      ["ks-empty", "road-sign-empty", 7],
      ["ks-hang", "road-sign-empty-hanging", 7],
      ["ks-tl", "traffic-light", 7],
      ["ks-hws", "sign-highway", 7],
      ["ks-hwr", "sign-highway-wide", 7],
      ["ks-hwd", "sign-highway-detailed", 7],
    ];
    R.forEach((r, i) => {
      const x = -56 + i * 14,
        m = kmodels[r[0]].clone(true),
        w = G();
      m.scale.setScalar(r[2]);
      w.add(m);
      w.position.set(x, 0, 24);
      w.rotation.y = -Math.PI / 2;
      g.add(w);
      lab(r[1], x, 20.5);
    });
    {
      const w = G();
      w.add(kmodels["ks-stop"].clone(true));
      w.children[0].scale.setScalar(7);
      w.position.set(-40, 0, 50);
      w.rotation.y = -Math.PI / 2;
      g.add(w);
      lab("In game: stop", -40, 46.5);
    }
    {
      const w = G();
      ksBoard(w, "\u2192 Supermarket  1.9 km", 9, 3.2, "\u2191 Hospital  1.1 km");
      w.position.set(-8, 0, 50);
      w.rotation.y = -Math.PI / 2;
      g.add(w);
      lab("In game: turn sign", -8, 46.5);
    }
    {
      const w = G();
      ksBoard(w, "\u2190 Hospital  1.1 km", 22.8, 6.2, "\u2192 Cryo center  1.0 km");
      w.position.set(34, 0, 50);
      w.rotation.y = -Math.PI / 2;
      g.add(w);
      lab("In game: long board", 34, 46.5);
    }
    if (kmodels["character-ooli"] && THREE.SkeletonUtils) {
      const c = THREE.SkeletonUtils.clone(kmodels["character-ooli"]);
      bossSkin(c);
      bossEyes(c);
      c.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(c),
        hh = b.getSize(new THREE.Vector3()).y,
        w = G();
      c.position.y -= b.min.y;
      w.add(c);
      w.scale.setScalar((2 / Math.max(hh, 0.01)) * 5.4);
      w.position.set(72, 0, 38);
      w.rotation.y = Math.PI * 1.25;
      g.add(w);
      lab("Boss model (display)", 72, 28.5);
    }
  };
  if (ready()) add2();
  else {
    const t = setInterval(() => {
      if (!g.parent) clearInterval(t);
      else if (ready()) {
        clearInterval(t);
        add2();
      }
    }, 500);
  }
}
const POIS = [
  // { id: "tiledemo", x: -1000, z: 62, r: 80, build: buildTileDemo }, // model samples by the cryo center: disabled
  { id: "market", x: 2000, z: -40, r: 50, vil: 1, build: buildMarket },
  { id: "marketin", x: 2000, z: -300, r: 34, vil: 1, build: buildMarketIn },
  ...PARKS.map((p, i) => ({ id: p[0], x: p[1], z: p[2], r: 58, build: (g) => buildPark(g, p[0], p[3], i) })),
  { id: "plane", x: PLANE.x, z: PLANE.z, r: 14, build: buildPlane },
  { id: "runway", x: STRIP.x, z: STRIP.z, r: 12, fr: 105, build: buildStrip },
  { id: "ship", x: SHIP.x, z: SHIP.z, r: 46, build: buildShip },
  { id: "lisne", x: LISNE.x, z: LISNE.z, r: 120, vil: 1, build: buildLisne },
  { id: "base", x: -400, z: -5040, r: 60, build: buildBase },
  { id: "hq", x: -385, z: -5070, r: 20, build: (g) => buildExt(g, "hq") },
  { id: "hqin", x: -400, z: -5200, r: 30, build: buildBaseIn },
  { id: "housein", x: 3000, z: 3000, r: 24, build: buildHouseIn },
  ...WFP.map(([id, x, z]) => ({ id, x, z, r: 10, wt: 1, build: (g) => buildFarm(g, id) })),
  { id: "tower", x: -180, z: -210, r: 14, build: buildTower },
  { id: "cryo", x: -1000, z: 0, r: 26, build: (g) => buildExt(g, "cryo") },
  { id: "cryoin", x: -1000, z: -70, r: 30, build: buildCryoIn },
  { id: "military", x: -496, z: -48, r: 30, build: (g) => buildExt(g, "military") },
  { id: "militaryin", x: -496, z: -120, r: 30, build: buildPolice },
  { id: "hospital", x: 1000, z: 0, r: 32, build: (g) => buildExt(g, "hospital") },
  { id: "hospitalin", x: 1000, z: -70, r: 26, build: buildHospital },
  { id: "biolab", x: 0, z: 1016, r: 30, build: (g) => buildExt(g, "biolab") },
  { id: "biolabin", x: 70, z: 1016, r: 26, build: buildBiolab },
  { id: "workshop", x: -80, z: -40, r: 30, build: (g) => buildExt(g, "workshop") },
  { id: "workshopin", x: -80, z: -110, r: 30, build: buildWorkshop },
  { id: "armory", x: 496, z: 48, r: 28, build: (g) => buildExt(g, "armory") },
  { id: "armoryin", x: 560, z: -30, r: 30, build: buildArmory },
  { id: "demo", x: -540, z: 1928, r: 26, build: (g) => buildExt(g, "demo") },
  { id: "demoin", x: -540, z: 1858, r: 30, build: buildDemo },
  { id: "ship2", x: 4000, z: -40, r: 46, build: buildShip2 },
  { id: "suburb", x: 704, z: 0, r: 75, build: (g) => buildTown(g, TOWND.suburb) },
  { id: "downtown", x: 0, z: 512, r: 75, build: (g) => buildTown(g, TOWND.downtown) },
  { id: "oldtown", x: -704, z: 0, r: 75, build: (g) => buildTown(g, TOWND.oldtown) },
];
var NESTS = [
    {
      id: "ship",
      x: SHIP.x,
      z: SHIP.z,
      alive: true,
      hatched: false,
      core: null,
      boss: null,
      bm: null,
      bt: 0,
    },
  ],
  BOSSES = [],
  PENDB = {}, // saved state of living monsters (nest id -> {h,x,z}), applied when the monster hatches
  CHAIN = false,
  CRS = { on: false, ppl: 1000 };
(function () {
  const FB = { nest2: [2400, 740], nest3: [-720, -2375] };
  for (const [id, a0] of [
    ["nest2", 0.3],
    ["nest3", 4.4],
  ]) {
    let x = FB[id][0],
      z = FB[id][1];
    try {
      let ok = 0;
      for (let k = 0; k < 90 && !ok; k++) {
        const rr = 2200 + ((k * 137) % 800),
          aa = a0 + Math.floor(k / 10) * 0.07 * (k % 2 ? 1 : -1),
          qx = Math.round(Math.cos(aa) * rr),
          qz = Math.round(Math.sin(aa) * rr);
        if (
          !inWater(qx, qz) &&
          riverDist(qx, qz) > RHW + 90 &&
          !POIS.some((q) => Math.hypot(q.x - qx, q.z - qz) < q.r + 150)
        ) {
          x = qx;
          z = qz;
          ok = 1;
        }
      }
    } catch (e) {}
    NESTS.push({ id, x, z, alive: true, hatched: false, core: null, boss: null, bm: null, bt: 0 });
    POIS.push({ id, x, z, r: 60, build: (g) => buildNest(g, id) });
  }
  PKR.on = 1; // all places are known: the parks can be laid out (parkNode, 17b)
  lakesInit(); // and the lakes (17e)
})();
function buildNest(g, id) {
  const n = NESTS.find((q) => q.id == id);
  if (!n) return;
  if (!n.alive) {
    nestRuins(g, 1.6);
    return;
  }
  n.core = domeNest(g, id, 1.6, 1.8);
  n.core.visible = !n.hatched;
}
function nestFree() {
  return NESTS.filter((n) => n.alive && !n.hatched);
}
// boss number for the objective line: monsters hatched so far / monsters that will come in total
function bossNo() {
  const tot = NESTS.filter((n) => n.hatched || n.alive).length,
    idx = NESTS.filter((n) => n.hatched).length;
  return tot > 1 && idx > 0 ? " " + idx + "/" + tot : "";
}
function nearestBoss() {
  let b = null,
    bd = 1e9;
  for (const f of BOSSES) {
    if (f.dead > 0) continue;
    const d = Math.hypot(f.m.position.x - pl.position.x, f.m.position.z - pl.position.z);
    if (d < bd) {
      bd = d;
      b = f;
    }
  }
  return b;
}
function bossNear() {
  const b = nearestBoss();
  return !!b && Math.hypot(b.m.position.x - pl.position.x, b.m.position.z - pl.position.z) < 140;
}
function nearNestBomb() {
  if (!(gear.bomb > 0) || DRIVE || FLYING) return null;
  for (const n of NESTS)
    if (n.alive && (!n.hatched || n.done || Q.s == 17 || (Q.s == 16 && nestEmpty(n))) && !n.bm && Math.hypot(pl.position.x - n.x, pl.position.z - n.z) < 16) return n;
  return null;
}
function nestPlant() {
  const n = nearNestBomb();
  if (!n) return false;
  gear.bomb--;
  cd = 0.5;
  swing = 1;
  const b = mkBombM();
  b.position.set(pl.position.x, 0, pl.position.z);
  scene.add(b);
  n.bm = b;
  n.bt = 25;
  ui();
  say("The bomb is planted on the nest! RUN! 25 seconds");
  return true;
}
var CLK = 0;
function cloakOn() {
  return CLK > 0;
}
function foeNear(r) {
  for (const f of foes)
    if (
      !(f.dead > 0) &&
      f.m.visible &&
      Math.hypot(f.m.position.x - pl.position.x, f.m.position.z - pl.position.z) < r
    )
      return true;
  return false;
}
function cloakHide() {
  // pressed while hidden: a pause, the seconds left wait in inv.clp (saved with the game); pressed again: on with them
  if (CLK > 0) {
    inv.clp = CLK;
    CLK = 0;
    say("Cloak paused: " + Math.ceil(inv.clp) + " s left");
    ui();
    return;
  }
  if (inv.clp > 0 && !INSIDE && !DRIVE && !FLYING) {
    CLK = inv.clp;
    inv.clp = 0;
    ui();
    return;
  }
  if (gear.cloak > 0 && CLK <= 0 && !INSIDE && !DRIVE && !FLYING) {
    gear.cloak--;
    CLK = 45;
    ui();
  }
}
function cloakUpd(dt) {
  if (CLK > 0) {
    CLK -= dt;
    if (CLK < 0) CLK = 0;
  }
  const b = document.getElementById("hd");
  if (b) {
    b.style.display = (gear.cloak > 0 || CLK > 0 || inv.clp > 0) && !INSIDE && !DRIVE && !FLYING ? "block" : "none";
    const t = CLK > 0 ? "Stop" : inv.clp > 0 ? "Hide" : "Hide x" + (gear.cloak || 0);
    if (b._t !== t) {
      b._t = t;
      b.textContent = t;
    }
    b.style.opacity = CLK > 0 ? 0.75 : 1;
  }
}
function crBanner(t) {
  let e = document.getElementById("crt");
  if (!e) {
    e = document.createElement("div");
    e.id = "crt";
    e.style.cssText =
      "position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 6px);transform:translateX(-50%);z-index:7;background:rgba(150,20,30,.88);color:#fff;font:700 var(--th) sans-serif;padding:6px 16px;border-radius:12px;display:none;pointer-events:none;white-space:nowrap;text-align:center";
    document.body.appendChild(e);
  }
  if (t) {
    e.textContent = t;
    e.style.display = "block";
  } else e.style.display = "none";
}
function spawnBoss(n) {
  if (!n || n.hatched || !n.alive) return;
  n.hatched = true;
  // the monster is huge: the nest walls open up so it can walk out
  arrDrop(obstacles, (b) => b.c == "poi:" + n.id);
  addFoe();
  const f = foes[foes.length - 1];
  assignType(f, foes.length - 1);
  f.type = "burster";
  skinFoe(f);
  bossSkin(f.m);
  f.boss = 1;
  f.type = "crawler";
  f.hp = f.maxhp = 700;
  f.spd = 5.4;
  f.dmg = 15; // boss abilities hit 5x harder (was 3)
  f.agro = 900;
  f.reach = 4.2;
  f.hold = 0;
  f.bsc = 3; // twice as tall and twice as wide as a normal monster (base scale 1.5)
  f.m.scale.setScalar(f.bsc);
  f.abT = 5;
  f.dead = 0;
  f.m.visible = !FLYING;
  f.m.position.set(n.x, 0, n.z);
  const sv = PENDB[n.id];
  if (sv) {
    f.hp = Math.max(1, Math.min(f.maxhp, sv.h));
    f.m.position.set(sv.x, 0, sv.z);
    delete PENDB[n.id];
  }
  bossEyes(f);
  f.nest = n;
  n.boss = f;
  BOSSES.push(f);
  WAR.boss = WAR.boss || f;
  if (n.core) n.core.visible = false;
  boom(n.x, n.z, 0x3a5aff, 3);
}
function nestBoom(n) {
  if (n.bm) {
    scene.remove(n.bm);
    n.bm = null;
  }
  n.alive = false;
  if (n.core) n.core.visible = false;
  boom(n.x, n.z, 0xffa21c, 11);
  podsDie(n); // people still in its capsules die with it and count as killed (25h-people.js)
  for (let i = 0; i < 10; i++)
    setTimeout(
      () =>
        sparks(
          n.x + (Math.random() - 0.5) * 30,
          2 + Math.random() * 8,
          n.z + (Math.random() - 0.5) * 30,
          [0xffd24a, 0xff7a2a, 0xffffff][i % 3],
          14,
        ),
      i * 150,
    );
  bombHurt(n.x, n.z);
  const pg = POIS.find((q) => q.id == n.id);
  if (pg && pg.g) {
    // the walls and the roof come down: the nest is rebuilt as ruins, its walls no longer block the way
    while (pg.g.children.length) pg.g.remove(pg.g.children[0]);
    arrDrop(obstacles, (b) => b.c == "poi:" + n.id);
    nestRuins(pg.g, n.id == "ship" ? 1 : 1.6);
    pg.g.traverse((o) => o.updateMatrix());
    pg.g.updateMatrixWorld(true);
  }
  if (pg && pg.fp) {
    // the far mockup (flight) is made again: now a crater
    if (pg.fp.parent) pg.fp.parent.remove(pg.fp);
    pg.fp = undefined;
  }
  if (Q.s == 16 || Q.s == 17) {
    // endgame: no drone, no new monsters; the last nest destroyed wins the game (a nest whose people are all
    // free may already be blown up while others still hold captives; it counts for the next task)
    nestsCheck();
    try {
      saveGame();
    } catch (e) {}
    return;
  }
  RV.on = shipGone() ? 0 : 1;
  RV.lv = 0;
  RV.t = 0;
  RV.h = 0;
  RV.life = 0;
  RV.f = 0;
  if (RV.m) {
    scene.remove(RV.m);
    RV.m = null;
  }
  const nx = nestFree();
  if (nx.length) {
    say(
      Q.s >= 7
        ? "The nest is destroyed! Monsters burst out of the other nests. Kill them!"
        : "The nest is destroyed! Monsters burst out of the other nests and are killing people!",
    );
    for (const q of nx) spawnBoss(q);
    setTimeout(
      () =>
        say(
          Q.s >= 7
            ? "The rocket launcher hits the monster hard"
            : "Kill them before 1000 people die. The rocket launcher hits the monster hard",
        ),
      3500,
    );
  } else say(shipGone() ? "The nest is destroyed!" : "The nest is destroyed! A drone is coming for you in 5 seconds");
}
function nestUpd(dt) {
  NESTS[0].core = shipCore;
  for (const n of NESTS) {
    if (n.core) {
      n.core.visible = n.alive && !n.hatched;
      if (n.core.visible) {
        n.core.scale.setScalar(1 + 0.04 * Math.sin(T * 3));
        eyeUpd(n.core, dt);
      }
    }
    if (n.bm) {
      n.bt -= dt;
      const m = n.bm.children[1];
      if (m) m.material.emissive.setHex(Math.sin(T * 14) > 0 ? 0xffffff : 0xc02a10);
      if (n.bt <= 0) nestBoom(n);
    }
  }
  const al = BOSSES.filter((b) => b.dead <= 0);
  if (!al.length) {
    CRS.on = false;
    crBanner("");
    return;
  }
  CRS.on = true;
  if (DYING || Q.s >= 7) {
    // after the vaccine everybody is indoors: nobody dies on the street, no red counter, just kill the monster
    crBanner("");
    return;
  }
  const rate = al.length * 1.2 + 0.4;
  CRS.ppl = Math.max(0, CRS.ppl - rate * dt);
  const sec = Math.ceil(CRS.ppl / rate);
  crBanner(
    "People left: " +
      Math.ceil(CRS.ppl) +
      " / 1000 · monsters " +
      al.length +
      " · " +
      Math.floor(sec / 60) +
      ":" +
      String(sec % 60).padStart(2, "0"),
  );
  if (CRS.ppl <= 0) {
    crBanner("");
    DIEBY = "mission";
    DIET = T;
    die();
  }
}
var ZN = { w: 0, t: 0, m: null, ph: 0, fire: 10, cool: 0 };
function zoneKill() {
  if (ZN.m) {
    scene.remove(ZN.m);
    ZN.m = null;
    drBanner("");
  }
  ZN.t = 0;
  ZN.ph = 0;
  ZN.wait = 0;
  ZN.wa = null;
}
function zoneUpd(dt) {
  const sp = POIS.find((q) => q.id == "ship2");
  if (!sp || sp.dead || Q.s >= 14 || DYING || FLYING) {
    zoneKill();
    ZN.w = 0;
    return;
  }
  const X = DRIVE && VAN ? VAN.x : pl.position.x,
    Z = DRIVE && VAN ? VAN.z : pl.position.z,
    d = Math.hypot(X - 4000, Z + 40),
    ind = drIndoor(),
    prot = cloakOn();
  // indoors or under the cloak: a drone that is here looks for him 20 to 30 s (drSearch, 21), then flies away and stays away 30 s of the
  // hero's time outside. Out of the zone it flies away at once
  if (ZN.m && !ZN.lv) {
    if (!ind && d >= 1000) ZN.lv = 1;
    else if (ind || prot) {
      if (!drSearch(ZN, dt)) return;
      ZN.cool = 30;
      ZN.lv = 1;
    } else if (ZN.wait > 0) {
      drFound(ZN);
      ZN.ph = 1;
      ZN.fire = 10;
    }
  }
  if (!ind && ZN.cool > 0) ZN.cool -= dt;
  if (ZN.lv) {
    drBanner("");
    if (ZN.m) lzOff(ZN.m), (ZN.m.visible = true);
    if (!ZN.m || drAway(ZN.m, dt)) {
      ZN.lv = 0;
      zoneKill();
    }
    return;
  }
  if (ind) {
    ZN.w = 0;
    return;
  }
  if (d >= 1000 || prot || ZN.cool > 0) {
    zoneKill();
    if (d < 1700 && d >= 1000 && !ZN.w) {
      ZN.w = 1;
      say(
        "Warning: alien drones guard the ship. Within 1 km they hit for 100 health" +
          (cloakOn() ? ". The cloak hides you" : ""),
      );
    }
    if (d > 1900) ZN.w = 0;
    return;
  }
  if (!ZN.m) {
    ZN.m = mkDrone();
    const dx = 4000 - X,
      dz = -40 - Z,
      dl = Math.hypot(dx, dz) || 1;
    ZN.m.position.set(X + (dx / dl) * 300, 30, Z + (dz / dl) * 300);
    scene.add(ZN.m);
    ZN.ph = 0;
    ZN.fire = 10;
  }
  const m = ZN.m;
  if (!ZN.ph) {
    const dx = X - m.position.x,
      dz = Z - m.position.z,
      dd = Math.max(0.01, Math.hypot(dx, dz)),
      st = Math.min(dd, 30 * dt);
    drGo(m, X, Z, st, dt);
    m.position.y = Math.max(m.userData.over ? 18 : 0, 7 + (30 - 7) * Math.min(1, dd / 300));
    drTurn(m, dt, 0);
    drBanner("DRONE INBOUND: " + Math.ceil(dd / 30) + " s");
    if (dd < 14) {
      ZN.ph = 1;
      ZN.fire = 10;
    }
    return;
  }
  ZN.t += dt;
  drView(m, ZN.t, dt, ZN.fire < DRS || ZN.fire > 10 - DRS); // in front of the hero, always in view
  ZN.fire -= dt;
  drBanner("DRONE LASER IN " + Math.max(0, Math.ceil(ZN.fire)) + " s");
  if (ZN.fire <= LZ.CHARGE && ZN.fire > 0) lzAim(m, 1 - ZN.fire / LZ.CHARGE);
  if (ZN.fire <= 0) {
    ZN.fire = 10;
    const sh = dSh();
    if (!sh) ((hp -= 100), (bleed = true));
    lzFire(m, !sh);
    DIEBY = "drone";
    DIET = T;
    try {
      dmgMsg(3);
    } catch (e) {}
    ui();
    if (hp <= 0) die();
  }
}
var RV = { on: 0, t: 0, m: null, h: 0, life: 0, f: 0 };
function rvEnd() {
  if (RV.m) {
    scene.remove(RV.m);
    RV.m = null;
    if (RV.wait > 0) drBanner("");
  }
  RV.on = 0;
  RV.wait = 0;
  RV.wa = null;
}
function rvUpd(dt) {
  if (!RV.on) return;
  if (DYING) {
    rvEnd();
    return;
  }
  const X = DRIVE && VAN ? VAN.x : pl.position.x,
    Z = DRIVE && VAN ? VAN.z : pl.position.z,
    hid = drIndoor() || cloakOn();
  // hidden in a building or under the cloak: it comes all the same and looks for him 20 to 30 s (drSearch, 21). In the plane: it flies away
  if (FLYING && !RV.lv) {
    if (!RV.m) {
      rvEnd();
      return;
    }
    RV.lv = 1;
    drBanner("");
  }
  if (RV.lv) {
    if (RV.m) lzOff(RV.m);
    if (!RV.m || drAway(RV.m, dt)) {
      RV.lv = 0;
      rvEnd();
    }
    return;
  }
  if (!(RV.m && hid)) RV.life += dt; // (the search does not count)
  if (RV.life > 120) {
    rvEnd();
    return;
  }
  RV.t += dt;
  if (RV.t < 5) return;
  if (!RV.m) {
    RV.m = mkDrone();
    const a = R() * 6.283;
    RV.m.position.set(DRW.x + Math.cos(a) * 90, 32, DRW.z + Math.sin(a) * 90); // (he may be in a room: that lies elsewhere)
    scene.add(RV.m);
    RV.f = -1;
    say("An alien drone is hunting you! Hide indoors to lose it");
  }
  const m = RV.m;
  if (hid) {
    if (drSearch(RV, dt)) RV.lv = 1;
    return;
  }
  if (RV.wait > 0) {
    drFound(RV);
    drBanner("");
    RV.f = -8;
  }
  if (!FLYING) {
    drView(m, RV.life, dt, RV.f > 2 - DRS || RV.f < -8 + DRS); // in front of the hero, always in view
    RV.f += dt;
    if (RV.f >= 2 - LZ.CHARGE && RV.f < 2) lzAim(m, (RV.f - (2 - LZ.CHARGE)) / LZ.CHARGE);
    if (RV.f >= 2) {
      RV.f = -8;
      const sh = dSh();
      if (!sh) ((hp -= 100), (bleed = true));
      lzFire(m, !sh);
      DIEBY = "drone";
      DIET = T;
      try {
        dmgMsg(3);
      } catch (e) {}
      ui();
      if (hp <= 0) die();
    }
  }
}
function nearPoi(x, z) {
  for (const p of POIS) if (Math.hypot(x - p.x, z - p.z) < p.r) return true;
  if (onStrip(x, z, 3)) return true;
  if (onRoad(x, z) || waterD(x, z) < 8) return true;
  return false;
}
function buildLab(g) {
  A(g, Cy(9, 9, 0.1, 10), 0xb9b3a6, 0, 0.05, 0);
  [
    [-5, -3, 0x6aa84f],
    [5, -4, 0x4f8fd1],
    [0, 7, 0xd1a14f],
  ].forEach(([x, z, c]) => {
    A(g, Co(2.6, 3.2, 5), c, x, 1.6, z);
    ob(g, x, z, 2.4, "oleg");
  });
  A(g, Bx(3, 0.9, 1.2), 0x9a6b44, 0, 0.45, -1);
  ob(g, 0, -1, 1.6, "oleg");
  [0x7cff6a, 0xff7ab8, 0x6ad1ff, 0xffe36a].forEach((c, i) => A(g, Ic(0.28), c, -1.05 + i * 0.7, 1.15, -1, c));
  A(g, Cy(0.12, 0.12, 3.4, 5), 0x44445a, 7, 1.7, 3);
  A(g, Bx(2.6, 1.2, 0.12), 0x7fe3a8, 7, 3.2, 3);
}
const SH2 = {
  p: "dgTwcpTpwAhEbATUtAxwYSXAKhDdUrquAhMbQW+gHxXZLNCVbBbdFkaP3RZSCRCNbBbqAUaPHxXL+tCVAhM69G+gKhB57rqutAzA6SXAAAD2443TwAjwcuHqKRFEbJHW6hhwYdrDth/dUnKzSiUbQfulbynZLPmb/CvdFtCV2SxSCbyT/CvqAdCVbynL+vmbSiU69Pulth957nKz6hjA6drDVPf242jUtAzwcv7s6hhEbLbaLCRwYd7JCS7dUhq7IjYbQfyuJjzZLPul2z/dFm+gG0FSCZCe2z/qAW+gJjzL+vulIjY69PyuCS557hq7LCTA6d7J/u724+/WKhDwctbvth9EbErgCS5wYffRmDrdUmjF5kQbQRq7jkzZLHKzRlHdFrqu3VJSCSOtRlHqAbqujkzL+nKz5kQ69Bq7mDp57mjFCS7A6ffRTuf24wvbAhPwckzzSiVEbBbnIjZwYdTb5kTdUvfRBFEbQd7JBVrZLNrDkV/dFiXAcGFSCeW+kV/qASXABVrL+trDBFE69N7J5kR57vfRIjbA6dTbkuD245LgHxXwckD3bylEbNfuJjxwYRbnjkzdUkrgBVobQbbaB2TZLJHWMGrdFgTURGxSCSjTMGrqAQTUB2TL+pHWBVo69Lbajkx57krgJjzA6RbnC9v2407nbBbwcor7/CtEbED32z9wYUzzRlHdUtbvkV8bQf7sMGrZLOHqunDdFpTp8HJSCSPpunDqAZTpMGrL+uHqkV869P7sRlF57tbv2z/A6Uzz79b24/7u3RbwcgAA2SxEbAAAG0FwYQAA3VLdUgAAcGEbQQAARGzZLAAA8HLdFgAAMHVSCQAA8HLqAQAARGzL+gAAcGE69AAA3VJ57gAAG0HA6QAAaNT241T3bBbwcnYE/CtEbMAI2z9wYbQMRlHdUisQkV8bQQITMGrZLB8VunDdFmwW8HJSCd0WunDqAWwWMGrL+h8VkV869AITRlF57isQ2z/A6bQMjdP24wAAHxXwcsAIbylEbCkRJjxwYeoYjkzdUrYfBVobQUolB2TZLG8pMGrdFvwrRGxSCdksMGrqAfwrB2TL+m8pBVo69Eoljkx57rYfJjzA6eoYaNT246wIAhPwcrQMSiVEbOoYIjZwYSwk5kTdUgkuBFEbQSI2BVrZLCY8kV/dFts/cGFSCRtBkV/qAds/BVrL+iY8BFE69CI25kR57gkuIjbA6Swk79b24wMRKhDwcisQth9EbLYfCS5wYQkumDrdUpg65kQbQeZEjkzZLI5MRlHdFkZR3VJSCd1SRlHqAUZRjkzL+o5M5kQ69OZEmDp57pg6CS7A6QkuC9v247IYtAzwcgIT6hhEbEolLCRwYSI2CS7dUuZEIjYbQQRRJjzZLAVa2z/dFpFfG0FSCXBh2z/qAZFfJjzL+gVaIjY69ARRCS557uZELCTA6SI2kuD2424fwAjwch8VKRFEbG8p6hhwYSY8th/dUo5MSiUbQQVabynZLAdk/CvdFjBq2SxSCURs/CvqATBqbynL+gdkSiU69AVath957o5M6hjA6SY8Tuf24/UkdgTwcmwWwAhEbPwrtAxwYds/KhDdUkZRAhMbQZFfHxXZLDBqbBbdFrpw3RZSCfBybBbqAbpwHxXL+jBqAhM69JFfKhB57kZRtAzA6ds//e724xEpAADwct0WAABEbNksAABwYRtBAADdUt1SAAAbQXBhAADZLERsAADdFvByAABSCTB1AADqAfByAADL+kRsAAA69HBhAAB57t1SAADA6RtBVPf245grivvwcmwWQPdEbPwrTPNwYds/1u/dUkZR/uwbQZFf4erZLDBqlOndFrpwI+lSCfBylOnqAbpw4erL+jBq/uw69JFf1u957kZRTPPA6ds/AAD243MsFgSjdCP2QPfwch8V1+5EbG8pFudwYSY8SuDdUo5MttobQQVakdbZLAdkBNTdFjBqJ9NSCURsBNTqATBqkdbL+gdktto69AVaSuB57o5MFufA6SY8rAj245grTPPwcgITFudEbEol1NtwYSI299HdUuZE3skbQQRR2sPZLAVaJcDdFpFf5b5SCXBhJcDqAZFf2sPL+gVa3sk69ARR99F57uZE1NvA6SI2AxH24xEp1u/wcisQSuBEbLYf99FwYQkuaMXdUpg6GrsbQeZEcrPZLI5Muq7dFkZRI61SCd1Suq7qAUZRcrPL+o5MGrs69OZEaMV57pg699HA6Qkushj24/Uk/uzwcrQMttpEbOoY3slwYSwkGrvdUgku/K4bQSI2+6XZLCY8b6DdFts/kJ5SCRtBb6DqAds/+6XL+iY8/K469CI2Grt57gku3snA6Swkbh/2424f4erwcsAIkdZEbCkR2sNwYeoYcrPdUrYf+6UbQUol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GtYy5lsRcdbC5TcRB9Nr5vIIBNQ55cAIhdMy5tkI4tPC5cYIJdJr5gAAKNM55QAAptIy5gAABdPC5QAAB9Nr5g73BNQ55UD3hdMy5if34tPC5Tr3o9Vr5nTukdY55dfuGtYy5qXucdbC5cnu4Nlr5obmtto55RbnS9oy5s7mmtrC5QPnk99r5pPfSuA55Urg798y5u/fMuDC5TLghuZr5uDZFuc55bbazuYy5kvaA+fC5ZradO5r5qPV1+455ZHWpe4y5hrWye7C5XHWDvdr5gfTQPc55QTUJ/cy5oXTOvfC5eLTAABr5iXSAAA55SjTAAAy5qbSAADC5QXTjQh54gTVwAiX4wTUpgio4oTUuQgR4ybUKRGX45HWxhB54oLXHBER47LW9xCo4grX6hiX47baWRh54o/b1xgR49Paohio4iPbth+X40rg/R554gPhnR8R42PgWh+o4qbgSiWX4xbncSR54qfnLSUR4ynn3SSo4l7nbymX49fufih54jrvTikR4+Tu9iio4gnv/CuX40D3/Cp54nP32isR40f3fCuo4lr32SyX4wAA1Ct54gAAtiwR4wAAViyo4gAA/CuX48AI/Cp54o0I2isR47kIfCuo4qYIbymX4ykRfih54sYQTikR4xwR9iio4vcQSiWX4+oYcSR54lkYLSUR49cY3SSo4qIYth+X47Yf/R554v0enR8R450fWh+o4lof6hiX40olWRh54nEk1xgR4y0lohio4t0kKRGX428pxhB54n4oHBER404p9xCo4vYowAiX4/wrjQh54vwquQgR49orpgio4nwrAACX49ksAAB54tQrAAAR47YsAACo4lYsQPeX4/wrc/d54vwqR/cR49orWveo4nwr1+6X428pOu954n4o5O4R404pCe+o4vYoFueX40olp+d54nEkKecR4y0lXueo4t0kSuCX47YfA+F54v0eY+AR450fpuCo4lofttqX4+oYj9t54lkY09oR49cYI9uo4qIYkdaX4ykRgtd54sYQstYR4xwRCteo4vcQBNSX48AIBNV54o0IJtQR47kIhNSo4qYIKNOX4wAALNR54gAAStMR4wAAqtOo4gAABNSX40D3BNV54nP3JtQR40f3hNSo4lr3kdaX49fugtd54jrvstYR4+TuCteo4gnvttqX4xbnj9t54qfn09oR4ynnI9uo4l7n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",
  i: "vwG+AQsAvwELAAwAuAG3AQQAuAEEAAUApgJQAaICpgJCAVABuQG4AQUAuQEFAAYAugG5AQYAugEGAAcAAgT+AzcDAgQ3AzgDuwG6AQcAuwEHAAgAtAGzAQAAtAEAAAEAvAG7AQgAvAEIAAkAtQG0AQEAtQEBAAIAvQG8AQkAvQEJAAoAtgG1AQIAtgECAAMAvgG9AQoAvgEKAAsAtwG2AQMAtwEDAAQACwAKABgACwAYABkABAADABEABAARABIADAALABkADAAZABoABQAEABIABQASABMAWwJfAtEBWwLRAdMBBgAFABMABgATABQABwAGABQABwAUABUAVQQOA1kEVQQNAw4DCAAHABUACAAVABYAAQAAAA4AAQAOAA8ACQAIABYACQAWABcAAgABAA8AAgAPABAACgAJABcACgAXABgAAwACABAAAwAQABEAkQQdA5UEkQQcAx0DFgAVACMAFgAjACQADwAOABwADwAcAB0AFwAWACQAFwAkACUAEAAPAB0AEAAdAB4AGAAXACUAGAAlACYAEQAQAB4AEQAeAB8AGQAYACYAGQAmACcAEgARAB8AEgAfACAAGgAZACcAGgAnACgAEwASACAAEwAgACEAHwIjAu8BHwLvAfEBFAATACEAFAAhACIAFQAUACIAFQAiACMAIAAfAC0AIAAtAC4AKAAnADUAKAA1ADYAIQAgAC4AIQAuAC8AKwIvAukBKwLpAesBIgAhAC8AIgAvADAAIwAiADAAIwAwADEAlQQeA5kElQQdAx4DJAAjADEAJAAxADIAHQAcACoAHQAqACsAJQAkADIAJQAyADMAHgAdACsAHgArACwAJgAlADMAJgAzADQAHwAeACwAHwAsAC0AJwAmADQAJwA0ADUAMgAxAD8AMgA/AEAAKwAqADgAKwA4ADkAMwAyAEAAMwBAAEEALAArADkALAA5ADoANAAzAEEANABBAEIALQAsADoALQA6ADsANQA0AEIANQBCAEMALgAtADsALgA7ADwANgA1AEMANgBDAEQALwAuADwALwA8AD0A0gK1AM4C0gKnALUAMAAvAD0AMAA9AD4AMQAwAD4AMQA+AD8A1gPSAywD1gMsAy0DRABDAFEARABRAFIAPQA8AEoAPQBKAEsAlgKIAZIClgJ6AYgBPgA9AEsAPgBLAEwAPwA+AEwAPwBMAE0AKQQDAy0EKQQCAwMDQAA/AE0AQABNAE4AOQA4AEYAOQBGAEcAQQBAAE4AQQBOAE8AOgA5AEcAOgBHAEgAQgBBAE8AQgBPAFAAOwA6AEgAOwBIAEkAQwBCAFAAQwBQAFEAPAA7AEkAPABJAEoARwBGAFQARwBUAFUATwBOAFwATwBcAF0ASABHAFUASABVAFYAUABPAF0AUABdAF4ASQBIAFYASQBWAFcAUQBQAF4AUQBeAF8ASgBJAFcASgBXAFgAUgBRAF8AUgBfAGAASwBKAFgASwBYAFkASwJPAtkBSwLZAdsBTABLAFkATABZAFoATQBMAFoATQBaAFsAZQQSA2kEZQQRAxIDTgBNAFsATgBbAFwAWQBYAGYAWQBmAGcAVwJbAtMBVwLTAdUBWgBZAGcAWgBnAGgAWwBaAGgAWwBoAGkALQQEAzEELQQDAwQDXABbAGkAXABpAGoAVQBUAGIAVQBiAGMAXQBcAGoAXQBqAGsAVgBVAGMAVgBjAGQAXgBdAGsAXgBrAGwAVwBWAGQAVwBkAGUAXwBeAGwAXwBsAG0AWABXAGUAWABlAGYAYABfAG0AYABtAG4AawBqAHgAawB4AHkAZABjAHEAZABxAHIAbABrAHkAbAB5AHoAZQBkAHIAZQByAHMAbQBsAHoAbQB6AHsAZgBlAHMAZgBzAHQAbgBtAHsAbgB7AHwAZwBmAHQAZwB0AHUADwITAvcBDwL3AfkBaABnAHUAaAB1AHYAaQBoAHYAaQB2AHcAqgOmAyEDqgMhAyIDagBpAHcAagB3AHgAYwBiAHAAYwBwAHEA/gIbAPoC/gINABsAdgB1AIMAdgCDAIQAdwB2AIQAdwCEAIUAoQMeBEADoQNAAz8DeAB3AIUAeACFAIYAcQBwAH4AcQB+AH8AeQB4AIYAeQCGAIcAcgBxAH8AcgB/AIAAegB5AIcAegCHAIgAcwByAIAAcwCAAIEAewB6AIgAewCIAIkAdABzAIEAdACBAIIAfAB7AIkAfACJAIoAdQB0AIIAdQCCAIMAiACHAJUAiACVAJYAgQCAAI4AgQCOAI8AiQCIAJYAiQCWAJcAggCBAI8AggCPAJAAigCJAJcAigCXAJgAgwCCAJAAgwCQAJEAwgLtAL4CwgLfAO0AhACDAJEAhACRAJIAhQCEAJIAhQCSAJMAOQQHAz0EOQQGAwcDhgCFAJMAhgCTAJQAfwB+AIwAfwCMAI0AhwCGAJQAhwCUAJUAgAB/AI0AgACNAI4AkwCSAKAAkwCgAKEAdQQWA3kEdQQVAxYDlACTAKEAlAChAKIAjQCMAJoAjQCaAJsAlQCUAKIAlQCiAKMAjgCNAJsAjgCbAJwAlgCVAKMAlgCjAKQAjwCOAJwAjwCcAJ0AlwCWAKQAlwCkAKUAkACPAJ0AkACdAJ4AmACXAKUAmAClAKYAkQCQAJ4AkQCeAJ8AdwJ7AsMBdwLDAcUBkgCRAJ8AkgCfAKAAnQCcAKoAnQCqAKsApQCkALIApQCyALMAngCdAKsAngCrAKwApgClALMApgCzALQAnwCeAKwAnwCsAK0AhgLAAYMChgKyAcABoACfAK0AoACtAK4AoQCgAK4AoQCuAK8A9gPyAzQD9gM0AzUDogChAK8AogCvALAAmwCaAKgAmwCoAKkAowCiALAAowCwALEAnACbAKkAnACpAKoApACjALEApACxALIArwCuALwArwC8AL0ASQQLA00ESQQKAwsDsACvAL0AsAC9AL4AqQCoALYAqQC2ALcAsQCwAL4AsQC+AL8AqgCpALcAqgC3ALgAsgCxAL8AsgC/AMAAqwCqALgAqwC4ALkAswCyAMAAswDAAMEArACrALkArAC5ALoAtACzAMEAtADBAMIArQCsALoArQC6ALsAOwI/AuEBOwLhAeMBrgCtALsArgC7ALwAwQDAAM4AwQDOAM8AugC5AMcAugDHAMgAwgDBAM8AwgDPANAAuwC6AMgAuwDIAMkA7gJTAOoC7gJFAFMAvAC7AMkAvADJAMoAvQC8AMoAvQDKAMsAhQQaA4kEhQQZAxoDvgC9AMsAvgDLAMwAtwC2AMQAtwDEAMUAvwC+AMwAvwDMAM0AuAC3AMUAuADFAMYAwAC/AM0AwADNAM4AuQC4AMYAuQDGAMcAEgQOBDsDEgQ7AzwDzADLANkAzADZANoAxQDEANIAxQDSANMAzQDMANoAzQDaANsAxgDFANMAxgDTANQAzgDNANsAzgDbANwAxwDGANQAxwDUANUAzwDOANwAzwDcAN0AyADHANUAyADVANYA0ADPAN0A0ADdAN4AyQDIANYAyQDWANcAsgImAa4CsgIYASYBygDJANcAygDXANgAywDKANgAywDYANkA1gDVAOMA1gDjAOQA3gDdAOsA3gDrAOwA1wDWAOQA1wDkAOUAZwJrAssBZwLLAc0B2ADXAOUA2ADlAOYAagJ5AYcBagKHAW4C2QDYAOYA2QDmAOcAygPGAykDygMpAyoDUgIlATMBUgIzAVYC2gDZAOcA2gDnAOgA0wDSAOAA0wDgAOEA2wDaAOgA2wDoAOkA1ADTAOEA1ADhAOIA3ADbAOkA3ADpAOoA1QDUAOIA1QDiAOMA3QDcAOoA3QDqAOsA6ADnAPYA6AD2APcA4QDgAO8A4QDvAPAA6QDoAPcA6QD3APgA4gDhAPAA4gDwAPEA6gDpAPgA6gD4APkA4wDiAPEA4wDxAPIA6wDqAPkA6wD5APoA5ADjAPIA5ADyAPMA7ADrAPoA7AD6APsA5QDkAPMA5QDzAPQA4gJ9AN4C4gJvAH0A5gDlAPQA5gD0APUASgIJARcBSgIXAU4C5wDmAPUA5wD1APYABgQCBDgDBgQ4AzkDwgGCAocCwgGHAsQB+wD6AAgB+wAIAQkB9ADzAAEB9AABAQIB3gKLANoC3gJ9AIsA9QD0AAIB9QACAQMBCgIoADYACgI2AA4C9gD1AAMB9gADAQQBWQQPA10EWQQOAw8DHgJuAHwAHgJ8ACIC9wD2AAQB9wAEAQUB8ADvAP0A8AD9AP4A+AD3AAUB+AAFAQYB8QDwAP4A8QD+AP8A+QD4AAYB+QAGAQcB8gDxAP8A8gD/AAAB+gD5AAcB+gAHAQgB8wDyAAAB8wAAAQEBBgEFARMBBgETARQB/wD+AAwB/wAMAQ0BBwEGARQBBwEUARUBAAH/AA0BAAENAQ4BCAEHARUBCAEVARYBAQEAAQ4BAQEOAQ8BCQEIARYBCQEWARcBAgEBAQ8BAgEPARABogJeAZ4CogJQAV4BAwECARABAwEQAREBKgKYAKYAKgKmAC4CBAEDAREBBAERARIB5gPiAzAD5gMwAzEDVgIzAUEBVgJBAVoCBQEEARIBBQESARMB/gD9AAsB/gALAQwBGwIfAvEBGwLxAfMBEQEQAR4BEQEeAR8BNgLCANAANgLQADoCEgERAR8BEgEfASAB2gPWAy0D2gMtAy4DdgKjAbEBdgKxAXoCEwESASABEwEgASEBDAELARkBDAEZARoBFAETASEBFAEhASIBDQEMARoBDQEaARsBFQEUASIBFQEiASMBDgENARsBDgEbARwBFgEVASMBFgEjASQBDwEOARwBDwEcAR0BFwEWASQBFwEkASUBEAEPAR0BEAEdAR4BGwEaASgBGwEoASkBIwEiATABIwEwATEBHAEbASkBHAEpASoBJAEjATEBJAExATIBHQEcASoBHQEqASsBJQEkATIBJQEyATMBHgEdASsBHgErASwBzgLDAMoCzgK1AMMAHwEeASwBHwEsAS0BFgJSAGAAFgJgABoCIAEfAS0BIAEtAS4BFgQSBDwDFgQ8Az0DYgJdAWsBYgJrAWYCIQEgAS4BIQEuAS8BGgEZAScBGgEnASgBIgEhAS8BIgEvATABLQEsAToBLQE6ATsBIgJ8AIoAIgKKACYCLgEtATsBLgE7ATwBaQQTA20EaQQSAxMDQgLsAPsAQgL7AEYCLwEuATwBLwE8AT0BKAEnATUBKAE1ATYBMAEvAT0BMAE9AT4BKQEoATYBKQE2ATcBMQEwAT4BMQE+AT8BKgEpATcBKgE3ATgBMgExAT8BMgE/AUABKwEqATgBKwE4ATkBMwEyAUABMwFAAUEBLAErATkBLAE5AToBRwJLAtsBRwLbAd0BPwE+AUwBPwFMAU0BOAE3AUUBOAFFAUYBQAE/AU0BQAFNAU4BOQE4AUYBOQFGAUcBQQFAAU4BQQFOAU8BOgE5AUcBOgFHAUgBkgKWAY4CkgKIAZYBOwE6AUgBOwFIAUkBbgKHAZUBbgKVAXICPAE7AUkBPAFJAUoBugO2AyUDugMlAyYDTgIXASUBTgIlAVICPQE8AUoBPQFKAUsBNgE1AUMBNgFDAUQBPgE9AUsBPgFLAUwBNwE2AUQBNwFEAUUBWgJBAU8BWgJPAV4CSgFJAVcBSgFXAVgBrgOqAyIDrgMiAyMDLgKmALQALgK0ADICSwFKAVgBSwFYAVkBRAFDAVEBRAFRAVIBTAFLAVkBTAFZAVoBRQFEAVIBRQFSAVMBTQFMAVoBTQFaAVsBRgFFAVMBRgFTAVQBTgFNAVsBTgFbAVwBRwFGAVQBRwFUAVUBTwFOAVwBTwFcAV0BSAFHAVUBSAFVAVYBCwIPAvkBCwL5AfsBSQFIAVYBSQFWAVcBVAFTAWEBVAFhAWIBXAFbAWkBXAFpAWoBVQFUAWIBVQFiAWMBXQFcAWoBXQFqAWsBVgFVAWMBVgFjAWQB+gIpAPYC+gIbACkAVwFWAWQBVwFkAWUBBgIaACgABgIoAAoCWAFXAWUBWAFlAWYB6gPmAzED6gMxAzIDDgI2AEQADgJEABICWQFYAWYBWQFmAWcBUgFRAV8BUgFfAWABWgFZAWcBWgFnAWgBUwFSAWABUwFgAWEBWwFaAWgBWwFoAWkBZgFlAXMBZgFzAXQBPQQIA0EEPQQHAwgDegKxAb8BegK/AX4CZwFmAXQBZwF0AXUBYAFfAW0BYAFtAW4BaAFnAXUBaAF1AXYBYQFgAW4BYQFuAW8BaQFoAXYBaQF2AXcBYgFhAW8BYgFvAXABagFpAXcBagF3AXgBYwFiAXABYwFwAXEBawFqAXgBawF4AXkBZAFjAXEBZAFxAXIBvgL8ALoCvgLtAPwAZQFkAXIBZQFyAXMBGgJgAG4AGgJuAB4CeAF3AYUBeAGFAYYBcQFwAX4BcQF+AX8BeQF4AYYBeQGGAYcBcgFxAX8BcgF/AYABcwJ3AsUBcwLFAccBcwFyAYABcwGAAYEBRgL7AAkBRgIJAUoCdAFzAYEBdAGBAYIBeQQXA30EeQQWAxcDOgLQAN4AOgLeAD4CdQF0AYIBdQGCAYMBbgFtAXsBbgF7AXwBdgF1AYMBdgGDAYQBbwFuAXwBbwF8AX0BdwF2AYQBdwGEAYUBcAFvAX0BcAF9AX4BZgJrAXkBZgJ5AWoCgwGCAZABgwGQAZEBfAF7AYkBfAGJAYoBhAGDAZEBhAGRAZIBfQF8AYoBfQGKAYsBhQGEAZIBhQGSAZMBfgF9AYsBfgGLAYwBhgGFAZMBhgGTAZQBfwF+AYwBfwGMAY0BhwGGAZQBhwGUAZUBgAF/AY0BgAGNAY4BNwI7AuMBNwLjAeUBgQGAAY4BgQGOAY8BcgKVAaMBcgKjAXYCggGBAY8BggGPAZABAACzAR0EAAAdBKIDlQGUAaIBlQGiAaMBjgGNAZsBjgGbAZwB6gJhAOYC6gJTAGEAjwGOAZwBjwGcAZ0BfgK/AQwAfgIMAAMCkAGPAZ0BkAGdAZ4BvgO6AyYDvgMmAycDEgJEAFIAEgJSABYCkQGQAZ4BkQGeAZ8BigGJAZcBigGXAZgBkgGRAZ8BkgGfAaABiwGKAZgBiwGYAZkBkwGSAaABkwGgAaEBjAGLAZkBjAGZAZoBlAGTAaEBlAGhAaIBjQGMAZoBjQGaAZsBmAGXAaUBmAGlAaYBoAGfAa0BoAGtAa4BmQGYAaYBmQGmAacBoQGgAa4BoQGuAa8BmgGZAacBmgGnAagBogGhAa8BogGvAbABmwGaAagBmwGoAakBowGiAbABowGwAbEBnAGbAakBnAGpAaoBYwJnAs0BYwLNAc8BnQGcAaoBnQGqAasBMgK0AMIAMgLCADYCngGdAasBngGrAawB+gP2AzUD+gM1AzYDJgKKAJgAJgKYACoCnwGeAawBnwGsAa0BqgGpAbcBqgG3AbgBJwIrAusBJwLrAe0BqwGqAbgBqwG4AbkBXgJPAV0BXgJdAWICrAGrAbkBrAG5AboBIQSeBGADIQRgA0EDPgLeAOwAPgLsAEICrQGsAboBrQG6AbsBpgGlAbMBpgGzAbQBrgGtAbsBrgG7AbwBpwGmAbQBpwG0AbUBrwGuAbwBrwG8Ab0BqAGnAbUBqAG1AbYBsAGvAb0BsAG9Ab4BqQGoAbYBqQG2AbcBsQGwAb4BsQG+Ab8BxAGHAosCxAGLAsYBAQIAAsIBAAL/AoICAAKCAsIBAQLCAcQBAQLEAcYBxgGLAo8CxgGPAsgByAGPApMCyAGTAsoBAQLGAcgBygGTApcCygGXAswBAQLIAcoBzAGXApsCzAGbAs4BAQLKAcwBzgGbAp8CzgGfAtABAQLMAc4B0AGfAqMC0AGjAtIBAQLOAdAB0gGjAqcC0gGnAtQBAQLQAdIB1AGnAqsC1AGrAtYBAQLSAdQB1gGrAq8C1gGvAtgBAQLUAdYB2AGvArMC2AGzAtoBAQLWAdgB2gGzArcC2gG3AtwBAQLYAdoBAQLaAdwB3AG3ArsC3AG7At4B3gG7Ar8C3gG/AuABAQLcAd4BAQLeAeAB4AG/AsMC4AHDAuIB4gHDAscC4gHHAuQBAQLgAeIB5AHHAssC5AHLAuYBAQLiAeQB5gHLAs8C5gHPAugBAQLkAeYB6AHPAtMC6AHTAuoBAQLmAegB6gHTAtcC6gHXAuwBAQLoAeoB7AHXAtsC7AHbAu4BAQLqAewB7gHbAt8C7gHfAvABAQLsAe4B8AHfAuMC8AHjAvIBAQLuAfAB8gHjAucC8gHnAvQBAQLwAfIB9AHnAusC9AHrAvYBAQLyAfQBAQL0AfYB9gHrAu8C9gHvAvgB+AHvAvMC+AHzAvoBAQL2AfgBAQL4AfoB+gHzAvcC+gH3AvwB/AH3AvsC/AH7Av4BAQL6AfwB/gH7Av8C/gH/AgACAQL8Af4BAQL+AQACBwICAgQCBwIEAgkCCQIEAgUCCQIFAggCCAIFAgMCCAIDAgYCCwIHAgkCCwIJAg0CDQIJAggCDQIIAgwCDAIIAgYCDAIGAgoCDwILAg0CDwINAhECEQINAgwCEQIMAhACEAIMAgoCEAIKAg4CEwIPAhECEwIRAhUCFQIRAhACFQIQAhQCFAIQAg4CFAIOAhICFwITAhUCFwIVAhkCGQIVAhQCGQIUAhgCGAIUAhICGAISAhYCGwIXAhkCGwIZAh0CHQIZAhgCHQIYAhwCHAIYAhYCHAIWAhoCHwIbAh0CHwIdAiECIQIdAhwCIQIcAiACIAIcAhoCIAIaAh4CIwIfAiECIwIhAiUCJQIhAiACJQIgAiQCJAIgAh4CJAIeAiICJwIjAiUCJwIlAikCKQIlAiQCKQIkAigCKAIkAiICKAIiAiYCKwInAikCKwIpAi0CLQIpAigCLQIoAiwCLAIoAiYCLAImAioCKgIuAjACKgIwAiwCLAIwAjECLAIxAi0CLQIxAi8CLQIvAisCMwIvAjECMwIxAjUCNQIxAjACNQIwAjQCNAIwAi4CNAIuAjICNwIzAjUCNwI1AjkCOQI1AjQCOQI0AjgCOAI0AjICOAIyAjYCOwI3AjkCOwI5Aj0CPQI5AjgCPQI4AjwCPAI4AjYCPAI2AjoCPwI7Aj0CPwI9AkECQQI9AjwCQQI8AkACQAI8AjoCQAI6Aj4CQwI/AkECQwJBAkUCRQJBAkACRQJAAkQCRAJAAj4CRAI+AkICRwJDAkUCRwJFAkkCSQJFAkQCSQJEAkgCSAJEAkICSAJCAkYCSwJHAkkCSwJJAk0CTQJJAkgCTQJIAkwCTAJIAkYCTAJGAkoCTwJLAk0CTwJNAlECUQJNAkwCUQJMAlACUAJMAkoCUAJKAk4CUwJPAlECUwJRAlUCVQJRAlACVQJQAlQCVAJQAk4CVAJOAlICVwJTAlUCVwJVAlkCWQJVAlQCWQJUAlgCWAJUAlICWAJSAlYCVgJaAlwCVgJcAlgCWAJcAl0CWAJdAlkCWQJdAlsCWQJbAlcCXwJbAl0CXwJdAmECYQJdAlwCYQJcAmACYAJcAloCYAJaAl4CXgJiAmQCXgJkAmACYAJkAmUCYAJlAmECYQJlAmMCYQJjAl8CZwJjAmUCZwJlAmkCaQJlAmQCaQJkAmgCaAJkAmICaAJiAmYCawJnAmkCawJpAm0CbQJpAmgCbQJoAmwCbAJoAmYCbAJmAmoCbwJrAm0CbwJtAnECcQJtAmwCcQJsAnACcAJsAmoCcAJqAm4CcwJvAnECcwJxAnUCdQJxAnACdQJwAnQCdAJwAm4CdAJuAnICdwJzAnUCdwJ1AnkCeQJ1AnQCeQJ0AngCeAJ0AnICeAJyAnYCewJ3AnkCewJ5An0CfQJ5AngCfQJ4AnwCfAJ4AnYCfAJ2AnoCfwJ7An0CfwJ9AoECgQJ9AnwCgQJ8AoACgAJ8AnoCgAJ6An4CAgJ/AoECAgKBAgQCBAKBAoACBAKAAgUCBQKAAn4CBQJ+AgMChwKCAoQChwKEAokCiQKEAoUCiQKFAogCiAKFAoMCiAKDAoYCiwKHAokCiwKJAo0CjQKJAogCjQKIAowCjAKIAoYCjAKGAooCjwKLAo0CjwKNApECkQKNAowCkQKMApACkAKMAooCkAKKAo4CkwKPApECkwKRApUClQKRApAClQKQApQClAKQAo4ClAKOApIClwKTApUClwKVApkCmQKVApQCmQKUApgCmAKUApICmAKSApYCmwKXApkCmwKZAp0CnQKZApgCnQKYApwCnAKYApYCnAKWApoCnwKbAp0CnwKdAqECoQKdApwCoQKcAqACoAKcApoCoAKaAp4CowKfAqECowKhAqUCpQKhAqACpQKgAqQCpAKgAp4CpAKeAqICpwKjAqUCpwKlAqkCqQKlAqQCqQKkAqgCqAKkAqICqAKiAqYCqwKnAqkCqwKpAq0CrQKpAqgCrQKoAqwCrAKoAqYCrAKmAqoCqgKuArACqgKwAqwCrAKwArECrAKxAq0CrQKxAq8CrQKvAqsCswKvArECswKxArUCtQKxArACtQKwArQCtAKwAq4CtAKuArICtwKzArUCtwK1ArkCuQK1ArQCuQK0ArgCuAK0ArICuAKyArYCuwK3ArkCuwK5Ar0CvQK5ArgCvQK4ArwCvAK4ArYCvAK2AroCvwK7Ar0CvwK9AsECwQK9ArwCwQK8AsACwAK8AroCwAK6Ar4CwwK/AsECwwLBAsUCxQLBAsACxQLAAsQCxALAAr4CxAK+AsICxwLDAsUCxwLFAskCyQLFAsQCyQLEAsgCyALEAsICyALCAsYCywLHAskCywLJAs0CzQLJAsgCzQLIAswCzALIAsYCzALGAsoCzwLLAs0CzwLNAtEC0QLNAswC0QLMAtAC0ALMAsoC0ALKAs4C0wLPAtEC0wLRAtUC1QLRAtAC1QLQAtQC1ALQAs4C1ALOAtIC1wLTAtUC1wLVAtkC2QLVAtQC2QLUAtgC2ALUAtIC2ALSAtYC1gLaAtwC1gLcAtgC2ALcAt0C2ALdAtkC2QLdAtsC2QLbAtcC3wLbAt0C3wLdAuEC4QLdAtwC4QLcAuAC4ALcAtoC4ALaAt4C3gLiAuQC3gLkAuAC4ALkAuUC4ALlAuEC4QLlAuMC4QLjAt8C5wLjAuUC5wLlAukC6QLlAuQC6QLkAugC6ALkAuIC6ALiAuYC6wLnAukC6wLpAu0C7QLpAugC7QLoAuwC7ALoAuYC7ALmAuoC7wLrAu0C7wLtAvEC8QLtAuwC8QLsAvAC8ALsAuoC8ALqAu4C8wLvAvEC8wLxAvUC9QLxAvAC9QLwAvQC9ALwAu4C9ALuAvIC9wLzAvUC9wL1AvkC+QL1AvQC+QL0AvgC+AL0AvIC+ALyAvYC+wL3AvkC+wL5Av0C/QL5AvgC/QL4AvwC/AL4AvYC/AL2AvoC/wL7Av0C/wL9AgEDAQP9AvwCAQP8AgADAAP8AvoCAAP6Av4CggL/AgEDggIBA4QChAIBAwADhAIAA4UChQIAA/4ChQL+AoMCAwIMABoAAwIaAAYCAgIHAv8BAgL/Af0BgwINAP4CgwLAAQ0ALwIzAucBLwLnAekBawJvAskBawLJAcsBtgIYAbICtgIKARgB8gJFAO4C8gI3AEUAigKyAYYCigKkAbIBPwJDAt8BPwLfAeEBewJ/AsEBewLBAcMBxgLfAMICxgLRAN8AEwIXAvUBEwL1AfcBmgJ6AZYCmgJsAXoBTwJTAtcBTwLXAdkB1gKnANIC1gKZAKcA2gKZANYC2gKLAJkAIwInAu0BIwLtAe8BqgJCAaYCqgI0AUIB5gJvAOIC5gJhAG8ArgI0AaoCrgImATQBMwI3AuUBMwLlAecBbwJzAscBbwLHAckBugIKAbYCugL8AAoB9gI3APIC9gIpADcAfwICAv0BfwL9AcEBBwILAvsBBwL7Af8BQwJHAt0BQwLdAd8BjgKkAYoCjgKWAaQBygLRAMYCygLDANEAFwIbAvMBFwLzAfUBXwJjAs8BXwLPAdEBUwJXAtUBUwLVAdcBngJsAZoCngJeAWwBtgCoANEDtgDRA9UDGQELAe0DGQHtA/EDKgAcAKkDKgCpA60DewFtAQkEewEJBA0ECwH9AOkDCwHpA+0DqACaAM0DqADNA9ED/QDvAOUD/QDlA+kDHAAOAKUDHAClA6kDbQFfAQUEbQEFBAkEmgCMAMkDmgDJA80DDgAAAKIDDgCiA6UDjAB+AMUDjADFA8kD7wDgAOED7wDhA+UDTQQMA1EETQQLAwwDXwFRAQEEXwEBBAUEfgBwAMEDfgDBA8UDcABiAL0DcAC9A8ED4ADSAN0D4ADdA+EDUQFDAf0DUQH9AwEEswGlARkEswEZBB0EYgBUALkDYgC5A70D0gDEANkD0gDZA90DpQGXARUEpQEVBBkEQwE1AfkDQwH5A/0DNQEnAfUDNQH1A/kDVABGALUDVAC1A7kDlwGJAREElwERBBUExAC2ANUDxADVA9kDRgA4ALEDRgCxA7UDJwEZAfEDJwHxA/UDOAAqAK0DOACtA7EDiQF7AQ0EiQENBBEEPgQ6BEcDPgRHA0gDcgRuBFQDcgRUA1UDJgQhBEEDJgRBA0IDOgQ2BEYDOgRGA0cDbgRqBFMDbgRTA1QDNgQyBEUDNgRFA0YDagRmBFIDagRSA1MDngSaBF8DngRfA2ADMgQuBEQDMgREA0UDZgRiBFEDZgRRA1IDmgSWBF4DmgReA18DLgQqBEMDLgRDA0QDYgReBFADYgRQA1EDlgSSBF0DlgRdA14DKgQmBEIDKgRCA0MDXgRaBE8DXgRPA1ADkgSOBFwDkgRcA10DWgRWBE4DWgROA08DjgSKBFsDjgRbA1wDVgRSBE0DVgRNA04DigSGBFoDigRaA1sDUgROBEwDUgRMA00DhgSCBFkDhgRZA1oDTgRKBEsDTgRLA0wDggR+BFgDggRYA1kDSgRGBEoDSgRKA0sDfgR6BFcDfgRXA1gDRgRCBEkDRgRJA0oDegR2BFYDegRWA1cDQgQ+BEgDQgRIA0kDdgRyBFUDdgRVA1YDSANHA2cDSANnA2gDVQNUA3QDVQN0A3UDRwNGA2YDRwNmA2cDVANTA3MDVANzA3QDQQNgA4ADQQOAA2EDRgNFA2UDRgNlA2YDUwNSA3IDUwNyA3MDYANfA38DYAN/A4ADRQNEA2QDRQNkA2UDUgNRA3EDUgNxA3IDXwNeA34DXwN+A38DRANDA2MDRANjA2QDUQNQA3ADUQNwA3EDXgNdA30DXgN9A34DQwNCA2IDQwNiA2MDUANPA28DUANvA3ADXQNcA3wDXQN8A30DQgNBA2EDQgNhA2IDTwNOA24DTwNuA28DXANbA3sDXAN7A3wDTgNNA20DTgNtA24DWwNaA3oDWwN6A3sDTQNMA2wDTQNsA20DWgNZA3kDWgN5A3oDTANLA2sDTANrA2wDWQNYA3gDWQN4A3kDSwNKA2oDSwNqA2sDWANXA3cDWAN3A3gDSgNJA2kDSgNpA2oDVwNWA3YDVwN2A3cDSQNIA2gDSQNoA2kDVgNVA3UDVgN1A3YDgAN/A58DgAOfA6ADZQNkA4QDZQOEA4UDcgNxA5EDcgORA5IDfwN+A54DfwOeA58DZANjA4MDZAODA4QDcQNwA5ADcQOQA5EDfgN9A50DfgOdA54DYwNiA4IDYwOCA4MDcANvA48DcAOPA5ADfQN8A5wDfQOcA50DYgNhA4EDYgOBA4IDbwNuA44DbwOOA48DfAN7A5sDfAObA5wDbgNtA40DbgONA44DewN6A5oDewOaA5sDbQNsA4wDbQOMA40DegN5A5kDegOZA5oDbANrA4sDbAOLA4wDeQN4A5gDeQOYA5kDawNqA4oDawOKA4sDeAN3A5cDeAOXA5gDagNpA4kDagOJA4oDdwN2A5YDdwOWA5cDaQNoA4gDaQOIA4kDdgN1A5UDdgOVA5YDaANnA4cDaAOHA4gDdQN0A5QDdQOUA5UDZwNmA4YDZwOGA4cDdANzA5MDdAOTA5QDYQOAA6ADYQOgA4EDZgNlA4UDZgOFA4YDcwNyA5IDcwOSA5MDgQOgA58DgQOfA54DgQOeA50DgQOdA5wDgQOcA5sDgQObA5oDgQOaA5kDgQOZA5gDgQOYA5cDgQOXA5YDgQOWA5UDgQOVA5QDgQOUA5MDgQOTA5IDgQOSA5EDgQORA5ADgQOQA48DgQOPA44DgQOOA40DgQONA4wDgQOMA4sDgQOLA4oDgQOKA4kDgQOJA4gDgQOIA4cDgQOHA4YDgQOGA4UDgQOFA4QDgQOEA4MDgQODA4IDogMdBB8EogMfBKQDpAMfBCAEpAMgBKMDowMgBB4EowMeBKEDHQQZBBsEHQQbBB8EHwQbBBwEHwQcBCAEIAQcBBoEIAQaBB4EFgQaBBwEFgQcBBgEGAQcBBsEGAQbBBcEFwQbBBkEFwQZBBUEFQQRBBMEFQQTBBcEFwQTBBQEFwQUBBgEGAQUBBIEGAQSBBYEDgQSBBQEDgQUBBAEEAQUBBMEEAQTBA8EDwQTBBEEDwQRBA0EDQQJBAsEDQQLBA8EDwQLBAwEDwQMBBAEEAQMBAoEEAQKBA4ECQQFBAcECQQHBAsECwQHBAgECwQIBAwEDAQIBAYEDAQGBAoEBQQBBAMEBQQDBAcEBwQDBAQEBwQEBAgECAQEBAIECAQCBAYEAQT9A/8DAQT/AwMEAwT/AwAEAwQABAQEBAQABP4DBAT+AwIE/QP5A/sD/QP7A/8D/wP7A/wD/wP8AwAEAAT8A/oDAAT6A/4D+QP1A/cD+QP3A/sD+wP3A/gD+wP4A/wD/AP4A/YD/AP2A/oD9QPxA/MD9QPzA/cD9wPzA/QD9wP0A/gD+AP0A/ID+APyA/YD8QPtA+8D8QPvA/MD8wPvA/AD8wPwA/QD9APwA+4D9APuA/ID7QPpA+sD7QPrA+8D7wPrA+wD7wPsA/AD8APsA+oD8APqA+4D6QPlA+cD6QPnA+sD6wPnA+gD6wPoA+wD7APoA+YD7APmA+oD4gPmA+gD4gPoA+QD5APoA+cD5APnA+MD4wPnA+UD4wPlA+ED4QPdA98D4QPfA+MD4wPfA+AD4wPgA+QD5APgA94D5APeA+ID3QPZA9sD3QPbA98D3wPbA9wD3wPcA+AD4APcA9oD4APaA94D2QPVA9cD2QPXA9sD2wPXA9gD2wPYA9wD3APYA9YD3APWA9oD1QPRA9MD1QPTA9cD1wPTA9QD1wPUA9gD2APUA9ID2APSA9YD0QPNA88D0QPPA9MD0wPPA9AD0wPQA9QD1APQA84D1APOA9IDzQPJA8sDzQPLA88DzwPLA8wDzwPMA9AD0APMA8oD0APKA84DyQPFA8cDyQPHA8sDywPHA8gDywPIA8wDzAPIA8YDzAPGA8oDxQPBA8MDxQPDA8cDxwPDA8QDxwPEA8gDyAPEA8IDyAPCA8YDwQO9A78DwQO/A8MDwwO/A8ADwwPAA8QDxAPAA74DxAO+A8IDvQO5A7sDvQO7A78DvwO7A7wDvwO8A8ADwAO8A7oDwAO6A74DtgO6A7wDtgO8A7gDuAO8A7sDuAO7A7cDtwO7A7kDtwO5A7UDtQOxA7MDtQOzA7cDtwOzA7QDtwO0A7gDuAO0A7IDuAOyA7YDrgOyA7QDrgO0A7ADsAO0A7MDsAOzA68DrwOzA7EDrwOxA60DrQOpA6sDrQOrA68DrwOrA6wDrwOsA7ADsAOsA6oDsAOqA64DqQOlA6cDqQOnA6sDqwOnA6gDqwOoA6wDrAOoA6YDrAOmA6oDpQOiA6QDpQOkA6cDpwOkA6MDpwOjA6gDqAOjA6EDqAOhA6YDIgSdBJ8EIgSfBCQEJASfBKAEJASgBCMEIwSgBJ4EIwSeBCEEnQSZBJsEnQSbBJ8EnwSbBJwEnwScBKAEoAScBJoEoASaBJ4ElgSaBJwElgScBJgEmAScBJsEmASbBJcElwSbBJkElwSZBJUElQSRBJMElQSTBJcElwSTBJQElwSUBJgEmASUBJIEmASSBJYEjgSSBJQEjgSUBJAEkASUBJMEkASTBI8EjwSTBJEEjwSRBI0EjQSJBIsEjQSLBI8EjwSLBIwEjwSMBJAEkASMBIoEkASKBI4EiQSFBIcEiQSHBIsEiwSHBIgEiwSIBIwEjASIBIYEjASGBIoEhQSBBIMEhQSDBIcEhwSDBIQEhwSEBIgEiASEBIIEiASCBIYEgQR9BH8EgQR/BIMEgwR/BIAEgwSABIQEhASABH4EhAR+BIIEfQR5BHsEfQR7BH8EfwR7BHwEfwR8BIAEgAR8BHoEgAR6BH4EeQR1BHcEeQR3BHsEewR3BHgEewR4BHwEfAR4BHYEfAR2BHoEdQRxBHMEdQRzBHcEdwRzBHQEdwR0BHgEeAR0BHIEeARyBHYEcQRtBG8EcQRvBHMEcwRvBHAEcwRwBHQEdARwBG4EdARuBHIEbQRpBGsEbQRrBG8EbwRrBGwEbwRsBHAEcARsBGoEcARqBG4EaQRlBGcEaQRnBGsEawRnBGgEawRoBGwEbARoBGYEbARmBGoEYgRmBGgEYgRoBGQEZARoBGcEZARnBGMEYwRnBGUEYwRlBGEEYQRdBF8EYQRfBGMEYwRfBGAEYwRgBGQEZARgBF4EZAReBGIEXQRZBFsEXQRbBF8EXwRbBFwEXwRcBGAEYARcBFoEYARaBF4EWQRVBFcEWQRXBFsEWwRXBFgEWwRYBFwEXARYBFYEXARWBFoEVQRRBFMEVQRTBFcEVwRTBFQEVwRUBFgEWARUBFIEWARSBFYEUQRNBE8EUQRPBFMEUwRPBFAEUwRQBFQEVARQBE4EVAROBFIETQRJBEsETQRLBE8ETwRLBEwETwRMBFAEUARMBEoEUARKBE4ESQRFBEcESQRHBEsESwRHBEgESwRIBEwETARIBEYETARGBEoERQRBBEMERQRDBEcERwRDBEQERwREBEgESAREBEIESARCBEYEQQQ9BD8EQQQ/BEMEQwQ/BEAEQwRABEQERARABD4ERAQ+BEIEPQQ5BDsEPQQ7BD8EPwQ7BDwEPwQ8BEAEQAQ8BDoEQAQ6BD4ENgQ6BDwENgQ8BDgEOAQ8BDsEOAQ7BDcENwQ7BDkENwQ5BDUENQQxBDMENQQzBDcENwQzBDQENwQ0BDgEOAQ0BDIEOAQyBDYELgQyBDQELgQ0BDAEMAQ0BDMEMAQzBC8ELwQzBDEELwQxBC0ELQQpBCsELQQrBC8ELwQrBCwELwQsBDAEMAQsBCoEMAQqBC4EKQQlBCcEKQQnBCsEKwQnBCgEKwQoBCwELAQoBCYELAQmBCoEJQQiBCQEJQQkBCcEJwQkBCMEJwQjBCgEKAQjBCEEKAQhBCYEiQQbA40EiQQaAxsDxgPCAygDxgMoAykDpgOhAz8DpgM/AyEDgQQZA4UEgQQYAxkDRQQKA0kERQQJAwoD8gPuAzMD8gMzAzQDtgOyAyQDtgMkAyUDnQQgAyIEnQQfAyADcQQVA3UEcQQUAxUDHgQaBD4DHgQ+A0AD4gPeAy8D4gMvAzADsgOuAyMDsgMjAyQDJQQCAykEJQTuAAIDDgQKBDoDDgQ6AzsD0gPOAysD0gMrAywDGgQWBD0DGgQ9Az4DUQQNA1UEUQQMAw0D/gP6AzYD/gM2AzcDwgO+AycDwgMnAygDfQQYA4EEfQQXAxgDQQQJA0UEQQQIAwkD7gPqAzID7gMyAzMDNQQGAzkENQQFAwYDbQQUA3EEbQQTAxQDMQQFAzUEMQQEAwUD3gPaAy4D3gMuAy8DYQQRA2UEYQQQAxEDmQQfA50EmQQeAx8DXQQQA2EEXQQPAxADIgTuACUEIgQgA+4ACgQGBDkDCgQ5AzoDzgPKAyoDzgMqAysDjQQcA5EEjQQbAxwDwQH9AcABwQHAAQ0A/QH/AbIB/QGyAcAB/wH7AaQB/wGkAbIB+wH5AZYB+wGWAaQB+QH3AYgB+QGIAZYB9wH1AXoB9wF6AYgB9QHzAWwB9QFsAXoB8wHxAV4B8wFeAWwB8QHvAVAB8QFQAV4B7wHtAUIB7wFCAVAB7QHrATQB7QE0AUIB6wHpASYB6wEmATQB6QHnARgB6QEYASYB5wHlAQoB5wEKARgB5QHjAfwA5QH8AAoB4wHhAe0A4wHtAPwA4QHfAd8A4QHfAO0A3wHdAdEA3wHRAN8A3QHbAcMA3QHDANEA2wHZAbUA2wG1AMMA2QHXAacA2QGnALUA1wHVAZkA1wGZAKcA1QHTAYsA1QGLAJkA0wHRAX0A0wF9AIsA0QHPAW8A0QFvAH0AzwHNAWEAzwFhAG8AzQHLAVMAzQFTAGEAywHJAUUAywFFAFMAyQHHATcAyQE3AEUAxwHFASkAxwEpADcAxQHDARsAxQEbACkAwwHBAQ0AwwENABsAKwMqAwoDKwMKAwsDLQMsAwwDLQMMAw0DLwMuAw4DLwMOAw8DMwMyAxIDMwMSAxMDMQMwAxADMQMQAxEDJwMmAwYDJwMGAwcDNQM0AxQDNQMUAxUDPQM8AxwDPQMcAx0DNwM2AxYDNwMWAxcDJAMjAwMDJAMDAwQDKgMpAwkDKgMJAwoDOQM4AxgDOQMYAxkDOwM6AxoDOwMaAxsDQAM+Ax4DQAMeAx8DMgMxAxEDMgMRAxIDKQMoAwgDKQMIAwkDLAMrAwsDLAMLAwwDJgMlAwUDJgMFAwYDLgMtAw0DLgMNAw4DNAMzAxMDNAMTAxQDIwMiAwIDIwMCAwMDNgM1AxUDNgMVAxYDJQMkAwQDJQMEAwUDIQM/AyADIQMgA+4AOAM3AxcDOAMXAxgDMAMvAw8DMAMPAxADOgM5AxkDOgMZAxoDPAM7AxsDPAMbAxwDPgM9Ax0DPgMdAx4DKAMnAwcDKAMHAwgDIgMhA+4AIgPuAAIDPwNAAx8DPwMfAyAD",
  g: [
    [0, 6714],
    [6714, 192],
    [6906, 192],
  ],
  s: 30000,
};
let SH2L = null;
function buildShip2(g) {
  if (Q.s >= 14) {
    buildShipRuin(g);
    return;
  }
  const bin = (x) => {
      const r = atob(x),
        u = new Uint8Array(r.length);
      for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i);
      return u.buffer;
    },
    P = new Int16Array(bin(SH2.p)),
    I = new Uint16Array(bin(SH2.i)),
    f = new Float32Array(P.length);
  for (let i = 0; i < P.length; i++) f[i] = P[i] / SH2.s;
  const ge = new THREE.BufferGeometry();
  ge.setAttribute("position", new THREE.BufferAttribute(f, 3));
  ge.setIndex(new THREE.BufferAttribute(I, 1));
  ge.computeVertexNormals();
  SH2.g.forEach((q, i) => ge.addGroup(q[0], q[1], i));
  const hull = new THREE.MeshPhongMaterial({
      color: 0x0a0b10,
      specular: 0x8a96b0,
      shininess: 90,
      side: THREE.DoubleSide,
    }),
    bot = new THREE.MeshPhongMaterial({ color: 0x201000, emissive: 0xff8a1a, side: THREE.DoubleSide }),
    top = new THREE.MeshPhongMaterial({ color: 0x101010, emissive: 0xff2a2a, side: THREE.DoubleSide });
  const m = new THREE.Mesh(ge, [hull, bot, top]);
  m.scale.setScalar(30);
  m.position.y = 0.2767 * 30 + 2;
  g.add(m);
  SH2L = { top, bot };
  ob(g, 0, 0, 26, "ship2");
}
function nearCore() {
  if (!shipCore) return false;
  const c = new THREE.Vector3();
  shipCore.getWorldPosition(c);
  return Math.hypot(c.x - pl.position.x, c.z - pl.position.z) < 7;
}
function nestHit() {
  if (rocketHit()) return true;
  if (nestPlant()) return true;
  if (Q.s != 12 || Math.hypot(pl.position.x - 4000, pl.position.z + 40) > 42) return false;
  if (!gear.bomb) return false; // the cloak only helps you get there, it is not needed to plant
  cd = 0.5;
  swing = 1;
  Q.s = 13;
  COUNT = 30;
  gear.bomb = Math.max(0, (gear.bomb || 0) - 1);
  const b = mkBombM();
  b.position.set(pl.position.x, 0, pl.position.z);
  scene.add(b);
  BOMBM = b;
  say("The bomb is planted! RUN! 30 seconds");
  return true;
}
let COUNT = 0;
function shipBoom() {
  Q.s = 14;
  // the clearing of the places starts now: kills left from an earlier run (Debug points) made all of them cleared at once, so the
  // next nest burst open together with the ship (the user, 26.12.2026)
  SWKILL = {};
  SWZ = null;
  const c = new THREE.Vector3(4000, 6, -40);
  boom(4000, -40, 0xffa21c, 11);
  for (let i = 0; i < 10; i++)
    setTimeout(() => {
      sparks(
        c.x + (Math.random() - 0.5) * 50,
        2 + Math.random() * 10,
        c.z + (Math.random() - 0.5) * 50,
        [0xffd24a, 0xff7a2a, 0xffffff][i % 3],
        14,
      );
    }, i * 150);
  const d = Math.hypot(pl.position.x - 4000, pl.position.z + 40);
  if (d < 100) {
    bombHurt(4000, -40);
  } else say("The alien ship is destroyed! Now clear the enemies around every key place: 50 at each");
  const fl = document.createElement("div");
  fl.style.cssText =
    "position:fixed;inset:0;background:#fff;opacity:1;transition:opacity 2.5s;z-index:8;pointer-events:none";
  document.body.appendChild(fl);
  setTimeout(() => {
    fl.style.opacity = 0;
  }, 80);
  setTimeout(() => fl.remove(), 2800);
  const sp = POIS.find((q) => q.id == "ship2");
  sp.ruinS = 1;
  SH2L = null;
  if (sp.g) {
    scene.remove(sp.g);
    sp.g = null;
  }
  for (let i = obstacles.length - 1; i >= 0; i--) if (obstacles[i].c == "poi:ship2") obstacles.splice(i, 1);
  if (sp.fp) {
    if (sp.fp.parent) sp.fp.parent.remove(sp.fp);
    sp.fp = undefined;
  }
  if (BOMBM) {
    scene.remove(BOMBM);
    BOMBM = null;
  }
}
function buildShipRuin(ru) {
  const h = (i) => {
    const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
    return v - Math.floor(v);
  };
  A(ru, Cy(30, 32, 0.4, 18), 0x1c1a20, 0, 0.2, 0);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.283,
      r = 14 + (i % 3) * 5;
    const b = A(ru, Bx(4 + h(i) * 3, 2 + h(i + 20) * 3, 1.2), 0x2f2a38, Math.cos(a) * r, 1, Math.sin(a) * r);
    b.rotation.set(h(i + 40) * 0.5, h(i + 60) * 6, h(i + 80) * 0.5);
  }
}

// ---- 6 extra parks connected to the road network ----
const PARKNAME = {
  park1: "Birch Park",
  park2: "Maple Park",
  park3: "Willow Park",
  park4: "Oak Park",
  park5: "Sunset Park",
  park6: "Aspen Park",
};
const PARKS = [
  ["park1", -400, -480, 1],
  ["park2", -400, 352, -1],
  ["park3", -800, 400, -1],
  ["park4", 400, -352, -1],
  ["park5", 400, 480, 1],
  ["park6", 880, -416, 1],
];
function parkSign(g, id, dz) {
  const nm = (PARKNAME[id] || "Park").toUpperCase(),
    x = 5,
    z = dz * 27,
    tx = signTex(nm, 512, 112, "#1f4a34", "#f2f2e6");
  for (const s of [-2.5, 2.5]) A(g, Cy(0.1, 0.1, 3.2, 6), 0x5a4630, x + s, 1.6, z);
  A(g, Bx(5.6, 1.5, 0.16), 0x14301f, x, 2.7, z);
  for (const s of [1, -1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.14), new THREE.MeshBasicMaterial({ map: tx }));
    m.position.set(x, 2.7, z + s * 0.09);
    if (s < 0) m.rotation.y = Math.PI;
    g.add(m);
  }
  ob(g, x - 2.5, z, 0.3, id);
  ob(g, x + 2.5, z, 0.3, id);
}
function buildPark(g, id, dz, k) {
  // from far away a park is built piece by piece over the next frames (ypPump), in the same order: all at once it was a
  // 60 ms frame on the phone. In flight it is built 640 m away and shown from ~380 m (car and foot: 230 and 176 m), so it is complete before it is seen.
  // Close to it (out of a house in the park, a loaded game) it is built at once.
  const far = FLYING || Math.hypot(g.position.x - pl.position.x, g.position.z - pl.position.z) > 180,
    later = far ? (f) => YPF.push([g, f]) : (f) => f();
  later(() => parkSign(g, id, dz));
  const FP = (o) => {
      o.userData.by = o.position.y;
      o.userData.fpad = 1;
      if (FLYING) {
        o.position.y += 0.5;
        o.updateMatrix();
      }
      return o;
    },
    pad = (w, d, x, z, c) => FP(A(g, Bx(w, 0.06, d), c, x, 0.03, z)),
    pu = (n, x, z, ry, r) => {
      const tree = n == "pine" || n == "oak" || n == "birch",
        small = n != "fountain" && n != "pond" && n != "gazebo" && !tree, // trees stay visible in the car (they block it)
        mk = () => {
          const o = PF[n]();
          o.position.set(x, 0, z);
          o.rotation.y = ry || 0;
          if (small) {
            o.userData.small = 1;
            if (FLYING || SMH) o.visible = false;
          }
          g.add(o);
          return o;
        };
      if (small && (FLYING || SMH)) {
        // hidden in the car and the plane: made when the small decor shows again (ypFlush); collision now
        ypLater(g, mk);
        if (r) ob(g, x, z, r, id);
        return;
      }
      later(() => big(mk, tree, x, z, r));
    },
    // a big piece: made, with its collision; a tree can be cut down
    big = (mk, tree, x, z, r) => {
      const o = mk();
      if (r) ob(g, x, z, r, id);
      if (tree) {
        const nd = {
          m: o,
          type: "wood",
          hp: 3,
          max: 3,
          x: g.position.x + x,
          z: g.position.z + z,
          t: 0,
          gain: 2,
        };
        nodes.push(nd);
        if (r) {
          const ob0 = obstacles[obstacles.length - 1];
          if (ob0) ob0.n = nd;
        }
      }
    };
  pad(44, 4, 0, 0, 0xdccfa8);
  pad(4, 44, 0, 0, 0xdccfa8);
  A(g, Cy(7, 7, 0.07, 16), 0xe8dcb8, 0, 0.035, 0);
  pad(4, 26, 0, dz * 35, 0xdccfa8);
  FP(g.children[g.children.length - 2]);
  pu("fountain", 0, 0, 0, 2.8);
  for (const [x, z] of [
    [9, 3.2],
    [-9, -3.2],
    [3.2, -10],
    [-3.2, 10],
    [16, -3.2],
    [-16, 3.2],
  ])
    pu("bench", x, z, Math.atan2(-x, -z), 0.9);
  for (const [x, z] of [
    [6, -2.6],
    [-6, 2.6],
    [14, 2.6],
    [-14, -2.6],
    [2.6, 14],
    [-2.6, -14],
  ])
    pu("lamp", x, z, 0, 0.4);
  for (const [x, z] of [
    [10, 10],
    [-10, 10],
    [10, -10],
    [-10, -10],
  ])
    pu("flowers", x, z, 0, 0);
  if (k % 2 == 0) {
    pu("gazebo", 17, 17, 0, 3.2);
    pu("pond", -17, 15, 0, 4.2);
  } else {
    pu("pond", 17, 17, 0, 4.2);
    pu("gazebo", -17, 15, 0, 3.2);
  }
  pu("table", -17, -9, 0.4, 1.8);
  pu("table", 14, -17, 0, 1.8);
  if (k % 3 == 0) pu("swing", 19, -9, 0, 2.6);
  const rnd = rng(k * 977 + 13);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283 + 0.2,
      r = 23 + rnd() * 4,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (Math.abs(x) < 5 && Math.sign(z) == dz) continue;
    pu(["pine", "oak", "birch"][i % 3], x, z, rnd() * 6, 0.7);
  }
  for (let i = 0; i < 10; i++) {
    const a = rnd() * 6.283,
      r = 9 + rnd() * 13,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (
      Math.abs(x) > 3 &&
      Math.abs(z) > 3 &&
      Math.hypot(x + 17, z - 15) > 6 &&
      Math.hypot(x - 17, z - 17) > 5
    )
      pu("bush", x, z, 0, 0.7);
  }
  const hr = rng(k * 131 + 7),
    HM = ["sub-a", "sub-c", "sub-g", "sub-h", "sub-k"],
    gx = g.position.x,
    gz = g.position.z;
  for (const [sx, sz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ])
    for (const t of [-36, -18, 18, 36]) later(() => {
      const lx = sx ? sx * 66 : t,
        lz = sz ? sz * 66 : t,
        wx = gx + lx,
        wz = gz + lz;
      let bad = false;
      for (let a = -7; a <= 7 && !bad; a += 7)
        for (let b = -7; b <= 7; b += 7)
          if (onRoad(wx + a, wz + b) || inWater(wx + a * 1.4, wz + b * 1.4)) { // no houses on roads or in the river
            bad = true;
            break;
          }
      if (bad) return;
      const nm = HM[Math.floor(hr() * HM.length)];
      {
        const kb = szH(gx + lx, gz + lz),
          sh = (kb - 1) * 12 * 0.35,
          lx2 = lx + sx * sh,
          lz2 = lz + sz * sh,
          inf = bld(g, nm, lx2, lz2, [-sx, -sz], 12 * kb);
        if (inf) mkHouseEnt(g, {}, g.userData.id, sx * 2 + sz, t, lx2, lz2, [-sx, -sz], inf);
      }
      if (hr() < 0.5) {
        const cn = CNAMES[Math.floor(hr() * CNAMES.length)];
        const cx = sx ? sx * 58 : t + (t < 0 ? 6 : -6),
          cz = sz ? sz * 58 : t + (t < 0 ? 6 : -6);
        if (!onRoad(gx + cx, gz + cz)) carAt(g, cn, cx, cz, sx ? Math.PI / 2 : 0);
      }
    });
  if (far) later(() => carsClear("poi:" + id)); // (poiBuild ran it before these cars existed)
}

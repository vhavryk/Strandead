// ---- 6 extra parks connected to the road network ----
const PARKNAME = {
  park1: "Birch Park",
  park2: "Maple Park",
  park3: "Willow Park",
  park4: "Oak Park",
  park5: "Sunset Park",
  park6: "Aspen Park",
};
// the name of a lattice park, from its place
function parkName(id) {
  const r = rng([...id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7)),
    W = ["Linden", "Chestnut", "Cedar", "Elm", "Rose", "Lake", "Meadow", "Hill", "River", "Green", "Sunny", "Old", "Fox", "Robin", "Clover", "Acorn"];
  return W[Math.floor(r() * W.length)] + (r() < 0.7 ? " Park" : " Garden");
}
function parkSign(g, id, dz) {
  const nm = (PARKNAME[id] || parkName(id)).toUpperCase(),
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
    pu = (n, x, z, ry, r, v) => {
      const tree = n == "pine" || n == "oak" || n == "birch",
        small = n != "fountain" && n != "pond" && n != "gazebo" && !tree, // trees stay visible in the car (they block it)
        mk = () => {
          const o = PF[n](v);
          o.position.set(x, 0, z);
          o.rotation.y = ry || 0;
          if (small) {
            o.userData.small = 1;
            if (FLYING || SMH) o.visible = false;
          } else {
            o.userData.pkb = tree ? 0 : 1; // the plane shows its own (25p-park-flight.js)
            if (FLYING) o.visible = false;
          }
          g.add(o);
          return o;
        };
      if (small && (FLYING || SMH)) {
        // hidden in the car and the plane: made when the small decor shows again (ypFlush); collision now
        ypLater(g, mk);
        if (r) for (const [a, b, q] of parkObs(n, x, z, ry, r)) ob(g, a, b, q, id), (obstacles[obstacles.length - 1].sm = 1);
        return;
      }
      later(() => big(mk, tree, x, z, r, small, n, ry, v));
    },
    // a big piece: made, with its collision; a tree can be cut down
    big = (mk, tree, x, z, r, small, n, ry, v) => {
      const o = mk();
      if (r) for (const [a, b, q] of parkObs(n, x, z, ry, r)) ob(g, a, b, q, id), small && (obstacles[obstacles.length - 1].sm = 1); // sm: hidden in the car, so a car passes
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
        if (kmodels[v[0]]) {
          nd.kd = v[0]; // the kind and the size (as in the fields)
          nd.bs = v[1];
          kskin(nd);
          o.scale.setScalar(v[1]);
        }
        nodes.push(nd);
        if (r) {
          const ob0 = obstacles[obstacles.length - 1];
          if (ob0) ob0.n = nd;
        }
      }
    };
  FP(A(g, Cy(7, 7, 0.07, 16), 0xa49a80, 0, 0.035, 0));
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
    pu("lamp", x, z, Math.abs(x) > Math.abs(z) ? 0 : Math.PI / 2, 0.4, 1);
  for (const [x, z] of [
    [10, 10],
    [-10, 10],
    [10, -10],
    [-10, -10],
  ])
    pu("flowers", x, z, x + z, 1.35);
  if (k % 2 == 0) {
    pu("gazebo", 17, 17, gazTurn(17, 17), 3.2);
    pu("pond", -17, 15, 0, 4.2);
  } else {
    pu("pond", 17, 17, 0, 4.2);
    pu("gazebo", -17, 15, gazTurn(-17, 15), 3.2);
  }
  pu("sandbox", -9, -17, 0.5, 2.2);
  pu("table", -17, -9, 0.4, 1.8);
  pu("table", 14, -17, 0, 1.8);
  if (k % 3 == 0) pu("swing", 19, -9, 0, 2.6);
  const rnd = rng(k * 977 + 13);
  for (const [x, z, ry, sz, nm, i] of parkTrees(k, dz, rnd)) pu(["pine", "oak", "birch"][i % 3], x, z, ry, 0.42 * sz, [nm, sz]);
  for (let i = 0; i < 10; i++) {
    const a = rnd() * 6.283,
      r = 9 + rnd() * 13,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (
      parkFree(x, z)
    )
      pu("bush", x, z, a, 0.8);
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
  later(() => medMin(g));
  if (far) later(() => carsClear("poi:" + id)); // (poiBuild ran it before these cars existed)
}

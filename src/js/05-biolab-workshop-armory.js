// ---- biolab (1 km south of the park), workshop, armory ----
function hallN(g, id, hx, hz) {
  wall(g, -hx, hz, hx, hz, id);
  wall(g, -hx, -hz, -hx, hz, id);
  wall(g, hx, -hz, hx, hz, id);
  wall(g, -hx, -hz, -3, -hz, id);
  wall(g, 3, -hz, hx, -hz, id);
  intCeiling(g, id, hx, hz); // ceiling, lamps and their glows (03z-interior-look.js)
  intFloor(g, id, hx, hz);
  intPosters(g, id, hx, hz);
}
function buildBiolab(g) {
  hallN(g, "biolabin", 14, 10);
  for (const x of [-10, 10]) {
    A(g, Cy(1.6, 1.6, 3.2, 10), 0x4cff9a, x, 1.7, 2, 0x14a05a);
    const gl = new THREE.Mesh(Cy(1.9, 1.9, 3.5, 10), glass);
    gl.position.set(x, 1.8, 2);
    g.add(gl);
    ob(g, x, 2, 2.2, "biolabin");
  }
  for (const x of [-9, -3, 3, 9]) {
    A(g, Bx(3, 1, 1.2), 0xdfe9ff, x, 0.5, 8);
    ob(g, x, 8, 1.6, "biolabin");
    [0x7cff6a, 0xff7ab8, 0x6ad1ff][Math.abs((x / 3) | 0) % 3] !== undefined &&
      A(g, Ic(0.28), [0x7cff6a, 0xff7ab8, 0x6ad1ff][Math.abs((x / 3) | 0) % 3], x, 1.25, 8, 0x40a040);
  }
  A(g, Cy(0.9, 0.9, 1.2, 8), 0x555566, 5, 0.6, -4);
  ob(g, 5, -4, 1.2, "biolabin");
  A(g, Bx(3.6, 3, 0.3), 0xf2c230, 0, 5.9, -10.4, 0x806010);
  A(g, Cy(1, 1, 0.1, 6), 0x222222, 0, 5.9, -10.6).rotation.x = Math.PI / 2;
  doorGlass(g, "biolabin", "z", -10);
  (TP.biolab = TP.biolab || {}).in = rectPad(mkPad(g, 0, -7.4), "z", 0, -9.7, 28, 1.6);
}
function buildWorkshop(g) {
  hall(g, "workshopin", 14, 9, 1);
  A(g, Bx(3.4, 1, 1.2), 0x9a6b44, 9.5, 0.5, -7.4);
  ob(g, 9.5, -7.4, 1.6, "workshopin");
  A(g, Ic(0.2), 0xffa040, 8.6, 1.15, -7.4, 0xff7a10);
  A(g, Ic(0.15), 0xffa040, 10.2, 1.1, -7.5, 0xff7a10);
  doorGlass(g, "workshopin", "x", 14);
  (TP.workshop = TP.workshop || {}).in = rectPad(mkPad(g, 11.6, 0), "x", 13.7, 0, 18, -1.6);
}

function buildDemo(g) {
  hallN(g, "demoin", 14, 10);
  const O = (x, z, r) => ob(g, x, z, r, "demoin");
  for (const z of [-5, -1, 3, 7]) {
    for (const [n, x] of [
      [0, -12.5],
      [1, -11],
    ]) {
      A(g, Cy(0.55, 0.55, 1.1, 10), 0xd1292f, x, 0.55, z + n * 0.4);
    }
    A(g, Bx(1.6, 1.2, 1.6), 0x5a6b3a, -11.8, 0.6, z);
    O(-11.8, z, 1.2);
  }
  for (const x of [-8, -4, 4, 8]) {
    A(g, Bx(2.6, 1, 1.2), 0x4a4f58, x, 0.5, 8);
    A(g, Bx(2.8, 0.1, 1.4), 0x2a2d33, x, 1.02, 8);
    O(x, 8, 1.5);
    for (let k = 0; k < 3; k++) {
      const m = A(g, Cy(0.32, 0.32, 0.12, 10), [0x6a7a3a, 0xff9a30, 0xaaaaaa][k], x - 0.8 + k * 0.8, 1.14, 8);
    }
  }
  A(g, Bx(3.4, 1, 1.4), 0x9a6b44, 6, 0.5, -3);
  A(g, Bx(2.6, 0.05, 1), 0xe9e4d6, 6, 1.03, -3);
  O(5, -3, 1.3);
  O(7, -3, 1.3);
  const sg = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 1.8),
    new THREE.MeshBasicMaterial({ map: signTex("DEMOLITION", 512, 100, "#ff9a30", "#222222") }),
  );
  sg.position.set(0, 3.1, 9.6);
  sg.rotation.y = Math.PI;
  g.add(sg);
  if (false) {
    // the magazine crate moved to the military base (Captain John)
    const o = G(),
      bm = A(o, Cy(0.9, 0.9, 5, 14), 0xff9a30, 0, 2.5, 0, 0xc05a10);
    bm.material.transparent = true;
    bm.material.opacity = 0.3;
    beamify(bm); // fades out upwards, with a ring of light on the ground
    A(o, Bx(1.4, 0.9, 0.9), 0x5a6b3a, 0, 0.45, 0);
    A(o, Bx(1.42, 0.2, 0.92), 0xffd24a, 0, 0.45, 0, 0x806010);
    o.position.set(10, 0, 3);
    g.add(o);
    O(10, 3, 1.2);
    MAGOBJ = { m: o, x: g.position.x + 10, z: g.position.z + 3 };
  }
  doorGlass(g, "demoin", "z", -10);
  (TP.demo = TP.demo || {}).in = rectPad(mkPad(g, 0, -7.4), "z", 0, -9.7, 28, 1.6);
}
function buildPolice(g) {
  hallN(g, "militaryin", 16, 10);
  A(g, Bx(9, 1.1, 1.4), 0x2a4a8a, -6, 0.55, 2);
  A(g, Bx(9.2, 0.1, 1.6), 0x14284a, -6, 1.12, 2);
  ob(g, -9, 2, 1.2, "militaryin");
  ob(g, -6, 2, 1.2, "militaryin");
  ob(g, -3, 2, 1.2, "militaryin");
  for (let k = 0; k < 8; k++) {
    A(g, Cy(0.07, 0.07, 3.4, 6), 0x9aa0ab, 8.6, 1.7, -8.4 + k * 1.4);
    ob(g, 8.6, -8.4 + k * 1.4, 0.5, "militaryin");
  }
  for (let k = 0; k < 5; k++) {
    A(g, Cy(0.07, 0.07, 3.4, 6), 0x9aa0ab, 8.6 + k * 1.4, 1.7, 1.6);
    ob(g, 8.6 + k * 1.4, 1.6, 0.5, "militaryin");
  }
  A(g, Bx(3, 1, 1.2), 0x9a6b44, -12, 0.5, -6);
  ob(g, -12, -6, 1.5, "militaryin");
  A(g, Bx(5, 1.2, 0.3), 0x1d4fa8, 0, 5.2, -10.4, 0x0a2a70);
  mkCube(g, 3, 0, -2, "shield", 0x6ab0ff);
  doorGlass(g, "militaryin", "z", -10);
  (TP.military = TP.military || {}).in = rectPad(mkPad(g, 0, -7.4), "z", 0, -9.7, 32, 1.6);
}
function buildArmory(g) {
  hallN(g, "armoryin", 16, 10);
  for (const x of [-12, -8, -4, 0, 4, 8, 12]) {
    A(g, Bx(2.4, 1.8, 0.5), 0x6b4a3a, x, 0.9, 8.8);
    ob(g, x, 8.8, 1.3, "armoryin");
    for (let k = -1; k <= 1; k++) A(g, Bx(0.12, 1.4, 0.12), 0xc0c8d8, x + k * 0.6, 1.2, 8.45);
  }
  A(g, Bx(2, 1, 1.6), 0x555566, -11, 0.5, -3);
  A(g, Bx(1.6, 0.1, 1.2), 0xff6a2a, -11, 1.05, -3, 0xff4a10);
  ob(g, -11, -3, 1.5, "armoryin");
  A(g, Bx(3, 1, 1.2), 0x9a6b44, 3, 0.5, -1);
  ob(g, 3, -1, 1.6, "armoryin");
  A(g, Bx(3, 1, 0.3), 0xd1493a, 0, 5.2, -10.4, 0x801810);
  {
    const o = G();
    A(o, Bx(2.2, 1, 1.2), 0x9a6b44, 0, 0.5, 0);
    A(o, Bx(2.4, 0.1, 1.4), 0x2a2d33, 0, 1.02, 0);
    const r = G();
    A(r, Cy(0.17, 0.17, 1.9, 8), 0x4a5a3a, 0, 0, 0).rotation.z = Math.PI / 2;
    A(r, Cy(0.24, 0.17, 0.35, 8), 0x2a2d33, 0.98, 0, 0).rotation.z = Math.PI / 2;
    A(r, Bx(0.3, 0.25, 0.2), 0x6b4a3a, 0.1, -0.28, 0);
    A(r, Bx(0.1, 0.1, 0.1), 0xff4a2a, -0.5, 0.22, 0, 0xff2010);
    if (kmodels["pk-rocket"]) {
      while (r.children.length) r.remove(r.children[0]);
      {
        const w = fitRocket(2.2, true);
        w.rotation.y = Math.PI / 2;
        r.add(w);
      }
    }
    r.position.set(0, 1.3, 0);
    o.add(r);
    o.position.set(-3, 0, 0.5);
    g.add(o);
    ob(g, -3, 0.5, 1.3, "armoryin");
    RKTB = { o, r, x: g.position.x - 3, z: g.position.z + 0.5 };
  }
  DISP.length = 0;
  [
    ["pistol", -8, 0.9],
    ["shotgun", 0, 2.5],
    ["rifle", 8, 2.4],
  ].forEach(([id, lx, len]) => {
    const tz = 4.5;
    A(g, Bx(2.6, 1, 1.4), 0x4a4f58, lx, 0.5, tz);
    A(g, Bx(2.8, 0.1, 1.6), 0x2a2d33, lx, 1.02, tz);
    ob(g, lx, tz, 1.5, "armoryin");
    const o = G();
    o.position.set(lx, 1.1, tz);
    g.add(o);
    const n = GMOD[id][0];
    if (kmodels[n]) o.add(fitWorld(n, len, "gun"));
    else A(o, Bx(len, 0.2, 0.2), 0x3a3a44, 0, 0.1, 0);
    const gl = A(o, Bx((len + 0.4) * 2, 1, 1), 0x3aa0ff, 0, 0.47, 0, 0x2080ff);
    gl.material.transparent = true;
    gl.material.opacity = 0.35;
    DISP.push({ id, o, gl, x: g.position.x + lx, z: g.position.z + tz });
  });
  doorGlass(g, "armoryin", "z", -10);
  (TP.armory = TP.armory || {}).in = rectPad(mkPad(g, 0, -7.4), "z", 0, -9.7, 32, 1.6);
}

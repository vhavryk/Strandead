// ---- the parks seen from the plane: pictures (25i-impostors.js) ----
// The trees of the parks within 2.4 km (the start park too) are one draw call of pictures at any distance, like the trees of the fields.
// The gazebo, fountain, pond and sandbox are pictures from 170 m to 1500 m, one draw call too; nearer stand real ones, made
// here and not by the place: so nothing changes when a park is built or freed on the way.
const IMK = { N: 16, T: 128, W: 1024, H: 1024, el: 0.35, hz: 300, far: 1500, near: 170, yaw: 1, rt: null, e: new Map(), n: 0, mat: null, ms: 0 };
const PKB = ["ic-gazebo", "ic-fountain", "ic-pond", "ic-sandbox"]; // (the sheet has room for these four)
const PKF = { t: null, o: null, R: [], x: 0, z: 0 }; // trees, things; R: the real ones [mesh, x, z]; x, z: where it was made
// the big things of park k (0..5; -1: the start park): [name, x, z, turn], from its middle
function parkBig(k) {
  const a = k < 0 || k % 2 == 0 ? [17, 17] : [-17, 15],
    b = k < 0 || k % 2 == 0 ? [-17, 15] : [17, 17];
  return [
    ["ic-gazebo", a[0], a[1], gazTurn(a[0], a[1])],
    ["ic-fountain", 0, 0, 0],
    ["ic-pond", b[0], b[1], 0],
    ["ic-sandbox", -9, -17, 0.5],
  ];
}
// the trees of park k: [x, z, turn, size, kind, number]; rnd: the park's own random row (the bushes go on with it)
function parkTrees(k, dz, rnd) {
  const L = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283 + 0.2,
      r0 = 23 + rnd() * 4,
      // a tree next to the gazebo or the pond stands 8 m further out
      r = [[17, 17], [-17, 15]].some(([p, q]) => Math.hypot(Math.cos(a) * r0 - p, Math.sin(a) * r0 - q) < 7.5) ? r0 + 8 : r0,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (Math.abs(x) < 5 && Math.sign(z) == dz) continue;
    const s = treeH(rnd(), 7, 13);
    const nm = PKT[(i * 5 + k) % 12],
      q = Math.floor(rnd() * (nm == "pf-oak" || nm == "pf-birch" ? 4 : 2)); // (turned as its picture was photographed)
    L.push([x, z, (q * Math.PI) / 2, s, nm, i, q]);
  }
  return L;
}
// at each take-off and every 600 m of flight: the pictures are put in place anew, without the trees that are cut down now
function pkMake() {
  for (const m of [PKF.t, PKF.o, ...PKF.R.map((q) => q[0])]) if (m) scene.remove(m);
  for (const m of [PKF.t, PKF.o]) if (m) m.geometry.dispose();
  PKF.R = [];
  PKF.x = pl.position.x;
  PKF.z = pl.position.z;
  PKF.l = []; // the trees put in: [x, z, kind, size]
  const T = [],
    O = [],
    cut = nodes.filter((n) => n.type == "wood" && n.t > 0),
    tree = (x, z, nm, s, q = 0) => {
      const e = IMT.e.get(nm + q);
      if (e && !cut.some((n) => Math.hypot(n.x - x, n.z - z) < 0.5)) T.push([x, z, e.kx * treeW(nm) * s, e.first, 0xffffff]), PKF.l.push([x, z, nm, s, q]);
    },
    big = (k, px, pz) => {
      for (const [n, x, z, ry] of parkBig(k)) {
        const e = IMK.e.get(n + "0"),
          t = ry / (2 * Math.PI);
        if (!e) continue;
        O.push([px + x, pz + z, e.S, e.first + Math.min(0.998, t - Math.floor(t)), 0xffffff]);
        let src = null;
        kmodels[n].traverse((q) => (src = src || (q.isMesh ? q : null)));
        const m = new THREE.Mesh(src.geometry, src.material);
        m.position.set(px + x, 0, pz + z);
        m.rotation.y = ry;
        m.updateMatrixWorld(true);
        PKF.R.push([m, px + x, pz + z]);
      }
    };
  for (const n of nodes) if (n.type == "wood" && n.kd && !n.c && Math.hypot(n.x, n.z) < 30) tree(n.x, n.z, n.kd, n.bs);
  big(-1, 0, 0);
  for (const P of parksNear(PKF.x, PKF.z, 2400)) {
    const [, px, pz, dz] = P,
      k = parkNo(P);
    for (const [x, z, , s, nm, , q] of parkTrees(k, dz, rng(k * 977 + 13))) tree(px + x, pz + z, nm, s, q);
    big(k, px, pz);
  }
  PKF.t = impMesh(T, IMT);
  PKF.o = impMesh(O, IMK);
  for (const m of [PKF.t, PKF.o])
    if (m) {
      m.frustumCulled = false;
      scene.add(m);
    }
}
function pkShow(on) {
  if (on) {
    try {
      pkMake();
    } catch (e) {
      (window.ERRL = window.ERRL || []).push("parks: " + e.message);
    }
    return;
  }
  for (const m of [PKF.t, PKF.o, ...PKF.R.map((q) => q[0])]) if (m && m.parent) scene.remove(m);
  if (BRF.m) BRF.m.visible = false;
}
// ---- the bridges from the plane: the real model for all within 2.3 km, one draw call (6 at most, 10 pieces each) ----
// (not a picture: a flat picture of a long bridge seen along the road would be wrong.) The chunks' own bridges are hidden in flight
const BRF = { m: null, r: null }; // r: the road on them (10b; before 1.1.2027 the deck was white)
const BRFM = new THREE.Matrix4(); // (brFly: reused each frame)
function brFly() {
  if (!BRP.g) {
    if (!kmodels["rd-slab"] || !kmodels["rd-lamp"]) return;
    mkBridge(1);
  }
  if (!BRF.m) {
    // as pale with distance as the land around it
    const mt = BRP.m.clone();
    mt.customProgramCacheKey = () => "brfly";
    mt.polygonOffset = true; // over the far road and the water
    mt.polygonOffsetFactor = -3;
    mt.polygonOffsetUnits = -6;
    mt.onBeforeCompile = (sh) => {
      hillU(sh);
      sh.uniforms.uEnv = GENV;
      sh.uniforms.uHz = GHZ;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vBD;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvBD=length(mvPosition.xyz);");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vBD;uniform vec3 uEnv,uHz;")
        .replace(
          "#include <fog_fragment>",
          "gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.66,.76,.58)*uEnv,.32*smoothstep(300.,1300.,vBD));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.78,.87,.7)*uEnv,.45*smoothstep(1100.,1900.,vBD));gl_FragColor.rgb=mix(gl_FragColor.rgb,uHz,.8*smoothstep(1500.,2250.,vBD));\n#include <fog_fragment>",
        );
    };
    BRF.m = new THREE.InstancedMesh(BRP.g, mt, 6 * BRN);
    BRF.m.frustumCulled = false;
    BRF.m.renderOrder = 0.7;
    scene.add(BRF.m);
    if (RTP.rt) {
      const g = new THREE.PlaneGeometry(RC, RC * 0.9),
        u = g.attributes.uv,
        I = RTP.I / RTP.C;
      g.rotateX(-Math.PI / 2);
      for (let i = 0; i < 4; i++) u.setXY(i, (0.5 + (u.getX(i) - 0.5) * I) / (RTP.W / RTP.C), (0.5 + (u.getY(i) - 0.5) * I * 0.9) / (RTP.H / RTP.C));
      const q = FRM.clone();
      roadShade(q);
      q.polygonOffsetFactor = -5;
      q.polygonOffsetUnits = -12;
      BRF.r = new THREE.InstancedMesh(g, q, 6 * BRN);
      BRF.r.frustumCulled = false;
      BRF.r.renderOrder = 0.71;
      scene.add(BRF.r);
    }
  }
  const M = BRFM,
    px = pl.position.x,
    pz = pl.position.z;
  let n = 0;
  for (let m = Math.ceil((pz - 2300) / 992); m * 992 < pz + 2300 && n < 6 * BRN; m++) {
    const z = m * 992,
      x = RX(z),
      d = Math.hypot(x - px, z - pz);
    // the far water and roads lie higher and higher (farRoads, farRiver): so does the bridge
    if (d < 2300)
      for (let k = 0; k < BRN; k++) {
        M.makeRotationY(k % 2 ? Math.PI : 0).setPosition(x + (k - (BRN - 1) / 2) * RC, 1.5 + Math.max(0, d - 600) * 0.003, z);
        BRF.m.setMatrixAt(n, M);
        M.elements[13] += 0.1;
        if (BRF.r) BRF.r.setMatrixAt(n, M);
        n++;
      }
  }
  BRF.m.count = n;
  BRF.m.visible = n > 0;
  BRF.m.instanceMatrix.needsUpdate = true;
  if (BRF.r) (BRF.r.count = n), (BRF.r.visible = BRF.m.visible), (BRF.r.instanceMatrix.needsUpdate = true);
}
// once a frame in flight: a real one enters the scene nearer than 170 m, where its picture ends
function pkUpd() {
  if (!FLYING) return;
  if (PKF.t && Math.hypot(pl.position.x - PKF.x, pl.position.z - PKF.z) > 600) {
    WS.tg.push("parks");
    pkShow(1);
  }
  brFly();
  const c = cam.position,
    n2 = IMK.near * IMK.near;
  for (const [m, x, z] of PKF.R) {
    const on = (x - c.x) * (x - c.x) + (z - c.z) * (z - c.z) < n2;
    if (on !== !!m.parent) on ? scene.add(m) : scene.remove(m);
  }
}

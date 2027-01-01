const $ = (id) => document.getElementById(id),
  R = Math.random;
var SIGNS = true,
  TURNS = true,
  STOPS = false,
  // on: stats are collected from the start (frame times, the per-function timing); nothing is shown on screen,
  // the Debug button copies the report to the clipboard
  WS = { on: 1, last: 0, fr: [], r: 0, u: 0, t0: 0, box: null, shown: 0, tg: [], pt: [] };
const scene = new THREE.Scene();
// Hidden objects skip the per-frame matrix update: ~4000 of ~5000 scene objects are far trees, cars and people
// that are hidden. Only for the main scene's pass right before drawing (UMWS); explicit updateMatrixWorld calls
// in the game work as before. A skipped object is marked, so it is brought up to date the frame it shows again.
let UMWS = false,
  UMWOFF = false; // Debug test: switch the skip off
{
  const umw = THREE.Object3D.prototype.updateMatrixWorld;
  THREE.Object3D.prototype.updateMatrixWorld = function (force) {
    // (not the levels of a LOD: three.js switches their visibility during the draw itself, after this pass)
    if (UMWS && !this.visible && !(this.parent && this.parent.isLOD)) {
      this.matrixWorldNeedsUpdate = true;
      return;
    }
    return umw.call(this, force);
  };
}
scene.autoUpdate = false; // the main loop updates it itself (01-prefabs.js, before ren.render)
scene.background = new THREE.Color(0x9fd8ff);
const SKYBG = scene.background;
scene.fog = new THREE.Fog(0x9fd8ff, 30, 100);
const cam = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.35, 105);
scene.add(cam);
// the resolution on the ground in High quality, at most: 75 % of the screen's. The user's two dumps of one session in the same village,
// 31.12.2026: at 95 % a frame over 50 ms every second, in Low quality (54 %) one in ten seconds, so it was the graphics chip
const GRES1 = 0.75;
var AQS = 1,
  AQE = 0,
  AQN = 0,
  AQC = 0;
const ren = new THREE.WebGLRenderer({ antialias: true });
ren.info.autoReset = false; // the debug counters add up the world pass and the weapon pass (reset before each frame)
ren.setPixelRatio(Math.min(devicePixelRatio, 3));
ren.setSize(innerWidth, innerHeight);
document.body.prepend(ren.domElement);
addEventListener("resize", () => {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  ren.setSize(innerWidth, innerHeight);
});
scene.add(new THREE.HemisphereLight(0xfff0f8, 0x6a4a8a, 0.95));
const sun = new THREE.DirectionalLight(0xffe2b0, 0.8);
sun.position.set(30, 50, 20);
scene.add(sun);
const M = (c, e) =>
  new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: 0, emissive: e || 0 });
const H = () => 0,
  UG = -500; // interior halls: 500 m below the surface, far beyond every view distance

// terrain
let g = new THREE.PlaneGeometry(170, 170, 85, 85);
g.rotateX(-Math.PI / 2);
g = g.toNonIndexed();
const P = g.attributes.position;
for (let i = 0; i < P.count; i++) P.setY(i, H(P.getX(i), P.getZ(i)));
g.computeVertexNormals();
const FP = [0x4d9a2e, 0xb8a43c, 0x4d9a2e, 0x1f6a30, 0x4d9a2e].map((h) => new THREE.Color(h)),
  LAWN = new THREE.Color(0x3a8f3e),
  GMEAD = new THREE.Color(0x79bd3f),
  GDRY = new THREE.Color(0x938a38),
  GDARK = new THREE.Color(0x2c7a38),
  GSAND = new THREE.Color(0xa59a58);
const sm = (t) => t * t * (3 - 2 * t);
function floorColBase(x, z, lo) {
  let n =
    Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.04) +
    0.6 * Math.sin((x + z) * 0.08 + 2) +
    0.4 * Math.cos((x - z) * 0.11);
  n = Math.min(0.999, Math.max(0, 0.5 + (n / 4) * 1.7));
  const f = n * (FP.length - 1),
    i = Math.floor(f),
    c = FP[i].clone().lerp(FP[i + 1], sm(f - i));
  {
    const n2 = lo
        ? 0
        : Math.sin(x * 0.13 + z * 0.07 + 1.7) * Math.cos(z * 0.11 - x * 0.05) +
          0.5 * Math.sin(x * 0.21 - z * 0.17),
      t2 = Math.min(1, Math.max(0, 0.5 + n2 * 0.45));
    c.lerp(t2 > 0.5 ? GMEAD : GDRY, Math.min(0.7, Math.abs(t2 - 0.5) * 1.4));
    const n3 = Math.sin(x * 0.043 - z * 0.061 + 0.5) * Math.cos(x * 0.037 + z * 0.052);
    if (n3 > 0.35) c.lerp(GDARK, Math.min(0.5, (n3 - 0.35) * 1.2));
    else if (n3 < -0.55) c.lerp(GSAND, Math.min(0.4, (-0.55 - n3) * 1.2));
    c.multiplyScalar(1 + (lo ? 0 : 0.1) * Math.sin(x * 0.31 + z * 0.23) * Math.cos(x * 0.17 - z * 0.29));
  }
  return c.lerp(LAWN, sm(Math.min(1, Math.max(0, (40 - Math.hypot(x, z)) / 18))));
}
// large biome zones (1-3 km across) laid over the local ground colours: lush, dry, dark forest, rocky, clay
const BZC = {
  lush: new THREE.Color(0x5fb34a),
  dry: new THREE.Color(0xb59a45),
  dark: new THREE.Color(0x1f5d34),
  rock: new THREE.Color(0x8a8068),
  clay: new THREE.Color(0xa86a3c),
};
const bzc = (v, a, b) => Math.min(b, Math.max(a, v));
function bigZone(x, z, c) {
  const a = Math.sin(x * 0.0021 + 0.7) * Math.cos(z * 0.0017 + 1.9) + 0.6 * Math.sin((x - z) * 0.003 + 3.1),
    b = Math.sin(z * 0.0019 - 0.4) * Math.cos(x * 0.0023 + 2.2) + 0.6 * Math.cos((x + z) * 0.0027 + 1.2),
    d = Math.sin(x * 0.0049 + z * 0.0031 + 0.3) * Math.sin(z * 0.0053 - x * 0.0027 + 1.1),
    fd = sm(bzc((Math.hypot(x, z) - 60) / 200, 0, 1));
  if (fd <= 0) return c;
  c.lerp(BZC.lush, bzc((a - 0.3) * 1.2, 0, 0.55) * fd);
  c.lerp(BZC.dry, bzc((-a - 0.3) * 1.2, 0, 0.6) * fd);
  c.lerp(BZC.dark, bzc((b - 0.35) * 1.3, 0, 0.6) * fd);
  c.lerp(BZC.rock, bzc((-b - 0.45) * 1.3, 0, 0.5) * fd);
  c.lerp(BZC.clay, bzc((d - 0.55) * 2, 0, 0.5) * fd);
  return c;
}
// pastel pass: 30% less saturation and a slight lift, so no field reads as acid green or bright orange
const PSTW = new THREE.Color(0xf2efe2),
  PSTG = new THREE.Color();
function floorCol(x, z, lo) {
  const c = bigZone(x, z, floorColBase(x, z, lo)),
    l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  c.lerp(PSTG.setRGB(l, l, l), 0.3);
  return c.lerp(PSTW, 0.1);
}
const col = new Float32Array(P.count * 3);
for (let i = 0; i < P.count; i += 3) {
  const j = 0.92 + R() * 0.16;

  for (let k = 0; k < 3; k++) {
    const c = floorCol(P.getX(i + k), P.getZ(i + k)).multiplyScalar(j);
    c.toArray(col, (i + k) * 3);
  }
}
g.setAttribute("color", new THREE.BufferAttribute(col, 3));
// (Lambert: the light is worked out at the corners only; they are not shared between triangles, so it still looks faceted)
const GMAT = new THREE.MeshLambertMaterial({
  // (WebGL 2 needs no extension for the slopes given to a texture read in fldC)
  color: 0x969696, // original 0xa8a8a8; darkened to 0x727272, then lightened in two steps
  vertexColors: true,
  // the ground is drawn after the houses and roads (GORD), so its pixels under them are skipped by the depth test; the
  // small offset keeps it behind things that lie exactly on it
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});
let GORD = 0.5; // renderOrder of the ground meshes
// the flight ground (25j-flight-ground.js): size of the picture in pixels,
const GRES = { value: new THREE.Vector2(1, 1) },
  // flight ground: the light of the time of day / rain (25d envUpd)
  GENV = { value: new THREE.Vector3(1, 1, 1) },
  // the haze (user, 1.1.2027: "dark as in polya-flight, ours is light and dazzles"): its blue-grey by day. It is the fog of three.js alone, for
  // land, houses, trees and pictures alike: in flight from 150 to 2250 m (stream, 02), on foot FAR.F0 to F1 (25x); before, the land and the
  // pictures got a pale green and white of their own on top, and a picture was paler than the real house
  HAZE = 0x7c8fac;
var FARG = null;
// on foot and in the car: the same fields, furrows and dirt roads as from the plane (fldC, 17b-fields.js); the vertex
// colours are used only for the river's bed. The far ground gets paler
GMAT.onBeforeCompile = (sh) => {
  fldInit();
  sh.uniforms.uB = FLD.uB;
  sh.uniforms.uN = FLD.uN;
  sh.uniforms.uAt = FLDT.at;
  sh.uniforms.uNz = FLDT.nz;
  sh.uniforms.uT = WTU;
  sh.uniforms.uSM = TSH.uM;
  sh.uniforms.uSC4 = TSH.uC;
  sh.uniforms.uSE4 = TSH.uE;
  hillU(sh);
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec2 vGP;varying float vGD,vNz;uniform sampler2D uNz;uniform float uT;")
    // the light by the slope of the hill (17d-hills.js)
    .replace(
      "#include <beginnormal_vertex>",
      "#include <beginnormal_vertex>\nvec2 hP=(modelMatrix*vec4(position,1.)).xz;objectNormal=normalize(objectNormal+vec3(hillAt(hP-vec2(12.,0.))-hillAt(hP+vec2(12.,0.)),0.,hillAt(hP-vec2(0.,12.))-hillAt(hP+vec2(0.,12.)))/24.);",
    )
    .replace(
      "#include <project_vertex>",
      "#include <project_vertex>\nvGP=(modelMatrix*vec4(transformed,1.)).xz;vGD=length(mvPosition.xyz);vNz=smoothstep(.56,.9,texture2D(uNz,vGP*.00182+vec2(.41-.004*uT,.061)).r);", // (the shadows of clouds)
    );
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec2 vGP;varying float vGD,vNz;\n#define FURW 72.\n" + FLDGL)
    .replace(
      "#include <color_fragment>",
      "vec2 gF=max(fwidth(vGP),.004);vec3 gC=.8*fldC(vGP,gF);if(abs(vGP.x-288.)<200.)gC=mix(gC,diffuseColor.rgb*vColor,in1(" +
        (RHW + RBK - 0.3).toFixed(1) +
        "-rvD(vGP),max(gF.x,1.)));diffuseColor.rgb=gC;",
    );
};

// crashed ship
const ship = new THREE.Group();
const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2, 6, 7), M(0xb9c2d6));
hull.rotation.z = 1.25;
hull.position.y = 1.2;
ship.add(hull);
const nose = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.4, 7), M(0xff7a59));
nose.rotation.z = 1.25 - Math.PI;
nose.position.set(-3.2, 1.9, 0);
ship.add(nose);
for (const s of [-1, 1]) {
  const f = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 1.8), M(0x7a5af0));
  f.position.set(1.6, 1, s * 1.9);
  f.rotation.x = s * 0.4;
  ship.add(f);
}
ship.position.set(-42, 0, -38);
scene.add(ship);

// player
const pl = new THREE.Group();
const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.6), M(0xffcf5a));
body.position.y = 1;
pl.add(body);
const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), M(0xffe0c0));
head.position.y = 2;
pl.add(head);
const visor = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.25, 0.3), M(0x2a1b45));
visor.position.set(0, 2.05, 0.35);
pl.add(visor);
for (const s of [-1, 1]) {
  const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.3), M(0x5a3fa0));
  l.position.set(s * 0.25, 0.25, 0);
  pl.add(l);
}
const WSC = new THREE.Scene();
WSC.add(new THREE.HemisphereLight(0xfff0f8, 0x6a4a8a, 1.05));
const WLD = new THREE.DirectionalLight(0xffe2b0, 0.9);
WLD.position.set(3, 5, 2);
WSC.add(WLD);
const WCAM = new THREE.PerspectiveCamera(70, 1, 0.05, 50);
const tool = new THREE.Group();
tool.position.set(0.65, 1.2, 0.2);
const th = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.2), M(0x6b4a3a));
th.position.z = 0.6;
tool.add(th);
const tb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.2), M(0x9aa0b5));
tb.position.z = 1.2;
tool.add(tb);
WSC.add(tool);
tool.position.set(0.45, -0.4, -0.5);
tool.rotation.y = Math.PI;
tool.scale.setScalar(0.6);
pl.visible = false;
pl.position.set(-1009, 0, -71.5);
scene.add(pl);

// resources
const nodes = [],
  obstacles = [];
// removes every element that matches, in one pass and in place (other code keeps references to these arrays).
// splice() inside a loop moved the whole list once per removed element: a village leaving view froze a frame
function arrDrop(a, f) {
  let j = 0;
  for (let i = 0; i < a.length; i++) {
    const v = a[i];
    if (!f(v)) a[j++] = v;
  }
  const n = a.length - j;
  a.length = j;
  return n;
}

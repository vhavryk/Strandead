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
scene.fog = new THREE.Fog(0x9fd8ff, 30, 100);
const cam = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.35, 105);
scene.add(cam);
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
const GMAT = new THREE.MeshPhongMaterial({
  color: 0x969696, // original 0xa8a8a8; darkened to 0x727272, then lightened in two steps
  vertexColors: true,
  flatShading: true,
  shininess: 0,
  // the ground is drawn after the houses and roads (GORD), so its pixels under them are skipped by the depth test; the
  // small offset keeps it behind things that lie exactly on it
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});
let GORD = 0.5; // renderOrder of the ground meshes
const GFU = { value: 0 },
  // flight: the ground point of each pixel is found by casting the camera ray onto the plane y=0 in the fragment
  // shader (full precision), not from the interpolated world position (phones interpolate it too coarsely, which
  // made field edges jagged and fields change colour while flying); also puts the far plane and the chunks on one grid
  GIVP = { value: new THREE.Matrix4() },
  GRES = { value: new THREE.Vector2(1, 1) },
  // flight ground: the light of the time of day / rain (25d envUpd) and the horizon haze colour (= the fog's, flyFx)
  GENV = { value: new THREE.Vector3(1, 1, 1) },
  GHZ = { value: new THREE.Color(0xedf5f9) };
var FARG = null;
GMAT.defines = GMAT.defines || {};
GMAT.onBeforeCompile = (sh) => {
  sh.uniforms.uFly = GFU;
  sh.uniforms.uIVP = GIVP;
  sh.uniforms.uRes = GRES;
  sh.uniforms.uEnv = GENV;
  sh.uniforms.uHz = GHZ;
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
    .replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;",
    );
  sh.fragmentShader = sh.fragmentShader
    .replace(
      "#include <common>",
      `#include <common>
varying vec3 vWP;uniform float uFly;uniform mat4 uIVP;uniform vec2 uRes;uniform vec3 uEnv;uniform vec3 uHz;
vec2 gndP(){vec2 n=gl_FragCoord.xy/uRes*2.-1.;vec4 a=uIVP*vec4(n,-1.,1.),b=uIVP*vec4(n,1.,1.);a/=a.w;b/=b.w;vec3 d=b.xyz-a.xyz;return d.y<-1e-6?a.xz+d.xz*(-a.y/d.y):vWP.xz;}
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 cellC(vec2 c){float rr=h1(c);vec3 col;
 if(rr<.30)col=vec3(.40,.54,.28);else if(rr<.42)col=vec3(.27,.40,.21);else if(rr<.54)col=vec3(.45,.55,.30);else if(rr<.72)col=vec3(.70,.58,.30);else if(rr<.80)col=vec3(.50,.41,.24);else if(rr<.89)col=vec3(.72,.65,.40);else if(rr<.95)col=vec3(.31,.42,.22);else{col=vec3(.42,.53,.29);}
 return col*(.97+.08*h1(c+7.));}
vec3 fieldCol(vec2 p,float fw){
 float S=190.;vec2 q=p/S,ip=floor(q),fp=fract(q);float d1=9.,d2=9.;vec2 c1=vec2(0.),c2=vec2(0.),r1=vec2(0.);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));vec2 r=g+h2(ip+g)*.8+.1-fp;float d=dot(r,r);
  if(d<d1){d2=d1;c2=c1;d1=d;c1=ip+g;r1=r;}else if(d<d2){d2=d;c2=ip+g;}}
 float ed=(sqrt(d2)-sqrt(d1))*S*.5;
 // edge anti-aliasing: within one screen pixel of a cell border (measured with fwidth of the edge distance, so it is
 // sharp along the view and only one pixel wide) blend in the neighbour cell's colour, so far fields neither flicker nor blur
 float ew=max(fwidth(ed),.001);vec3 col=mix(cellC(c1),cellC(c2),.5*(1.-smoothstep(0.,ew,ed)));col*=1.03+.05*sin(p.x*.021+c1.x)*sin(p.y*.018+c1.y);
 col=min(col,vec3(.78));float cd=sqrt(d1);float ang=h1(c1+3.)*6.2832;col*=1.02-.02*smoothstep(0.,.62,cd)+.03*dot(-r1,vec2(cos(ang),sin(ang)));
 float hb=h1(c1+c2);float hed=step(hb,.65);float bw=mix(.2,.38,hed);float aa=max(ew*.7,.05);float e=(1.-smoothstep(bw-aa,bw+aa,ed))*min(1.,bw*1.5/aa);
 col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,.8);
 return mix(col,vec3(.30,.47,.28),1.-smoothstep(22.,40.,length(p)));}`,
    )
    .replace(
      "#include <color_fragment>",
      "#include <color_fragment>\nvec3 fFc=vec3(0.);float fRm=1.;\n#ifdef FLYF\nif(uFly>.5){vec2 gp=gndP();fFc=fieldCol(gp,length(fwidth(gp)));fFc=mix(fFc,vec3(.53,.58,.35),.6*smoothstep(1200.,2100.,length(vViewPosition)));fRm=0.;diffuseColor.rgb=mix(fFc*vec3(1.23,1.33,1.38)*diffuse,diffuseColor.rgb,fRm);}\n#endif\n",
    )
    .replace(
      "#include <tonemapping_fragment>",
      "#ifdef FLYF\nif(uFly>.5){gl_FragColor.rgb=mix(mix(gl_FragColor.rgb,vec3(.66,.76,.58)*uEnv,.4),gl_FragColor.rgb,fRm);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.78,.87,.7)*uEnv,.45*smoothstep(1100.,1900.,length(vViewPosition)));gl_FragColor.rgb=mix(gl_FragColor.rgb,uHz,.8*smoothstep(1500.,2250.,length(vViewPosition)));}\n#else\n{gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.66,.76,.58),.4*smoothstep(25.,95.,length(vViewPosition)));}\n#endif\n#include <tonemapping_fragment>",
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

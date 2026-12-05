const $ = (id) => document.getElementById(id),
  R = Math.random;
var SIGNS = true,
  TURNS = true,
  STOPS = false,
  WS = { on: 0, last: 0, fr: [], r: 0, u: 0, t0: 0, box: null, shown: 0 };
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd8ff);
scene.fog = new THREE.Fog(0x9fd8ff, 30, 100);
const cam = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.35, 105);
scene.add(cam);
var AQS = 1,
  AQE = 0,
  AQN = 0,
  AQC = 0;
const ren = new THREE.WebGLRenderer({ antialias: true });
ren.setPixelRatio(Math.min(devicePixelRatio, 2));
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
  UG = -140;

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
function floorCol(x, z, lo) {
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
  color: 0xa8a8a8,
  vertexColors: true,
  flatShading: true,
  shininess: 0,
});
const GFU = { value: 0 };
var FARG = null;
GMAT.onBeforeCompile = (sh) => {
  sh.uniforms.uFly = GFU;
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
varying vec3 vWP;uniform float uFly;
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 fieldCol(vec2 p){
 float S=190.;vec2 q=p/S,ip=floor(q),fp=fract(q);float d1=9.,d2=9.;vec2 c1=vec2(0.),c2=vec2(0.);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));vec2 r=g+h2(ip+g)*.8+.1-fp;float d=dot(r,r);
  if(d<d1){d2=d1;c2=c1;d1=d;c1=ip+g;}else if(d<d2){d2=d;c2=ip+g;}}
 float fw=length(fwidth(p));float rr=h1(c1);vec3 col;bool forest=false;
 if(rr<.30)col=vec3(.42,.65,.20);else if(rr<.46)col=vec3(.38,.62,.19);else if(rr<.58)col=vec3(.52,.72,.25);else if(rr<.80)col=vec3(.86,.62,.20);else if(rr<.89)col=vec3(.90,.76,.36);else if(rr<.95)col=vec3(.36,.60,.18);else{col=vec3(.46,.68,.22);}
 col*=.92+.16*h1(c1+7.);col*=1.+.14*sin(p.x*.021+c1.x)*sin(p.y*.018+c1.y)+.1*(h1(c1+5.)-.5)*sin(dot(p,vec2(.013,.009)));
 if(!forest){float ang=h1(c1+3.)*3.14159;float s2=dot(p,vec2(cos(ang),sin(ang)));float amp=.025*(1.-smoothstep(.6,2.5,fw));col*=1.+amp*sin(s2*6.2832/(9.+h1(c1+9.)*6.));}
 float ed=(sqrt(d2)-sqrt(d1))*S*.5;float hb=h1(c1+c2);float hed=step(hb,.65);float bw=mix(.25,.55,hed);float aa=max(fw,.25);float e=1.-smoothstep(bw-aa,bw+aa,ed);
 vec3 bc=mix(vec3(.66,.58,.40),vec3(.34,.54,.20),hed);col=mix(col,bc,e);
 return mix(col,vec3(.227,.561,.243),1.-smoothstep(22.,40.,length(p)));}`,
    )
    .replace(
      "#include <color_fragment>",
      "#include <color_fragment>\nif(uFly>.5){vec3 fc=fieldCol(vWP.xz);float rm=smoothstep(-.02,-.35,vWP.y)*step(-2.,vWP.y);diffuseColor.rgb=mix(fc*diffuse*.72,diffuseColor.rgb,rm);}",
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

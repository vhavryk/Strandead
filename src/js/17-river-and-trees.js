// ---- river (with a bridge on the east road), surface-matched trees ----
var RHW = 9,
  RIVOK = false;
function RX(z) {
  return 288 + 50 * Math.sin(z / 160) + 20 * Math.sin(z / 60);
}
function dRX(z) {
  return (50 / 160) * Math.cos(z / 160) + (20 / 60) * Math.cos(z / 60);
}
function riverDist(x, z) {
  return Math.abs(x - RX(z)) / Math.sqrt(1 + dRX(z) * dRX(z));
}
function onBridge(x, z) {
  const zb = Math.round(z / 992) * 992;
  return Math.abs(z - zb) < 9 && Math.abs(x - RX(zb)) < 24;
}
function inWater(x, z) {
  return RIVOK && riverDist(x, z) < RHW + 1 && !onBridge(x, z);
}
function riverDepth(x, z) {
  const d = riverDist(x, z);
  if (d >= RHW + 3) return 0;
  if (d > RHW) return 1.04 * (1 - (d - RHW) / 3);
  return 1.6 - 0.56 * (d / RHW) * (d / RHW);
}
const SANDC = new THREE.Color(0xc9b27e),
  BEDC = new THREE.Color(0x3f5f52),
  WTU = { value: 0 },
  WHU = { value: 11.5 },
  // river water: own lightweight shader (unlit + one specular highlight); the Phong version cost ~1/3 of the frame
  // on the phone when the river filled the screen
  WATERM = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    transparent: true,
    depthWrite: false,
    fog: true,
    vertexShader: `varying vec3 vWP;
#include <fog_pars_vertex>
void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `varying vec3 vWP;uniform float uT,uHW;
#include <fog_pars_fragment>
float rx(float z){return 288.+50.*sin(z/160.)+20.*sin(z/60.);}
vec2 wg(vec2 p){float A=p.x*.31+uT*1.3,B=p.y*.27-uT*1.1,C=p.x*.73-p.y*.61+uT*2.1,cc=cos(C);
 return vec2(.31*cos(A)*cos(B)+.438*cc,-.27*sin(A)*sin(B)-.366*cc);}
void main(){
float sl=sqrt(1.+pow(50./160.*cos(vWP.z/160.)+20./60.*cos(vWP.z/60.),2.));
float t=clamp(abs(vWP.x-rx(vWP.z))/(uHW*sl),0.,1.);
vec3 deep=vec3(.07,.30,.42),mid=vec3(.16,.52,.62),sh=vec3(.38,.74,.72);
vec3 wc=mix(deep,mid,smoothstep(0.,.55,t));wc=mix(wc,sh,smoothstep(.55,.9,t));
float fo=smoothstep(.86,.97,t)*(.55+.45*sin(vWP.z*.9+uT*2.+2.*sin(vWP.x*.53+vWP.z*.47-uT*1.7)));
wc=mix(wc,vec3(.93,.97,.96),clamp(fo,0.,1.)*.8);
vec2 g=wg(vWP.xz);vec3 n=normalize(vec3(-g.x*.22,1.,-g.y*.22));
vec3 L=normalize(vec3(.45,.8,.35)),V=normalize(cameraPosition-vWP);
wc*=.9+.25*dot(n,L);
wc+=vec3(1.,.95,.85)*pow(max(dot(reflect(-L,n),V),0.),60.)*.7;
float al=mix(.92,.6,smoothstep(.4,1.,t));al=max(al,fo*.85);al*=1.-smoothstep(.985,1.,t);
gl_FragColor=vec4(wc,al);
#include <fog_fragment>
}`,
  });
WATERM.uniforms.uT = WTU;
WATERM.uniforms.uHW = WHU;
const WATERF = new THREE.MeshLambertMaterial({
  color: 0x2f7f9c,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
});
function buildRiver(ch) {
  const x0 = ch.cx * CS,
    z0 = ch.cz * CS;
  let lo = 1e9,
    hi = -1e9;
  for (let z = z0 - 4; z <= z0 + CS + 4; z += 4) {
    const x = RX(z);
    lo = Math.min(lo, x);
    hi = Math.max(hi, x);
  }
  if (hi + RHW + 8 < x0 || lo - RHW - 8 > x0 + CS) return;
  const pts = [];
  for (let z = z0 - 2; z <= z0 + CS + 2; z += 2) {
    const x = RX(z),
      hw = (RHW + 2.5) * Math.sqrt(1 + dRX(z) * dRX(z));
    pts.push([x - hw, x + hw, z]);
  }
  const v = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i],
      b = pts[i + 1];
    v.push(
      a[0],
      -0.28,
      a[2],
      b[0],
      -0.28,
      b[2],
      b[1],
      -0.28,
      b[2],
      a[0],
      -0.28,
      a[2],
      b[1],
      -0.28,
      b[2],
      a[1],
      -0.28,
      a[2],
    );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(v), 3));
  g.computeVertexNormals();
  ch.wm = new THREE.Mesh(g, FLYING ? WATERF : WATERM);
  if (FLYING) ch.wm.position.y = 0.6;
  ch.grp.add(ch.wm);
  ch.wg = g;
}
(function () {
  const b = G();
  A(b, Bx(48, 1.2, 15), 0x9aa0ab, 0, -0.55, 0);
  A(b, Bx(48, 0.5, 0.6), 0x6a7280, 0, 0.45, 7.4);
  A(b, Bx(48, 0.5, 0.6), 0x6a7280, 0, 0.45, -7.4);
  for (const x of [-18, -6, 6, 18]) A(b, Cy(0.9, 0.9, 3, 8), 0x8a909b, x, -1.4, 0);
  b.position.set(288, 0, 0);
  scene.add(b);
})();
const RL = { x: -1009, z: -1.5 };
function riverGuard() {
  if (!RIVOK) return;
  if (DRIVE) {
    const V = VAN;
    if (inWater(V.x, V.z)) {
      V.x = RL.x;
      V.z = RL.z;
      V.v *= 0.3;
      V.g.position.set(V.x, 0, V.z);
      V.ob.x = V.x;
      V.ob.z = V.z;
    } else {
      RL.x = V.x;
      RL.z = V.z;
    }
    pl.position.set(V.x, 0, V.z);
  } else {
    const p = pl.position;
    if (inWater(p.x, p.z)) {
      p.x = RL.x;
      p.z = RL.z;
    } else {
      RL.x = p.x;
      RL.z = p.z;
    }
  }
}
RIVOK = true;
function zoneOf(x, z) {
  const c = floorColBase(x, z), // trees keep following the original local zones
    L = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
  return { y: Math.max(0, Math.min(1, (c.r - 0.45) * 3)), d: Math.max(0, Math.min(1, (0.55 - L) * 5)) };
}
function pickTree(x, z) {
  const q = zoneOf(x, z);
  let l;
  if (q.y > 0.55) l = [...NA, ...NA, ...NG, NC[0]];
  else if (q.d > 0.5) l = [...NC, ...NC, NG[2]];
  else l = [...NG, ...NG, NC[0], NC[1]];
  // (picked from the position: the same tree every time, and the plane shows the same one, 25k-flight-trees.js)
  const v = Math.sin(x * 41.37 + z * 17.93 + 2.1) * 43758.5453;
  return l[Math.floor((v - Math.floor(v)) * l.length)];
}
// the zone's tint (d, y in quarters) as colour; treeTint: of a tree at x, z
function zoneTint(d, y) {
  const dd = d / 4,
    yy = y / 4,
    r = 1 - dd * 0.45,
    g = 1 - dd * 0.2,
    b = 1 - dd * 0.4;
  return [r + (1 - r) * yy, g + (0.92 - g) * yy, b + (0.45 - b) * yy];
}
const _tt = new THREE.Color();
function treeTint(x, z) {
  const q = zoneOf(x, z);
  return _tt.setRGB(...zoneTint(Math.round(q.d * 4), Math.round(q.y * 4))).getHex();
}
const TINTC = new Map();
function tintObj(o, x, z) {
  const q = zoneOf(x, z),
    d = Math.round(q.d * 4),
    y = Math.round(q.y * 4);
  if (!d && !y) return;
  o.traverse((m) => {
    if (!m.isMesh) return;
    const one = !Array.isArray(m.material),
      mats = one ? [m.material] : m.material;
    const out = mats.map((mt) => {
      const key = mt.uuid + "_" + d + "_" + y;
      let t = TINTC.get(key);
      if (!t) {
        t = mt.clone();
        const yy = y / 4;
        t.color.setRGB(...zoneTint(d, y));
        if (t.emissive) t.emissive.setRGB(0.22 * yy, 0.2 * yy, 0);
        t.needsUpdate = true;
        TINTC.set(key, t);
      }
      return t;
    });
    m.material = one ? out[0] : out;
  });
}
const WFP = {
  farm1: [
    [0, 0],
    [14, -8],
    [-6, 15],
  ],
  farm2: [
    [0, 0],
    [-13, 9],
    [11, 13],
  ],
  farm3: [
    [0, 0],
    [15, -6],
  ],
  farm4: [
    [0, 0],
    [-12, -10],
  ],
};
function buildFarm(g, id) {
  const L = WFP[id];
  L.forEach((p, i) => {
    const o = mkTurbine(1 + i * 0.06);
    o.position.set(p[0], 0, p[1]);
    o.rotation.y = -0.6 + i * 0.15;
    g.add(o);
    obstacles.push({ x: g.position.x + p[0], z: g.position.z + p[1], r: 1.6, c: "poi:" + id });
  });
}
function buildTower(g) {
  g.add(mkWaterTower());
  obstacles.push({ x: g.position.x, z: g.position.z, r: 3.8, c: "poi:tower" });
}

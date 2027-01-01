// ---- hills between the roads (31.12.2026, the user: "the waves of the ground from polya-flight, but half as high") ----
// The world itself stays flat: places, paths, shots, collisions and saves know nothing of the hills (y = 0). The graphics chip lifts
// everything that stands on the ground by the height of the hill under it: a few lines in three.js's own vertex code
// (project_vertex), the height read from a small texture (HILL.tx, 256 x 256 points 20 m apart round the hero, up to 2.2 km). So trees,
// stones, people, aliens, shadows, cars and sparks lie on the slope by themselves, and the camera is lifted by the same (hillCam).
//   HRIG (a define of the material): the thing is lifted as a whole by the height at its middle (trees, drones, wind turbines);
//   without it each corner goes by the height under it. HUP: lifted by HILL.lift (the plane). HSKY: never (sky, sun, clouds).
// hillY(x, z) = the height for the program itself (the camera, words over the aliens, name tags). Flat stay: the roads (30 m to each side),
// towns, villages, parks, all places of the story, the river and its banks; from there the land rises within 150 m.
// In rooms, on the pictures of the far trees and for the things in the hands the hills are off (HUN.uHC.value.z = 0).
const HILL = { G: 20, N: 256, RAMP: 150, K: 0.5, on: false, a: null, h: null, id: null, tx: null, city: null, st: null, ci: 1e9, cj: 1e9, lift: 0, c: 0, tilt: 0 };
const HUN = { uHT: { value: null }, uHC: { value: new THREE.Vector4(0, 0, 0, 0) } }; // uHC: the middle x, z; 1 = on; the plane's lift
const hillU = (sh) => {
  sh.uniforms.uHT = HUN.uHT;
  sh.uniforms.uHC = HUN.uHC;
};
const HILLGL = `uniform highp sampler2D uHT;uniform highp vec4 uHC;
float hillAt(vec2 p){if(uHC.z==0.)return 0.;vec2 d=abs(p-uHC.xy);return uHC.z*texture2D(uHT,p/${(20 * 256).toFixed(1)}+${(0.5 / 256).toFixed(8)}).r*(1.-smoothstep(2200.,2500.,max(d.x,d.y)));}`;
{
  // every material of three.js gets the two values and the code; those with a change of their own call hillU themselves
  THREE.Material.prototype.onBeforeCompile = function (sh) {
    if (sh.uniforms) {
      sh.uniforms.uHT = HUN.uHT;
      sh.uniforms.uHC = HUN.uHC;
    }
  };
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex += "\n#ifndef HSKY\n" + HILLGL + "\n#endif";
  C.project_vertex = `vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
mvPosition=instanceMatrix*mvPosition;
#endif
#ifndef HSKY
#ifdef HUP
float hillO=uHC.w;
#else
#ifdef HRIG
#ifdef USE_INSTANCING
float hillO=hillAt((modelMatrix*instanceMatrix[3]).xz);
#else
float hillO=hillAt(modelMatrix[3].xz);
#endif
#else
float hillO=hillAt((modelMatrix*mvPosition).xz);
#endif
#endif
#endif
mvPosition=modelViewMatrix*mvPosition;
#ifndef HSKY
mvPosition.xyz+=hillO*viewMatrix[1].xyz;
#endif
gl_Position=projectionMatrix*mvPosition;`;
  const S = THREE.ShaderLib.sprite;
  S.vertexShader = S.vertexShader.replace("vec2 scale;", "mvPosition.xyz+=hillAt(modelMatrix[3].xz)*viewMatrix[1].xyz;\nvec2 scale;");
  // what is in view: the ball round a thing goes up with it and is a little bigger
  const B = new THREE.Sphere();
  THREE.Frustum.prototype.intersectsObject = function (o) {
    const g = o.geometry;
    if (g.boundingSphere === null) g.computeBoundingSphere();
    B.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
    if (HUN.uHC.value.z) {
      const h = B.radius < 60 ? hillY(B.center.x, B.center.z) : 18;
      B.center.y += h;
      B.radius += Math.min(20, B.radius * 0.35);
    }
    return this.intersectsSphere(B);
  };
}
// a copy of the materials of o with one of the words above
const HMAT = new Map();
function hillKind(o, w) {
  const f = (m) => {
    const k = m.uuid + w;
    let q = HMAT.get(k);
    if (!q) {
      q = m.clone();
      q.defines = Object.assign({}, m.defines, { [w]: 1 });
      q._kp = 1; // (shared by all: never freed with a place, 24)
      HMAT.set(k, q);
    }
    return q;
  };
  o.traverse((m) => {
    if (m.material && !(m.material.defines && m.material.defines[w])) m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material);
  });
  return o;
}
// how far from x, z the nearest flat thing is (0 or less: on it), at most RAMP
function hillGap(x, z) {
  const R = HILL.RAMP,
    d992 = (v) => Math.abs(v - Math.round(v / 992) * 992);
  // the roads of the lattice and the places on it (villages, parks: 992 m apart, two lattices)
  let d = Math.min(R, d992(z) - 30, d992(x - 496) - 30, Math.hypot(d992(x), d992(z)) - 108, Math.hypot(d992(x - 496), d992(z - 496)) - 108);
  if (d <= 0) return 0;
  d = Math.min(d, riverDist(x, z) - RHW - 26, lakeD(x, z) - 60); // (a lake: also under the corners of its far net, 17e)
  for (const q of HILL.st) {
    const a = Math.abs(x - q[0]) - q[2];
    if (a >= d) continue;
    d = Math.min(d, Math.hypot(x - q[0], z - q[1]) - q[2]);
    if (d <= 0) return 0;
  }
  const C = HILL.city,
    i = Math.round(x / HILL.G) - C.i0,
    j = Math.round(z / HILL.G) - C.j0;
  if (i >= 0 && j >= 0 && i < C.w && j < C.h) d = Math.min(d, C.a[j * C.w + i]);
  return Math.max(0, d);
}
// the height at a point of the 20 m net: the formula of polya-flight, half as high (1 to 37 m)
function hillRaw(x, z) {
  const d = hillGap(x, z) / HILL.RAMP;
  if (d <= 0) return 0;
  const { sin, cos } = Math;
  return (
    d * d * (3 - 2 * d) * HILL.K *
    (17 + 8 * sin(0.008 * x + 0.004 * z) + 4 * cos(0.011 * z - 0.005 * x) + 3 * sin(0.017 * x + 0.01 * z) +
      43 * (0.5 + 0.5 * cos(0.002 * x - 0.0017 * z + 2.8)) * (0.5 + 0.5 * cos(0.004 * z + 0.002 * x)))
  );
}
// how steep the land is there: metres up a metre, 0 to 0.34 (0.1 = 6 degrees)
function hillSlope(x, z) {
  return HILL.city ? Math.hypot(hillRaw(x + 6, z) - hillRaw(x - 6, z), hillRaw(x, z + 6) - hillRaw(x, z - 6)) / 12 : 0;
}
function hillInit() {
  if (HILL.tx || !ren.capabilities.isWebGL2 || !THREE.DataUtils) return;
  // places that are not on the lattice: x, z, how far the land is flat
  HILL.st = POIS.filter((p) => !p.wt && !/in$/.test(p.id) && !/^(vil|park)/.test(p.id)).map((p) => [p.x, p.z, (p.fr || p.r || 0) + (p.id == "runway" ? 130 : 45)]);
  HILL.st.push([0, 0, 60]);
  for (const p of PARKS) HILL.st.push([p[1], p[2], 105]);
  // the streets of the city: the distance to the nearest one, for each point of the net
  const G = HILL.G,
    m = HILL.RAMP + 60;
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  const L = [...RCELL.keys()].map((k) => k.split(",").map((v) => v * RC));
  for (const [x, z] of L) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (z0 = Math.min(z0, z)), (z1 = Math.max(z1, z));
  const C = (HILL.city = { i0: Math.floor((x0 - m) / G), j0: Math.floor((z0 - m) / G), w: 0, h: 0, a: null });
  C.w = Math.ceil((x1 + m) / G) - C.i0 + 1;
  C.h = Math.ceil((z1 + m) / G) - C.j0 + 1;
  C.a = new Float32Array(C.w * C.h).fill(HILL.RAMP);
  const n = Math.ceil(m / G);
  for (const [x, z] of L) {
    const a = Math.round(x / G) - C.i0,
      b = Math.round(z / G) - C.j0;
    for (let j = Math.max(0, b - n); j <= Math.min(C.h - 1, b + n); j++)
      for (let i = Math.max(0, a - n); i <= Math.min(C.w - 1, a + n); i++) {
        const d = Math.hypot((i + C.i0) * G - x, (j + C.j0) * G - z) - 34,
          o = j * C.w + i;
        if (d < C.a[o]) C.a[o] = d;
      }
  }
  const N = HILL.N;
  HILL.a = new Float32Array(N * N);
  HILL.h = new Uint16Array(N * N);
  FLD.m.clear(); // (which pines are bent follows from the slopes)
  HILL.id = new Int32Array(N * N * 2).fill(1 << 30); // which point of the net each place holds now
  const t = (HILL.tx = new THREE.DataTexture(HILL.h, N, N, THREE.RedFormat, THREE.HalfFloatType));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  HUN.uHT.value = t;
  hillUpd();
}
// the net goes with the hero: the points that came into it are worked out (256 for each 20 m), the texture is sent anew
function hillUpd() {
  if (!HILL.tx) return;
  const G = HILL.G,
    N = HILL.N,
    ci = Math.round(pl.position.x / G),
    cj = Math.round(pl.position.z / G);
  if (ci === HILL.ci && cj === HILL.cj) return;
  HILL.ci = ci;
  HILL.cj = cj;
  HUN.uHC.value.x = ci * G;
  HUN.uHC.value.y = cj * G;
  let k = 0;
  const I = HILL.id,
    m = N - 1;
  for (let j = cj - N / 2; j < cj + N / 2; j++)
    for (let i = ci - N / 2; i < ci + N / 2; i++) {
      const o = (j & m) * N + (i & m);
      if (I[2 * o] === i && I[2 * o + 1] === j) continue;
      I[2 * o] = i;
      I[2 * o + 1] = j;
      const h = hillRaw(i * G, j * G);
      HILL.a[o] = h;
      HILL.h[o] = h ? THREE.DataUtils.toHalfFloat(h) : 0;
      k++;
    }
  if (k) HILL.tx.needsUpdate = true;
}
// the height of the land at x, z
function hillY(x, z) {
  if (!HILL.tx) return 0;
  const G = HILL.G,
    N = HILL.N,
    m = N - 1,
    a = Math.floor(x / G),
    b = Math.floor(z / G),
    s = x / G - a,
    t = z / G - b;
  if (Math.abs(a - HILL.ci) > N / 2 - 2 || Math.abs(b - HILL.cj) > N / 2 - 2) return 0;
  const A = HILL.a,
    j = (b & m) * N,
    q = ((b + 1) & m) * N,
    i = a & m,
    p = (a + 1) & m;
  return (A[j + i] * (1 - s) + A[j + p] * s) * (1 - t) + (A[q + i] * (1 - s) + A[q + p] * s) * t;
}
// a point of the world on the screen (the words of the damage, name tags): p.project(cam) with the hill under it
function hillProj(p) {
  if (HILL.on) p.y += hillY(p.x, p.z);
  return p.project(cam);
}
// before the world is drawn: hills on or off, the camera goes up with the land and looks a little up or down the slope; in the plane:
// the plane and the camera ride over the hills, low all of their height, at 150 m a third of it
function hillCam(dt) {
  hillUpd();
  const U = HUN.uHC.value,
    p = cam.position,
    on = !!HILL.tx && !INSIDE && p.y > -100;
  HILL.on = on;
  U.z = on ? 1 : 0;
  HILL.c = 0;
  if (!on) return;
  if (FLYING && FLY.m) {
    const q = FLY.m.position,
      f = FLY.m.rotation.y,
      sx = Math.sin(f),
      sz = Math.cos(f);
    let h = 0;
    for (const d of [-20, 20, 60, 100]) h = Math.max(h, hillY(q.x + sx * d, q.z + sz * d));
    h *= 1 - 0.67 * Math.max(0, Math.min(1, (FLY.alt - 50) / 100));
    HILL.lift += (h - HILL.lift) * (1 - Math.exp(-dt * 1.8));
    HILL.c = U.w = HILL.lift;
  } else {
    HILL.lift = U.w = 0;
    HILL.c = hillY(p.x, p.z);
    const a = cam.rotation.y,
      sx = -Math.sin(a),
      sz = -Math.cos(a),
      s = Math.atan((hillY(p.x + sx * 9, p.z + sz * 9) - hillY(p.x - sx * 3, p.z - sz * 3)) / 12);
    HILL.tilt += (s * 0.6 - HILL.tilt) * (1 - Math.exp(-dt * 6));
    cam.rotation.x += HILL.tilt;
  }
  p.y += HILL.c;
}
// after the world: off again for the things in the hands, the stick and the pictures; the camera goes back
function hillEnd() {
  HUN.uHC.value.z = 0;
  cam.position.y -= HILL.c;
  if (HILL.on && !FLYING) cam.rotation.x -= HILL.tilt;
  HILL.c = 0;
}

// ---- the ground in flight: one big flat mesh (FARG) with fields, furrows, dirt roads (17b-fields.js) and the river's banks ----
// The colour of the land at a point is worked out by fldC (17b-fields.js), the same as for the ground underfoot. The mesh is a net of squares
// (40 m near by, 80 and 160 m further off) that the hills lift (17d-hills.js). Each corner hands over its place seen from the camera, not in the
// world: big numbers are too coarse on phones (field edges were jagged while flying). It is pushed 1 % further off along the look, so roads,
// shadows and the river lie on it without flicker.
const FGM = { mat: null, lk: null };
function fgMake2() {
  const q = fgMat();
  return new THREE.ShaderMaterial({
    extensions: q.extensions,
    uniforms: q.uniforms,
    defines: { LAKE: 1 },
    vertexShader: q.vertexShader.replace("void main(){", "attribute float aLD;varying float vLD;void main(){vLD=aLD;"),
    fragmentShader: q.fragmentShader.replace("varying float vSl;", "varying float vSl,vLD;"),
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}
// lake: with the bank of a lake (17e), the same light and haze
function fgMat(lake) {
  if (lake) return FGM.lk || (FGM.lk = fgMake2());
  if (FGM.mat) return FGM.mat;
  fldInit();
  const u = (v) => ({ value: v }),
    V = () => new THREE.Vector3();
  FGM.mat = new THREE.ShaderMaterial({
    extensions: { derivatives: true, shaderTextureLOD: true },
    uniforms: {
      uB: FLD.uB, uN: FLD.uN, uAt: FLDT.at, uNz: FLDT.nz, uT: WTU, uSM: TSH.uM, uSC4: TSH.uC, uSE4: TSH.uE, uEnv: GENV, uHz: GHZ,
      uO: u(V()), uF: u(V()), // camera place, forward
      uHT: HUN.uHT, uHC: HUN.uHC, uS: u(V()), uSC: u(new THREE.Color()), // the hills; where the sun is and its colour
      uL: u(new THREE.Color()), uFC: u(new THREE.Color()), uFD: u(new THREE.Vector2(1, 2)),
    },
    vertexShader: `${HILLGL}
uniform vec3 uO,uS;varying vec3 vR;varying float vSl;
void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;float h=hillAt(w.xz);
vec2 g=vec2(hillAt(w.xz-vec2(12.,0.))-hillAt(w.xz+vec2(12.,0.)),hillAt(w.xz-vec2(0.,12.))-hillAt(w.xz+vec2(0.,12.)))/24.;
vSl=max(0.,dot(normalize(vec3(g.x,1.,g.y)),uS));
w.y+=h;vR=w-uO;gl_Position=projectionMatrix*viewMatrix*vec4(uO+vR*1.01,1.);}`,
    fragmentShader: `precision highp float;varying vec3 vR;varying float vSl;
uniform vec2 uFD;uniform vec3 uEnv,uHz,uO,uF,uL,uSC,uFC;
#define FURW 4.5
#define FLYG
${FLDGL}
void main(){
 vec2 p=uO.xz+vR.xz;float ds=length(vR),t=dot(vR,uF);vec2 fw=max(fwidth(vR.xz),.01);
 vec3 col=fldC(p,fw);
 col*=.80*(uL+uSC*vSl);
 // paler with distance, then into the haze
 col=mix(col,vec3(.66,.76,.58)*uEnv,.04+.2*smoothstep(150.,1300.,ds));
 col=mix(col,vec3(.78,.87,.7)*uEnv,.45*smoothstep(1100.,1900.,ds));
 col=mix(col,uHz,.8*smoothstep(1500.,2250.,ds));
 gl_FragColor=vec4(mix(col,uFC,smoothstep(uFD.x,uFD.y,t)),1.);
}`,
  });
  return FGM.mat;
}
// before each drawn frame in flight: the camera and the light
function fgUpd() {
  if (!FGM.mat) return;
  const U = FGM.mat.uniforms,
    e = cam.matrixWorld.elements;
  U.uO.value.setFromMatrixPosition(cam.matrixWorld);
  U.uF.value.set(-e[8], -e[9], -e[10]);
  // the light of the sky, and of the sun by the slope (the 1.015 is the faint shine the old material had)
  if (ENV.hemi) U.uL.value.copy(ENV.hemi.color).multiplyScalar(ENV.hemi.intensity);
  U.uS.value.copy(sun.position).normalize();
  U.uSC.value.copy(sun.color).multiplyScalar(sun.intensity * 1.015);
  U.uFC.value.copy(scene.fog.color);
  U.uFD.value.set(scene.fog.near, scene.fog.far);
}
// the net: lines 40 m apart to 1000 m from its middle, 80 m to 2040 m, 160 m to 3000 m (31.12.2026; it was coarser: at each jump the land
// moved up to 10 m under the trees 1000 to 1450 m away and 3 % of them sprang out of it); its middle jumps by 160 m, so a corner always
// stands at the same places of the world and the hills do not swim
const FGN = { L: null, ix: null, k: "" };
function fgMake() {
  const L = [0];
  for (let v = 0; v < 3000; ) L.push((v += v < 1000 ? 40 : v < 2040 ? 80 : 160));
  FGN.L = [...L.slice(1).reverse().map((v) => -v), ...L];
  const n = FGN.L.length,
    P = new Float32Array(n * n * 3),
    X = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      P.set([FGN.L[i], 0, FGN.L[j]], (j * n + i) * 3);
      if (i && j) X.push(...fgCell(i - 1, j - 1));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(X), 1));
  FARG = new THREE.Mesh(g, fgMat());
  FARG.frustumCulled = false;
  FARG.renderOrder = GORD;
  scene.add(FARG);
}
function fgCell(i, j) {
  const n = FGN.L.length,
    a = j * n + i;
  return [a, a + n, a + 1, a + 1, a + n, a + n + 1];
}
// under the hero; hole: without the squares that lie wholly within 64 m of him (on foot and in the car the ground underfoot is there)
function fgPlace(hole) {
  const c = cam.position,
    x = Math.round(c.x / 160) * 160,
    z = Math.round(c.z / 160) * 160,
    n = FGN.L.length,
    m = (n - 1) / 2,
    H = [];
  FARG.position.set(x, -0.3, z);
  if (hole)
    for (let j = m - 5; j < m + 5; j++)
      for (let i = m - 5; i < m + 5; i++) {
        const fx = Math.max(Math.abs(x + FGN.L[i] - c.x), Math.abs(x + FGN.L[i + 1] - c.x)),
          fz = Math.max(Math.abs(z + FGN.L[j] - c.z), Math.abs(z + FGN.L[j + 1] - c.z));
        if (fx * fx + fz * fz < 4096) H.push(i, j);
      }
  const k = H.join();
  if (k === FGN.k) return;
  const X = FARG.geometry.index,
    old = FGN.k ? FGN.k.split(",").map(Number) : [];
  for (let q = 0; q < old.length; q += 2) X.array.set(fgCell(old[q], old[q + 1]), (old[q + 1] * (n - 1) + old[q]) * 6);
  for (let q = 0; q < H.length; q += 2) X.array.fill(0, (H[q + 1] * (n - 1) + H[q]) * 6, (H[q + 1] * (n - 1) + H[q]) * 6 + 6);
  X.needsUpdate = true;
  FGN.k = k;
}

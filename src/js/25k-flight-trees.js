// ---- trees seen from the plane: the rows between the fields (fldTrees, 17b-fields.js), as impostors (25i-impostors.js) ----
// One draw call per square of 2 x 2 blocks of fields, and one more for the shadows.
const FTR = { B: 2, R: 1500, m: new Map(), q: [] };
// the shadows of a square's trees: one mesh, a flat oval each, stretched away from the sun
let FTSH = null;
function ftShadows(L) {
  if (!FTSH)
    FTSH = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: { uCam: IMPC },
      vertexShader: `attribute vec3 sh;uniform vec3 uCam;varying vec2 vQ;varying float vA;
void main(){vQ=sh.xy;float l=length(uCam.xz-position.xz);vA=.42*clamp((${FTR.R - 100}.-l)/500.,0.,1.);
gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(-.83*(sh.x*.5+.42)+.55*.3*sh.y,0.,-.55*(sh.x*.5+.42)-.83*.3*sh.y)*sh.z*step(.001,vA),1.);}`,
      fragmentShader: "varying vec2 vQ;varying float vA;void main(){float r=dot(vQ,vQ);if(r>1.)discard;gl_FragColor=vec4(.03,.07,.05,vA*(1.-r*r));}",
    });
  const n = L.length,
    P = new Float32Array(n * 12),
    Q = new Float32Array(n * 12),
    X = new Uint16Array(n * 6);
  L.forEach(([x, z, s], i) => {
    for (let k = 0; k < 4; k++) {
      P.set([x, 0.08, z], (i * 4 + k) * 3);
      Q.set([k & 1 ? 1 : -1, k >> 1 ? 1 : -1, s], (i * 4 + k) * 3);
    }
    X.set([0, 2, 1, 1, 2, 3].map((q) => q + i * 4), i * 6);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setAttribute("sh", new THREE.BufferAttribute(Q, 3));
  g.setIndex(new THREE.BufferAttribute(X, 1));
  g.computeBoundingSphere();
  g.boundingSphere.radius += 20;
  return new THREE.Mesh(g, FTSH);
}
// once a frame in flight
function ftUpd() {
  if (!FLYING || !IMT.n || (JT.on && JT.still)) return;
  const S = FLD.S * FTR.B,
    px = pl.position.x,
    pz = pl.position.z,
    far = (b) => Math.hypot(Math.max(0, Math.abs((b.i + 0.5) * S - px) - S / 2), Math.max(0, Math.abs((b.j + 0.5) * S - pz) - S / 2));
  if (FRN % 10 == 2) {
    const ci = Math.floor(px / S),
      cj = Math.floor(pz / S),
      n = Math.ceil(FTR.R / S);
    for (let a = -n; a <= n; a++)
      for (let b = -n; b <= n; b++) {
        const k = ci + a + "," + (cj + b);
        if (FTR.m.has(k)) continue;
        const o = { i: ci + a, j: cj + b, L: [], n: 0, m: null };
        if (far(o) > FTR.R + 200) continue; // (ready before its trees begin to show)
        FTR.m.set(k, o);
        FTR.q.push(o);
      }
    FTR.q.sort((a, b) => far(a) - far(b));
    // one square left behind is freed at a time
    for (const [k, o] of FTR.m)
      if (far(o) > FTR.R + 500) {
        if (o.m) {
          scene.remove(o.m);
          for (const c of o.m.children) c.geometry.dispose();
          o.m.geometry.dispose();
        }
        FTR.m.delete(k);
        FTR.q = FTR.q.filter((q) => q !== o);
        break;
      }
  }
  // a block a frame; right after the start those around the plane at once (the real trees have just been hidden)
  while (FTR.q.length) {
    const nr = far(FTR.q[0]) < 250;
    ftStep(FTR.q[0]);
    if (!nr) break;
  }
}
function ftStep(o) {
  const B = FTR.B;
  if (o.n < B * B) {
    fldTrees(o.i * B + (o.n % B), o.j * B + Math.floor(o.n / B), o.L);
    o.n++;
    return;
  }
  FTR.q.shift();
  o.m = impMesh(o.L, IMT);
  if (o.m) o.m.add(ftShadows(o.L));
  o.L = null;
  if (o.m) {
    WS.tg.push("trees");
    scene.add(o.m);
  }
}
// in the plane they are shown, elsewhere the real ones stand there
function ftShow(on) {
  for (const o of FTR.m.values()) if (o.m) o.m.visible = on;
}

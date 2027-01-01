// ---- the broken line of the roads and their picture for the distance (the user, 1.1.2027) ----
// The models of Kenney's road kit have one solid line. roadDash (once, when they are loaded) takes it out and puts dashes of 4 m with gaps of
// 4 m in its place, in the same plane (16 m a tile: two dashes, half a gap at each end); in a bend every other piece of the arc; none on a junction.
// Far away and from the plane a road was one grey strip. Now each far tile (farRoads, 25) shows a picture of the real tile from above:
// kerbs, gutters, asphalt and dashes, taken by roadShot from the very models, with smaller copies, so nothing flickers. In flight the real
// tiles are not drawn at all
const RTK = ["rd-s", "rd-b", "rd-t", "rd-x", "rd-e"]; // the order of the pictures
const RTP = { W: 1024, H: 512, C: 256, I: 160, rt: null, k: new Map() }; // a picture: 160 points for the tile itself, 48 round it for the smaller copies
function roadDash() {
  const A = [0.281, 0.875], // the asphalt and the line on the kit's map
    isL = (u, v) => Math.abs(u - 0.406) < 0.004 && Math.abs(v - 0.875) < 0.004;
  for (const n of RTK) {
    if (!kmodels[n] || kmodels[n].userData.dash) continue;
    kmodels[n].userData.dash = 1;
    kmodels[n].traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
        p = g.attributes.position.array,
        u = g.attributes.uv.array,
        P = [],
        U = [];
      let y = 0.01,
        x0 = 1,
        x1 = -1;
      for (let i = 0; i < p.length / 3; i += 3) {
        const line = isL(u[i * 2], u[i * 2 + 1]);
        if (line) {
          y = p[i * 3 + 1];
          for (let k = 0; k < 3; k++) (x0 = Math.min(x0, p[(i + k) * 3])), (x1 = Math.max(x1, p[(i + k) * 3]));
          if (n == "rd-s" || n == "rd-e") continue; // (put again below, in pieces)
        }
        let c = line ? A : null;
        if (line && n == "rd-b") {
          // the arc round the corner -0.5, 0.5: 12 pieces, gap 2, dash 3, gap 2, dash 3, gap 2
          const a = Math.atan2(0.5 - (p[i * 3 + 2] + p[i * 3 + 5] + p[i * 3 + 8]) / 3, (p[i * 3] + p[i * 3 + 3] + p[i * 3 + 6]) / 3 + 0.5) / (Math.PI / 24);
          if ((a > 2 && a < 5) || (a > 7 && a < 10)) c = null;
        }
        for (let k = 0; k < 3; k++) {
          P.push(p[(i + k) * 3], p[(i + k) * 3 + 1], p[(i + k) * 3 + 2]);
          U.push(...(c || [u[(i + k) * 2], u[(i + k) * 2 + 1]]));
        }
      }
      if (n == "rd-s" || n == "rd-e") {
        const E = [x0, ...[-0.375, -0.125, 0.125, 0.375].filter((x) => x > x0 + 0.01), x1],
          w = 0.01;
        for (let i = 0; i < E.length - 1; i++) {
          const a = E[i],
            b = E[i + 1],
            m = Math.abs((a + b) / 2),
            c = m > 0.125 && m < 0.375 ? [0.406, 0.875] : A;
          for (const [x, z] of [[a, -w], [a, w], [b, w], [a, -w], [b, w], [b, -w]]) P.push(x, y, z), U.push(...c);
        }
      }
      const q = new THREE.BufferGeometry();
      q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      q.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
      q.computeVertexNormals();
      o.geometry = q;
    });
  }
}
// the five tiles from above on one sheet; what goes on past an open side is there too, so the smaller copies are right at the seams
function roadShot() {
  if (RTP.rt || RTK.some((n) => !kmodels[n])) return;
  RTP.rt = new THREE.WebGLRenderTarget(RTP.W, RTP.H, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: true });
  RTP.rt.texture.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy());
  const s = new THREE.Scene(),
    m = new THREE.MeshBasicMaterial({ map: KTX.rd, side: THREE.DoubleSide }),
    r = (RTP.C / RTP.I) / 2,
    c = new THREE.OrthographicCamera(-r, r, r, -r, 0.1, 10),
    R = RTP.rt,
    rt0 = ren.getRenderTarget(),
    ac = ren.autoClear,
    cc = ren.getClearColor(new THREE.Color()).clone(),
    ca = ren.getClearAlpha();
  c.position.set(0, 5, 0);
  c.up.set(0, 0, -1); // (x to the right, z down)
  c.lookAt(0, 0, 0);
  ren.setClearColor(0xbdc6ee, 1); // (the kerb)
  ren.autoClear = false;
  R.texture.generateMipmaps = false;
  R.scissorTest = true;
  RTK.forEach((n, i) => {
    const w = new THREE.Group(),
      add = (nm, x, z, ry) => {
        const o = kmodels[nm].clone(true);
        o.traverse((q) => q.isMesh && (q.material = m));
        o.position.set(x, 0, z);
        o.rotation.y = ry;
        w.add(o);
      };
    add(n, 0, 0, 0);
    TK.find((q) => q[0] == n)[1].forEach((v, k) => v && add("rd-s", DIRS[k][0], DIRS[k][1], k & 1 ? 0 : Math.PI / 2));
    s.add(w);
    const x = (i % 4) * RTP.C,
      y = Math.floor(i / 4) * RTP.C;
    R.viewport.set(x, y, RTP.C, RTP.C);
    R.scissor.set(x, y, RTP.C, RTP.C);
    if (i == RTK.length - 1) R.texture.generateMipmaps = true;
    ren.setRenderTarget(R);
    ren.clear();
    ren.render(s, c);
    s.remove(w);
  });
  R.viewport.set(0, 0, RTP.W, RTP.H);
  R.scissor.set(0, 0, RTP.W, RTP.H);
  R.scissorTest = false;
  ren.setRenderTarget(rt0);
  ren.autoClear = ac;
  ren.setClearColor(cc, ca);
  FRM.map = R.texture;
  FRM.color.setHex(0xffffff);
  roadShade(FRM);
}
// far roads flickered (the user, 1.1.2027): white kerbs and dashes thinner than a pixel came and went from frame to frame, and the dark road stood out
// against the pale land at the horizon. Where a pixel covers more than half a metre across the road the picture turns into its mean colour (the grey
// of before), all of it from 1.3 m on; and the road gets as pale with distance as the land (fgMat, 25j)
function roadShade(m) {
  m.onBeforeCompile = (sh) => {
    hillU(sh);
    sh.uniforms.uEnv = GENV;
    sh.uniforms.uHz = GHZ;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vBD;").replace("#include <project_vertex>", "#include <project_vertex>\nvBD=length(mvPosition.xyz);");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vBD;uniform vec3 uEnv,uHz;")
      .replace(
        "#include <map_fragment>",
        // (metres a pixel along u and v; a straight tile has its kerbs along u only)
        `vec2 gA=vec2(${((RTP.W * RC) / RTP.I).toFixed(2)},${((RTP.H * RC) / RTP.I).toFixed(2)}),gX=dFdx(vUv)*gA,gY=dFdy(vUv)*gA;
float gF=length(vec2(gX.y,gY.y));if(vUv.x>.25||vUv.y>.5)gF=max(gF,length(vec2(gX.x,gY.x)));
#include <map_fragment>
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.451,.4745,.5686),smoothstep(.5,1.3,gF));`,
      )
      .replace(
        "#include <fog_fragment>",
        "gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.66,.76,.58)*uEnv,.04+.2*smoothstep(150.,1300.,vBD));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.78,.87,.7)*uEnv,.45*smoothstep(1100.,1900.,vBD));gl_FragColor.rgb=mix(gl_FragColor.rgb,uHz,.8*smoothstep(1500.,2250.,vBD));\n#include <fog_fragment>",
      );
  };
  m.customProgramCacheKey = () => "farroad";
  m.needsUpdate = true;
}
// which tile lies at i, j: number of the picture * 4 + quarter turns; -1: no road
function roadTile(i, j) {
  const k = i * 65536 + j;
  let t = RTP.k.get(k);
  if (t !== undefined) return t;
  t = -1;
  if (rcHas(i, j)) {
    const p = tilePick([rcHas(i, j - 1), rcHas(i + 1, j), rcHas(i, j + 1), rcHas(i - 1, j)].map(Number)) || ["rd-s", 0];
    t = RTK.indexOf(p[0]) * 4 + (Math.round(p[1] / (Math.PI / 2)) & 3);
  }
  if (RTP.k.size > 60000) RTP.k.clear();
  RTP.k.set(k, t);
  return t;
}

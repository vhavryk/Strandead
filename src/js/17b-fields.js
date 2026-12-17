// ---- farm land: blocks of fields with furrows, dirt roads between them, rows of trees ----
// Lines about 248 m apart (moved by up to 45 m, so the blocks differ in size) cut the land into blocks; every fourth line is
// where the real road runs (496 + 992 k) and is not moved. A block is up to three strips of crops along x or z, and has
// a row of trees on its west and / or north side. What a block looks like follows from its number; towns
// and other places stand in a round meadow cut out of the fields. FLD.tx holds it all for the ground's shader (fldC: in the plane 25j, underfoot GMAT), 64 x 64 blocks around the plane:
// 5 pixels a block (cuts and flags, the strips' colours with alpha = how deep the furrows are, the meadow's middle and size). FLD.ln: the lines.
const FLD = { S: 248, N: 64, R: 2600, J: 45, RF: 560, tx: null, ln: null, uB: { value: null }, uN: { value: null }, id: [], fly: 0, m: new Map() };
const FIRS = ["nat-y74", "nat-t85", "nat-y114", "nat-t88"],
  LEAFY = ["nat-g2", "nat-t84", "nat-x1", "nat-y18", "nat-t69", "nat-t48"],
  ORANGE = ["nat-a0", "nat-t51", "nat-y44"],
  OTHERS = ["nat-t42", "nat-t60", "nat-y34"]; // (16 kinds in all: the sheet IMT is full)
function treeW(nm) {
  return NXW[nm] || (nm == "nat-x4" || nm == "nat-x6" ? 2.6 : /^nat-x/.test(nm) ? 5.5 : TW(nm));
}
// crops: [share, r, g, b, depth of the furrows]
const CROPS = [
  [0.24, 0.39, 0.28, 0.21, 1], // ploughed
  [0.12, 0.5, 0.39, 0.29, 0.8], // ploughed, dry
  [0.2, 0.67, 0.6, 0.37, 0.4], // wheat
  [0.1, 0.58, 0.57, 0.28, 0.5], // ripening
  [0.16, 0.35, 0.48, 0.24, 0.7], // green rows
  [0.18, 0.45, 0.56, 0.3, 0.45], // young green
];
const fmod = (a, n) => ((a % n) + n) % n;
// where line k runs (the same along x and z but for the seed s)
function fldLine(k, s) {
  if (fmod(k, 4) == 2) return k * FLD.S; // a real road
  return k * FLD.S + (Math.round(rng(Math.imul(fmod(k, FLD.N) * 2 + s + 11, 2654435761) | 0)() * 254) / 127 - 1) * FLD.J;
}
// block i,j: { b: the 20 bytes for the shader, w, n: trees on the west / north side }
function fldBlock(i, j) {
  const r = rng((Math.imul(i, 374761393) ^ Math.imul(j, 668265263)) | 0),
    x0 = fldLine(i, 0),
    x1 = fldLine(i + 1, 0),
    z0 = fldLine(j, 1),
    z1 = fldLine(j + 1, 1),
    b = [];
  villageEnsure((x0 + x1) / 2, (z0 + z1) / 2); // (some villages are only found when one comes near)
  const hit = POIS.filter((p) => p.r && !/in$/.test(p.id) && Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)) < p.r + 12),
    p0 = hit.reduce((a, p) => (!a || p.r > a.r ? p : a), null),
    // two places far from each other (or one that is too big to note): all grass
    grass = hit.some((p) => p.r > 480 || Math.hypot(p.x - p0.x, p.z - p0.z) + p.r > p0.r + 40),
    w = r() < 0.72,
    n = r() < 0.72,
    along = r() < 0.5,
    k = r(); // how many strips
  b.push(k < 0.15 ? 0 : 60 + Math.floor(r() * 40), k < 0.45 ? 255 : 150 + Math.floor(r() * 50), (along ? 1 : 0) + (w ? 2 : 0) + (n ? 4 : 0) + (grass ? 8 : 0), p0 && !grass ? 255 : 0); // (the last: there is a meadow to look up)
  let last = -1;
  for (let q = 0; q < 3; q++) {
    let c = last;
    while (c == last) {
      let u = r();
      c = 0;
      while (c < CROPS.length - 1 && u > CROPS[c][0]) u -= CROPS[c++][0];
    }
    last = c;
    const C = CROPS[c],
      l = 0.93 + r() * 0.14;
    b.push(...[C[1] * l, C[2] * l, C[3] * l, C[4]].map((v) => Math.min(255, Math.round(v * 255))));
  }
  const m8 = (v) => Math.max(0, Math.min(255, Math.round(v)));
  b.push(...(p0 ? [m8((p0.x - i * FLD.S) / 6 + 127), m8((p0.z - j * FLD.S) / 6 + 127), m8((p0.r + 12) / 2), 255] : [0, 0, 0, 255]));
  return { b, w, n, x0, x1, z0, z1 };
}
function fldInit() {
  if (FLD.tx) return;
  const t = (d, w, h) => {
      const q = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
      q.needsUpdate = true; // (nearest pixel, no small copies: the defaults of a data texture)
      return q;
    },
    L = new Uint8Array(FLD.N * 2 * 4);
  for (let s = 0; s < 2; s++)
    for (let k = 0; k < FLD.N; k++)
      for (let q = 0; q < 4; q++) L[(s * FLD.N + k) * 4 + q] = q == 3 ? 255 : Math.round(((fldLine(k + q - 1, s) - (k + q - 1) * FLD.S) / FLD.J + 1) * 127);
  FLD.uN.value = FLD.ln = t(L, FLD.N, 2);
  FLD.uB.value = FLD.tx = t(new Uint8Array(FLD.N * FLD.N * 20), FLD.N * 5, FLD.N);
}
// the blocks that came near are written into the texture, 12 at most at a time; all of them when the block under the
// hero is missing (start, a jump to another place) or a flight begins
function fldUpd() {
  fldInit();
  const all =
    (FLYING && !FLD.fly) ||
    FLD.id[fmod(Math.round(pl.position.z / FLD.S), FLD.N) * FLD.N + fmod(Math.round(pl.position.x / FLD.S), FLD.N)] !==
      Math.round(pl.position.x / FLD.S) + "," + Math.round(pl.position.z / FLD.S);
  FLD.fly = FLYING ? 1 : 0;
  if (!all && FRN % 8 != 5) return;
  const S = FLD.S,
    ci = Math.round(pl.position.x / S),
    cj = Math.round(pl.position.z / S),
    n = Math.ceil((FLYING ? FLD.R : FLD.RF) / S);
  let k = 0;
  for (let a = -n; a <= n; a++)
    for (let c = -n; c <= n; c++) {
      const i = ci + a,
        j = cj + c,
        o = fmod(j, FLD.N) * FLD.N + fmod(i, FLD.N),
        id = i + "," + j;
      if (FLD.id[o] === id) continue;
      if (!all && k >= 12) break;
      k++;
      FLD.id[o] = id;
      FLD.tx.image.data.set(fldBlock(i, j).b, o * 20);
    }
  if (k) FLD.tx.needsUpdate = true;
}
// the rows of trees of block i,j: [x, z, kind, size]. The same trees stand on the ground (genChunk) and are seen from the plane (25k)
function fldRows(i, j) {
  const key = i + "," + j;
  let L = FLD.m.get(key);
  if (L) return L;
  if (FLD.m.size > 600) FLD.m.clear();
  FLD.m.set(key, (L = []));
  const B = fldBlock(i, j),
    r = rng((Math.imul(i, 2246822519) ^ Math.imul(j, 3266489917)) | 0),
    pick = (l) => l[Math.floor(r() * l.length)];
  if (!B.w && !B.n) return L;
  const near = POIS.filter((p) => Math.hypot(Math.max(B.x0 - p.x, 0, p.x - B.x1), Math.max(B.z0 - p.z, 0, p.z - B.z1)) < (p.r || 0) + 30);
  for (const side of [0, 1]) {
    if (!(side ? B.n : B.w)) continue;
    const len = side ? B.x1 - B.x0 : B.z1 - B.z0;
    for (let row = 0; row < 3; row++)
      for (let t = 14 + row * 3; t < len - 12; t += 9.5 + r() * 3) {
        const v = r(),
          nm = pick(v < 0.16 ? FIRS : v < 0.28 ? ORANGE : v < 0.48 ? OTHERS : LEAFY),
          d = 14 + row * 7.5 + (r() - 0.5) * 3,
          x = side ? B.x0 + t : B.x0 + d,
          z = side ? B.z0 + d : B.z0 + t,
          k = row == 2 ? 0.55 + r() * 0.3 : 0.85 + r() * 0.35; // the row at the field is of small ones
        if ((row == 2 && r() < 0.35) || r() < 0.05) continue;
        if (Math.hypot(x, z) < 60 || Math.abs(x - RX(z)) < 22 || near.some((p) => Math.hypot(x - p.x, z - p.z) < (p.r || 0) + 12) || onRoad(x, z)) continue;
        L.push([x, z, nm, 2 * k]);
      }
  }
  return L;
}
// the trees of block i,j as impostors into L: [x, z, size, first picture, tint]
function fldTrees(i, j, L) {
  for (const [x, z, nm, k] of fldRows(i, j)) {
    const e = IMT.e.get(nm + "0");
    if (e) L.push([x, z, e.kx * treeW(nm) * k, e.first, treeTint(x, z)]);
  }
}
// the trees that stand in the square x0..x0 + w, z0..z0 + w
function fldTreesIn(x0, z0, w) {
  const L = [],
    S = FLD.S,
    J = FLD.J + 1;
  for (let i = Math.floor((x0 - J) / S) - 1; i <= Math.floor((x0 + w + J) / S); i++)
    for (let j = Math.floor((z0 - J) / S) - 1; j <= Math.floor((z0 + w + J) / S); j++)
      for (const t of fldRows(i, j)) if (t[0] >= x0 && t[0] < x0 + w && t[1] >= z0 && t[1] < z0 + w) L.push(t);
  return L;
}
// the colour of the land at p (before the light); fw: metres a pixel along x and z. Three to five texture reads
const FLDGL = `
uniform sampler2D uB,uN;
const float S=${FLD.S}.,N=${FLD.N}.;
// the lines on both sides of coordinate v: (low, high, number of the low one)
vec3 ln(float v,float row){float i=floor(v/S+.5);vec3 o=(floor(texture2D(uN,vec2((mod(i,N)+.5)/N,row)).rgb*255.+.5)/127.-1.)*${FLD.J}.+(i+vec3(-1.,0.,1.))*S;
 return v<o.y?vec3(o.x,o.y,i-1.):vec3(o.y,o.z,i);}
vec4 bk(vec2 c,float k){return texture2D(uB,vec2((mod(c.x,N)*5.+k+.5)/(N*5.),(mod(c.y,N)+.5)/N));}
// 1 inside (d > 0), 0 outside, one pixel (f metres) soft
float in1(float d,float f){return clamp(d/f+.5,0.,1.);}
// furrows every w metres, gone when they get finer than the pixels (f = metres a pixel)
float fur(float v,float w,float f){return sin(v*6.2832/w)*(1.-smoothstep(.22,.5,f/w));}
// distance to the middle of the river
float rvD(vec2 p){float q=.3125*cos(p.y/160.)+.3333*cos(p.y/60.);return abs(p.x-288.-50.*sin(p.y/160.)-20.*sin(p.y/60.))/sqrt(1.+q*q);}
vec3 fldC(vec2 p,vec2 fw){
 vec3 X=ln(p.x,.25),Z=ln(p.y,.75);vec2 c=vec2(X.z,Z.z),a=p-vec2(X.x,Z.x),b=vec2(X.y,Z.y)-p;
 vec4 A=floor(bk(c,0.)*255.+.5);float g=A.z,gr=step(7.5,g);g-=gr*8.;float no=step(3.5,g);g-=no*4.;float we=step(1.5,g);float al=g-we*2.;
 // grass, darker under the rows of trees
 float nz=sin(p.x*.071+p.y*.039)*sin(p.y*.064-p.x*.031);
 vec3 gs=vec3(.35,.46,.24)*(1.+.09*nz),col=gs;
 vec2 bt=vec2(we,no)*(1.-gr);
 col*=1.-.22*max(bt.x*in1(16.-abs(a.x-21.),fw.x+4.),bt.y*in1(16.-abs(a.y-21.),fw.y+4.));
 // the fields: distance to the block's own edges
 vec2 lo=a-(11.+25.*bt),hi=b-11.;vec2 sz=vec2(X.y-X.x,Z.y-Z.x)-22.-25.*bt;
 float m=in1(lo.x,fw.x)*in1(hi.x,fw.x)*in1(lo.y,fw.y)*in1(hi.y,fw.y)*(1.-gr);
 if(A.w>9.&&m>0.){vec4 M=floor(bk(c,4.)*255.+.5);m*=1.-in1(M.z*2.-length(p-c*S-(M.xy-127.)*6.),max(fw.x,fw.y));}
 if(m>0.){
 // v: across the strips, w: along them
 float v=mix(lo.x,lo.y,al),w=mix(p.y,p.x,al),wd=mix(sz.x,sz.y,al),f=mix(fw.x,fw.y,al),c1=A.x/255.*wd,c2=A.y/255.*wd;
 vec4 k=bk(c,v<c1?1.:v<c2?2.:3.); // (the jump lies under the grass strip)
 float fr=0.,nr=1.;
 if(f>.03){nr=1.-smoothstep(.03,.2,f);fr=.05*fur(v,40.,f);} // (the wide bands are for a look from above)
 if(f<2.3)fr+=.24*(1.-.65*nr)*fur(v,4.5,f);
 if(f>.03&&f<6.8)fr+=.11*(1.-.65*nr)*fur(v+sin(p.x*.02+p.y*.017)*.6,13.5,f);
 if(f<.5){ // seen from close: ridges 1.125 m apart with a light and a dark side, their edges a little uneven
 float u=fract(v/1.125+.025*sin(w*1.9+v)),fu=f/1.125+.02;
 fr+=.15*(1.-smoothstep(.2,.45,f/1.125))*(in1(u-.02,fu)-in1(u-.42,fu)*1.6+in1(u-.72,fu)*.6);}
 vec3 fc=k.rgb*(1.+k.a*fr)*(1.+.05*nz);
 // tracks of the tractor in the crops
 if(f<2.2&&k.a<.95){float tr=abs(mod(v,36.)-18.);tr=in1(.5-abs(tr-1.6),max(f,.4))*(1.-smoothstep(.6,2.2,f));fc*=1.-.25*tr*(1.-k.a);}
 // a grass strip between two crops
 float gp=min(A.x<1.?99.:abs(v-c1),A.y>254.?99.:abs(v-c2));
 fc=mix(fc,gs*1.12,in1(3.-gp,f));
 col=mix(col,fc,m);}
 // dirt roads along the lines: two wheel tracks and a grassy middle
 vec2 l=min(a,b);
 if(min(l.x,l.y)<5.5){l+=vec2(sin(p.y*.05),sin(p.x*.05))*.7;vec2 ro=vec2(in1(4.-l.x,fw.x),in1(4.-l.y,fw.y));
 vec2 mid=vec2(in1(.8-l.x,fw.x),in1(.8-l.y,fw.y))*(1.-smoothstep(1.,3.,fw));
 float rd=max(ro.x,ro.y);
 col=mix(col,mix(vec3(.54,.45,.34),vec3(.42,.45,.27),.6*max(mid.x*(1.-ro.y),mid.y*(1.-ro.x))),rd);}
 if(abs(p.x-288.)<125.){ // no fields in the river: grass and a sandy edge
  float r=rvD(p),e=max(fw.x,.4);
  col=mix(col,gs,in1(30.-r,e));col=mix(col,vec3(.60,.54,.40),in1(${(RHW + 6).toFixed(1)}-r,e));}
 if(dot(p,p)<3600.)col=mix(col,gs,1.-smoothstep(45.,60.,length(p)));
 return col;}`;

// ---- the ground in flight: one big flat mesh (FARG) with a patchwork of fields ----
// Its shader covers most of the screen, so it does as little as possible per pixel: everything about a field (where its
// middle lies, its colour, the slope of its shade) is worked out once into a small texture, the light on flat ground is
// one colour per frame, and the ground point comes from the camera's ray (full precision: the interpolated position is
// too coarse on phones, field edges were jagged and changed colour while flying).
const FGM = { mat: null, rt: null };
const FGHASH = `
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`;
function fgMat() {
  if (FGM.mat) return FGM.mat;
  const u = (v) => ({ value: v }),
    V = () => new THREE.Vector3();
  FGM.rt = new THREE.WebGLRenderTarget(512, 256, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  FGM.mat = new THREE.ShaderMaterial({
    extensions: { derivatives: true },
    uniforms: {
      uC: u(FGM.rt.texture), uRes: GRES, uEnv: GENV, uHz: GHZ,
      uO: u(V()), uF: u(V()), uX: u(V()), uY: u(V()), // camera place, forward, and half the view sideways / up
      uL: u(new THREE.Color()), uFC: u(new THREE.Color()), uFD: u(new THREE.Vector2(1, 2)),
    },
    vertexShader: "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `precision highp float;
uniform sampler2D uC;uniform vec2 uRes,uFD;uniform vec3 uEnv,uHz,uO,uF,uX,uY,uL,uFC;${FGHASH}
// the notes about field c: a = middle x y, direction of the shade; b = colour
vec4 fA(vec2 c){return texture2D(uC,(mod(c,256.)+.5)/vec2(512.,256.));}
vec3 fB(vec2 c){return texture2D(uC,(mod(c,256.)+vec2(256.5,.5))/vec2(512.,256.)).rgb;}
void main(){
 vec2 n=gl_FragCoord.xy/uRes*2.-1.;vec3 d=uF+uX*n.x+uY*n.y;float t=uO.y/max(-d.y,1e-5);
 vec2 p=uO.xz+d.xz*t;float ds=t*length(d);
 float S=190.;vec2 q=p/S,ip=floor(q),fp=fract(q);float d1=9.,d2=9.;vec2 c1=vec2(0.),c2=vec2(0.),r1=vec2(0.);float an=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));vec4 a=fA(ip+g);vec2 r=g+a.xy*.8+.1-fp;float e=dot(r,r);
  if(e<d1){d2=d1;c2=c1;d1=e;c1=ip+g;r1=r;an=a.z;}else if(e<d2){d2=e;c2=ip+g;}}
 float cd=sqrt(d1),ed=(sqrt(d2)-cd)*S*.5;
 // edge anti-aliasing: within one screen pixel of a border (fwidth of the distance to it) the neighbour's colour is
 // blended in, so far fields neither flicker nor blur
 float ew=max(fwidth(ed),.001);vec3 col=mix(fB(c1),fB(c2),.5*(1.-smoothstep(0.,ew,ed)));
 col*=1.03+.05*sin(p.x*.021+c1.x)*sin(p.y*.018+c1.y);col=min(col,vec3(.78));
 an*=6.2832;col*=1.02-.02*smoothstep(0.,.62,cd)+.03*dot(-r1,vec2(cos(an),sin(an)));
 col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,.8);
 col=mix(col,vec3(.30,.47,.28),1.-smoothstep(22.,40.,length(p)));
 col=mix(col,vec3(.53,.58,.35),.6*smoothstep(1200.,2100.,ds));
 col*=vec3(.812,.877,.912)*uL; // (brightness of the fields x the light)
 col=mix(col,vec3(.66,.76,.58)*uEnv,.4);
 col=mix(col,vec3(.78,.87,.7)*uEnv,.45*smoothstep(1100.,1900.,ds));
 col=mix(col,uHz,.8*smoothstep(1500.,2250.,ds));
 gl_FragColor=vec4(mix(col,uFC,smoothstep(uFD.x,uFD.y,t)),1.);
}`,
  });
  fgNotes();
  return FGM.mat;
}
// draws the notes about 256 x 256 fields (48 km, then they repeat): left half a, right half b (see the shader above)
function fgNotes() {
  const m = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `precision highp float;${FGHASH}
void main(){vec2 k=floor(gl_FragCoord.xy);bool b=k.x>255.5;vec2 c=vec2(mod(k.x,256.),k.y);c-=256.*step(128.,c);
 if(!b){gl_FragColor=vec4(h2(c),h1(c+3.),1.);return;}
 float r=h1(c);vec3 col=vec3(.42,.53,.29);
 if(r<.30)col=vec3(.40,.54,.28);else if(r<.42)col=vec3(.27,.40,.21);else if(r<.54)col=vec3(.45,.55,.30);else if(r<.72)col=vec3(.70,.58,.30);else if(r<.80)col=vec3(.50,.41,.24);else if(r<.89)col=vec3(.72,.65,.40);else if(r<.95)col=vec3(.31,.42,.22);
 gl_FragColor=vec4(col*(.97+.08*h1(c+7.)),1.);}`,
    }),
    s = new THREE.Scene(),
    g = new THREE.PlaneGeometry(2, 2),
    o = new THREE.Mesh(g, m),
    r0 = ren.getRenderTarget();
  o.frustumCulled = false;
  s.add(o);
  ren.setRenderTarget(FGM.rt);
  ren.render(s, new THREE.Camera());
  ren.setRenderTarget(r0);
  g.dispose();
  m.dispose();
}
// before each drawn frame in flight: the camera and the light
function fgUpd() {
  if (!FGM.mat) return;
  const U = FGM.mat.uniforms,
    e = cam.matrixWorld.elements,
    h = Math.tan((cam.fov * Math.PI) / 360),
    w = h * cam.aspect;
  U.uO.value.setFromMatrixPosition(cam.matrixWorld);
  U.uX.value.set(e[0], e[1], e[2]).multiplyScalar(w);
  U.uY.value.set(e[4], e[5], e[6]).multiplyScalar(h);
  U.uF.value.set(-e[8], -e[9], -e[10]);
  ren.getDrawingBufferSize(GRES.value);
  // flat ground: the whole sky light, and the sun by its height (the 1.015 is the faint shine the old material had)
  const L = U.uL.value.setRGB(0, 0, 0),
    k = sun.intensity * (sun.position.y / sun.position.length()) * 1.015;
  if (ENV.hemi) L.copy(ENV.hemi.color).multiplyScalar(ENV.hemi.intensity);
  L.r += sun.color.r * k;
  L.g += sun.color.g * k;
  L.b += sun.color.b * k;
  U.uFC.value.copy(scene.fog.color);
  U.uFD.value.set(scene.fog.near, scene.fog.far);
}

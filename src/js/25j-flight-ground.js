// ---- the ground in flight: one big flat mesh (FARG) with fields, furrows, dirt roads (17b-fields.js) and the river's banks ----
// Its shader covers most of the screen, so it does little per pixel: seven texture reads tell the block of fields and
// its crops. The light on flat ground is one colour per frame, and the ground point comes from the camera's ray (full
// precision: the interpolated position is too coarse on phones, field edges were jagged while flying).
const FGM = { mat: null };
function fgMat() {
  if (FGM.mat) return FGM.mat;
  fldInit();
  const u = (v) => ({ value: v }),
    V = () => new THREE.Vector3();
  FGM.mat = new THREE.ShaderMaterial({
    extensions: { derivatives: true },
    uniforms: {
      uB: u(FLD.tx), uN: u(FLD.ln), uRes: GRES, uEnv: GENV, uHz: GHZ,
      uO: u(V()), uF: u(V()), uX: u(V()), uY: u(V()), // camera place, forward, and half the view sideways / up
      uL: u(new THREE.Color()), uFC: u(new THREE.Color()), uFD: u(new THREE.Vector2(1, 2)),
    },
    vertexShader: "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `precision highp float;
uniform sampler2D uB,uN;uniform vec2 uRes,uFD;uniform vec3 uEnv,uHz,uO,uF,uX,uY,uL,uFC;
const float S=${FLD.S}.,N=${FLD.N}.;
// the lines on both sides of coordinate v: (low, high, number of the low one)
vec3 ln(float v,float row){float i=floor(v/S+.5);vec3 o=(floor(texture2D(uN,vec2((mod(i,N)+.5)/N,row)).rgb*255.+.5)/127.-1.)*${FLD.J}.+(i+vec3(-1.,0.,1.))*S;
 return v<o.y?vec3(o.x,o.y,i-1.):vec3(o.y,o.z,i);}
vec4 bk(vec2 c,float k){return texture2D(uB,vec2((mod(c.x,N)*5.+k+.5)/(N*5.),(mod(c.y,N)+.5)/N));}
// 1 inside (d > 0), 0 outside, one pixel (f metres) soft
float in1(float d,float f){return clamp(d/f+.5,0.,1.);}
// furrows every w metres, gone when they get finer than the pixels (f = metres a pixel)
float fur(float v,float w,float f){return sin(v*6.2832/w)*(1.-smoothstep(.22,.5,f/w));}
void main(){
 vec2 n=gl_FragCoord.xy/uRes*2.-1.;vec3 d=uF+uX*n.x+uY*n.y;float t=uO.y/max(-d.y,1e-5);
 vec2 p=uO.xz+d.xz*t;float ds=t*length(d);vec2 fw=max(fwidth(p),.01);
 vec3 X=ln(p.x,.25),Z=ln(p.y,.75);vec2 c=vec2(X.z,Z.z),a=p-vec2(X.x,Z.x),b=vec2(X.y,Z.y)-p;
 vec4 A=floor(bk(c,0.)*255.+.5);float g=A.z,gr=step(7.5,g);g-=gr*8.;float no=step(3.5,g);g-=no*4.;float we=step(1.5,g);float al=g-we*2.;
 // grass, darker under the rows of trees
 float nz=sin(p.x*.071+sin(p.y*.053)*1.7)*sin(p.y*.064+sin(p.x*.047)*1.9);
 vec3 gs=vec3(.35,.46,.24)*(1.+.09*nz),col=gs;
 vec2 bt=vec2(we,no)*(1.-gr);
 col*=1.-.22*max(bt.x*in1(17.-abs(a.x-21.),fw.x),bt.y*in1(17.-abs(a.y-21.),fw.y));
 // the fields: distance to the block's own edges
 vec2 lo=a-(11.+25.*bt),hi=b-11.;vec2 sz=vec2(X.y-X.x,Z.y-Z.x)-22.-25.*bt;
 float m=in1(lo.x,fw.x)*in1(hi.x,fw.x)*in1(lo.y,fw.y)*in1(hi.y,fw.y)*(1.-gr);
 // v: across the strips, w: along them
 float v=mix(lo.x,lo.y,al),wd=mix(sz.x,sz.y,al),f=mix(fw.x,fw.y,al),c1=A.x/255.*wd,c2=A.y/255.*wd;
 vec4 k=mix(mix(bk(c,1.),bk(c,2.),in1(v-c1,f)),bk(c,3.),in1(v-c2,f));
 float fr=.24*fur(v,4.5,f)+.11*fur(v+sin(p.x*.02+p.y*.017)*.6,13.5,f)+.05*fur(v,40.,f);
 vec3 fc=k.rgb*(1.+k.a*fr)*(1.+.05*nz);
 // tracks of the tractor in the crops
 float tr=abs(mod(v,36.)-18.);tr=in1(.5-abs(tr-1.6),max(f,.4))*(1.-smoothstep(.6,2.2,f));fc*=1.-.25*tr*(1.-k.a);
 // a grass strip between two crops
 float gp=min(A.x<1.?99.:abs(v-c1),A.y>254.?99.:abs(v-c2));
 fc=mix(fc,gs*1.12,in1(3.-gp,f));
 vec4 M=floor(bk(c,4.)*255.+.5);m*=1.-in1(M.z*2.-length(p-c*S-(M.xy-127.)*6.),max(fw.x,fw.y));
 col=mix(col,fc,m);
 // dirt roads along the lines: two wheel tracks and a grassy middle
 vec2 l=min(a,b)+vec2(sin(p.y*.05),sin(p.x*.05))*.7,ro=vec2(in1(4.-l.x,fw.x),in1(4.-l.y,fw.y));
 vec2 mid=vec2(in1(.8-l.x,fw.x),in1(.8-l.y,fw.y))*(1.-smoothstep(1.,3.,fw));
 float rd=max(ro.x,ro.y);
 col=mix(col,mix(vec3(.54,.45,.34),vec3(.42,.45,.27),.6*max(mid.x*(1.-ro.y),mid.y*(1.-ro.x))),rd);
 if(abs(p.x-288.)<125.){ // no fields in the river: grass and a sandy edge
  float q=.3125*cos(p.y/160.)+.3333*cos(p.y/60.),r=abs(p.x-288.-50.*sin(p.y/160.)-20.*sin(p.y/60.))/sqrt(1.+q*q),e=max(fw.x,.4);
  col=mix(col,gs,in1(30.-r,e));col=mix(col,vec3(.60,.54,.40),in1(${(RHW + 6).toFixed(1)}-r,e));}
 col=mix(col,gs,1.-smoothstep(45.,60.,length(p)));
 col*=.80*uL;
 // paler with distance, then into the haze
 col=mix(col,vec3(.66,.76,.58)*uEnv,.06+.26*smoothstep(150.,1300.,ds));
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

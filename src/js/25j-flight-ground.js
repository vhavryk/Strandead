// ---- the ground in flight: one big flat mesh (FARG) with fields, furrows, dirt roads (17b-fields.js) and the river's banks ----
// The colour of the land at a point is worked out by fldC (17b-fields.js), the same as for the ground underfoot. The light on flat ground is one colour per frame, and the ground point comes from the camera's ray (full
// precision: the interpolated position is too coarse on phones, field edges were jagged while flying).
const FGM = { mat: null };
function fgMat() {
  if (FGM.mat) return FGM.mat;
  fldInit();
  const u = (v) => ({ value: v }),
    V = () => new THREE.Vector3();
  FGM.mat = new THREE.ShaderMaterial({
    extensions: { derivatives: true, shaderTextureLOD: true },
    uniforms: {
      uB: FLD.uB, uN: FLD.uN, uAt: FLDT.at, uNz: FLDT.nz, uT: WTU, uRes: GRES, uEnv: GENV, uHz: GHZ,
      uO: u(V()), uF: u(V()), uX: u(V()), uY: u(V()), // camera place, forward, and half the view sideways / up
      uL: u(new THREE.Color()), uFC: u(new THREE.Color()), uFD: u(new THREE.Vector2(1, 2)),
    },
    vertexShader: "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `precision highp float;
uniform vec2 uRes,uFD;uniform vec3 uEnv,uHz,uO,uF,uX,uY,uL,uFC;
#define FURW 4.5
#define FLYG
${FLDGL}
void main(){
 vec2 n=gl_FragCoord.xy/uRes*2.-1.;vec3 d=uF+uX*n.x+uY*n.y;float t=uO.y/max(-d.y,1e-5);
 vec2 p=uO.xz+d.xz*t;float ds=t*length(d);vec2 fw=max(fwidth(p),.01);
 vec3 col=fldC(p,fw);
 col*=.80*uL;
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

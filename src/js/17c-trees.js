// ---- the trees: six kinds from the user's own game polya-flight (31.12.2026, "take the trees from there"; tools/polya_trees.py) ----
// pf-oak, pf-birch, pf-pine (Scots pine), pf-pine2 (a pine bent by the wind), pf-spruce, pf-spruce2 (a young spruce). A model is 1 m high with
// its trunk at 0, 0, colours at the corners, 324 to 1777 triangles. All of them share one material with the light of that game
// (litTree), a tenth darker with the land (17b): no lamp of the scene, but soft shades baked for one sun; GENV = the time of day (impUpd, 25i), as on their pictures.
// PFW: how wide each kind is made (kc measures a model by its width), so that at size 1 it is 3.6 to 6.5 m high; the trees of the fields are 1.1 to 2.4 times that
const PFW = { "pf-oak": 5.3, "pf-birch": 2.55, "pf-pine": 4.9, "pf-pine2": 4.7, "pf-spruce": 3.1, "pf-spruce2": 1.75 };
const isPf = (nm) => PFW[nm] !== undefined;
const PFM = { m: null };
function pfMat() {
  if (PFM.m) return PFM.m;
  const m = (PFM.m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  m.defines = { HRIG: 1 }; // (17d: a tree stands upright on a slope)
  m.customProgramCacheKey = () => "pftree";
  m.onBeforeCompile = (sh) => {
    hillU(sh);
    sh.vertexShader = sh.vertexShader.replace(
      "#include <color_vertex>",
      `#include <color_vertex>
{vec3 pn=normal;
#ifdef USE_INSTANCING
pn=mat3(instanceMatrix)*pn;
#endif
pn=normalize(mat3(modelMatrix)*pn);
vColor.xyz*=.9*(.84+.1*pn.y+.37*(clamp(.5+.5*dot(pn,vec3(.487,.811,.324)),0.,1.)-.38));}`,
    );
  };
  return m;
}

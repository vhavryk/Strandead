// ---- the trees: six kinds from the user's own game polya-flight (31.12.2026, "take the trees from there"; tools/polya_trees.py) ----
// pf-oak, pf-birch, pf-pine (Scots pine), pf-pine2 (a pine bent by the wind), pf-spruce, pf-spruce2 (a young spruce). A model is 1 m high with
// its trunk at 0, 0, colours at the corners, 324 to 1777 triangles. All of them share one material with the light of that game
// (litTree), a tenth darker with the land (17b): no lamp of the scene, but soft shades baked for one sun; GENV = the time of day (impUpd, 25i), as on their pictures.
// pf-birch is the user's own new model (2.1.2027, tools/tree_lods.py; the one of polya-flight was taken out the day before). The oaks are made 12 % darker
// at loading (pfDark; the user, 2.1.2027).
// PFW: how wide each kind is made (kc measures a model by its width along x), so that at size 1 every kind is 5 m high.
// The heights are those of polya-flight (the user, 31.12.2026), for all kinds the same: between the fields 6 to 15 m, small ones beside
// them 3 to 6 m, along the river 8.7 to 17.3 m, by the houses and in the parks 7 to 13 m
const PFW = { "pf-oak": 4.82, "pf-birch": 2.2, "pf-pine": 3.815, "pf-pine2": 4.045, "pf-spruce": 2.595, "pf-spruce2": 2.42 },
  treeH = (r, a, b) => (a + (b - a) * r) / 5, // the size of a tree a to b metres high
  treeR = (s) => Math.min(1, 0.42 * s), // the round of its trunk one bumps into
  // a tree by the houses of a town: its wider side in metres (bld, impAdd); the height follows from the place
  treeTW = (nm, x, z) => ({ "pf-oak": 0.964, "pf-birch": 0.44, "pf-spruce": 0.558 })[nm] * (7 + 6 * (szk(x, z) - 0.5));
// in how many of the four quarters of a turn a kind stands: each of them is photographed (25i; the sheet has room for 10 in all)
const pfTurns = (nm) => (nm == "pf-pine2" || nm == "pf-spruce2" ? 1 : 2);
function pfDark(nm, g) {
  if (!/^pf-oak/.test(nm)) return;
  g.traverse((o) => {
    const a = o.isMesh && o.geometry.attributes.color;
    if (a) for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * 0.88, a.getY(i) * 0.88, a.getZ(i) * 0.88);
  });
}
const isPf = (nm) => PFW[nm] !== undefined;
const PFM = { m: null, f: null };
// fd: the material of a tree that is just taking the place of its picture: drawn in a share of the pixels, instanceColor.x (25ub, 25x)
// (front sides only, 2.1.2027: the crowns are closed, the outline is the same to the pixel, and the chip has half the triangles to fill)
function pfMat(fd) {
  if (fd ? PFM.f : PFM.m) return fd ? PFM.f : PFM.m;
  const m = (PFM[fd ? "f" : "m"] = new THREE.MeshBasicMaterial({ vertexColors: true }));
  m.defines = { HRIG: 1 }; // (17d: a tree stands upright on a slope)
  m.customProgramCacheKey = () => (fd ? "pftreef" : "pftree");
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
    if (!fd) return;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vFd;").replace("#include <color_vertex>", "vColor.xyz=color.xyz;vFd=instanceColor.x;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vFd;").replace("void main() {", "void main() {\nfloat fdN=" + FDN + ";if(vFd>0.?fdN>=vFd:fdN<-vFd)discard;");
  };
  return m;
}

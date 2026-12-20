// ---- the stick drawn in the game's own picture ----
// The jerk test on the tablet (18 Dec 2026): 16-24 long frames in 12.5 s with a finger on the stick, 3 with the HUD invisible,
// 4 without a finger. The moving knob was the one part of the HUD the finger changes, and it made the browser put the whole page
// together anew. Now #stick only catches the finger (opacity 0) and the circles are two flat meshes in the WebGL picture.
const STKG = { s: null, c: null, a: null, b: null, r: null, n: 0, dom: 0 };
{
  const s = document.createElement("style");
  s.textContent = "#stick{opacity:0}body.ds #stick{opacity:.8}";
  document.head.appendChild(s);
}
function stickInit() {
  STKG.s = new THREE.Scene();
  STKG.c = new THREE.OrthographicCamera(0, 1, 0, 1, -1, 1);
  const g = new THREE.CircleGeometry(1, 48),
    mk = (c, o) => {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
      STKG.s.add(m);
      return m;
    };
  STKG.a = mk(0x120a22, 0.6); // the colours of the buttons (25s)
  STKG.b = mk(0xc8cbd2, 0.8);
  STKG.b.renderOrder = 1;
  addEventListener("resize", () => (STKG.r = null));
}
// the jerk test compares with the old stick of the page
function stickDom(on) {
  STKG.dom = on;
  document.body.classList.toggle("ds", !!on);
  kn.style.transform = on ? `translate(${SPT0.kx}px,${SPT0.ky}px)` : "";
}
function stickDraw() {
  if (WAKE.on) return; // (25t)
  if (STKG.dom || JT.hud) return;
  if (!STKG.s) stickInit();
  if (!STKG.r || ++STKG.n > 60) {
    STKG.n = 0;
    STKG.r = st.getBoundingClientRect();
  }
  const r = STKG.r,
    R = r.width / 2;
  if (!R) return; // hidden
  const x = r.left + R,
    y = r.top + R,
    c = STKG.c;
  if (c.right !== innerWidth || c.bottom !== innerHeight) {
    c.right = innerWidth;
    c.bottom = innerHeight;
    c.updateProjectionMatrix();
  }
  STKG.a.position.set(x, y, 0);
  STKG.a.scale.set(R, R, 1);
  const k = Math.max(25, r.width * 0.19);
  STKG.b.position.set(x + SPT0.kx, y + SPT0.ky, 0);
  STKG.b.scale.set(k, k, 1);
  popsUpd(); // (25a)
  thrDraw(); // the arrows to the enemies out of view (06)
  ren.autoClear = false;
  ren.toneMapping = THREE.NoToneMapping; // the HUD keeps its own colours
  ren.render(STKG.s, c);
  ren.toneMapping = THREE.CustomToneMapping;
  ren.autoClear = true;
}

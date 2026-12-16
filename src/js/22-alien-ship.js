// ---- alien ship ----
let shipCore = null,
  SHIPFOES = 0,
  SHIPPREV = false;
// the 6 capsules with people in every nest (key = nest index * 6 + i), used by the endgame rescue
var NPODM = new Map();
function domeNest(g, id, S, SH) {
  S = S || 1;
  SH = SH || 1;
  let core;
  const R0 = 34 * S,
    gap = -0.6;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.283;
    let da = Math.atan2(Math.sin(a - gap), Math.cos(a - gap));
    if (Math.abs(da) < 0.3) continue;
    const x = Math.cos(a) * R0,
      z = Math.sin(a) * R0,
      w = A(g, Bx(11 * S, 7 * SH, 2 * S), 0x2a1d38, x, 3.5 * SH, z, 0x1a0a28);
    w.rotation.y = -(a + Math.PI / 2);
    for (const o of [-3, 3])
      ob(g, x + Math.cos(a + Math.PI / 2) * o * S, z + Math.sin(a + Math.PI / 2) * o * S, 3.6 * S, id);
  }
  const roof = new THREE.Mesh(
    new THREE.SphereGeometry(34 * S, 18, 8, 0, 6.283, 0, 1.5708),
    M(0x3a2a4a, 0x180a28),
  );
  roof.material = roof.material.clone();
  roof.material.side = THREE.DoubleSide; // seen from inside too (the sky showed through)
  roof.material.fog = false; // from inside the roof is 40-60 m away: the light fog made it look like open sky
  roof.scale.y = 0.32 * SH;
  roof.position.y = 7 * SH;
  g.add(roof);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(34 * S, 1, 6, 28), M(0x9a4aff, 0x6a1aff));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 7 * SH;
  g.add(rim);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.3,
      x = Math.cos(a) * 19 * S,
      z = Math.sin(a) * 19 * S;
    A(g, Cy(2, 2.4, 0.5, 10), 0x2a1d38, x, 0.25, z);
    const gl = new THREE.Mesh(
      Cy(1.4, 1.4, 4, 10),
      new THREE.MeshPhongMaterial({
        color: 0x7aff9a,
        transparent: true,
        opacity: 0.35,
        flatShading: true,
        emissive: 0x1a6a3a,
      }),
    );
    gl.position.set(x, 2.4, z);
    g.add(gl);
    let hm = null;
    try {
      const ks = SMODELS.filter((k) => kmodels[k]);
      if (ks.length) {
        hm = hum(ks[i % ks.length], survH(x, z), "idle", 0.6);
        hm.position.set(x, 0.5, z);
        hm.rotation.y = Math.PI / 2 - a + Math.PI;
      }
    } catch (e) {
      hm = null;
    }
    if (!hm) {
      hm = human(0xc9d6a8, true);
      hm.scale.setScalar(0.85);
      hm.position.set(x, 0.6, z);
      hm.rotation.z = 0.1;
    }
    g.add(hm);
    const rod = A(g, Cy(0.2, 0.2, 3, 5), 0x7aff9a, x, 5.2, z, 0x20c060);
    ob(g, x, z, 1.8, id);
    {
      const ni = NESTS.findIndex((q) => q.id == id),
        key = ni * 6 + i;
      if (ni >= 0) {
        NPODM.set(key, { gl, hm, rod });
        if (window.POD && POD.freed[key]) gl.visible = hm.visible = rod.visible = false; // already freed
      }
    }
  }
  A(g, Cy(5, 6.4, 1, 12), 0x2a1d38, 0, 0.5, 0);
  core = A(g, Ic(3.2), 0xff4a2a, 0, 4, 0, 0xc02a10);
  ob(g, 0, 0, 4.6, id);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283;
    A(g, Cy(0.5, 0.5, 8, 6), 0x4a2a5a, Math.cos(a) * 6.5, 4, Math.sin(a) * 6.5, 0x2a0a3a);
  }
  return core;
}
function buildShip(g) {
  const n = NESTS.find((q) => q.id == "ship");
  if (n && !n.alive && Q.s >= 16) {
    nestRuins(g, 1);
    return;
  }
  shipCore = domeNest(g, "ship");
}
// a blown-up nest: crater and broken wall blocks lying around the ring
function nestRuins(g, S) {
  A(g, Cy(30 * S, 32 * S, 0.4, 18), 0x1c1a20, 0, 0.2, 0);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.283 + Math.sin(i * 7.3) * 0.08,
      R0 = 34 * S + Math.sin(i * 3.1) * 3 * S,
      w = A(g, Bx(5 * S + Math.abs(Math.sin(i * 5.7)) * 4 * S, 1.2 * S, 2 * S), 0x2a1d38, Math.cos(a) * R0, 0.6 * S, Math.sin(a) * R0, 0x1a0a28);
    w.rotation.set(Math.sin(i * 2.3) * 0.25, -(a + Math.PI / 2) + Math.sin(i * 4.1) * 0.5, Math.sin(i * 1.7) * 0.3);
  }
}

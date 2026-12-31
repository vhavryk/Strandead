// ---- crystals that fall out of a killed brute or burster (the user, 25.12.2026): 1 to 3. They are ordinary crystals (addNode, 01), "they
// behave like those that lie about": the same model, shadow and collision, taken with the axe (4 blows) or by the collector, never by
// walking near or from the car. Only two differences: they jump out of the body, and a taken one does not grow back ----
const CRD = { MAX: 60, L: [] }; // more than MAX: the oldest goes
// can a crystal from x, z stand at a, b: no wall between, no water, not in a thing and not on the hero
function crdFree(x, z, a, b) {
  if (inWater(a, b) || aimWall(x, z, a, b) || Math.hypot(pl.position.x - a, pl.position.z - b) < 2.2) return false;
  for (const o of obstacles) {
    if (Math.abs(o.x - a) > 14 || Math.abs(o.z - b) > 14 || (o.n && o.n.t > 0) || (o.v && (!o.v.visible || o.v.position.y < -5))) continue;
    if (Math.hypot(o.x - a, o.z - b) < (o.r || 0) + 1) return false;
  }
  return true;
}
function crdPut(x, z) {
  addNode("crystal", x, z);
  const n = nodes[nodes.length - 1];
  if (kmodels["pf-oak"]) kskin(n);
  if (FLYING) n.m.visible = false;
  if (CRD.L.length >= CRD.MAX) crdGone(CRD.L.shift());
  CRD.L.push(n);
  return n;
}
function crdGone(n) {
  scene.remove(n.m);
  harvM().delete(harvK(n));
  arrDrop(nodes, (q) => q === n);
  arrDrop(obstacles, (o) => o.n === n);
}
function crdDrop(x, z, num) {
  const a0 = Math.random() * 6.28;
  for (let i = 0; i < num; i++)
    for (let k = 0; k < 40; k++) {
      const a = a0 + (i * 6.28) / num + k * 0.8,
        r = 1.4 + Math.random() * 0.8 + k * 0.1, // 1.4 to 2.2 m from the body, farther where there is no room
        tx = x + Math.cos(a) * r,
        tz = z + Math.sin(a) * r;
      if (!crdFree(x, z, tx, tz)) continue;
      const n = crdPut(tx, tz);
      n.fl = { x, z, t: 0 };
      n.y0 = n.m.position.y;
      n.m.position.set(x, n.y0, z);
      break;
    }
}
function crdUpd(dt) {
  const L = CRD.L;
  for (let i = L.length - 1; i >= 0; i--) {
    const n = L[i];
    if (n.t > 0) {
      crdGone(n);
      L.splice(i, 1);
    } else if (n.fl) {
      const f = n.fl,
        k = Math.min(1, (f.t += dt) / 0.55);
      n.m.position.set(f.x + (n.x - f.x) * k, n.y0 + Math.sin(k * Math.PI) * 2, f.z + (n.z - f.z) * k);
      n.m.updateMatrix();
      if (k >= 1) n.fl = null;
    }
  }
}

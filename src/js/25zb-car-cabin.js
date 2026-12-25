// ---- the cabin of a car (the user, 25.12.2026; before, the camera flew over the road and nothing of the car was seen) ----
// A panel, the edge of the bonnet in the car's own colour and a wheel held by two hands; the wheel turns as the car does.
// It is made from numbers like the hands (25z), in the space of the eye: x right, y up, z back, and is drawn in the pass of the
// held things (heldDraw, 25za). The camera stays where it was, so nothing of the road is hidden that matters: the panel
// takes the lowest 21 % of the screen, the ground nearer than 5 m. When the view turns away from the way the car drives, the whole picture
// of the cabin slides to the side by a part of it; it goes down out of sight when one looks back
const CAB = {
  g: null, // all of it
  hd: null, // the bonnet: its material has the colour of the car
  wh: null, // the wheel with the hands
  p: null, // the panel (its last corners are the needles)
  v: null, // the car it is painted for
  R: 0.36, // the wheel: radius,
  TILT: 0.5, // how far it leans away (radians),
  TURN: 1.25, // how far it turns with the wheels full over
  a: 0,
  n0: 0,
  nd: [99, 99],
  sx: 0, // the slide, parts of the screen's width and height
  sy: 0,
  TOP: 0.785, // where the panel begins, part of the screen's height from the top
  on: false,
  // the bonnet: its colour, its length and its width (1 = a sedan's)
  C: {
    sedan: [0xe66048, 1, 1],
    taxi: [0xffb348, 1, 1],
    suv: [0x43ac7c, 1, 1.05],
    "hatchback-sports": [0x3ba579, 1.05, 0.95],
    police: [0x72758a, 1, 1],
    truck: [0x3ba579, 1, 1.05],
    van: [0x5e72c9, 0.75, 1],
    ambulance: [0xd4d4e4, 0.75, 1],
    delivery: [0xd6d6e5, 0.75, 1],
    "garbage-truck": [0x52bc84, 0.4, 1.1],
    firetruck: [0xf56843, 0.3, 1.1],
    "tractor-shovel": [0x3ea87a, 0.9, 0.6],
  },
};
// the hands on the wheel, at ten and two; in the space of the wheel (its plane x, y; z to the driver)
const HNDW = [1, -1].map((h) => {
  const f = 0.56,
    c = Math.cos(f),
    s = Math.sin(f);
  return { h, c: [h * CAB.R * c, CAB.R * s, 0], t: [-h * s, c, 0], n: [-h * c, -s, -0.55], r: 0.027, s: 0.155, tf: 0.15, e: [h * 0.78, -1.3, 0.15] };
});
function cabInit() {
  if (CAB.g) return;
  CAB.g = new THREE.Group();
  CAB.g.visible = false;
  const V = (x, y, z) => new THREE.Vector3(x, y, z),
    o = { P: [], C: [] },
    quad = (q, a, b, c, d, k) => {
      q.P.push(a, b, c, a, c, d);
      q.C.push(k, k);
    },
    // a box; k: colours of the front (to the driver), the top, the other sides
    box = (q, x0, x1, y0, y1, z0, z1, k) => {
      const [f, t, s] = k.length ? k : [k, k, k];
      quad(q, V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), f);
      quad(q, V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t);
      quad(q, V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), s);
      quad(q, V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), s);
    },
    // a flat disc of n corners in the plane through c with the axes u, v
    disc = (q, c, u, v, r, n, k) => {
      const at = (i) => c.clone().addScaledVector(u, Math.cos((i / n) * 6.2832) * r).addScaledVector(v, Math.sin((i / n) * 6.2832) * r);
      for (let i = 0; i < n; i++) {
        q.P.push(c, at(i), at(i + 1));
        q.C.push(k);
      }
    };
  // ---- the panel: a long bar across the whole screen, seen from above and behind ----
  const S = [
      [-0.602, -1.5, 0x24222f], // [y, z, the colour from here to the next edge]
      [-0.53, -1.16, 0x353344],
      [-0.505, -1.0, 0x4a475c],
      [-0.56, -0.95, 0x8d88a6], // a thin light strip
      [-0.575, -0.948, 0x3b394a],
      [-0.8, -0.93, 0x2a2836],
      [-1.5, -0.85, 0],
    ],
    X = 4.6;
  for (let i = 0; i < S.length - 1; i++) {
    const [y0, z0, k] = S[i],
      [y1, z1] = S[i + 1];
    quad(o, V(-X, y1, z1), V(X, y1, z1), V(X, y0, z0), V(-X, y0, z0), k);
  }
  // the hood over the instruments, and their board under it, leaning back
  {
    const w0 = 0.4,
      w1 = 0.33,
      yt = -0.385,
      zb = -1.2,
      zf = -0.985;
    quad(o, V(-w0, -0.52, zf + 0.02), V(-w1, yt, zf), V(-w1, yt - 0.03, zb), V(-w0, -0.56, zb), 0x2b2938);
    quad(o, V(w1, yt, zf), V(w0, -0.52, zf + 0.02), V(w0, -0.56, zb), V(w1, yt - 0.03, zb), 0x2b2938);
    quad(o, V(-w1, yt, zf), V(w1, yt, zf), V(w1, yt - 0.03, zb), V(-w1, yt - 0.03, zb), 0x3f3c50);
    quad(o, V(-w0, -0.56, zf - 0.035), V(w0, -0.56, zf - 0.035), V(w1, yt - 0.012, zf - 0.075), V(-w1, yt - 0.012, zf - 0.075), 0x15141c);
  }
  // two round instruments: the speed on the left, the state of the car on the right; ticks, the needles last
  const u = V(1, 0, 0),
    v = V(0, 0.975, -0.222).normalize(),
    nn = V(0, 0.222, 0.975),
    G = [-0.155, 0.155].map((x) => V(x, -0.478, -1.028)),
    at = (c, a, r, h) => c.clone().addScaledVector(u, Math.sin(a) * r).addScaledVector(v, Math.cos(a) * r).addScaledVector(nn, h);
  CAB.at = at;
  CAB.G = G;
  G.forEach((c, i) => {
    disc(o, at(c, 0, 0, 0.004), u, v, 0.088, 16, 0x5a5770);
    disc(o, at(c, 0, 0, 0.006), u, v, 0.08, 16, 0x0e0d14);
    for (let k = 0; k <= 8; k++) {
      const a = -2.1 + (k / 8) * 4.2,
        d = 0.02 / (k % 2 ? 2.4 : 1),
        w = 0.05,
        col = i && k < 2 ? 0xff4a3a : k % 2 ? 0x8f8caa : 0xf0eefc;
      quad(o, at(c, a - w, 0.074 - d, 0.009), at(c, a + w, 0.074 - d, 0.009), at(c, a + w, 0.074, 0.009), at(c, a - w, 0.074, 0.009), col);
    }
  });
  // air vents to the sides, a row of buttons, the red lamp of the hazard lights
  for (const x of [-0.92, 0.92]) {
    box(o, x - 0.17, x + 0.17, -0.7, -0.595, -0.96, -0.925, [0x1b1a24, 0x4a475c, 0x2a2836]);
    for (let k = 0; k < 3; k++) box(o, x - 0.15, x + 0.15, -0.685 + k * 0.032, -0.67 + k * 0.032, -0.93, -0.915, [0x4a475c, 0x6b6786, 0x2a2836]);
  }
  for (let k = 0; k < 4; k++) box(o, 0.46 + k * 0.07, 0.51 + k * 0.07, -0.665, -0.625, -0.95, -0.922, [k == 1 ? 0xd8453c : 0x5a5770, 0x7a7694, 0x2a2836]);
  CAB.n0 = o.P.length;
  for (let i = 0; i < 2; i++) {
    for (let k = 0; k < 3; k++) o.P.push(V(0, 0, 0));
    o.C.push(i ? 0x6fe08a : 0xff8a2a);
  }
  // (the normals of the needles, which have no size yet)
  cabNeedle(o.P, CAB.n0, 0, 0);
  cabNeedle(o.P, CAB.n0 + 3, 1, 0);
  CAB.p = hndMesh(o);
  CAB.g.add(CAB.p);
  // ---- the bonnet, in greys on the colour of its material (its length and width are set for each car in cabShow). It is laid out as the
  // eye sees it: every row of points is the same round arch, one inside the other, from the panel to the far edge. So its edge is one
  // even curve and there are no gaps between its faces (the user, 25.12.2026: its corners were uneven) ----
  {
    const q = { P: [], C: [] },
      N = 28, // faces across
      W = 0.77, // half its width at the panel and the heights of the panel's edge and of its top, all at 1 m from the eye
      Y0 = -0.46,
      Y1 = -0.283,
      E = 3, // 2 = an ellipse, more = fuller corners
      // [part of the way to the far edge, how far from the eye, the colour from here on]
      L = [
        [0, 1.62, 0xffffff],
        [0.62, 2.1, 0xf4f4f4],
        [0.86, 2.6, 0xdcdcdc],
        [1, 3.1, 0],
      ],
      at = (r, i) => {
        const a = Math.PI * (1 - i / N),
          c = Math.cos(a),
          x = Math.sign(c) * Math.pow(Math.abs(c), 2 / E) * W * (1 - 0.06 * (1 - r[0])),
          y = Y0 + (Y1 - Y0) * Math.pow(Math.max(0, Math.sin(a)), 2 / E) * r[0];
        return V(x * r[1], y * r[1], -r[1]);
      };
    for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) quad(q, at(L[j], i), at(L[j], i + 1), at(L[j + 1], i + 1), at(L[j + 1], i), L[j][2]);
    CAB.hd = hndMesh(q);
    // lit as a nearly flat sheet that falls away to the sides, so the colour stays that of the car and no face stands out
    const g = CAB.hd.geometry,
      n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) {
      const p = g.attributes.position,
        m = V((0.4 * p.getX(i)) / -p.getZ(i) / W, 1, -0.12).normalize();
      n.setXYZ(i, m.x, m.y, m.z);
    }
    CAB.hd.material = new THREE.MeshLambertMaterial({ vertexColors: true });
    CAB.g.add(CAB.hd);
  }
  // ---- the wheel with the hands ----
  {
    const q = { P: [], C: [] },
      R = CAB.R,
      take = (g, m, k) => {
        const p = g.toNonIndexed().attributes.position;
        for (let i = 0; i < p.count; i++) {
          const c = V(0, 0, 0).fromBufferAttribute(p, i);
          q.P.push(m ? c.applyMatrix4(m) : c);
          if (i % 3 == 0) q.C.push(k);
        }
      };
    take(new THREE.TorusGeometry(R, 0.027, 6, 30), null, 0x1d1b26);
    for (const a of [0, Math.PI, -Math.PI / 2]) take(new THREE.BoxGeometry(R - 0.08, 0.05, 0.022), new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation((R + 0.05) / 2, 0, -0.012)), 0x55526a);
    take(new THREE.CylinderGeometry(0.1, 0.115, 0.05, 8), new THREE.Matrix4().makeRotationX(Math.PI / 2), 0x3a384a);
    take(new THREE.CylinderGeometry(0.036, 0.04, 0.02, 6), new THREE.Matrix4().makeTranslation(0, 0, 0.032).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)), 0xc9c4e0);
    for (const h of HNDW) hndMake(q, h);
    CAB.wh = hndMesh(q);
    CAB.wh.matrixAutoUpdate = false;
    CAB.g.add(CAB.wh);
  }
  for (const m of [CAB.p, CAB.hd, CAB.wh]) m.frustumCulled = false;
  WSC.add(CAB.g);
}
// the three corners of needle i (0 the speed, 1 the car) at the angle a, into the list P from place n on
function cabNeedle(P, n, i, a) {
  const c = CAB.G[i],
    A = CAB.at(c, a, 0.064, 0.013),
    B = CAB.at(c, a - 1.9, 0.009, 0.013),
    D = CAB.at(c, a + 1.9, 0.009, 0.013);
  P[n].copy(B);
  P[n + 1].copy(D);
  P[n + 2].copy(A);
}
const CBN = [0, 1, 2].map(() => new THREE.Vector3()),
  CBM = new THREE.Matrix4(),
  CBR = new THREE.Matrix4();
function cabDial(i, a) {
  if (Math.abs(CAB.nd[i] - a) < 0.012) return; // (nothing to send for less than half a degree)
  CAB.nd[i] = a;
  cabNeedle(CBN, 0, i, a);
  const p = CAB.p.geometry.attributes.position,
    n = CAB.n0 + i * 3;
  for (let k = 0; k < 3; k++) CBN[k].toArray(p.array, (n + k) * 3);
  p.updateRange.offset = CAB.n0 * 3; // only the two needles go to the graphics chip
  p.updateRange.count = 18;
  p.needsUpdate = true;
}
// once a frame while driving, before the world is drawn: where the cabin is on the screen, and the world is not drawn under the panel
// (the ground there costs more than the panel over it)
function cabUpd() {
  CAB.on = DRIVE && !!VAN && !!CAB.g && !FLYING;
  if (!CAB.on) return;
  const V = VAN,
    rl = Math.atan2(Math.sin(yaw - V.th - Math.PI), Math.cos(yaw - V.th - Math.PI));
  CAB.sx = Math.max(-0.12, Math.min(0.12, rl * 0.2));
  CAB.sy = Math.max(-0.05, Math.min(0.3, pitch * 0.4)) + (1 - CAMF.k) * 0.5;
  if (CAB.sy > 0.3) {
    CAB.on = false; // looking back
    return;
  }
  const h = Math.floor((1 - CAB.TOP - CAB.sy - 0.012) * innerHeight);
  if (h > 12) {
    ren.clear(); // (the whole picture once, so that the chip need not fetch the old one)
    ren.setScissor(0, h, innerWidth, innerHeight - h);
    ren.setScissorTest(true);
  }
}
function cabShow(on) {
  CAB.g.visible = on;
  if (!on) return void HND.mat.color.setRGB(1, 1, 1);
  if (HM.g) HM.g.visible = false; // (nothing of what was in the hands on foot)
  for (const m of HM.F) m.visible = false;
  const V = VAN,
    // the things of this pass have a light of their own: in the dusk and in rain the cabin gets darker with the world
    lt = 0.35 + 0.65 * Math.min(1, ((ENVS.si / 0.8) * 0.4 + (ENVS.hi / 0.95) * 0.6) * (1 - 0.29 * ENV.rain));
  HND.mat.color.setRGB(lt, lt, lt);
  if (CAB.v !== V) {
    CAB.v = V;
    const [, l, w] = CAB.C[V.name] || CAB.C.sedan;
    CAB.hd.scale.x = w;
    // a shorter bonnet: its far end nearer, along the same line of sight
    const p = CAB.hd.geometry.attributes.position,
      q = CAB.hp || (CAB.hp = p.array.slice());
    for (let i = 0; i < p.count; i++) {
      const z = q[i * 3 + 2],
        k = (-1.62 + (z + 1.62) * l) / z;
      p.array[i * 3 + 2] = z * k;
      p.array[i * 3 + 1] = q[i * 3 + 1] * k;
      p.array[i * 3] = q[i * 3] * k;
    }
    p.needsUpdate = true;
  }
  // the car's own colour, darker with the damage as outside (carFx, 07)
  CAB.hd.material.color.setHex((CAB.C[V.name] || CAB.C.sedan)[0]).multiplyScalar(lt * (V._ex ? 0.03 : 0.04 + 0.96 * (V.hp ?? 1)));
  const tr = (2.4 * (0.4 + 0.6 * Math.min(1, Math.abs(V.v) / 8))) / (1 + Math.abs(V.v) / 25); // (the greatest turn at this speed: driveUpd)
  CAB.a = Math.max(-1, Math.min(1, (V.yr || 0) / tr)) * CAB.TURN;
  CAB.wh.matrix.makeTranslation(0, -0.62, -0.8).multiply(CBM.makeRotationX(-CAB.TILT)).multiply(CBR.makeRotationZ(CAB.a));
  CAB.wh.matrixWorldNeedsUpdate = true;
  cabDial(0, -2.1 + 4.2 * Math.min(1, Math.abs(V.v) / 50));
  cabDial(1, -2.1 + 4.2 * Math.max(0, Math.min(1, V.hp ?? 1)));
}

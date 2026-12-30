// ---- after the last monster: free the captives in the nests, blow the nests up, then the people walk free ----
// Q.s 16: break the capsules in the nests (axe / any hit), the freed people jump, thank you and run off after a minute
// Q.s 17: all captives are free -> blow up every nest that is still standing (bombs)
// Q.s 18: all nests destroyed -> the game is won, people walk the streets and woods and cheer when they see you
// meanwhile the working nests keep aliens on the land: 6 within any 1 km, evenly spaced
var POD = { list: [], init: false, freed: {} };
const FREED = [],
  NSP = { t: 0 },
  ENDW = { list: [], sp: 0, t: 0 },
  PODV = new THREE.Vector3();
function rescueStart() {
  CRS.on = false;
  crBanner("");
  if (!NESTS.some((n) => n.alive)) {
    endWin();
    return;
  }
  Q.s = 16;
  podsInit();
  say("The monsters are dead, but people are trapped in capsules inside the nests. Break the capsules to free them!");
  try {
    saveGame();
  } catch (e) {}
}
// the capsules are the 6 that every nest already has (domeNest); here they only get hit points and a position
function podsInit() {
  if (POD.init) return;
  POD.init = true;
  NESTS.forEach((n, i) => {
    if (!n.alive) return;
    const S = n.id == "ship" ? 1 : 1.6;
    for (let k = 0; k < 6; k++) {
      const key = i * 6 + k;
      if (POD.freed[key]) continue;
      const a = (k / 6) * 6.283 + 0.3;
      POD.list.push({ key, x: n.x + Math.cos(a) * 19 * S, z: n.z + Math.sin(a) * 19 * S, hp: 3, ni: i, a, fl: 0 });
    }
  });
}
// all the capsules of this nest are broken
function nestEmpty(n) {
  const i = NESTS.indexOf(n);
  return POD.init && !POD.list.some((p) => p.ni == i && p.hp > 0);
}
function podsLeft() {
  return POD.list.filter((p) => p.hp > 0).length;
}
function nearPod() {
  if (DRIVE || FLYING) return null;
  // in the endgame every capsule; before it, those of a nest whose monster is dead
  for (const p of POD.list) if (p.hp > 0 && (Q.s == 16 || (NESTS[p.ni] && NESTS[p.ni].done)) && Math.hypot(p.x - pl.position.x, p.z - pl.position.z) < 3.6) return p;
  return null;
}
function podHit() {
  const p = nearPod();
  if (!p) return false;
  cd = 0.45;
  swing = 1;
  p.hp--;
  p.fl = 0.25;
  sparks(p.x, 1.5, p.z, 0x8ae8c8, 8);
  if (p.hp <= 0) podBreak(p);
  return true;
}
function podBreak(p) {
  POD.freed[p.key] = 1;
  const pm = NPODM.get(p.key);
  if (pm) podOpen(pm);
  sparks(p.x, 1.6, p.z, 0xffffff, 16);
  // the person inside steps out (a new free figure on the same spot)
  const ks = SMODELS.filter((k) => kmodels[k]);
  if (ks.length)
    try {
      const m = hum(ks[p.key % ks.length], 1.7, "idle", 1),
        arms = [];
      // beside the capsule, a step towards the middle of the nest
      const ca = Math.cos(p.a),
        sa = Math.sin(p.a),
        mx = p.x - ca * 1.4 - sa * 2.1,
        mz = p.z - sa * 1.4 + ca * 2.1;
      m.position.set(mx, H(mx, mz), mz);
      if (m.userData.mx) m.userData.mx.stopAllAction();
      m.traverse((o) => {
        if (o.name == "arm-left" || o.name == "arm-right") arms.push([o, o.position.x >= 0 ? 1 : -1]);
      });
      scene.add(m);
      const n = NESTS[p.ni];
      FREED.push({ m, arms, t: 0, ph: R() * 6.283, k: p.key * 7 + 3, nx: n.x, nz: n.z, ns: n.id == "ship" ? 1 : 1.6 });
    } catch (e) {}
  const left = podsLeft();
  if (left > 0) say("Freed! " + left + " captives left in the nests");
  else {
    Q.s = 17;
    if (!NESTS.some((n) => n.alive)) {
      endWin(); // the nests were already blown up one by one
      return;
    }
    say("All the captives are free! Now blow up the nests with bombs");
  }
  try {
    saveGame();
  } catch (e) {}
}
// every standing nest destroyed -> win
function nestsCheck() {
  if (Q.s == 16) {
    const l = NESTS.filter((n) => n.alive).length;
    say("The nest is destroyed! Free the captives in the other " + (l > 1 ? l + " nests" : "nest"));
    return;
  }
  if (Q.s != 17) return;
  if (NESTS.some((n) => n.alive)) {
    const l = NESTS.filter((n) => n.alive).length;
    say("The nest is destroyed! " + l + (l > 1 ? " nests" : " nest") + " left");
    return;
  }
  endWin();
}
function endWin() {
  Q.s = 18;
  INF = true;
  CRS.on = false;
  crBanner("");
  celebrate();
  say("All the nests are destroyed. You won! The people are free");
  try {
    saveGame();
  } catch (e) {}
}
// nest aliens: spawned at a standing nest near the player, they walk out and spread over the land
function nestSpawn(dt) {
  // from the moment the locations are cleared until the last nest is blown up: the working nests keep breeding aliens
  const act = Q.s < 18 && allClear() && NESTS.some((n) => n.alive);
  for (const f of foes)
    if (f.ns) {
      if (!act || (f.dead > 0 && f.dead < 1e9)) {
        // killed (or the stage is over): parked, it can be sent out again later
        if (act) f.cell = "k";
        f.dead = 1e9;
        f.m.visible = false;
        if (!act) f.ns = 0;
        continue;
      }
      if (f.dead <= 0 && f.out > 0) {
        f.out -= dt;
        f.wx = f.odx * 2.2;
        f.wz = f.odz * 2.2;
        f.wt = 1;
      }
    }
  if (!act && NSP.on) NSP.on.clear();
  if (!act || FLYING) return;
  const px = pl.position.x,
    pz = pl.position.z,
    now = performance.now() / 1000;
  // the ordinary roaming pool is switched off (bosses and nest guards stay)
  for (const f of foes)
    if (!f.ns && !f.boss && !f.gn && !f.ship && !(f.dead >= 1e9)) {
      f.dead = 1e9;
      f.m.visible = false;
    }
  // 6 aliens within 1 km, evenly spaced: they stand on a fixed triangular grid with 780 m between neighbours
  // (that gives ~6 points inside any 1 km circle). A point leaving the 1 km circle parks its alien; a killed one
  // leaves its point empty for 90 s
  NSP.on = NSP.on || new Map();
  NSP.kill = NSP.kill || new Map();
  for (const [c, f] of NSP.on)
    if (!(f.ns && f.dead <= 0 && f.cell === c)) {
      NSP.on.delete(c);
      if (f.cell === "k") {
        NSP.kill.set(c, now + 90);
        f.cell = null;
      }
    }
  // far ones (the foe AI does not run beyond 110 m) walk towards the hero, so they turn up one by one
  for (const f of NSP.on.values()) {
    const p = f.m.position,
      dx = px - p.x,
      dz = pz - p.z,
      d = Math.hypot(dx, dz);
    if (d > 35) {
      // up to 35 m (then it notices the hero and attacks on its own)
      p.x += (dx / d) * 3 * dt;
      p.z += (dz / d) * 3 * dt;
    }
  }
  NSP.t -= dt;
  if (NSP.t > 0) return;
  NSP.t = 0.5;
  const A = 780,
    B = A * 0.866,
    j0 = Math.round(pz / B);
  for (let j = j0 - 2; j <= j0 + 2; j++) {
    const off = j & 1 ? A / 2 : 0,
      i0 = Math.round((px - off) / A);
    for (let i = i0 - 2; i <= i0 + 2; i++) {
      const c = i + "," + j,
        sx = i * A + off,
        sz = j * B,
        d = Math.hypot(sx - px, sz - pz),
        f0 = NSP.on.get(c);
      if (d > 1000) {
        // parked only when out of sight too (it may have walked over to the hero)
        if (f0 && Math.hypot(f0.m.position.x - px, f0.m.position.z - pz) > 150) {
          f0.dead = 1e9;
          f0.m.visible = false;
          f0.cell = null;
          NSP.on.delete(c);
        }
        continue;
      }
      if (f0 || (NSP.kill.get(c) || 0) > now) continue;
      let qx = sx,
        qz = sz;
      for (let k = 0; k < 6 && (inWater(qx, qz) || inInt(qx, qz)); k++) {
        qx = sx + (R() - 0.5) * 60;
        qz = sz + (R() - 0.5) * 60;
      }
      let f = foes.find((q) => q.ns && q.dead >= 1e9 && !q.cell);
      if (!f) {
        addFoe();
        f = foes[foes.length - 1];
        assignType(f, foes.length - 1);
        try {
          skinFoe(f);
        } catch (e) {}
      }
      retype(f);
      f.ns = 1;
      f.cell = c;
      f.dead = 0;
      f.hp = f.maxhp || 3;
      f.fz = 0;
      f.wd = 0;
      f.bs = 0;
      f.out = 0;
      if (f.bsc) f.m.scale.setScalar(f.bsc);
      f.m.position.set(qx, 0, qz);
      f.m.visible = true;
      NSP.on.set(c, f);
    }
  }
}
function freedUpd(dt) {
  const px = pl.position.x,
    pz = pl.position.z;
  for (let i = FREED.length - 1; i >= 0; i--) {
    const q = FREED[i],
      p = q.m.position;
    q.t += dt;
    if (!q.run && q.t > 59 && Math.hypot(p.x - px, p.z - pz) < 4) q.t = 59; // stays while the hero stands by him
    if (q.t < 60) {
      // jump and wave at the hero for a minute
      for (const [a, s] of q.arms) a.rotation.z = s * (2.5 + 0.5 * Math.sin(T * 11 + q.ph));
      p.y = H(p.x, p.z) + Math.max(0, Math.sin(T * 5 + q.ph)) * 0.6;
      q.m.rotation.y = Math.atan2(px - p.x, pz - p.z);
    } else {
      // then run off, away from the nest
      if (!q.run) {
        q.run = 1;
        for (const [a, s] of q.arms) a.rotation.z = s * 0.2;
        manClip(q, "sprint", 0, 1, 1); // (they slid without moving their legs, and through walls; the user, 27.12.2026)
        // out by the gate of the nest (domeNest: the gap in its wall at -0.6), then on, each a little his own way
        const a = q.ph * 0.12 - 0.98;
        q.way = [[q.nx + Math.cos(-0.6) * 27 * q.ns, q.nz + Math.sin(-0.6) * 27 * q.ns], [q.nx + Math.cos(-0.6) * 42 * q.ns, q.nz + Math.sin(-0.6) * 42 * q.ns], [q.nx + Math.cos(a) * 900, q.nz + Math.sin(a) * 900]];
      }
      if (manStep(q, q.way[0][0], q.way[0][1], 6, dt) < 2.5 && q.way.length > 1) q.way.shift(), (q.obT = 0);
      if (q.t > 200 || Math.hypot(p.x - px, p.z - pz) > 130) {
        scene.remove(q.m);
        const mx = q.m.userData.mx,
          k = mx ? kmix.indexOf(mx) : -1;
        if (k >= 0) kmix.splice(k, 1);
        FREED.splice(i, 1);
      }
    }
  }
  for (const p of POD.list)
    if (p.fl > 0) {
      p.fl -= dt;
      const pm = NPODM.get(p.key);
      if (pm) pm.gl.material.emissive.setHex(p.fl > 0 ? 0xffffff : 0x1a6a3a);
    }
}
// after the win: people walking in the streets (fewer in the woods and fields). Each one who sees the hero jumps and
// waves for 15-20 s; otherwise they stroll slowly, and two who meet on the way hug for a moment
function endPlace(x, z) {
  // a town / village / park around, or a road nearby: the busy places
  for (const p of POIS) if (Math.hypot(p.x - x, p.z - z) < (p.r || 40) + 25) return 1;
  for (let a = 0; a < 6.28; a += 1.57) if (onRoad(x + Math.cos(a) * 10, z + Math.sin(a) * 10)) return 1;
  return 0;
}
function endMan(x, z, ks) {
  const m = hum(ks[(R() * ks.length) | 0], 1.65 + R() * 0.4, "walk", 1),
    arms = [];
  m.position.set(x, H(x, z), z);
  m.traverse((o) => {
    if (o.name == "arm-left" || o.name == "arm-right") arms.push([o, o.position.x >= 0 ? 1 : -1, o.rotation.z, o.rotation.x]);
  });
  scene.add(m);
  // slow stroll: the walk animation is played slower too
  const ac = m.userData.mx && m.userData.mx._actions && m.userData.mx._actions[0];
  if (ac) ac.timeScale = 0.6;
  return { m, arms, ac, h: R() * 6.283, ht: 3 + R() * 5, jt: 0, seen: 0, ph: R() * 6.283, k: (R() * 1e6) | 0, pr: null, hg: 0, hgT: 5 + R() * 10 };
}
function endDrop(q) {
  scene.remove(q.m);
  const mx = q.m.userData.mx,
    k = mx ? kmix.indexOf(mx) : -1;
  if (k >= 0) kmix.splice(k, 1);
}
function walkersUpd(dt) {
  const on = Q.s >= 18 && !FLYING && !INSIDE && !(HOUSE && HOUSE.cur);
  const px = pl.position.x,
    pz = pl.position.z;
  for (let i = ENDW.list.length - 1; i >= 0; i--) {
    const q = ENDW.list[i],
      p = q.m.position;
    if (!on || Math.hypot(p.x - px, p.z - pz) > 130) {
      endDrop(q);
      if (q.pr) q.pr.pr = null;
      ENDW.list.splice(i, 1);
    }
  }
  if (!on) return;
  ENDW.sp -= dt;
  if (ENDW.list.length < 8 && ENDW.sp <= 0) {
    ENDW.sp = 2;
    const ks = SMODELS.filter((k) => kmodels[k]);
    if (ks.length)
      try {
        const a = R() * 6.283,
          d = 45 + R() * 45,
          x = px + Math.cos(a) * d,
          z = pz + Math.sin(a) * d;
        // woods and fields: only every 4th try puts someone there
        if (!inWater(x, z) && !inInt(x, z) && (endPlace(x, z) || R() < 0.25)) {
          const q = endMan(x, z, ks);
          ENDW.list.push(q);
        }
      } catch (e) {}
  }
  const rest = (q) => {
    for (const [a, , r0, x0] of q.arms) {
      a.rotation.z = r0;
      a.rotation.x = x0;
    }
  };
  for (const q of ENDW.list) {
    const p = q.m.position,
      d = Math.hypot(p.x - px, p.z - pz);
    if (!q.seen && d < 14) {
      q.seen = 1;
      q.jt = 15 + R() * 5;
      q.hg = 0;
      if (q.ac) q.ac.stop();
    }
    if (q.jt > 0) {
      // jumping and waving at the hero
      q.jt -= dt;
      for (const [a, s] of q.arms) a.rotation.z = s * (2.5 + 0.5 * Math.sin(T * 11 + q.ph));
      p.y = H(p.x, p.z) + Math.max(0, Math.sin(T * 5 + q.ph)) * 0.6;
      q.m.rotation.y = Math.atan2(px - p.x, pz - p.z);
      if (q.jt <= 0) {
        rest(q);
        if (q.ac) q.ac.play();
      }
      continue;
    }
    if (q.hg > 0) {
      // hugging: facing each other, arms forward around the other
      q.hg -= dt;
      const o = q.pr;
      if (o) q.m.rotation.y = Math.atan2(o.m.position.x - p.x, o.m.position.z - p.z);
      for (const [a, s] of q.arms) {
        a.rotation.x = -1.35;
        a.rotation.z = -s * 0.45;
      }
      p.y = H(p.x, p.z);
      if (q.hg <= 0) {
        rest(q);
        if (q.ac) q.ac.play();
        q.hgT = 20 + R() * 10;
        q.pr = null;
      }
      continue;
    }
    // two people who meet on the way stop and hug for 3-5 s, then walk on (each one at most every 20 s)
    q.hgT -= dt;
    if (q.hgT <= 0)
      for (const o of ENDW.list)
        if (o !== q && o.hgT <= 0 && o.jt <= 0 && o.hg <= 0 && Math.hypot(o.m.position.x - p.x, o.m.position.z - p.z) < 1.6) {
          const t = 3 + R() * 2,
            hx = (p.x + o.m.position.x) / 2,
            hz = (p.z + o.m.position.z) / 2,
            a = Math.atan2(o.m.position.x - p.x, o.m.position.z - p.z);
          q.hg = o.hg = t;
          q.pr = o;
          o.pr = q;
          p.set(hx - Math.sin(a) * 0.28, p.y, hz - Math.cos(a) * 0.28);
          o.m.position.set(hx + Math.sin(a) * 0.28, p.y, hz + Math.cos(a) * 0.28);
          if (q.ac) q.ac.stop();
          if (o.ac) o.ac.stop();
          // afterwards they part ways
          q.h = a + Math.PI + (R() - 0.5);
          o.h = a + (R() - 0.5);
          break;
        }
    if (q.hg > 0) continue;
    if (d < 4) {
      // the hero is beside him: he stops and looks at him (he used to walk off in the middle of the talk)
      if (q.ac && !q.st) q.ac.paused = true;
      q.st = 1;
      q.m.rotation.y = Math.atan2(px - p.x, pz - p.z);
      continue;
    }
    if (q.st) {
      q.st = 0;
      if (q.ac) q.ac.paused = false;
    }
    q.ht -= dt;
    if (q.ht <= 0) {
      q.ht = 4 + R() * 6;
      q.h += (R() - 0.5) * 1.6;
      if (q.hgT <= 0 && R() < 0.5) {
        // now and then they walk over to someone nearby
        let b = null,
          bd = 30;
        for (const o of ENDW.list) {
          const dd = Math.hypot(o.m.position.x - p.x, o.m.position.z - p.z);
          if (o !== q && o.hgT <= 0 && dd < bd) {
            bd = dd;
            b = o;
          }
        }
        if (b) q.h = Math.atan2(b.m.position.x - p.x, b.m.position.z - p.z);
      }
    }
    const sp = 0.8, // slow stroll
      nx = p.x + Math.sin(q.h) * sp * dt,
      nz = p.z + Math.cos(q.h) * sp * dt;
    if (inWater(nx, nz) || inInt(nx, nz)) q.h += Math.PI;
    else {
      p.x = nx;
      p.z = nz;
      manNear(q, p, dt);
      if (manPush(q, p)) q.h += dt * 2.5; // (along a wall till the way is free)
    }
    p.y = H(p.x, p.z);
    q.m.rotation.y = q.h;
  }
}
function endgameUpd(dt) {
  // aliens are harmless (no bites, no burster fuse, no crawler leap) only after the final win; a boss kill used to
  // switch this on for good, so after the first boss the aliens just stood there
  INF = Q.s >= 18;
  endNpcUpd();
  if (Q.s >= 16 && Q.s <= 17 && !POD.init) podsInit();
  nestSpawn(dt);
  freedUpd(dt);
  walkersUpd(dt);
}
// the freed / walking people talk too (nearHN)
function nearEndP() {
  const px = pl.position.x,
    pz = pl.position.z;
  for (const q of FREED) if (Math.hypot(q.m.position.x - px, q.m.position.z - pz) < 3) return { cel: 1, k: q.k, kind: "freed" };
  for (const q of ENDW.list) if (Math.hypot(q.m.position.x - px, q.m.position.z - pz) < 3) return { cel: 1, k: q.k, kind: "end" };
  return null;
}
// after the win the named characters leave their buildings and stand outside the door, on the street,
// each with a long rambling chat about everything except the war
const ENDTALK = {
  john: [
    "Twenty brutes. You know how many I counted when I took this base? Three. And I locked myself in the depot for a week.",
    "Ate canned peaches every day. Peaches for breakfast, peaches for lunch, peaches as a reward for not dying.",
    "Now the war is over and I cannot look at a peach. That is how they get you. Not with claws. With fruit.",
  ],
  mira: [
    "You know what I missed most? Not people. Not the sun. Bad coffee. The machine on the third floor.",
    "It made coffee that tasted like a wet cardboard box that had read a sad book. Every morning. For six years.",
    "And I loved it. Because it was the same every day. You build a whole life on a cup that never surprises you.",
    "You: Is the machine still there?",
    "Of course it is. A monster tore the roof off the west wing and that machine just stood there, blinking, ready.",
    "That is the real survivor of this story. Not you, not me. A vending machine with a coin slot that eats quarters.",
    "Go on, hero. I am going to buy the worst coffee in the world and drink it slowly. Doctor's orders.",
  ],
  oleg: [
    "Let me ask you something. Pineapple on pizza. Yes or no. Think before you answer, it tells me everything about you.",
    "You: I don't know. Yes?",
    "Yes. Interesting. You see, a chemist says yes, because sweet and salt are just molecules that like each other.",
    "But a philosopher says no, because a pizza is a promise, and pineapple breaks the promise.",
    "I spent three weeks in that lab talking to a test tube about this. The test tube said yes. It was very lonely in there.",
    "Anyway. The vaccine worked, the world is saved, and the first thing I am going to do is order a pizza with everything on it.",
    "Everything. Even the things that hate each other. Especially those.",
  ],
  tess: [
    "Do you know the difference between a plane and a car? Everyone says wings. Wrong. It is forgiveness.",
    "A car forgives you. You hit a curb, it complains, you keep going. A plane remembers every mistake you ever made.",
    "You: I landed on a road with a dead engine once.",
    "I know! I heard it from the workshop. It sounded like a grand piano falling down a staircase. Very musical.",
    "I fixed that wing three times. Three. I named the bolts. The big one is called Gerald.",
    "Now that it is over I am going to fix things that do not fly. A toaster. A bicycle. Something that cannot fall from the sky onto my feelings.",
    "Say hi to Gerald next time you fly. He likes you. He told me.",
  ],
  aid: [
    "You want to know a secret about guns? Nobody cleans them enough. Not soldiers, not heroes. Nobody.",
    "Thirty years I have been telling people: clean it, oil it, talk to it a little. They laugh. Then it jams.",
    "You: I never cleaned mine.",
    "I know. I could smell it from the door. It smelled like regret and old fries.",
    "But listen. Now there is no one left to shoot. So I am going to open a shop. Fishing rods.",
    "A fishing rod is just a gun that waits. You throw the bullet in the water and you wait for the target to come to you. Very peaceful.",
    "First rod is free for you. Clean it, though. I am serious.",
  ],
  rex: [
    "Sergeant Rex, reporting for absolutely nothing. First day in eleven years with no orders. It feels like standing on the moon.",
    "You know what soldiers talk about at night? Not the enemy. Not the mission. Sandwiches.",
    "We once argued for four hours whether a hot dog is a sandwich. Four hours. Under fire.",
    "You: Is it?",
    "Private Lenko said yes, because bread plus meat equals sandwich. Corporal Dima said no, because a sandwich has two pieces of bread.",
    "Then the alien came through the wall and we never finished. So I am finishing it now: it is a taco. A long, sad, hot taco.",
    "Dismissed, hero. Go eat something with two pieces of bread. For Dima.",
  ],
  sapper: [
    "Funny thing about bombs. People think the loud part is the important part. The boom. No. The important part is the quiet before.",
    "Two seconds of nothing. The whole world holding its breath. That is when you know if you were right.",
    "You: Were you always right?",
    "Always. Except once. A wedding cake. Long story. Nobody got hurt, but nobody ate the cake either.",
    "Now every nest is a hole in the ground and I am out of a job. Do you know what a sapper does when there is nothing left to blow up?",
    "He plants tomatoes. Same thing, really. You dig a hole, you put something in, you wait, and something big happens.",
    "Only this time it is a salad. Come by in summer.",
  ],
};
function endNpcUpd() {
  if (Q.s < 18) return;
  for (const n of NPCS) {
    if (n.outside) continue;
    const key = Object.keys(NPCIN).find((k) => NPCIN[k] == n.id),
      t = key && TP[key],
      pad = t && t.out;
    if (!pad || !inScene(pad)) continue;
    pad.getWorldPosition(PODV);
    // a few metres out from the door, away from the building
    const c = INTC[key],
      dx = PODV.x - c[0],
      dz = PODV.z - c[1],
      L = Math.hypot(dx, dz) || 1,
      x = PODV.x + (dx / L) * 4,
      z = PODV.z + (dz / L) * 4;
    n.x = x;
    n.z = z;
    n.m.position.set(x, 0, z);
    for (const o of obstacles)
      if (o.v === n.m) {
        o.x = x;
        o.z = z;
      }
    n.outside = 1;
  }
}
function talkEnd(n) {
  const L = ENDTALK[n.id];
  if (!L) return false;
  talkLines(n.name, L);
  return true;
}

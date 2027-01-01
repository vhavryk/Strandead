// ---- village Lisne: the detonation magazine ----
let MAGOBJ = null,
  magMsgT = 0;
function buildLisne(g) {
  buildTown(g, TOWND.lisne);
}
let MAGTAKEN = 0;
function magUpd(dt) {
  magMsgT -= dt;
  if (!MAGOBJ || !inScene(MAGOBJ.m)) return;
  if (Math.hypot(MAGOBJ.x - pl.position.x, MAGOBJ.z - pl.position.z) < 3) {
    if (Q.s >= 9 && !inv.mag && Q.s <= 10) {
      inv.mag = 1;
      MAGTAKEN = 1;
      MAGOBJ.m.parent.remove(MAGOBJ.m);
      MAGOBJ = null;
      if (Q.s == 9) Q.s = 10;
      say("Detonation magazine found. Talk to Bohdan");
      ui();
    } else if (Q.s < 9 && magMsgT <= 0) {
      say("A sealed military crate. You do not know what is inside yet.");
      magMsgT = 4;
    }
  }
}
// a survivor who stops next to the hero switches from walking to standing (idle), instead of freezing mid-step
// standing pose at once (no cross-fade, the mixer is not updated in the car): the idle clip, or the start of
// the walk cycle (feet together) for models without one; sitters keep sitting
function survStill(s) {
  const mx = s.mx;
  if (!mx || s.sit) return;
  const cl = (n) => THREE.AnimationClip.findByName((s.mk && kanim[s.mk]) || [], n),
    id = cl("idle"),
    wk = cl("walk");
  mx.stopAllAction();
  mx.timeScale = 1;
  if (id) mx.clipAction(id).reset().play();
  else if (wk) {
    const a = mx.clipAction(wk);
    a.reset().play();
    a.time = 0;
  }
  mx.update(0);
}
function survPose(s, stand) {
  const mx = s.mx;
  if (!mx) return;
  mx.timeScale = 1;
  const root = mx.getRoot(),
    ca = (n) => {
      const cl = THREE.AnimationClip.findByName((s.mk && kanim[s.mk]) || [], n);
      return cl ? mx.clipAction(cl) : null;
    },
    wk = ca("walk"),
    id = ca("idle");
  if (stand) {
    if (id) {
      id.reset().play();
      if (wk) wk.crossFadeTo(id, 0.25, false);
    } else if (wk) {
      // no idle clip: the start of the walk cycle (feet together), held
      wk.time = 0;
      mx.update(0);
      mx.timeScale = 0;
    }
  } else {
    if (wk) {
      wk.reset().play();
      if (id) id.crossFadeTo(wk, 0.25, false);
    }
  }
}
// the people walk a few metres around their place. They used to take no notice of walls: they walked into houses and stood
// behind their walls. Now a walk is only started if nothing is in the way (buildings, walls, cars, trees), and
// whoever is inside a building (it was built after the person) is put outside, to the nearest side.
const SVW = 0.8; // how far from a wall they keep, m
function survRects(x, z, m) {
  return FPR.filter((r) => r.g.parent && Math.abs(r.g.position.x + r.lx - x) < r.hx + m && Math.abs(r.g.position.z + r.lz - z) < r.hz + m);
}
function survOut(s) {
  const p = s.m.position;
  if (inInt(s.hx, s.hz)) return;
  for (const q of [p, null]) {
    let x = q ? q.x : s.hx,
      z = q ? q.z : s.hz,
      hit = 0;
    for (let k = 0; k < 4; k++) {
      const r = survRects(x, z, SVW - 0.05)[0];
      if (!r) break;
      hit = 1;
      const cx = r.g.position.x + r.lx,
        cz = r.g.position.z + r.lz,
        ex = r.hx + SVW - Math.abs(x - cx),
        ez = r.hz + SVW - Math.abs(z - cz);
      if (ex < ez) x = cx + (x < cx ? -1 : 1) * (r.hx + SVW);
      else z = cz + (z < cz ? -1 : 1) * (r.hz + SVW);
    }
    if (!hit) continue;
    if (q) {
      p.x = s.tx = x;
      p.z = s.tz = z;
    } else {
      s.hx = x;
      s.hz = z;
    }
  }
}
function survGoal(s) {
  const x = s.m.position.x,
    z = s.m.position.z,
    R0 = inInt(s.hx, s.hz) ? [] : survRects(x, z, 12),
    O = obstacles.filter((o) => Math.abs(o.x - x) < o.r + 8 && Math.abs(o.z - z) < o.r + 8 && !(o.n && o.n.t > 0) && !(o.v && (!o.v.visible || o.v.position.y < -5)) && !obI(o, x, z));
  s.tx = x;
  s.tz = z;
  for (let k = 0; k < 6; k++) {
    const tx = s.hx + (R() - 0.5) * 6,
      tz = s.hz + (R() - 0.5) * 6,
      dx = tx - x,
      dz = tz - z,
      l2 = dx * dx + dz * dz || 1e-6;
    if (inWater(tx, tz) || R0.some((r) => segRect(x, z, tx, tz, r.g.position.x + r.lx, r.g.position.z + r.lz, r.hx + SVW - 0.1, r.hz + SVW - 0.1))) continue;
    if (
      O.some((o) => {
        const t = Math.max(0, Math.min(1, ((o.x - x) * dx + (o.z - z) * dz) / l2)),
          d = Math.hypot(x + dx * t - o.x, z + dz * t - o.z),
          d0 = Math.hypot(x - o.x, z - o.z);
        return d < o.r + 0.5 && d < d0 - 0.05; // (one who already stands close to it may walk away)
      })
    )
      continue;
    s.tx = tx;
    s.tz = tz;
    return;
  }
}
// a place with nothing built and too far away to be built: nothing to do for it this frame (nearly all of the ~460 places)
function poiIdle(p, px, pz) {
  if (p.g || p.fp || p.pair === undefined) return false;
  const R = FLYING ? 5760000 : farOk() ? FAR.D * FAR.D : 90000, // (on foot the far mockups to FAR.D, 25x)
    dx = p.x - px,
    dz = p.z - pz;
  if (dx * dx + dz * dz < R) return false;
  if (!p.pair) return true;
  const ex = p.pair.x - px,
    ez = p.pair.z - pz;
  return ex * ex + ez * ez >= R;
}
const NPCV = new THREE.Vector3();
function storyUpd(dt) {
  safe(planeObs);
  if (Q.s >= 6 && !window.UNL.canister) window.UNL.canister = 1;
  if (gear.saw && !window.UNL.fuel) window.UNL.fuel = 1; // chainsaw taken before it needed fuel
  // stage 11 (the cloak) is no longer needed for the ship: straight on to planting the bomb
  if (Q.s == 11) {
    Q.s = 12;
    say("Plant the bomb in the alien ship, 2 km east of the supermarket. A cloak from Tess helps you get past the guards");
  }
  // recipe cubes that appear during the story: the bomb next to Bohdan (stage 11+), the cloak next to Tess (once vaccinated).
  // Made whenever the hall stands and the recipe is still closed, so a hall built earlier gets its cube too
  storyCube("demoin", 4.5, 1, "bomb", 0xff7a30, Q.s >= 11);
  // clkT: the cloak at Tess is taken. From stage 12 on its recipe is open anyway, but the cloak waits there until it is taken
  if (Q.s < 12 && window.UNL.cloak) window.UNL.clkT = 1; // (saves made before the flag)
  if (Q.s >= 12 && !window.UNL.cloak) window.UNL.cloak = 1;
  const px = pl.position.x,
    pz = pl.position.z;
  safe(villageEnsure, px, pz);
  safe(cryoUpd, dt, px, pz);
  safe(houseUpd, dt);
  safe(hcelUpd, dt);
  if (FLYING) safe(flightUpd, dt);
  safe(droneUpd, dt);
  safe(lzUpd, dt);
  safe(pFlyUpd, dt);
  safe(poiFreeUpd);
  safe(sgtSweep);
  safe(zoneUpd, dt);
  safe(cloakUpd, dt);
  safe(shipUpd, dt);
  safe(nestUpd, dt);
  safe(endgameUpd, dt);
  safe(rvUpd, dt);
  safe(magUpd, dt);
  safe(gateUpd, dt);
  safe(harvUpd, dt);
  safe(sawUpd, dt);
  safe(cloakTableUpd, dt);
  safe(rhUpd, dt);
  const _fx0 = performance.now(); // the new effects below are timed for the Debug dump
  safe(gshUpd);
  safe(fadeWatch);
  safe(audUpd);
  safe(musUpd, dt); // music and birds (25w)
  safe(resWatch);
  safe(deathFxUpd, dt);
  safe(stageWatch);
  safe(faceUpd, dt); // the aliens' faces (25v)
  safe(pfaceUpd, dt); // and the people's
  safe(farUpd); // the far trees on foot (25x)
  safe(nodeWobUpd, dt);
  safe(sporeUpd, dt);
  safe(envUpd, dt);
  safe(deathFxReset);
  safe(questMarkUpd);
  WS.fxA = (WS.fxA || 0) + performance.now() - _fx0;
  safe(autoTool);
  safe(aimUpd, dt); // the weapon for the enemy under the crosshair (25r)
  safe(autoFire, dt);
  safe(dispUpd);
  let pb1 = 0;
  for (const p of POIS) {
    if (poiIdle(p, px, pz)) continue;
    let d = Math.hypot(p.x - px, p.z - pz);
    // a building and its interior hall are built together: the entrance pad and the exit pad both have to exist
    // (the hall can lie a few hundred metres away, e.g. the supermarket's)
    if (p.pair === undefined) p.pair = POIS.find((q) => q !== p && (q.id == p.id + "in" || p.id == q.id + "in")) || null;
    if (p.pair && !FLYING) d = Math.min(d, Math.hypot(p.pair.x - px, p.pair.z - pz));
    if (p.dead && p.fp) {
      p.fp.visible = false;
      if (p.fp.parent) p.fp.parent.remove(p.fp);
      p.fp = null;
    }
    // a far mockup more than 3.2 km away is dropped and freed (they were kept for good: with every village passed
    // in the plane they piled up, ~2000 geometries); it is built again if the place comes within 2.3 km
    if (p.fp && d > 3200) {
      if (p.fp.parent) p.fp.parent.remove(p.fp);
      PFQ.push(p.fp);
      p.fp = undefined;
    }
    if (p.g && p.id != "plane" && !/in$/.test(p.id)) {
      const lim = FLYING ? (/^park/.test(p.id) ? 320 : 500) : p.wt ? (DRIVE && farOk() ? 175 : 160) : farOk() ? (DRIVE ? 175 : 130) : 118, // (turbines are tall: from further; past the near reach with the far view: 120 m on foot, 165 in the car)
        pr = p.fr || p.r;
      p._nr = p._nr ? d - pr < lim + 160 : d - pr < lim;
      p.g.visible = p._nr;
    }
    // real group first, mockup removed after it has been on screen for ~20 frames (no gap in between)
    p._vt = p.g && p.g.visible ? (p._vt || 0) + 1 : 0;
    if ((FLYING || farOk()) && (!FLYING || !(p.g && p.g.visible) || p._vt < 20) && !p.dead && !/in$/.test(p.id) && d < (FLYING ? 2300 : FAR.D)) {
      if (p.fp === undefined) {
        try {
          p.fp = poiFar(p);
        } catch (e) {
          p.fp = null;
        }
        if (p.fp === undefined) p.fp = undefined;
      }
      if (p.fp) {
        p.fp.visible = true;
        if (!p.fp.parent) scene.add(p.fp);
        farLay(p.fp); // its layer: the far pass on foot, the single pass in flight (25x)
      }
    } else if (p.fp) p.fp.visible = false;
    if (p.g && p.g.visible && (FLYING ? !p.g._fl : p.g._fl)) {
      const on = FLYING;
      p.g._fl = on;
      for (const c of p.g.children) {
        if (on) {
          if (c.userData._sz === undefined) {
            try {
              const b = new THREE.Box3().setFromObject(c),
                v = b.getSize(new THREE.Vector3());
              c.userData._sz = Math.max(v.x, v.y, v.z);
            } catch (e) {
              c.userData._sz = 99;
            }
          }
          if (c.userData._sz < 4 && c.visible) {
            c.visible = false;
            c.userData._fh = 1;
          }
        } else if (c.userData._fh) {
          c.userData._fh = 0;
          c.visible = true;
        }
      }
    }
    if (
      d < (FLYING ? 640 : /^park/.test(p.id) || p.wt ? 230 : p.fr ? 260 : poiFull(p) ? (DRIVE ? 290 : 230) : 150) && // (a park is built in pieces: start earlier)
      !p.g &&
      !p.dead &&
      !(JT.on && JT.still) && // jerk test: nothing is loaded
      !(FLYING && /in$/.test(p.id)) && // interior halls are useless from the plane: not built in flight (no stutter)
      !(DRIVE && VAN && Math.abs(VAN.v) > 3 && /in$/.test(p.id)) && // nor from a moving car: built once it slows down
      !(pb1 && !/in$/.test(p.id)) &&
      (kleft <= 0 || !kl || performance.now() - KT0 > 30000)
    ) {
      pb1 = 1;
      poiBuild(p, d);
    } else if (d > (FLYING ? 840 : /^park/.test(p.id) || p.wt ? 270 : p.fr ? 300 : poiFull(p) ? 330 : 190) && p.g && !(JT.on && JT.still)) {
      poiUnload(p);
    }
  }
  let near = null,
    nd = 3.5;
  for (const n of NPCS) {
    const dx = px - n.x,
      dz = pz - n.z,
      d = Math.hypot(dx, dz);
    // NPCs that live inside an interior hall (y = UG) exist only for a player who is inside too:
    // otherwise their name tag / Talk button would appear on the surface above the hall
    const ni = inInt(n.x, n.z),
      sameW = ni == pIn(px, pz);
    n.m.visible = !FLYING && d < 150 && sameW;
    n.m.position.y = ni ? UG : 0;
    if (d < 12) {
      // turn to face the hero smoothly (about a third of a second) instead of snapping
      const r = n.m.rotation.y,
        df = ((((Math.atan2(dx, dz) - r + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
      n.m.rotation.y = r + df * Math.min(1, dt * 7);
    }
    n.m.rotation.z = Math.sin(T * 1.5 + n.z) * 0.04;
    // Dr. Mira treats the hero who comes up to her: full health, bleeding stopped (again after 20 s at the earliest)
    if (n.id == "mira" && sameW && d < 3.5 && !DYING && (hp < MAXHP || bleed) && T - (window.MIRAT || -99) > 20) {
      window.MIRAT = T;
      hp = MAXHP;
      bleed = false;
      sparks(px, 1.4, pz, 0x7dffb0, 12);
      say("Dr. Mira patched you up: health restored");
      ui();
    }
    if (d < nd && sameW) {
      nd = d;
      near = n;
    }
    const v = hillProj(NPCV.set(n.x, n.m.position.y + 2.6, n.z)), // (one vector reused for every name tag)
      s = n.tag.style;
    if (n.m.visible && v.z < 1 && d < 14) {
      s.display = "block";
      s.left = (v.x * 0.5 + 0.5) * innerWidth + "px";
      s.top = (-0.5 * v.y + 0.5) * innerHeight + "px";
    } else s.display = "none";
  }
  nearNpcV = near;
  NEARV = null;
  safe(carSmokeUpd, dt);
  safe(carFx);
  if (!DRIVE) {
    let bd = 1e9;
    for (const v of VEH) {
      if (v.hp !== undefined && v.hp <= 0) continue;
      const d = Math.hypot(v.x - px, v.z - pz);
      if (d < v.len * 0.5 + 2.2 && d < bd) {
        bd = d;
        NEARV = v;
      }
    }
  }
  nearVanV = !!NEARV && !foeClose(); // not with an enemy within 5 m
  $("hit").style.display = DRIVE && !dlgOpen ? "none" : "";
  {
    const sw = $("sw");
    if (sw)
      sw.style.display =
        (GUN.pistol ||
          GUN.shotgun ||
          GUN.rifle ||
          gear.collector ||
          MAGT > 0 ||
          hasMine() ||
          gear.launcher) &&
        !DRIVE &&
        !FLYING &&
        !INSIDE &&
        !pIn(px, pz)
          ? "block"
          : "none";
  }
  safe(runBtn);
  {
    let L = FLYING
        ? sprayEmpty()
          ? "Empty"
          : FLY.sp
            ? "Stop"
            : "Spray"
        : DRIVE
          ? "Hit"
          : talkTo()
            ? "Talk"
            : nearVanV
            ? "Drive"
            : nearPlane()
              ? "Board"
              : (Q.s == 12 &&
                    gear.bomb &&
                    Math.hypot(pl.position.x - 4000, pl.position.z + 40) < 42) ||
                  (GUN.cur == "rocket" && gear.launcher)
                ? "Fire"
                : nearPod()
                  ? "Break"
                  : nearNestBomb()
                  ? "Plant"
                  : medNear()
                      ? "Take"
                      : dispNear() || rktNear() || sawNear() || cloakNear() || rhNear()
                        ? "Take"
                        : GUN.cur == "magnet"
                            ? magLabel()
                            : GUN.cur == "mine"
                              ? mineLabel()
                              : GUN.cur == "harv"
                                ? harvLabel()
                                : GUN.cur == "saw"
                                  ? sawLabel()
                                  : "Hit",
      hb = $("hit");
    let hbT = null; // the button's text on foot and in the car
    // the weapon in hand ran out of what it uses: the button crafts one more
    {
      const er = emptyRec(),
        wl = ["Empty", "Hit", "Fire", "Use", "Mine"];
      window.HITCR = er && !DRIVE && wl.includes(L.replace(/ x\d+$/, "")) ? er : null;
      if (window.HITCR) L = "Empty"; // x0, a press opens the Craft tab (outMenu, 01)
    }
    if (FLYING) {
      // spray button: label + tank percent, and a ring around it that empties with the tank
      const pc = Math.max(0, Math.min(100, Math.round(((FLY.tank || 0) / TANK) * 100))),
        h = L + pc;
      if (hb._h !== h) {
        hb._h = h;
        setTx(hb, L);
        hb.style.setProperty("--p", pc);
      }
      setCl(hb, "sp", 1);
    } else {
      setCl(hb, "sp", 0);
      if (hb._h) {
        hb._h = null;
      }
      let sx = "";
      if (!FLYING && !DRIVE) {
        const shipC = Q.s == 12 && gear.bomb && Math.hypot(pl.position.x - 4000, pl.position.z + 40) < 42;
        if (L == "Fire") sx = " x" + (shipC ? gear.bomb : inv.rkt || 0);
        else if (L == "Plant") sx = " x" + (gear.bomb || 0);
        // a tool that stands still always has its number: the spare ones and the started one (the user, 19.12.2026)
        else if (L == "Use" && GUN.cur == "magnet") sx = " x" + ((inv.magc || 0) + (MAGT > 0 ? 1 : 0));
        else if (L == "Use" && GUN.cur == "harv") sx = " x" + ((inv.batt || 0) + (HVT > 0 ? 1 : 0));
        else if (L == "Use" && GUN.cur == "saw") sx = " x" + ((inv.fuel || 0) + (SAWT > 0 ? 1 : 0));
      }
      hbT = L + sx;
    }
    let mg = ((GUN.cur == "magnet" && L == magLabel()) || (GUN.cur == "harv" && L == harvLabel()) || (GUN.cur == "saw" && L == sawLabel())) && !FLYING && !DRIVE,
      mo = GUN.cur == "mine" && L == mineLabel() && !FLYING && !DRIVE;
    if (
      !FLYING &&
      !DRIVE &&
      pIn(px, pz) &&
      (L == "Hit" ||
        L == "Fire" ||
        (GUN.cur == "magnet" && L == magLabel()) ||
        (GUN.cur == "mine" && L == mineLabel()))
    ) {
      hbT = "Talk";
      mg = mo = false;
    }
    setCl(hb, "mg", mg);
    setCl(hb, "mo", mo);
    if (hbT !== null) setTx(hb, btnWord(hbT));
    btnRings(); // (25s)
  }
  for (const s of SURV.slice()) {
    if (REC) {
      s.m.visible = false;
      continue;
    }
    if (!s.sit && bhMan(s, dt)) continue; // (a monster is near, 25zf)
    if (s.eat > 0) {
      s.eat -= dt;
      if (s.eat <= 0) {
        s.eat = 0;
        s.m.visible = !FLYING;
        s.m.position.set(s.hx, 0, s.hz);
      }
      continue;
    }
    s.t -= dt;
    if ((s.ot = (s.ot || 0) - dt) <= 0) {
      s.ot = 2 + R();
      survOut(s);
    }
    if (DRIVE) {
      // in the car people stand or sit still (no wandering, no sway; their animation is not updated, see the
      // mixer loop in 01-prefabs.js). A walker is put into the standing pose once, not frozen mid-stride
      if (!s._dp) {
        s._dp = 1;
        survStill(s);
      }
    } else {
      if (s._dp) {
        s._dp = 0;
        if (s.mx && !s.sit) survPose(s, !!s.nr); // walking (or facing the hero) again
      }
    if (s.t <= 0 && !s.sit) {
      s.t = 2 + R() * 3;
      survGoal(s);
    }
    const dx = s.tx - s.m.position.x,
      dz = s.tz - s.m.position.z,
      d = Math.hypot(dx, dz);
    const qx = px - s.m.position.x,
      qz = pz - s.m.position.z,
      near = !s.sit && !FLYING && qx * qx + qz * qz < (s.nr ? 36 : 16);
    if (near !== !!s.nr && s.mx) survPose(s, near);
    s.nr = near;
    if (near) {
      let da = Math.atan2(qx, qz) - s.m.rotation.y;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      s.m.rotation.y += da * Math.min(1, dt * 6);
    } else if (d > 0.2) {
      s.m.position.x += (dx / d) * 0.7 * dt;
      s.m.position.z += (dz / d) * 0.7 * dt;
      s.m.rotation.y = Math.atan2(dx, dz);
    }
    s.m.rotation.z = Math.sin(T * 3 + s.hx) * 0.06;
    }
    if (!INF)
      for (const f of foes)
        if (!f.dead && !f.boss) {
          const fx = f.m.position.x - s.m.position.x,
            fz = f.m.position.z - s.m.position.z,
            fd = Math.hypot(fx, fz);
          if (fd < 1.6) {
            s.eat = 60;
            s.m.visible = false;
            break;
          }
          // an alien that is not after the hero goes for the nearest person (enemy loop, 01-prefabs). It used to be pushed
          // at 3 m/s towards every person within 30 m, in the chase too: it slid sideways and kept changing its way
          if (fd < 30 && !f.ch1 && (f.hT !== T || fd < f.hd)) {
            f.hT = T;
            f.hd = fd;
            f.hx = -fx / fd;
            f.hz = -fz / fd;
          }
        }
  }
  const o = obj();
  let t = o[0];
  if (o[1] != null) {
    const ya = FLYING && FLY.m ? FLY.h + Math.PI : yaw,
      sx = o[1] - px,
      sz = o[2] - pz,
      ff = -sx * Math.sin(ya) - sz * Math.cos(ya),
      rr = sx * Math.cos(ya) - sz * Math.sin(ya);
    t =
      '<span style="display:inline-block;transform:rotate(' +
      Math.atan2(rr, ff) +
      'rad)">↑</span> ' +
      t +
      " · " +
      ((d) => (d >= 1000 ? (d / 1000).toFixed(1) + " km" : Math.round(d) + " m"))(Math.hypot(sx, sz));
  }
  if (0)
    t +=
      '<br><span style="color:#f6f">HIT ' +
      (LASTHIT.c || (LASTHIT.v ? "npc" : LASTHIT.n ? "node " + LASTHIT.n.type : "?")) +
      " x" +
      Math.round(LASTHIT.x) +
      " z" +
      Math.round(LASTHIT.z) +
      " r" +
      LASTHIT.r +
      (LASTHIT.I ? " interior" : "") +
      "</span>";
  setTx($("cmp"), "");
  safe(tdirUpd);
  if (nestCore) nestCore.scale.setScalar(1 + Math.sin(T * 3) * 0.08);
}

// towns and villages (their edge is 60-75 m nearer than the middle) are built before their edge comes within the camera's reach:
// built at 150 m, their cars appeared 126-155 m before the car (the user, 26.12.2026)
const poiFull = (p) => p.r >= 50 && p.r < 100 && !p.pair && !!(p.vil || /^(suburb|downtown|oldtown)$/.test(p.id));
// a place is built / removed as the hero comes within ~150 m / goes beyond ~190 m (own functions so the
// Debug profiler can name them)
function poiBuild(p, d) {
  p.g = new THREE.Group();
  p.g.position.set(p.x, /in$/.test(p.id) ? UG : 0, p.z);
  p.g.userData.id = p.id;
  scene.add(p.g);
  WS.tg.push("built place " + p.id);
  p.build(p.g);
  carsClear("poi:" + p.id);
  furnish(p.g);
  dressExt(p.g);
  addMeds(p.g);
  intVis();
  if (!/in$/.test(p.id) && p.id != "plane") {
    // a new group starts visible: hide it at once if it is still beyond the show distance (else it flashes for a frame)
    const lim0 = FLYING ? (/^park/.test(p.id) ? 320 : 500) : p.wt ? 160 : 118;
    p._nr = d - (p.fr || p.r) < lim0;
    p.g.visible = p._nr;
  }
}
function poiUnload(p) {
  // each part timed; the dump shows the last unload (WS.pu) to find what takes the time
  const T = [],
    t = (k, f) => {
      const t0 = performance.now();
      f();
      T.push(k + " " + (performance.now() - t0).toFixed(1));
    };
  const og = p.g,
    pk = "poi:" + p.id,
    no = og ? (() => { let n = 0; og.traverse(() => n++); return n; })() : 0;
  t("scene", () => scene.remove(og));
  if (og) PFQ.push(og); // its own geometries and materials are freed a little later (poiFreeUpd)
  t("footprints", () => {
    if (typeof FPR != "undefined") arrDrop(FPR, (r) => r.g === og);
  });
  p.g = null;
  t("cars", () => {
    for (let i = VEH.length - 1; i >= 0; i--)
      if (VEH[i].c == pk) {
        scene.remove(VEH[i].g);
        VEH.splice(i, 1);
      }
  });
  t("people", () => {
    for (let i = SURV.length - 1; i >= 0; i--)
      if (SURV[i].c == pk) {
        const sv = SURV[i];
        scene.remove(sv.m);
        if (sv.mx) {
          sv.mx.stopAllAction();
          const q = kmix.indexOf(sv.mx);
          if (q >= 0) kmix.splice(q, 1);
        }
        SURV.splice(i, 1);
      }
  });
  // its trees (a park). They stayed in the list, so after coming back to the park (out of a building) each tree was there twice: the far view
  // handed its picture over to the old one, that stands nowhere, and the new one was never shown (the user's picture, 1.1.2027)
  t("trees", () => arrDrop(nodes, (n) => n.g === og && !!og && (n.off = 1)));
  t("obstacles", () => arrDrop(obstacles, (o) => o.c == pk));
  if (p.id == "nest") nestCore = null;
  if (p.id == "ship") shipCore = null;
  {
    const nn = NESTS.find((q) => q.id == p.id && q.id != "ship");
    if (nn) nn.core = null;
  }
  WS.pu = p.id + " (" + no + " objects): " + T.join(", ") + " ms";
}

// ---- freeing what an unloaded place owned ----
// A place (village, building) only left the scene: its boxes, cylinders and materials made for it stayed in
// memory and on the GPU. Here, at most one place every 0.5 s and never in the frame it was unloaded, every
// geometry and material of it that nothing else uses any more is disposed: not the shared model parts (Kenney
// models are copies that share their source's), not what the scene, the cars or the people still use.
// Textures are never touched.
const PFQ = [];
let PFT = 0,
  PFKEEP = null;
const PFS = { places: 0, geo: 0, mat: 0, last: "" };
let PFOFF = false; // Debug test: freeing switched off
// what is left to free: 3 resources a frame in all. Freeing a whole village at once (~37 geometries + 32 materials)
// made the graphics driver hold the next frame for ~25 ms: a jerk about twice every 3-4 s in flight
const PFD = [];
function poiFreeUpd() {
  if (JT.on && JT.still) return;
  if (PFD.length) {
    for (let i = 0; i < 3 && PFD.length; i++) PFD.pop().dispose();
    WS.tg.push("freeing a place");
    return;
  }
  if (!PFQ.length) return;
  if (PFOFF) {
    PFQ.length = 0;
    return;
  }
  const n = performance.now();
  if (n - PFT < 500) return;
  PFT = n;
  const t0 = n,
    g = PFQ.shift();
  if (g.parent) return; // built again meanwhile
  const add = (S, o) => {
    if (!o.isMesh && !o.isLine && !o.isPoints) return;
    if (o.geometry) S.add(o.geometry);
    if (o.material === IMP.mat || o.material === IMV.mat) return; // the impostors' one material and texture stay
    if (Array.isArray(o.material)) for (const m of o.material) S.add(m);
    else if (o.material) S.add(o.material);
  };
  if (!PFKEEP) {
    // the model sources and the shared material caches, kept for good
    PFKEEP = new Set();
    for (const k in kmodels) if (kmodels[k] && kmodels[k].traverse) kmodels[k].traverse((o) => add(PFKEEP, o));
    if (typeof TINTC != "undefined") for (const m of TINTC.values()) PFKEEP.add(m);
    if (typeof PHC != "undefined") for (const m of PHC.values()) PFKEEP.add(m);
    for (const k in LMG) for (const q of [].concat(LMG[k])) PFKEEP.add(q); // street lamps
    PFKEEP.add(bushMat());
    for (const k in EYEM) PFKEEP.add(EYEM[k]); // the eye of the nests
    for (const k in BARM) PFKEEP.add(BARM[k]);
    PFKEEP.add(RACKM);
    for (const q of RACKS) if (q) PFKEEP.add(q);
  }
  const mine = new Set();
  g.traverse((o) => add(mine, o));
  if (!mine.size) return;
  const used = new Set(),
    walk = (o) => o && o.traverse((q) => add(used, q));
  walk(scene);
  walk(WSC);
  for (const v of VEH) if (v.g && !v.g.parent) walk(v.g); // cars and people taken out of the scene while far
  for (const s of SURV) if (s.m && !s.m.parent) walk(s.m);
  for (const p of POIS) if (p.g && !p.g.parent) walk(p.g);
  let ng = 0,
    nm = 0,
    nt = 0;
  // textures: only a place's own (village name boards, shop signs, park names, posters), never a shared one
  const TX = ["map", "emissiveMap", "alphaMap"],
    texOf = (S, m) => {
      if (m && !m.isBufferGeometry) for (const k of TX) if (m[k] && m[k].isTexture) S.add(m[k]);
    },
    usedT = new Set(),
    mineT = new Set();
  for (const r of used) texOf(usedT, r);
  if (!PFKEEP.tex) {
    PFKEEP.tex = new Set();
    for (const r of PFKEEP) texOf(PFKEEP.tex, r);
    if (typeof TXA != "undefined" && TXA.tex) PFKEEP.tex.add(TXA.tex);
  }
  for (const r of mine) {
    // (_kp: the lifted copies of materials, 17d. Freed with the last wind farm near, their program was built anew at the next one: a jerk; the user's dump, 1.1.2027)
    if (used.has(r) || PFKEEP.has(r) || r._kp) continue;
    texOf(mineT, r);
    PFD.push(r);
    if (r.isBufferGeometry) ng++;
    else nm++;
  }
  for (const t of mineT)
    if (!usedT.has(t) && !PFKEEP.tex.has(t)) {
      PFD.push(t);
      nt++;
    }
  WS.tg.push("place to free " + (g.userData.id || "?"));
  PFS.tex = (PFS.tex || 0) + nt;
  PFS.places++;
  PFS.geo += ng;
  PFS.mat += nm;
  PFS.last = (g.userData.id || "?") + ": " + ng + " geometries, " + nm + " materials, " + nt + " textures in " + (performance.now() - t0).toFixed(1) + " ms";
}

// far-sign texts (SGT, SGT2 in 11-road-signs.js) were kept forever, one per name ever seen: the texture count kept
// growing as new villages (new names) appeared. Every 10 s those no object in the scene uses are freed
let SGTW = 0;
const SGTF = { n: 0, used: 0 };
function sgtSweep() {
  const n = performance.now();
  if (n - SGTW < 10000) return;
  SGTW = n;
  const used = new Set(),
    take = (m) => {
      if (m) for (const k of ["map", "emissiveMap", "alphaMap"]) if (m[k] && m[k].isTexture) used.add(m[k]);
    };
  const walk = (o) =>
    o &&
    o.traverse((q) => {
      if (Array.isArray(q.material)) q.material.forEach(take);
      else take(q.material);
    });
  walk(scene);
  walk(WSC);
  for (const v of VEH) if (v.g && !v.g.parent) walk(v.g);
  for (const s of SURV) if (s.m && !s.m.parent) walk(s.m);
  for (const p of POIS) {
    if (p.g && !p.g.parent) walk(p.g);
    if (p.fp && !p.fp.parent) walk(p.fp);
  }
  SGTF.used = used.size;
  for (const C of [typeof SGT != "undefined" ? SGT : null, typeof SGT2 != "undefined" ? SGT2 : null]) {
    if (!C) continue;
    for (const [k, t] of C)
      if (!used.has(t)) {
        t.dispose();
        C.delete(k);
        SGTF.n++;
      }
  }
}

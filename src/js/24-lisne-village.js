// ---- village Lisne: the detonation magazine ----
let MAGOBJ = null,
  magMsgT = 0;
function buildLisne(g) {
  buildTown(g, { axis: "x", seed: 61, models: ["sub-a", "sub-c", "sub-g", "sub-h", "sub-k"], noWeap: 1 });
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
function storyUpd(dt) {
  if (PLANE.g && PLANE.g.userData.fb && kmodels["ap-plane"]) {
    PLANE.g.remove(PLANE.g.userData.fb);
    const p = mkPlane();
    p.rotation.y = 0.4;
    PLANE.g.add(p);
    PLANE.g.userData.fb = null;
  }
  if (Q.s >= 6 && !window.UNL.canister) window.UNL.canister = 1;
  if (Q.s >= 11 && !window.UNL.bomb) window.UNL.bomb = 1;
  const px = pl.position.x,
    pz = pl.position.z;
  villageEnsure(px, pz);
  cryoUpd(dt, px, pz);
  houseUpd(dt);
  if (FLYING) flightUpd(dt);
  droneUpd(dt);
  zoneUpd(dt);
  cloakUpd(dt);
  shipUpd(dt);
  nestUpd(dt);
  rvUpd(dt);
  magUpd(dt);
  dispUpd();
  let pb1 = 0;
  for (const p of POIS) {
    const d = Math.hypot(p.x - px, p.z - pz);
    if (p.g && p.id != "plane" && !/in$/.test(p.id)) {
      const lim = FLYING ? (/^park/.test(p.id) ? 320 : 500) : 118;
      p._nr = p._nr ? d - p.r < lim + 70 : d - p.r < lim;
      p.g.visible = p._nr;
    }
    if (FLYING && !(p.g && p.g.visible) && !p.dead && !/in$/.test(p.id) && d < 2300) {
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
      d < (FLYING ? 640 : 150) &&
      !p.g &&
      !p.dead &&
      !(pb1 && !/in$/.test(p.id)) &&
      (kleft <= 0 || !kl || performance.now() - KT0 > 30000)
    ) {
      pb1 = 1;
      p.g = new THREE.Group();
      p.g.position.set(p.x, /in$/.test(p.id) ? UG : 0, p.z);
      p.g.userData.id = p.id;
      scene.add(p.g);
      p.build(p.g);
      furnish(p.g);
      dressExt(p.g);
      addMeds(p.g);
      intVis();
    } else if (d > (FLYING ? 700 : 190) && p.g) {
      scene.remove(p.g);
      p.g = null;
      for (let i = VEH.length - 1; i >= 0; i--)
        if (VEH[i].c == "poi:" + p.id) {
          scene.remove(VEH[i].g);
          VEH.splice(i, 1);
        }
      for (let i = SURV.length - 1; i >= 0; i--)
        if (SURV[i].c == "poi:" + p.id) {
          const sv = SURV[i];
          scene.remove(sv.m);
          if (sv.mx) {
            sv.mx.stopAllAction();
            const q = kmix.indexOf(sv.mx);
            if (q >= 0) kmix.splice(q, 1);
          }
          SURV.splice(i, 1);
        }
      for (let i = obstacles.length - 1; i >= 0; i--)
        if (obstacles[i].c == "poi:" + p.id) obstacles.splice(i, 1);
      if (p.id == "nest") nestCore = null;
      if (p.id == "ship") shipCore = null;
      {
        const nn = NESTS.find((q) => q.id == p.id && q.id != "ship");
        if (nn) nn.core = null;
      }
    }
  }
  let near = null,
    nd = 3.5;
  for (const n of NPCS) {
    const dx = px - n.x,
      dz = pz - n.z,
      d = Math.hypot(dx, dz);
    n.m.visible = !FLYING && d < 150;
    n.m.position.y = inInt(n.x, n.z) ? UG : 0;
    if (d < 12) n.m.rotation.y = Math.atan2(dx, dz);
    n.m.rotation.z = Math.sin(T * 1.5 + n.z) * 0.04;
    if (d < nd) {
      nd = d;
      near = n;
    }
    const v = new THREE.Vector3(n.x, 2.6, n.z).project(cam),
      s = n.tag.style;
    if (n.m.visible && v.z < 1 && d < 30) {
      s.display = "block";
      s.left = (v.x * 0.5 + 0.5) * innerWidth + "px";
      s.top = (-0.5 * v.y + 0.5) * innerHeight + "px";
    } else s.display = "none";
  }
  nearNpcV = near;
  NEARV = null;
  if (!DRIVE) {
    let bd = 1e9;
    for (const v of VEH) {
      const d = Math.hypot(v.x - px, v.z - pz);
      if (d < v.len * 0.5 + 2.2 && d < bd) {
        bd = d;
        NEARV = v;
      }
    }
  }
  nearVanV = !!NEARV;
  $("hit").style.display = DRIVE && !dlgOpen ? "none" : "";
  {
    const sw = $("sw");
    if (sw)
      sw.style.display =
        (GUN.pistol || GUN.shotgun || GUN.rifle || gear.collector || MAGT > 0) &&
        !DRIVE &&
        !FLYING &&
        !inInt(px, pz)
          ? "block"
          : "none";
  }
  runBtn();
  {
    const L = FLYING
        ? sprayEmpty()
          ? "Empty"
          : "Spray"
        : DRIVE
          ? "Hit"
          : nearVanV
            ? "Drive"
            : nearPlane()
              ? "Board"
              : (Q.s == 12 &&
                    gear.bomb &&
                    cloakOn() &&
                    Math.hypot(pl.position.x - 4000, pl.position.z + 40) < 42) ||
                  (gear.rocket && bossNear())
                ? "Fire"
                : nearNestBomb()
                  ? "Plant"
                  : nearHN()
                    ? "Talk"
                    : medNear()
                      ? "Take"
                      : dispNear()
                        ? "Take"
                        : near || nearSurv()
                          ? "Talk"
                          : GUN.cur == "magnet"
                            ? magLabel()
                            : GUN.cur == "mine"
                              ? mineLabel()
                              : "Hit",
      hb = $("hit");
    if (L == "Spray" && FLY.sp) {
      const pc = Math.max(0, Math.min(100, Math.round(((FLY.tank || 0) / TANK) * 100))),
        h = pc + "%";
      if (hb._h !== h) {
        hb._h = h;
        hb.innerHTML = h;
      }
    } else {
      if (hb._h) {
        hb._h = null;
      }
      hb.textContent = L;
    }
    hb.classList.toggle("mg", GUN.cur == "magnet" && L == magLabel() && !FLYING && !DRIVE);
    hb.classList.toggle("mo", GUN.cur == "mine" && L == mineLabel() && !FLYING && !DRIVE);
    if (!FLYING && !DRIVE && L == "Hit" && inInt(px, pz)) hb.style.display = "none";
  }
  for (const s of SURV) {
    if (REC) {
      s.m.visible = false;
      continue;
    }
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
    if (s.t <= 0 && !s.sit) {
      s.t = 2 + R() * 3;
      s.tx = s.hx + (R() - 0.5) * 6;
      s.tz = s.hz + (R() - 0.5) * 6;
    }
    const dx = s.tx - s.m.position.x,
      dz = s.tz - s.m.position.z,
      d = Math.hypot(dx, dz);
    const qx = px - s.m.position.x,
      qz = pz - s.m.position.z,
      near = !s.sit && !FLYING && qx * qx + qz * qz < (s.nr ? 36 : 16);
    if (near !== !!s.nr && s.mx) s.mx.timeScale = near ? 0 : 1;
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
    if (!INF)
      for (const f of foes)
        if (!f.dead) {
          const fx = f.m.position.x - s.m.position.x,
            fz = f.m.position.z - s.m.position.z,
            fd = Math.hypot(fx, fz);
          if (fd < 1.6) {
            s.eat = 60;
            s.m.visible = false;
            break;
          }
          if (fd < 30 && Math.hypot(f.m.position.x - px, f.m.position.z - pz) > 14) {
            f.vx = (-fx / fd) * 3;
            f.vz = (-fz / fd) * 3;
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
  $("cmp").innerHTML = "";
  if (nestCore) nestCore.scale.setScalar(1 + Math.sin(T * 3) * 0.08);
}

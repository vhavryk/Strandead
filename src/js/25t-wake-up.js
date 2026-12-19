// ---- a new game begins in capsule 7 of the cryo centre (the user chose it on 19.12.2026 instead of text on a black screen) ----
// 12 s: darkness and a heart, two blinks, the frosted glass with the capsule's report and a red alarm light, the glass goes up in steam,
// the camera comes out to the place where the hero stands. Any tap after 1 s skips it. The room is the real one; the eyelids, the frost
// and the steam lie over the picture. The clock is its own and takes at most 0.1 s a frame, so a slow first frame skips nothing.
// The rest of the story is on the terminal by the door (wakeTerm, wakeLog)
const WAKE = { on: false, t: 0, END: 12.4, beat: 0, alarm: 0, hiss: 0, term: null };
SFX.alarm = (t) => {
  audTone(t, 0.32, 620, 0, "triangle", 0.1);
  audTone(t + 0.36, 0.32, 470, 0, "triangle", 0.1);
};
SFX.hiss = (t) => {
  audNoise(t, 1.5, 5200, 0.6, "highpass", 0.3, 1800);
  audTone(t, 0.9, 90, 48, "sine", 0.25);
};
{
  const st = document.createElement("style");
  st.textContent =
    "#wake{position:fixed;inset:0;z-index:9;overflow:hidden;touch-action:none;transition:opacity .5s}#wake>div{position:absolute;inset:0}" +
    "#wake canvas{position:absolute;inset:0;width:100%;height:100%}#wake .red{background:radial-gradient(ellipse at 50% 20%,rgba(255,40,30,.55),rgba(160,0,10,.28) 60%,rgba(60,0,10,.4));opacity:0}" +
    "#wake .steam{background:radial-gradient(ellipse at 50% 85%,#fff 10%,rgba(235,245,255,.85) 45%,rgba(220,235,255,.35));opacity:0}" +
    "#wake .scr{position:absolute;left:50%;top:20%;transform:translateX(-50%);width:min(440px,70vw);white-space:pre;font:700 var(--tb)/1.7 ui-monospace,Menlo,Consolas,monospace;color:#bff4ff;text-shadow:0 0 8px #37c8ff,0 0 2px #04202c}" +
    "#wake .scr b{display:block;font-size:var(--th);line-height:1.5;color:#ff9a8a;text-shadow:0 0 10px #ff2a1a,0 0 2px #300}#wake .scr b.ok{color:#9dffc4;text-shadow:0 0 10px #18d070,0 0 2px #032}" +
    "#wake .lid{left:-12%!important;right:-12%!important;height:62%;background:#000;bottom:auto!important}#wake .lid.u{top:0!important;border-radius:0 0 50% 50%/0 0 26% 26%}#wake .lid.d{top:auto!important;bottom:0!important;border-radius:50% 50% 0 0/26% 26% 0 0}" +
    "#wake .skip{inset:auto 0 14px!important;text-align:center;font:600 var(--tb) system-ui,sans-serif;color:#c8cbd2;opacity:.6}" +
    "body.wake :is(#hud,#top,#fsb,#bt,#bt button,#run,#stick,#dot,#msg,.tag){visibility:hidden!important}";
  document.head.appendChild(st);
}
function wakeFrost() {
  const c = document.createElement("canvas"),
    x = c.getContext("2d"),
    W = (c.width = 768),
    H = (c.height = 432);
  x.fillStyle = "rgba(206,230,248,.62)";
  x.fillRect(0, 0, W, H);
  // needles of ice, thicker to the edges
  x.lineCap = "round";
  for (let i = 0; i < 420; i++) {
    const a = Math.random() * 6.283,
      r = 0.62 + Math.random() * 0.5,
      px = W / 2 + (Math.cos(a) * r * W) / 2,
      py = H / 2 + (Math.sin(a) * r * H) / 2,
      l = 16 + Math.random() * 54,
      b = a + Math.PI + (Math.random() - 0.5) * 1.1;
    x.strokeStyle = "rgba(255,255,255," + (0.15 + Math.random() * 0.4).toFixed(2) + ")";
    x.lineWidth = 0.8 + Math.random() * 2;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l);
    for (let k = 1; k < 4; k++)
      for (const s of [-1, 1]) {
        const q = (l * k) / 4,
          m = l * 0.22;
        x.moveTo(px + Math.cos(b) * q, py + Math.sin(b) * q);
        x.lineTo(px + Math.cos(b) * q + Math.cos(b + s) * m, py + Math.sin(b) * q + Math.sin(b + s) * m);
      }
    x.stroke();
  }
  // the breath has melted a hole in the middle
  x.globalCompositeOperation = "destination-out";
  x.setTransform(W / 2, 0, 0, H / 2, W / 2, H / 2);
  const g = x.createRadialGradient(0, 0.1, 0.1, 0, 0.1, 0.95);
  g.addColorStop(0, "rgba(0,0,0,.72)");
  g.addColorStop(0.55, "rgba(0,0,0,.5)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(-1, -1, 2, 2);
  return c;
}
function wakeStart() {
  const e = document.createElement("div");
  e.id = "wake";
  e.innerHTML =
    '<div class="red"></div><div class="gl"><div class="scr"></div></div><div class="steam"></div><div class="lid u"></div><div class="lid d"></div><div class="skip">Tap to skip</div>';
  const q = (s) => e.querySelector(s);
  q(".gl").prepend(wakeFrost());
  Object.assign(WAKE, { on: true, t: 0, beat: 0.3, alarm: 3.9, hiss: 0, e, red: q(".red"), gl: q(".gl"), ice: q("canvas"), scr: q(".scr"), steam: q(".steam"), u: q(".u"), d: q(".d"), txt: "" });
  e.addEventListener("pointerdown", (v) => {
    v.preventDefault();
    if (WAKE.t > 1) wakeEnd();
  });
  document.body.appendChild(e);
  document.body.classList.add("wake");
}
function wakeEnd() {
  if (!WAKE.on) return;
  WAKE.on = false;
  document.body.classList.remove("wake");
  const e = WAKE.e;
  e.style.opacity = 0;
  e.style.pointerEvents = "none";
  setTimeout(() => e.remove(), 600);
}
// after the camera of the frame has been set (01)
function wakeUpd(dt) {
  if (!WAKE.on) return;
  const t = (WAKE.t += Math.min(0.1, dt)),
    L = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))),
    S = (a, b) => ((k) => k * k * (3 - 2 * k))(L(a, b));
  if (t >= WAKE.END) return wakeEnd();
  if (t > WAKE.beat && t < 9) {
    sfx("beat");
    WAKE.beat = t + (t < 4 ? 0.95 : 0.75);
  }
  if (t > WAKE.alarm && t < 11.6) {
    sfx("alarm");
    WAKE.alarm = t + 1.4;
  }
  if (t > 8.8 && !WAKE.hiss) {
    WAKE.hiss = 1;
    sfx("hiss");
  }
  // the eyelids: 0 shut, 1 open
  const o = t < 2.4 ? S(1.4, 1.9) * 0.35 - S(2, 2.3) * 0.35 : t < 3.75 ? S(2.6, 3.2) * 0.6 - S(3.4, 3.65) * 0.5 : 0.1 + S(3.75, 4.6) * 0.9;
  WAKE.u.style.transform = "translateY(" + (-o * 101).toFixed(1) + "%)";
  WAKE.d.style.transform = "translateY(" + (o * 101).toFixed(1) + "%)";
  WAKE.red.style.opacity = ((0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(((t - 3.9) * 6.283) / 1.4)), 1.5)) * (1 - S(10.4, 12.2)) * 0.75).toFixed(3);
  WAKE.ice.style.opacity = (1 - 0.5 * S(5, 8.5)).toFixed(3);
  // the report is typed on the glass
  const n = Math.floor(Math.max(0, t - 4.5) * 26),
    cut = (s, from) => s.slice(0, Math.max(0, n - from)),
    tx = "CRYO CHAMBER 7<b>" + cut("PRESSURE LOST", 4) + "</b>" + cut("PATIENT: CANCER", 42) + '<b class="ok">' + cut("STATUS: CURED", 62) + "</b>" + cut("DATE: UNKNOWN", 84);
  if (n > 0 && tx != WAKE.txt) WAKE.scr.innerHTML = WAKE.txt = tx;
  WAKE.gl.style.transform = "translateY(" + (-S(8.9, 10.1) * 106).toFixed(1) + "%)";
  WAKE.steam.style.opacity = (0.8 * S(8.8, 9.4) * (1 - S(9.7, 11.4))).toFixed(3);
  // from the bunk of the capsule (its middle is 2.5 m behind the hero) out to the hero's eyes
  const k = S(9.9, 12),
    br = Math.sin(t * 1.7) * 0.012;
  cam.position.set(pl.position.x, pl.position.y + 2.15 + (1.7 - 2.15) * k + br, pl.position.z - 2.75 * (1 - k));
  cam.rotation.set(-0.1 * (1 - k), Math.PI + (S(10.3, 12.2) * Math.PI) / 2, 0.05 * Math.sin(t * 0.9) * (1 - k));
}
// the terminal on the wall by the door and its log: opens by itself the first time, before the hero has the axe
function wakeTerm(g) {
  const c = document.createElement("canvas"),
    x = c.getContext("2d");
  c.width = 512;
  c.height = 320;
  x.fillStyle = "#06141c";
  x.fillRect(0, 0, 512, 320);
  x.font = "700 30px ui-monospace,Menlo,Consolas,monospace";
  [
    ["CHAMBER LOG 7", "#7fe8ff"],
    ["", ""],
    ["CANCER      CURED", "#5dffa0"],
    ["VIRUS       ACTIVE", "#ff5a4a"],
    ["STAFF       NO REPLY", "#ffd257"],
    ["DATE        UNKNOWN", "#ffd257"],
  ].forEach(([s, f], i) => {
    x.fillStyle = f || "#000";
    x.fillText(s, 40, 64 + i * 46);
  });
  A(g, Bx(0.16, 1.9, 2.9), 0x33475c, 11.75, 2.5, -5.2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.69), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
  m.position.set(11.65, 2.5, -5.2);
  m.rotation.y = -Math.PI / 2;
  g.add(m);
}
function wakeLog() {
  const U = window.UNL;
  if (!U || U.t_log || gear.pipe || WAKE.on || MENUON || dlgOpen || !INSIDE || Math.abs(pl.position.x + 993) > 3 || Math.abs(pl.position.z + 70) > 8) return;
  U.t_log = 1;
  talkLines(
    "Terminal",
    ["Chamber log 7. You were frozen so you could one day be cured of cancer.", "The virus built for that killed the cancer. Then it kept going.", "Staff on duty: no reply. Date: unknown.", "To leave, step on the glowing pad by the door. There is an axe somewhere near the center."],
    () => {},
  );
}

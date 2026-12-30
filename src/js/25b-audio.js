// ---- sound: everything is synthesised with the Web Audio API (no sound files) ----
// One-shot effects: sfx("pistol" | "rifle" | "shotgun" | "boom" | "chop" | "hurt" | "kill" | "pick" | "craft").
// Loops follow the game state each frame (audUpd): chainsaw, rock harvester, car, plane, and a quiet wind.
// The audio starts on the first touch / key (browsers do not allow sound before that). On/off is in Settings.
const AUD = {
  ctx: null,
  out: null,
  noise: null,
  on: true,
  VOL: 0.55,
  loops: {},
  last: {},
};
try {
  AUD.on = localStorage.getItem("strandead_sound") !== "0";
} catch (e) {}
function audInit() {
  if (AUD.ctx) {
    if (AUD.ctx.state == "suspended") AUD.ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const c = new AC();
  AUD.ctx = c;
  // a soft limiter on the master bus so stacked shots and blasts do not clip
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 6;
  AUD.out = c.createGain();
  AUD.out.gain.value = AUD.on ? AUD.VOL : 0;
  AUD.out.connect(comp);
  comp.connect(c.destination);
  // 2 s of white noise, shared by every noisy sound
  const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
    d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  AUD.noise = n;
}
for (const ev of ["pointerdown", "touchstart", "keydown"]) addEventListener(ev, audInit, { passive: true });
function audSet(on) {
  AUD.on = on;
  try {
    localStorage.setItem("strandead_sound", on ? "1" : "0");
  } catch (e) {}
  if (AUD.out) AUD.out.gain.setTargetAtTime(on ? AUD.VOL : 0, AUD.ctx.currentTime, 0.05);
}
// building blocks
function audNoise(t, dur, f, q, type, vol, f2) {
  const c = AUD.ctx,
    s = c.createBufferSource(),
    fl = c.createBiquadFilter(),
    g = c.createGain();
  s.buffer = AUD.noise;
  fl.type = type || "lowpass";
  fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  fl.Q.value = q || 0.7;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(fl);
  fl.connect(g);
  g.connect(AUD.out);
  s.start(t, Math.random() * 1.5);
  s.stop(t + dur + 0.05);
}
function audTone(t, dur, f, f2, type, vol) {
  const c = AUD.ctx,
    o = c.createOscillator(),
    g = c.createGain();
  o.type = type || "sine";
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(AUD.out);
  o.start(t);
  o.stop(t + dur + 0.05);
}
const SFX = {
  pistol: (t) => {
    audNoise(t, 0.16, 2600, 0.8, "lowpass", 0.7, 500);
    audTone(t, 0.12, 160, 60, "triangle", 0.5);
  },
  rifle: (t) => {
    audNoise(t, 0.1, 3200, 0.8, "lowpass", 0.55, 700);
    audTone(t, 0.08, 140, 70, "triangle", 0.35);
  },
  shotgun: (t) => {
    audNoise(t, 0.38, 1800, 0.6, "lowpass", 0.95, 220);
    audTone(t, 0.25, 110, 40, "sine", 0.7);
  },
  boom: (t) => {
    audNoise(t, 1.2, 900, 0.5, "lowpass", 1, 60);
    audTone(t, 0.9, 80, 28, "sine", 0.9);
  },
  chop: (t) => {
    audNoise(t, 0.09, 1500, 2.5, "bandpass", 0.7);
    audTone(t, 0.07, 420, 180, "square", 0.12);
  },
  // the axe goes through the air: a thin whistle that rises and dies away; from above (2) lower and longer
  whoosh: (t) => {
    audWhoosh(t, 0.2, 500, 2100, 0.5);
  },
  whoosh2: (t) => {
    audWhoosh(t, 0.24, 360, 1500, 0.65);
  },
  hurt: (t) => {
    audTone(t, 0.25, 220, 90, "sawtooth", 0.22);
    audNoise(t, 0.15, 700, 1, "lowpass", 0.35);
  },
  kill: (t) => {
    audNoise(t, 0.28, 1200, 1.5, "bandpass", 0.45, 300);
    audTone(t, 0.22, 300, 70, "square", 0.12);
  },
  pick: (t) => {
    audTone(t, 0.08, 660, 0, "triangle", 0.22);
    audTone(t + 0.07, 0.12, 990, 0, "triangle", 0.22);
  },
  // drone laser: a crackling zap that falls from a scream to a thump, and the whine that rises while it aims
  laser: (t) => {
    audTone(t, 0.38, 2400, 140, "sawtooth", 0.32);
    audTone(t, 0.3, 1200, 90, "square", 0.12);
    audNoise(t, 0.3, 4000, 0.7, "highpass", 0.45);
    audTone(t, 0.5, 90, 35, "sine", 0.6);
  },
  lzcharge: (t) => {
    audTone(t, LZ.CHARGE, 280, 1500, "triangle", 0.1);
    audTone(t, LZ.CHARGE, 284, 1520, "sawtooth", 0.035);
  },
  beat: (t) => {
    audTone(t, 0.14, 70, 45, "sine", 0.55);
    audTone(t + 0.17, 0.12, 62, 42, "sine", 0.4);
  },
  growl: (t) => {
    const c = AUD.ctx,
      o = c.createOscillator(),
      lf = c.createOscillator(),
      lg = c.createGain(),
      fl = c.createBiquadFilter(),
      g = c.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(95, t);
    o.frequency.exponentialRampToValueAtTime(60, t + 0.7);
    lf.frequency.value = 23; // rough throat rattle
    lg.gain.value = 18;
    lf.connect(lg);
    lg.connect(o.frequency);
    fl.type = "lowpass";
    fl.frequency.value = 520;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
    o.connect(fl);
    fl.connect(g);
    g.connect(AUD.out);
    o.start(t);
    lf.start(t);
    o.stop(t + 0.8);
    lf.stop(t + 0.8);
  },
  roar: (t) => {
    SFX.growl(t);
    audNoise(t, 1.4, 700, 0.8, "lowpass", 0.6, 120);
    audTone(t, 1.3, 70, 38, "sawtooth", 0.35);
  },
  click: (t) => {
    audNoise(t, 0.03, 4000, 2, "highpass", 0.35);
    audTone(t, 0.03, 1800, 0, "square", 0.08);
  },
  // the swap: cloth, then a soft click
  swap: (t) => {
    audNoise(t, 0.09, 1500, 1.2, "bandpass", 0.14, 2600);
    audNoise(t + 0.12, 0.03, 3600, 2, "highpass", 0.16);
    audTone(t + 0.12, 0.03, 1200, 0, "square", 0.04);
  },
  // the medkit: its lock, then three warm notes up
  heal: (t) => {
    audNoise(t, 0.04, 3200, 2, "highpass", 0.22);
    audNoise(t + 0.08, 0.16, 1400, 1.4, "bandpass", 0.2, 3000);
    audTone(t + 0.16, 0.16, 523, 0, "triangle", 0.15);
    audTone(t + 0.26, 0.16, 659, 0, "triangle", 0.15);
    audTone(t + 0.36, 0.3, 784, 0, "triangle", 0.17);
  },
  // the can: it hisses open, two gulps
  drink: (t) => {
    audNoise(t, 0.05, 2400, 2, "bandpass", 0.35);
    audNoise(t + 0.03, 0.2, 5200, 0.8, "highpass", 0.22);
    audTone(t + 0.26, 0.09, 260, 150, "sine", 0.32);
    audTone(t + 0.42, 0.09, 240, 140, "sine", 0.3);
  },
  punch: (t) => {
    audNoise(t, 0.09, 620, 0.9, "lowpass", 0.6, 200);
    audTone(t, 0.09, 150, 65, "sine", 0.4);
  },
  // a tree goes over: the wood creaks and tears, the leaves rush
  timber: (t) => {
    audNoise(t, 0.12, 1700, 3, "bandpass", 0.45, 900);
    audTone(t + 0.05, 0.5, 210, 85, "sawtooth", 0.05);
    audNoise(t + 0.1, 0.55, 900, 4, "bandpass", 0.3, 380);
    audNoise(t + 0.45, 0.6, 2400, 0.5, "highpass", 0.06);
  },
  // ... and hits the ground
  thud: (t) => {
    audNoise(t, 0.4, 420, 0.7, "lowpass", 0.8, 80);
    audTone(t, 0.32, 78, 34, "sine", 0.7);
    audNoise(t, 0.35, 2600, 0.5, "highpass", 0.12);
  },
  // a stone breaks
  crack: (t) => {
    audNoise(t, 0.08, 2600, 1.4, "bandpass", 0.6, 900);
    audNoise(t + 0.04, 0.22, 760, 0.8, "lowpass", 0.45, 200);
    audNoise(t + 0.2, 0.05, 1500, 2, "bandpass", 0.16);
    audNoise(t + 0.29, 0.05, 1200, 2, "bandpass", 0.12);
  },
  step: (t) => {
    audNoise(t, 0.07, 420 + Math.random() * 160, 0.9, "lowpass", 0.16);
  },
  done: (t) => {
    audTone(t, 0.14, 523, 0, "triangle", 0.22);
    audTone(t + 0.12, 0.14, 659, 0, "triangle", 0.22);
    audTone(t + 0.24, 0.14, 784, 0, "triangle", 0.24);
    audTone(t + 0.36, 0.5, 1047, 0, "triangle", 0.26);
    audTone(t + 0.36, 0.5, 523, 0, "sine", 0.18);
  },
  craft: (t) => {
    audTone(t, 0.12, 523, 0, "triangle", 0.2);
    audTone(t + 0.09, 0.12, 659, 0, "triangle", 0.2);
    audTone(t + 0.18, 0.25, 784, 0, "triangle", 0.22);
  },
};
// gap (s) below which the same sound is not started again (a rifle burst or many pickups in one frame)
const SFXGAP = { timber: 0.2, thud: 0.15, crack: 0.08, swap: 0.25, heal: 0.3, drink: 0.3, laser: 0.2, lzcharge: 1, rifle: 0.06, pick: 0.06, kill: 0.05, hurt: 0.15, chop: 0.05, step: 0.18, growl: 0.5, roar: 3, click: 0.2, beat: 0.3 };
// noise through a narrow band that climbs from f to f2 at two thirds of the way and falls back a little; loudest there
function audWhoosh(t, dur, f, f2, vol) {
  const c = AUD.ctx,
    k = 0.92 + Math.random() * 0.16, // no two alike
    m = t + dur * 0.62;
  for (const [q, a, w] of [[1.6, 1, 1], [9, 1.5, 1.7]]) {
    // (a wide band = the air, a narrow one over it = the whistle)
    const s = c.createBufferSource(),
      fl = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = AUD.noise;
    fl.type = "bandpass";
    fl.Q.value = q;
    fl.frequency.setValueAtTime(f * w * k, t);
    fl.frequency.exponentialRampToValueAtTime(f2 * w * k, m);
    fl.frequency.exponentialRampToValueAtTime(f2 * w * k * 0.6, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * a, m);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(fl);
    fl.connect(g);
    g.connect(AUD.out);
    s.start(t, Math.random() * 0.3);
    s.stop(t + dur + 0.02);
  }
}
function sfx(name) {
  if (!AUD.ctx || !AUD.on || !SFX[name] || AUD.ctx.state != "running") return;
  const t = AUD.ctx.currentTime;
  if (t - (AUD.last[name] || -9) < (SFXGAP[name] || 0.02)) return;
  AUD.last[name] = t;
  try {
    SFX[name](t);
  } catch (e) {}
}
// a continuous sound: an oscillator (and optional noise) through a filter, with its level and pitch set each frame
function audLoop(k, type, f, flt, fq, noiseVol) {
  if (AUD.loops[k]) return AUD.loops[k];
  const c = AUD.ctx,
    o = c.createOscillator(),
    fl = c.createBiquadFilter(),
    g = c.createGain();
  o.type = type;
  o.frequency.value = f;
  fl.type = "lowpass";
  fl.frequency.value = flt;
  fl.Q.value = fq || 1;
  g.gain.value = 0;
  o.connect(fl);
  if (noiseVol) {
    const s = c.createBufferSource(),
      ng = c.createGain();
    s.buffer = AUD.noise;
    s.loop = true;
    ng.gain.value = noiseVol;
    s.connect(ng);
    ng.connect(fl);
    s.start();
  }
  fl.connect(g);
  g.connect(AUD.out);
  o.start();
  return (AUD.loops[k] = { o, fl, g });
}
// only when the level or pitch really changes: a new ramp every frame piles up events on the audio thread
function audLvl(L, v, f, tc) {
  const t = AUD.ctx.currentTime;
  if (L.v === undefined || Math.abs(v - L.v) > 0.004) {
    L.g.gain.setTargetAtTime(v, t, tc || 0.08);
    L.v = v;
  }
  if (f && (L.f === undefined || Math.abs(f - L.f) > 3)) {
    L.o.frequency.setTargetAtTime(f, t, 0.1);
    L.f = f;
  }
}
function audUpd() {
  if (!AUD.ctx || AUD.ctx.state != "running") return;
  if ((AUD.k = (AUD.k || 0) + 1) % 4) return; // engines and wind change slowly: 15 times a second is plenty
  const saw = audLoop("saw", "sawtooth", 95, 1400, 2, 0.15),
    harv = audLoop("harv", "sawtooth", 820, 3200, 3, 0.25),
    car = audLoop("car", "sawtooth", 55, 500, 1.5, 0.05),
    fly = audLoop("fly", "sawtooth", 70, 650, 1, 0.12),
    wind = audLoop("wind", "sine", 1, 380, 0.5, 1);
  const sOn = typeof SAWON != "undefined" && SAWON && GUN.cur == "saw" && SAWT > 0;
  audLvl(saw, sOn ? 0.16 : 0, sOn ? 95 : 0);
  const hOn = typeof HVON != "undefined" && HVON && GUN.cur == "harv" && HVT > 0;
  audLvl(harv, hOn ? 0.09 : 0, hOn ? 820 : 0);
  const sp = DRIVE && VAN ? Math.abs(VAN.v || 0) : 0;
  audLvl(car, DRIVE ? 0.12 + Math.min(0.1, sp * 0.004) : 0, DRIVE ? 55 + sp * 2.2 : 0);
  audLvl(fly, FLYING ? 0.12 : 0, FLYING ? 72 : 0, 0.3);
  // wind: always there, a little stronger in flight; nothing while a menu is open
  audLvl(wind, MENUON ? 0 : FLYING ? 0.06 : 0.025, 0, 0.6);
}
function audHush() {
  if (!AUD.ctx || AUD.ctx.state != "running") return;
  for (const k in AUD.loops) {
    const L = AUD.loops[k];
    if (L.v) {
      L.g.gain.setTargetAtTime(0, AUD.ctx.currentTime, 0.05);
      L.v = 0;
    }
  }
}
// silent in the background: the audio clock stops while the page is hidden
document.addEventListener("visibilitychange", () => {
  if (!AUD.ctx) return;
  if (document.hidden) AUD.ctx.suspend();
  else AUD.ctx.resume();
});

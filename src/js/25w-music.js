// ---- music and the sounds of the place (the user, 24.12.2026), all made by the Web Audio API like the effects (25b):
// a slow soft pad of chords, a few plucked notes over it, a 4 s bar. Day: bright chords; golden evening and blue dusk:
// darker ones and a darker filter. Aliens within 30 m: a low heartbeat comes in and the plucks stop. Birds now and then
// in the daytime outdoors when no alien is near. Music On/Off in Settings (strandead_music), under Sound (all of it) ----
const MUS = { on: true, g: null, lp: null, next: 0, bar: 0, ten: 0, bird: 4, BAR: 4, VOL: 0.48 };
try {
  MUS.on = localStorage.getItem("strandead_music") !== "0";
} catch (e) {}
const MUSN = (n) => 440 * Math.pow(2, (n - 69) / 12), // MIDI note -> Hz
  MUSD = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], // Am F C G
  MUSE = [[57, 60, 64], [50, 53, 57], [52, 56, 59], [57, 60, 64]], // Am Dm E Am
  MUSP = [69, 72, 74, 76, 79, 81]; // the plucks: A minor pentatonic
function musSet(on) {
  MUS.on = on;
  try {
    localStorage.setItem("strandead_music", on ? "1" : "0");
  } catch (e) {}
  if (MUS.g) MUS.g.gain.setTargetAtTime(on ? MUS.VOL : 0, AUD.ctx.currentTime, 0.3);
}
function musInit() {
  const c = AUD.ctx;
  MUS.g = c.createGain();
  MUS.g.gain.value = MUS.on ? MUS.VOL : 0;
  MUS.lp = c.createBiquadFilter();
  MUS.lp.type = "lowpass";
  MUS.lp.frequency.value = 1600;
  MUS.lp.connect(MUS.g);
  MUS.g.connect(AUD.out);
  MUS.next = c.currentTime + 0.5;
}
// one note: an oscillator with a soft rise and a long fall
function musTone(t, f, dur, type, vol, att, dest) {
  const c = AUD.ctx,
    o = c.createOscillator(),
    g = c.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + att);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g);
  g.connect(dest || MUS.lp);
  o.start(t);
  o.stop(t + dur + 0.05);
}
function musBar(t) {
  const p = ENV.t / ENV.CYCLE,
    eve = p > 0.6 && p < 0.86 && !INSIDE,
    ch = (eve ? MUSE : MUSD)[MUS.bar++ % 4],
    B = MUS.BAR;
  MUS.lp.frequency.setTargetAtTime(eve ? 900 : MUS.ten > 0.5 ? 1000 : 1700, t, 1.5);
  for (const n of ch) {
    musTone(t, MUSN(n), B * 1.15, "triangle", 0.055, 1.4);
    musTone(t, MUSN(n) * 1.004, B * 1.15, "sine", 0.04, 1.8); // a little detuned: wider
  }
  musTone(t, MUSN(ch[0] - 12), B * 1.1, "sine", 0.07, 0.8); // the bass
  if (MUS.ten > 0.3) {
    // aliens near: a low heartbeat, two beats a second, stronger the more of them
    for (let i = 0; i < B * 2; i++) {
      const tb = t + i * 0.5;
      musTone(tb, 52, 0.28, "sine", 0.22 * MUS.ten, 0.01, MUS.g);
      musTone(tb + 0.16, 48, 0.24, "sine", 0.15 * MUS.ten, 0.01, MUS.g);
    }
  } else {
    const k = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < k; i++) {
      const tp = t + 0.5 + Math.floor(Math.random() * 7) * 0.5;
      musTone(tp, MUSN(MUSP[Math.floor(Math.random() * MUSP.length)] - (eve ? 12 : 0)), 1.6, "sine", 0.05, 0.01);
    }
  }
}
function musBird(t) {
  const c = AUD.ctx,
    pan = c.createStereoPanner ? c.createStereoPanner() : null;
  if (pan) {
    pan.pan.value = Math.random() * 1.6 - 0.8;
    pan.connect(AUD.out);
  }
  const n = 2 + Math.floor(Math.random() * 3),
    f0 = 2600 + Math.random() * 1600;
  for (let i = 0; i < n; i++) {
    const tt = t + i * (0.11 + Math.random() * 0.05),
      o = c.createOscillator(),
      g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(f0, tt);
    o.frequency.exponentialRampToValueAtTime(f0 * (1.25 + Math.random() * 0.3), tt + 0.06);
    g.gain.setValueAtTime(0, tt);
    g.gain.linearRampToValueAtTime(0.025, tt + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, tt + 0.08);
    o.connect(g);
    g.connect(pan || AUD.out);
    o.start(tt);
    o.stop(tt + 0.1);
  }
}
function musUpd(dt) {
  if (!AUD.ctx || AUD.ctx.state != "running") return;
  if (!MUS.g) musInit();
  // aliens near the hero (30 m): the tension, eased
  let n = 0;
  if (!FLYING)
    for (const f of foes) {
      if (f.dead || !f.m.visible) continue;
      const dx = f.m.position.x - pl.position.x,
        dz = f.m.position.z - pl.position.z;
      if (dx * dx + dz * dz < 900 && ++n > 3) break;
    }
  MUS.ten += ((n ? Math.min(1, 0.45 + n * 0.15) : 0) - MUS.ten) * Math.min(1, dt * 0.8);
  const t = AUD.ctx.currentTime;
  if (t > MUS.next - 0.3) {
    if (MUS.next < t) MUS.next = t + 0.05;
    if (MUS.on) musBar(MUS.next);
    MUS.next += MUS.BAR;
  }
  // birds: daytime, outdoors on foot or in the car, no alien near
  const p = ENV.t / ENV.CYCLE;
  if ((MUS.bird -= dt) <= 0) {
    MUS.bird = 4 + Math.random() * 7;
    if (!INSIDE && !FLYING && !n && (p < 0.6 || p > 0.86) && !ENV.rainOn) musBird(t + 0.05);
  }
}

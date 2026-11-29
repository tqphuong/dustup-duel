// Dustup Duel — synthesized sound, no audio files.
// Every effect is a small WebAudio patch: oscillators and filtered noise with a
// fast envelope. A lazy bass-pulse loop ticks along underneath, driven once a
// frame by the game so it stays in step with the match.

let ctx = null;
let musicOn = false;
let nextPulse = 0;
let pulseStep = 0;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, when = 0) {
  try {
    const c = ac();
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* audio is a garnish; a blocked context must never break the game */ }
}

function noise(dur, vol = 0.25, filterFreq = 1200, when = 0) {
  try {
    const c = ac();
    const t0 = c.currentTime + when;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
  } catch { /* see tone() */ }
}

export const sfx = {
  swing() { noise(0.12, 0.16, 2600); },
  hit() { tone(150, 0.12, 'triangle', 0.35, 60); noise(0.09, 0.3, 700); },
  kick() { tone(110, 0.18, 'triangle', 0.45, 45); noise(0.13, 0.38, 450); },
  block() { tone(880, 0.07, 'square', 0.12, 620); tone(1320, 0.05, 'square', 0.08, 990, 0.02); },
  cast() { tone(520, 0.22, 'sawtooth', 0.14, 1560); },
  burst() { noise(0.3, 0.3, 900); tone(240, 0.25, 'sine', 0.2, 70); },
  blip() { tone(660, 0.09, 'square', 0.12); },
  fight() { tone(440, 0.1, 'square', 0.16); tone(660, 0.14, 'square', 0.16, null, 0.1); },
  ko() { tone(90, 0.6, 'sine', 0.5, 30); noise(0.5, 0.4, 300); },
  round() { tone(523, 0.12, 'square', 0.14); tone(784, 0.18, 'square', 0.14, null, 0.12); },
};

// Called every frame while a match is running: a slow two-note bass pulse
// (root, fifth) that keeps the rooftop humming without a music file.
export function musicTick(nowSeconds, fighting) {
  if (!fighting) { musicOn = false; return; }
  if (!musicOn) { musicOn = true; nextPulse = nowSeconds; pulseStep = 0; }
  if (nowSeconds >= nextPulse) {
    const note = pulseStep % 2 === 0 ? 55 : 82.5;
    tone(note, 0.42, 'triangle', 0.1);
    pulseStep++;
    nextPulse = nowSeconds + 0.42;
  }
}

// Unlock audio on the first user gesture so later calls actually sound.
export function unlockAudio() { try { ac(); } catch { /* ignore */ } }

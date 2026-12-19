// A few synthesized sound effects (no audio files): wrench clank, gentle tick,
// radio blips, door bang, stamp thud, and a wind bed that muffles indoors.

let ctx = null;
let master = null;
let windGain = null;
let windFilter = null;
let muted = localStorage.getItem('pm-muted') === '1';

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.6;
  master.connect(ctx.destination);

  // Wind: looping filtered noise.
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; // brown-ish noise
    data[i] = last * 3.5;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  windFilter = ctx.createBiquadFilter();
  windFilter.type = 'lowpass';
  windFilter.frequency.value = 900;
  windGain = ctx.createGain();
  windGain.gain.value = 0;
  src.connect(windFilter).connect(windGain).connect(master);
  src.start();
}

export function isMuted() { return muted; }

export function toggleMute() {
  muted = !muted;
  localStorage.setItem('pm-muted', muted ? '1' : '0');
  if (master) master.gain.value = muted ? 0 : 0.6;
  return muted;
}

// strength 0..1, indoors muffles it.
export function setWind(strength, indoors) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const target = indoors ? 0.05 + strength * 0.06 : 0.12 + strength * 0.35;
  windGain.gain.setTargetAtTime(target, t, 0.25);
  windFilter.frequency.setTargetAtTime(indoors ? 260 : 500 + strength * 900, t, 0.25);
}

export function stopWind() {
  if (windGain) windGain.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
}

function tone(type, freq, dur, vol = 0.3, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, freq, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = vol;
  s.connect(f).connect(g).connect(master);
  s.start(t);
}

export function sfx(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'clank': // big satisfying wrench smack
      tone('square', 880, 0.12, 0.18, 420);
      tone('triangle', 1320, 0.3, 0.12, 1250);
      noiseBurst(0.08, 0.5, 2500);
      break;
    case 'whoosh':
      noiseBurst(0.12, 0.25, 900);
      break;
    case 'tick': // gentle tap
      tone('square', 1800, 0.04, 0.08);
      tone('square', 1800, 0.04, 0.06, null, 0.12);
      break;
    case 'crunch': // something broke
      noiseBurst(0.25, 0.6, 700);
      tone('sawtooth', 220, 0.3, 0.12, 60);
      break;
    case 'ice':
      noiseBurst(0.15, 0.4, 4000);
      tone('triangle', 2400, 0.1, 0.08, 1800);
      break;
    case 'bang': // door slamming in the wind
      noiseBurst(0.12, 0.5, 300);
      tone('sine', 90, 0.15, 0.25, 50);
      break;
    case 'radio': // two-tone radio chirp
      tone('square', 1200, 0.05, 0.07);
      tone('square', 1600, 0.06, 0.07, null, 0.06);
      noiseBurst(0.12, 0.06, 2000, 0.1);
      break;
    case 'blip':
      tone('square', 900 + Math.random() * 300, 0.03, 0.03);
      break;
    case 'jump':
      tone('square', 300, 0.08, 0.05, 520);
      break;
    case 'think':
      tone('sine', 660, 0.06, 0.06, 880);
      break;
    case 'stamp':
      noiseBurst(0.15, 0.7, 180);
      tone('sine', 70, 0.25, 0.35, 40);
      break;
    case 'good':
      tone('square', 523, 0.1, 0.08);
      tone('square', 659, 0.1, 0.08, null, 0.1);
      tone('square', 784, 0.18, 0.08, null, 0.2);
      break;
    case 'bad':
      tone('square', 300, 0.15, 0.08, 200);
      tone('square', 200, 0.25, 0.08, 120, 0.15);
      break;
    case 'pump':
      tone('sawtooth', 50, 1.2, 0.08, 60);
      break;
    case 'door':
      tone('square', 160, 0.06, 0.12);
      noiseBurst(0.1, 0.5, 400, 0.02);
      break;
    case 'pickup':
      tone('square', 700, 0.06, 0.06, 1100);
      break;
  }
}

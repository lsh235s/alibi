// All sound is synthesized here, so the game ships no audio files.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;

export function unlockAudio() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freq: number, dur: number, type: OscillatorType, vol = 1, slideTo?: number, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur: number, vol = 1, delay = 0) {
  if (!ctx || !master) return;
  const n = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  g.gain.value = vol;
  s.buffer = buf;
  s.connect(g).connect(master);
  s.start(ctx.currentTime + delay);
}

export const sfx = {
  move: () => tone(520, 0.06, 'square', 0.25),
  tick: () => tone(440, 0.09, 'square', 0.4),
  go: () => tone(880, 0.25, 'square', 0.5),
  shot: () => {
    noise(0.16, 0.5);
    tone(1400, 0.16, 'sawtooth', 0.35, 180);
  },
  kills: (k: number) => {
    for (let i = 0; i < k; i++) tone(620 * 2 ** (i / 4), 0.16, 'triangle', 0.6, undefined, 0.05 + i * 0.07);
  },
  miss: () => tone(160, 0.22, 'sawtooth', 0.4, 70),
  ally: () => {
    tone(300, 0.3, 'square', 0.45, 110);
    tone(210, 0.3, 'square', 0.35, 90, 0.05);
  },
  leak: () => tone(120, 0.3, 'sine', 0.7, 50),
  end: (perfect: boolean) => {
    const notes = perfect ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
    notes.forEach((f, i) => tone(f, 0.28, 'triangle', 0.55, undefined, i * 0.11));
  },
};

export const voice = {
  spin: () => tone(300, 0.05, 'square', 0.12),
  beat: (strong: boolean) => { tone(strong ? 70 : 58, 0.12, 'sine', strong ? 0.9 : 0.35, 40); tone(strong ? 110 : 90, 0.07, 'sine', strong ? 0.5 : 0.2, 60, 0.11); },
  stop: () => { noise(0.08, 0.4); tone(180, 0.12, 'square', 0.4, 90); },
  good: () => { tone(660, 0.12, 'triangle', 0.6); tone(880, 0.18, 'triangle', 0.6, undefined, 0.1); },
  meh: () => tone(420, 0.16, 'triangle', 0.45),
  bad: () => tone(200, 0.3, 'sawtooth', 0.45, 110),
  awful: () => { tone(260, 0.2, 'sawtooth', 0.5, 120); tone(130, 0.45, 'sawtooth', 0.5, 60, 0.15); },
};

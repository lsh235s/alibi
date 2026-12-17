// Sound effects are synthesized here. Background music and ending stingers are
// short MP3 files in public/audio (made with Suno, see README).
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

// ---------- music ----------
// Loops are decoded once and played through Web Audio so they loop without a gap.
// When the page is opened from a folder (file://), fetch is blocked, so an
// <audio> element plays the same file instead.
export type Track = 'title' | 'pudding' | 'anniversary' | 'monday';
const MUSIC_VOL: Record<Track, number> = { title: 0.55, pudding: 0.42, anniversary: 0.42, monday: 0.42 };
const base = './audio/';
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let musicBus: GainNode | null = null;
let current: { name: Track; stop: (fade: number) => void; rate: (r: number) => void } | null = null;
let muted = false;

function bus() {
  if (!ctx || !master) return null;
  if (!musicBus) { musicBus = ctx.createGain(); musicBus.gain.value = muted ? 0 : 1; musicBus.connect(ctx.destination); }
  return musicBus;
}
function buffer(name: string): Promise<AudioBuffer | null> {
  let p = buffers.get(name);
  if (!p) {
    p = fetch(base + name + '.mp3')
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => ctx!.decodeAudioData(b))
      .catch(() => null);
    buffers.set(name, p);
  }
  return p;
}
/** Start decoding every track early so the first switch has no delay. */
export function preloadMusic() {
  if (!ctx) return;
  for (const n of ['title', 'pudding', 'anniversary', 'monday', 'win', 'busted']) void buffer(n);
}

function playElement(name: string, vol: number, loop: boolean) {
  const a = new Audio(base + name + '.mp3');
  a.loop = loop;
  a.volume = muted ? 0 : vol * 0.35;
  void a.play().catch(() => {});
  return { stop: (fade: number) => { const v0 = a.volume; const t0 = performance.now(); const id = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / (fade * 1000 || 1)); a.volume = v0 * (1 - k); if (k >= 1) { clearInterval(id); a.pause(); } }, 50); }, rate: (r: number) => { a.playbackRate = r; } };
}

/** Cross-fade to a looping track. Calling it with the track already playing does nothing. */
export function playMusic(name: Track) {
  if (!ctx) return;
  if (current?.name === name) return;
  stopMusic(0.6);
  const vol = MUSIC_VOL[name] * 0.35;
  const slot: { name: Track; stop: (fade: number) => void; rate: (r: number) => void } = { name, stop: () => {}, rate: () => {} };
  current = slot;
  void buffer(name).then((buf) => {
    if (current !== slot || !ctx) return;
    const out = bus();
    if (!buf || !out) { Object.assign(slot, playElement(name, MUSIC_VOL[name], true)); return; }
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = buf;
    src.loop = true;
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.8);
    src.connect(g).connect(out);
    src.start();
    slot.stop = (fade) => {
      if (!ctx) return;
      const t1 = ctx.currentTime;
      g.gain.cancelScheduledValues(t1);
      g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t1);
      g.gain.exponentialRampToValueAtTime(0.0001, t1 + Math.max(0.05, fade));
      src.stop(t1 + Math.max(0.05, fade) + 0.05);
    };
    slot.rate = (r) => { if (ctx) src.playbackRate.setTargetAtTime(r, ctx.currentTime, 0.4); };
  });
}
export function stopMusic(fade = 0.6) {
  current?.stop(fade);
  current = null;
}
/** Nudge the tempo of the playing loop, e.g. as suspicion rises (1 = normal). */
export function musicRate(r: number) {
  current?.rate(r);
}
/** A one-shot ending stinger: win for a clean getaway, busted for the rest. */
export function stinger(name: 'win' | 'busted') {
  if (!ctx) return;
  void buffer(name).then((buf) => {
    const out = bus();
    if (!ctx || !out) return;
    if (!buf) { playElement(name, 0.9, false); return; }
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    g.gain.value = 0.9 * 0.35;
    src.buffer = buf;
    src.connect(g).connect(out);
    src.start();
  });
}
export function toggleMute() {
  muted = !muted;
  if (musicBus && ctx) musicBus.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
  return muted;
}

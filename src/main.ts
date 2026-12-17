import { Game, Outcome } from './core/game';
import { ENDING_ORDER, EndingId, Quality, TOTAL, TUNING } from './core/script';
import { Episode, EPISODES } from './episodes';
import { musicRate, playMusic, preloadMusic, sfx, stinger, stopMusic, toggleMute, unlockAudio, voice } from './audio';
import type { Track } from './audio';

const W = 1280;
const H = 720;
const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
function fit() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${W * s}px`;
  canvas.style.height = `${H * s}px`;
  canvas.width = Math.round(W * s * dpr);
  canvas.height = Math.round(H * s * dpr);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}
window.addEventListener('resize', fit);
fit();

// ---------- assets ----------
type Mood = 'skeptical' | 'suspicious' | 'furious' | 'gotcha' | 'surprised' | 'laughing';
const MOODS: Mood[] = ['skeptical', 'suspicious', 'furious', 'gotcha', 'surprised', 'laughing'];
type Images = Record<string, HTMLImageElement | undefined>;
// An image that fails to load simply stays undefined; every draw call has a plain-shape fallback.
function loadInto(into: Images, key: string, src: string) {
  const im = new Image();
  im.onload = () => (into[key] = im);
  im.src = src;
}
// UI art is shared by every episode and sits at the top of public/assets.
const img: Images = {};
for (const n of ['logo.png', 'monitor.png', 'marker.png', 'bubble.png', 'card.png', 'gauge.png', 'plate.png']) loadInto(img, n.split('.')[0], `assets/${n}`);
// Scene art comes from each episode's folder. All episodes load up front so switching is instant.
const scenes: Record<string, Images> = {};
for (const ep of EPISODES) {
  const dir = ep.assets ? `assets/${ep.assets}/` : 'assets/';
  const into: Images = (scenes[ep.id] = {});
  const evidence = [...new Set(Object.values(ep.questions).map((q) => q.evidence).filter((n) => n > 0))];
  const names = ['bg.jpg', ...MOODS.map((m) => `coach_${m}.png`), ...evidence.map((n) => `evidence_${n}.png`), ...ENDING_ORDER.map((id) => `end_${id}.jpg`)];
  for (const n of names) loadInto(into, n.split('.')[0], dir + n);
  // episode 1 predates the episode folders and calls its table prop cup.png
  loadInto(into, 'prop', dir + (ep.assets ? 'prop.png' : 'cup.png'));
}

// ---------- local save ----------
/** Top-ten scores and endings found, each keyed by episode id. */
interface Save { scores: Record<string, number[]>; endings: Record<string, EndingId[]> }
const LS_KEY = 'alibi.save.v2';
const LS_KEY_V1 = 'alibi.save.v1'; // one list of each, from before there were episodes
function readKey(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}
function store(s: Save) {
  save = s;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(s));
  } catch { /* keep in memory */ }
}
function load(): Save {
  const v2 = readKey(LS_KEY) as Partial<Save> | null;
  if (v2 && typeof v2.scores === 'object' && v2.scores && typeof v2.endings === 'object' && v2.endings) return v2 as Save;
  // a v1 save holds episode 1's progress: carry it over rather than wiping a booth's high scores
  const v1 = readKey(LS_KEY_V1) as { scores?: unknown; endings?: unknown } | null;
  if (v1 && Array.isArray(v1.scores)) {
    const migrated: Save = { scores: { pudding: v1.scores }, endings: { pudding: Array.isArray(v1.endings) ? v1.endings : [] } };
    store(migrated);
    return migrated;
  }
  return { scores: {}, endings: {} };
}
let save: Save = { scores: {}, endings: {} };
save = load();

function scoresOf(ep: Episode): number[] {
  const l = save.scores[ep.id];
  return Array.isArray(l) ? l : [];
}
function endingsFound(ep: Episode): EndingId[] {
  const l = save.endings[ep.id];
  return Array.isArray(l) ? l : [];
}

// ---------- state ----------
type Screen = 'title' | 'play' | 'ending';
let screen: Screen = 'title';
let game: Game | null = null;
let selected = 0; // index into EPISODES picked on the title screen
let now = 0;
let clock = 0;
let shake = 0;
let slam = 0; // seconds since the coach hit the table (drives prop bounce)
let flash = 0;
let shownSuspicion = TUNING.startSuspicion;
let lastWedge = -1;
let lastBeat = 0;
let beatPulse = 9; // seconds since the last heartbeat (drives the thump)
let handled = 0;
let rank = 0;
let newEnding = false;
let mood: Mood = 'suspicious';
let moodT = 1; // seconds since the pose changed (drives the pop-in)
let lastPhase = '';
let stamp: { text: string; t: number } | null = null;
let floater: { text: string; color: string; t: number } | null = null;

const COLORS: Record<Quality, string> = {
  great: '#4fcf5a',
  ok: '#ffd23a',
  blame: '#b58cff',
  bad: '#ff9a2e',
  terrible: '#e83a3a',
  confess: '#d8d2c4',
};
const LETTERS = ['A', 'B', 'C', 'D'];
const INK = '#1a1630';
const CREAM = '#f6ecd2';

/** The episode on screen: the one being played, or the one picked on the title. */
function episode(): Episode {
  return screen !== 'title' && game ? game.episode : EPISODES[selected];
}
function art(name: string) {
  return scenes[episode().id][name];
}

function go(s: Screen) {
  screen = s;
  clock = 0;
}
function setMood(m: Mood) {
  if (m !== mood) { mood = m; moodT = 0; }
}
function start() {
  game = new Game(EPISODES[selected], (Date.now() ^ (Math.random() * 1e9)) >>> 0);
  shownSuspicion = game.suspicion;
  handled = 0;
  lastWedge = -1;
  lastPhase = '';
  floater = null;
  stamp = null;
  go('play');
}

function baseMood(g: Game): Mood {
  return g.suspicion < 30 ? 'skeptical' : 'suspicious';
}

function onOutcome(g: Game, o: Outcome) {
  const sign = o.delta > 0 ? '+' : '';
  if (!o.wedge) {
    setMood('gotcha');
    voice.bad();
    stamp = { text: 'SILENCE!', t: 0 };
    floater = { text: `SUSPICION +${o.delta}`, color: COLORS.bad, t: 0 };
    return;
  }
  const q = o.wedge.quality;
  if (o.burst) stamp = { text: 'BLURTED IT OUT!', t: 0 };
  if (o.wedge.clash) {
    setMood('gotcha');
    voice.awful();
    shake = 0.5;
    stamp = { text: 'CONTRADICTION!', t: 0 };
    floater = { text: `SUSPICION +${o.delta}`, color: COLORS.terrible, t: 0 };
    return;
  }
  if (q === 'great') {
    setMood(g.round === TOTAL - 1 ? 'laughing' : 'skeptical');
    voice.good();
  } else if (q === 'ok') {
    setMood('skeptical');
    voice.meh();
  } else if (q === 'blame' || q === 'confess') {
    setMood('surprised');
    voice.meh();
  } else if (q === 'bad') {
    setMood('suspicious');
    voice.bad();
    shake = 0.2;
  } else {
    setMood('furious');
    voice.awful();
    shake = 0.55;
    slam = 0;
    flash = 0.12;
    if (!o.burst) stamp = { text: 'SLAM!', t: 0 };
  }
  floater = { text: o.delta === 0 ? 'NO CHANGE' : `SUSPICION ${sign}${o.delta}`, color: o.delta < 0 ? COLORS.great : o.delta === 0 ? '#ffffff' : COLORS[q], t: 0 };
}

/** Change the episode picked on the title screen. Arrows and cards are optional extras: the button alone still plays. */
function pick(i: number) {
  const n = EPISODES.length;
  const next = ((i % n) + n) % n;
  if (next === selected) return;
  wakeAudio();
  selected = next;
  moodT = 0; // the new interrogator pops in
  sfx.move();
}

let audioOn = false;
function wakeAudio() {
  unlockAudio();
  if (!audioOn) { audioOn = true; preloadMusic(); }
}

// One button: hold to push the words out, let go to say them.
function down() {
  wakeAudio();
  if (screen === 'title') start();
  else if (screen === 'play') { if (game?.press()) voice.spin(); }
  else if (screen === 'ending' && clock > 1.4) start();
}
function up() {
  if (screen === 'play' && game?.release()) voice.stop();
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); down(); }
  else if (e.code === 'Escape') go('title');
  else if (e.code === 'KeyM') { e.preventDefault(); toggleMute(); }
  else if (screen === 'ending' && clock > 1.4 && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
    // straight from the result to the next case
    e.preventDefault();
    go('title');
    pick(selected + (e.code === 'ArrowLeft' ? -1 : 1));
  }
  else if (screen === 'title' && e.code === 'ArrowLeft') { e.preventDefault(); pick(selected - 1); }
  else if (screen === 'title' && e.code === 'ArrowRight') { e.preventDefault(); pick(selected + 1); }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); up(); }
});
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (screen === 'title') {
    // tapping another episode's card selects it; tapping the selected card (or anywhere else) starts
    const r = canvas.getBoundingClientRect();
    const i = episodeCardAt(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H);
    if (i >= 0 && i !== selected) { pick(i); return; }
  }
  if (screen === 'ending' && clock > 1.4) {
    const r = canvas.getBoundingClientRect();
    if (inBtn(CASES_BTN, ((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H)) { go('title'); sfx.move(); return; }
  }
  down();
});
window.addEventListener('pointerup', up);
window.addEventListener('pointercancel', up);
window.addEventListener('blur', up);

// ---------- drawing helpers ----------
const FONT = `'Segoe UI', 'Helvetica Neue', Arial, sans-serif`;
function text(s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center', weight = 800, italic = false) {
  ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
function outlined(s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center') {
  ctx.font = `italic 900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = size * 0.22;
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
function wrap(s: string, maxW: number, size: number, weight: number, italic: boolean): string[] {
  ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${FONT}`;
  const out: string[] = [];
  let line = '';
  for (const w of s.split(' ')) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
/** Wrapped text that shrinks until it fits the given box height. */
function block(s: string, cx: number, cy: number, maxW: number, maxH: number, size: number, color: string, align: CanvasTextAlign = 'center', weight = 800, italic = false) {
  let ls = wrap(s, maxW, size, weight, italic);
  while (ls.length * size * 1.2 > maxH && size > 12) { size -= 2; ls = wrap(s, maxW, size, weight, italic); }
  const lh = size * 1.2;
  ls.forEach((l, i) => text(l, cx, cy + (i - (ls.length - 1) / 2) * lh, size, color, align, weight, italic));
}
function slice9(im: HTMLImageElement | undefined, x: number, y: number, w: number, h: number, frac = 0.3) {
  if (!im) {
    ctx.fillStyle = CREAM;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 16);
    ctx.fill();
    ctx.stroke();
    return;
  }
  const sw = im.width, sh = im.height;
  const sc = Math.round(Math.min(sw, sh) * frac);
  const dc = Math.min(sc, Math.floor(Math.min(w, h) / 2.05));
  const sx = [0, sc, sw - sc], sy = [0, sc, sh - sc];
  const sws = [sc, sw - 2 * sc, sc], shs = [sc, sh - 2 * sc, sc];
  const dx = [x, x + dc, x + w - dc], dy = [y, y + dc, y + h - dc];
  const dws = [dc, w - 2 * dc, dc], dhs = [dc, h - 2 * dc, dc];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) ctx.drawImage(im, sx[i], sy[j], sws[i], shs[j], dx[i], dy[j], dws[i], dhs[j]);
}
const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

// ---------- the scene ----------
// monitor.png is 733x553 with its screen at x 57..676, y 62..365
const MON = { x: 10, y: 458, k: 336 / 733 };
const SCREEN = { x: MON.x + 57 * MON.k, y: MON.y + 62 * MON.k, w: 619 * MON.k, h: 303 * MON.k };
// the vertical "words rising" meter: level 0 at the bottom, 100 at the top
const METER = { x: 360, y: 394, w: 48, h: 270 };
const CARDS = { x: 452, y: 398, w: 326, h: 60, gap: 6 };

function drawRoom(suspicion: number) {
  const bg = art('bg');
  if (bg) ctx.drawImage(bg, 0, 0, W, H);
  else { ctx.fillStyle = '#141230'; ctx.fillRect(0, 0, W, H); }
  // the lamp gets nervous when Coach does
  if (suspicion > 70) {
    const f = Math.max(0, Math.sin(now * 23) * Math.sin(now * 7.3));
    ctx.fillStyle = `rgba(0,0,0,${f * 0.18})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawCoach(zoom: number) {
  const im = art(`coach_${mood}`);
  const pop = 0.9 + 0.1 * ease(moodT / 0.18);
  const breathe = Math.sin(now * 2.2) * 3;
  const lean = mood === 'suspicious' || mood === 'gotcha' || mood === 'furious' ? 1.08 : mood === 'surprised' ? 0.94 : 1;
  const h = 470 * zoom * lean * pop;
  const cx = 800;
  const bottom = episode().tableY + 70 + (mood === 'furious' ? Math.sin(now * 40) * 2 : 0);
  if (im) {
    const w = (im.width / im.height) * h;
    ctx.drawImage(im, cx - w / 2, bottom - h + breathe, w, h);
  } else {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(cx - 150, bottom - h * 0.6, 300, h * 0.6, 40);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, bottom - h * 0.72, 70, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The near part of the table, redrawn over the coach. tableY is where it starts in this episode's bg. */
function drawTable() {
  const bg = art('bg');
  const ty = episode().tableY;
  if (bg) {
    const s = bg.height / H;
    ctx.drawImage(bg, 0, ty * s, bg.width, bg.height - ty * s, 0, ty, W, H - ty);
  } else {
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(0, ty, W, H - ty);
  }
}

/** The episode's object on the table. By default it stands where episode 1's cup stood. */
function drawProp(hop: number, cx = 845, standY = episode().tableY + 137, scale = 1) {
  const im = art('prop');
  if (!im) return;
  const k = Math.min(150 / im.width, 120 / im.height) * scale;
  const w = im.width * k, h = im.height * k;
  ctx.drawImage(im, cx - w / 2, standY - h + hop, w, h);
}

function bounce(): number {
  // props hop when the table is hit
  return slam < 0.35 ? -Math.sin((slam / 0.35) * Math.PI) * 26 : 0;
}

function drawProps(evidence: number, t: number) {
  const hop = bounce();
  drawProp(hop);
  const ev = evidence ? art(`evidence_${evidence}`) : undefined;
  if (ev) {
    const k = ease(t / 0.45);
    const x = 1076 + (1 - k) * 420, y = 544 + hop * 0.7;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.1 + (1 - k) * 0.5);
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    const w = 226, h = (ev.height / ev.width) * w;
    ctx.drawImage(ev, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
}

/** Heart monitor: the trace scrolls left, the bright line is "now", spikes to its right are beats still to come. */
function drawMonitor(g: Game | null) {
  const hop = bounce() * 0.5;
  ctx.save();
  ctx.translate(0, hop);
  if (img.monitor) ctx.drawImage(img.monitor, MON.x, MON.y, 733 * MON.k, 553 * MON.k);
  else { ctx.fillStyle = '#0a1410'; ctx.fillRect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h); }
  const { x, y, w, h } = SCREEN;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 4, y + 4, w - 8, h - 8);
  ctx.clip();
  // faint grid
  ctx.strokeStyle = 'rgba(80,255,140,0.10)';
  ctx.lineWidth = 1;
  for (let gx = x; gx < x + w; gx += 24) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke(); }
  for (let gy = y; gy < y + h; gy += 24) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke(); }
  const nowX = x + w * 0.3;
  const pps = 120; // pixels per second
  const base = y + h * 0.62;
  let t0 = now; // free-running on the title screen
  let beats: number[] = [];
  let gap = 0.9;
  if (g) {
    beats = g.beats;
    gap = 60 / g.bpm();
    t0 = g.phase === 'ask' ? g.clock - TUNING.askTime : g.phase === 'spin' ? g.clock : frozenT;
    if (g.phase === 'spin') frozenT = g.clock;
  }
  const spike = (t: number): number => {
    // distance to the nearest beat; before the first listed beat the heart keeps its rhythm
    let d = 9;
    if (beats.length) {
      for (const b of beats) { const dd = t - b; if (Math.abs(dd) < Math.abs(d)) d = dd; if (b > t + 1) break; }
      if (t < beats[0]) { const m = ((beats[0] - t) % gap); d = Math.min(m, gap - m) * (m < gap - m ? -1 : 1); }
    } else { const m = ((t % gap) + gap) % gap; d = m < gap / 2 ? m : m - gap; }
    const u = d / 0.05;
    if (u < -1.2 || u > 1.6) return 0;
    if (u < -0.4) return -0.12 * (1 - Math.abs(u + 0.8) / 0.4); // small dip
    if (u < 0.4) return 1 - Math.abs(u) / 0.4; // tall spike
    if (u < 1.0) return -0.35 * (1 - Math.abs(u - 0.7) / 0.3); // rebound
    return 0;
  };
  const hot = g ? Math.max(0, (g.suspicion - 50) / 50) : 0;
  const color = `rgb(${Math.round(90 + 165 * hot)},${Math.round(255 - 120 * hot)},${Math.round(140 - 80 * hot)})`;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  for (let px = x; px <= x + w; px += 2) {
    const t = t0 + (px - nowX) / pps;
    const yy = base - spike(t) * h * 0.46;
    if (px === x) ctx.moveTo(px, yy); else ctx.lineTo(px, yy);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  // already-played part is dimmed, and the "now" line is bright
  ctx.fillStyle = 'rgba(5,12,9,0.55)';
  ctx.fillRect(x, y, nowX - x, h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(nowX, y + 6);
  ctx.lineTo(nowX, y + h - 6);
  ctx.stroke();
  if (beatPulse < 0.12) { ctx.fillStyle = `rgba(255,255,255,${0.25 * (1 - beatPulse / 0.12)})`; ctx.fillRect(x, y, w, h); }
  ctx.restore();
  if (g) text(`${Math.round(g.bpm())} BPM`, x + w - 10, y + 16, 15, color, 'right', 900, true);
  ctx.restore();
}
let frozenT = 0;

/** The meter the words climb, and the answers each band stands for. */
function drawCards(g: Game) {
  const { x, y, w, h } = METER;
  const yOf = (level: number) => y + h - (level / 100) * h;
  const live = g.phase === 'spin' || g.phase === 'slide';
  const under = g.level > 0 || !live ? (live ? g.under().wedge : g.last?.wedge ?? null) : null;
  // bands
  ctx.fillStyle = INK;
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  g.wedges.forEach((wd, i) => {
    const top = yOf(wd.start + wd.size), bot = yOf(wd.start);
    ctx.fillStyle = COLORS[wd.quality];
    ctx.fillRect(x, top + 1.5, w, bot - top - 3);
    text(wd.clash ? '!!' : LETTERS[i], x + w / 2, (top + bot) / 2 + 1, Math.min(24, bot - top - 4), INK, 'center', 900, true);
  });
  // the part the words have already climbed through lights up
  const ly = yOf(Math.min(100, g.level));
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(x, ly, w, y + h - ly);
  if (img.gauge) {
    // gauge.png (422x91, hollow x 30..390, y 27..63) stood on end as the meter's frame
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(-Math.PI / 2);
    const kx = h / 360, ky = w / 36;
    ctx.drawImage(img.gauge, -211 * kx, -45.5 * ky, 422 * kx, 91 * ky);
    ctx.restore();
  }
  // level marker
  if (live) {
    const kick = beatPulse < 0.15 && g.holding ? 1 - beatPulse / 0.15 : 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5 + kick * 6;
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 10 + kick * 20;
    ctx.beginPath();
    ctx.moveTo(x - 12, ly);
    ctx.lineTo(x + w + 12, ly);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x + w + 26, ly - 9);
    ctx.lineTo(x + w + 12, ly);
    ctx.lineTo(x + w + 26, ly + 9);
    ctx.closePath();
    ctx.fill();
  }
  // answer cards, top band first, so they read in the same order as the meter
  const order = [...g.wedges].reverse();
  order.forEach((wd, row) => {
    const i = g.wedges.indexOf(wd);
    const appear = g.phase === 'ask' ? ease((g.clock - 0.35 - row * 0.1) / 0.25) : 1;
    if (appear <= 0) return;
    const on = under === wd;
    const swell = on && live ? 1 + 0.06 * Math.sin(now * 18) + 0.05 : 1;
    const cx = CARDS.x + (1 - appear) * -40 + (on ? 12 : 0), cy = CARDS.y + row * (CARDS.h + CARDS.gap);
    ctx.save();
    ctx.globalAlpha = appear * (g.phase === 'react' && !on ? 0.35 : 1);
    ctx.translate(cx + CARDS.w / 2, cy + CARDS.h / 2);
    ctx.scale(swell, swell);
    ctx.translate(-CARDS.w / 2, -CARDS.h / 2);
    slice9(img.card, 0, 0, CARDS.w, CARDS.h, 0.32);
    ctx.fillStyle = COLORS[wd.quality];
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(12, 10, 40, 40, 8);
    ctx.fill();
    ctx.stroke();
    text(wd.clash ? '!!' : LETTERS[i], 32, 31, 24, INK, 'center', 900, true);
    block(wd.answer.text, 64, 30, CARDS.w - 82, 46, 20, INK, 'left', 800, true);
    if (on) {
      ctx.strokeStyle = COLORS[wd.quality];
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-3, -3, CARDS.w + 6, CARDS.h + 6, 10);
      ctx.stroke();
    }
    ctx.restore();
  });
  // time left to open your mouth
  if (g.phase === 'spin' && !g.holding && g.level === 0) {
    const left = 1 - g.clock / TUNING.answerTime;
    ctx.fillStyle = INK;
    ctx.fillRect(CARDS.x, CARDS.y - 16, CARDS.w, 8);
    ctx.fillStyle = left < 0.3 ? '#ff5a4d' : '#ffffff';
    ctx.fillRect(CARDS.x, CARDS.y - 16, CARDS.w * left, 8);
  }
}

function drawBubble(say: string, t: number) {
  const k = ease(t / 0.2);
  ctx.save();
  ctx.translate(330, 190);
  ctx.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k);
  ctx.globalAlpha = k;
  if (img.bubble) ctx.drawImage(img.bubble, -300, -118, 600, 236);
  else {
    ctx.fillStyle = CREAM;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 280, 104, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  block(say, -22, -8, 400, 130, 36, INK, 'center', 900, true);
  ctx.restore();
}

function drawGauge() {
  // gauge.png is 422x91 with a hollow window at x 30..390, y 27..63
  const k = 400 / 422, fx = 868, fy = 634;
  const gx = fx + 30 * k, gy = fy + 27 * k, gw = 360 * k, gh = 36 * k;
  slice9(img.plate, 706, 652, 166, 48, 0.3);
  text('SUSPICION', 789, 677, 21, CREAM, 'center', 900, true);
  const grad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  grad.addColorStop(0, COLORS.great);
  grad.addColorStop(0.45, COLORS.ok);
  grad.addColorStop(0.75, COLORS.bad);
  grad.addColorStop(1, '#a3161f');
  ctx.fillStyle = INK;
  ctx.fillRect(gx - 4, gy - 3, gw + 8, gh + 6);
  ctx.fillStyle = grad;
  ctx.fillRect(gx - 4, gy - 3, gw + 8, gh + 6);
  // darken the part the marker has not reached yet
  const mx = gx + (gw * shownSuspicion) / 100;
  ctx.fillStyle = 'rgba(20,16,40,0.55)';
  ctx.fillRect(mx, gy - 3, gx + gw + 4 - mx, gh + 6);
  if (img.gauge) ctx.drawImage(img.gauge, fx, fy, 422 * k, 91 * k);
  else { ctx.strokeStyle = CREAM; ctx.lineWidth = 5; ctx.strokeRect(gx - 4, gy - 3, gw + 8, gh + 6); }
  const wob = Math.sin(now * 9) * (shownSuspicion > 70 ? 3 : 0);
  if (img.marker) ctx.drawImage(img.marker, mx - 31 + wob, gy - 44, 62, 54);
  else {
    ctx.fillStyle = '#f2c14e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(mx, gy + gh / 2, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawTopBar(label: string) {
  if (img.logo) {
    const w = 190, h = (img.logo.height / img.logo.width) * w;
    ctx.drawImage(img.logo, 18, 8, w, h);
  } else outlined('ALIBI', 100, 40, 48, '#ffffff');
  if (label) {
    slice9(img.plate, 218, 12, 236, 46, 0.3);
    text(label, 336, 36, 20, CREAM, 'center', 900, true);
  }
}

function drawVignette(suspicion: number) {
  const g = ctx.createRadialGradient(W / 2, H * 0.45, 260, W / 2, H * 0.5, 760);
  const red = Math.max(0, (suspicion - 45) / 55);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(${Math.round(110 * red)},0,${Math.round(18 * (1 - red))},${0.5 + red * 0.25})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawStamp() {
  if (!stamp) return;
  const k = ease(stamp.t / 0.14);
  ctx.save();
  ctx.translate(800, 330);
  ctx.rotate(-0.12);
  ctx.scale(2.2 - 1.2 * k, 2.2 - 1.2 * k);
  ctx.globalAlpha = Math.min(1, k * 1.2) * Math.max(0, 1 - (stamp.t - 1.3) / 0.4);
  outlined(stamp.text, 0, 0, stamp.text.length > 8 ? 76 : 110, stamp.text === 'SLAM!' ? '#ffd23a' : '#ff4a3d');
  ctx.restore();
}

// ---------- screens ----------
function drawPlay(g: Game) {
  if (g.phase !== lastPhase) {
    if (g.phase === 'ask') { setMood(baseMood(g)); stamp = null; }
    lastPhase = g.phase;
  }
  const zoom = g.phase === 'ask' ? 0.96 + 0.04 * ease(g.clock / 0.5) : 1;
  drawRoom(g.suspicion);
  drawCoach(zoom);
  drawTable();
  drawProps(g.question.evidence, g.phase === 'ask' ? g.clock : 9);
  drawVignette(g.suspicion);
  drawMonitor(g);
  drawCards(g);
  shownSuspicion += (g.suspicion - shownSuspicion) * 0.12;
  drawGauge();

  const reacting = g.phase === 'react' && g.last;
  const say = reacting
    ? g.last!.wedge
      ? g.last!.wedge.clash ? "That's NOT what you said before." : g.last!.wedge.answer.reply
      : 'Nothing to say? Interesting.'
    : g.question.ask;
  drawBubble(say, g.phase === 'ask' || g.phase === 'react' ? g.clock : 9);
  drawTopBar(`QUESTION ${g.round + 1}/${TOTAL}`);
  drawStamp();

  if (floater) {
    ctx.globalAlpha = Math.max(0, 1 - (floater.t - 1.2) / 0.6);
    outlined(floater.text, 1066, 616 - ease(floater.t / 0.3) * 14, 28, floater.color);
    ctx.globalAlpha = 1;
  }
  if (g.phase === 'spin' && g.round < 2) {
    if (g.holding) outlined('LET GO ON GREEN!', 590, 360, 26, COLORS.great);
    else if (g.level === 0) outlined('HOLD TO SPEAK...  EACH HEARTBEAT KICKS IT UP', 610, 360, 20, '#ffffff');
  }
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 5})`; ctx.fillRect(0, 0, W, H); }
}

// episode cards along the bottom of the title screen, right of the heart monitor
const EP_CARDS = { x: 372, y: 520, w: 292, h: 182, gap: 10 };
function episodeCard(i: number) {
  return { x: EP_CARDS.x + i * (EP_CARDS.w + EP_CARDS.gap), y: EP_CARDS.y, w: EP_CARDS.w, h: EP_CARDS.h };
}
function episodeCardAt(px: number, py: number): number {
  return EPISODES.findIndex((_, i) => {
    const r = episodeCard(i);
    return px >= r.x && px < r.x + r.w && py >= r.y - 12 && py < r.y + r.h;
  });
}

function drawEpisodeCard(ep: Episode, i: number) {
  const on = i === selected;
  const r = episodeCard(i);
  const y = r.y - (on ? 10 + Math.sin(now * 4) * 2 : 0);
  const cx = r.x + r.w / 2;
  ctx.save();
  slice9(img.card, r.x, y, r.w, r.h, 0.32);
  let size = 26;
  ctx.font = `italic 900 ${size}px ${FONT}`;
  while (ctx.measureText(ep.title).width > r.w - 44 && size > 14) { size -= 2; ctx.font = `italic 900 ${size}px ${FONT}`; }
  text(ep.title, cx, y + 38, size, INK, 'center', 900, true);
  block(ep.pitch[0], cx, y + 76, r.w - 48, 40, 16, INK, 'center', 700, true);
  block(ep.pitch[1], cx, y + 116, r.w - 48, 40, 16, '#a4471a', 'center', 800, true);
  text(`ENDINGS ${endingsFound(ep).length}/${ENDING_ORDER.length}`, cx, y + 152, 15, '#7a6f8f', 'center', 900, true);
  if (!on) {
    // dim the cards that are not picked without letting the table show through
    ctx.fillStyle = 'rgba(26,22,48,0.35)';
    ctx.beginPath();
    ctx.roundRect(r.x + 6, y + 6, r.w - 12, r.h - 12, 12);
    ctx.fill();
  }
  if (on) {
    ctx.strokeStyle = '#ffd23a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(r.x - 4, y - 4, r.w + 8, r.h + 8, 14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTitle() {
  setMood('suspicious');
  drawRoom(0);
  drawCoach(1);
  drawTable();
  drawProp(0, 1150, episode().tableY + 52, 0.8); // off to the side: the episode cards cover the usual spot
  drawVignette(30);
  drawMonitor(null);
  if (img.logo) {
    const w = 440, h = (img.logo.height / img.logo.width) * w;
    ctx.drawImage(img.logo, 30, 22 + Math.sin(now * 1.5) * 4, w, h);
  } else outlined('ALIBI', 300, 120, 130, '#ffffff');
  ctx.globalAlpha = 0.8 + Math.sin(now * 5) * 0.2;
  slice9(img.card, 400, 398, 350, 62, 0.32);
  text('PRESS SPACE / TAP TO START', 575, 430, 21, INK, 'center', 900, true);
  ctx.globalAlpha = 1;
  slice9(img.plate, 392, 466, 366, 40, 0.3);
  text('\u25c0 \u25b6  PICK A CASE', 575, 487, 17, CREAM, 'center', 800, true);
  EPISODES.forEach(drawEpisodeCard);
}

const RETRY_BTN = { x: 720, y: 598, w: 200, h: 74 };
const CASES_BTN = { x: 936, y: 598, w: 210, h: 74 };
const inBtn = (b: { x: number; y: number; w: number; h: number }, x: number, y: number) =>
  x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

function drawEnding(g: Game) {
  const e = g.ending!;
  drawRoom(0);
  drawTable();
  ctx.fillStyle = 'rgba(10,8,26,0.72)';
  ctx.fillRect(0, 0, W, H);
  // the ending illustration, dropped on the table like a photo
  const k = ease(clock / 0.5);
  const pic = art(`end_${e.id}`);
  ctx.save();
  ctx.translate(340, 318 - (1 - k) * 60);
  ctx.rotate(-0.035 + (1 - k) * 0.2);
  ctx.globalAlpha = k;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = CREAM;
  ctx.fillRect(-282, -246, 564, 492);
  ctx.shadowColor = 'transparent';
  if (pic) ctx.drawImage(pic, -266, -230, 532, (pic.height / pic.width) * 532);
  else { ctx.fillStyle = INK; ctx.fillRect(-266, -230, 532, 448); }
  ctx.restore();
  ctx.globalAlpha = 1;

  text(newEnding ? 'NEW ENDING!' : 'ENDING', 930, 96, 22, '#ffd23a', 'center', 900, true);
  // the space right of the photo is about 590px wide; long titles shrink to fit it
  let ts = e.title.length > 13 ? 50 : 66;
  ctx.font = `italic 900 ${ts}px ${FONT}`;
  while (ctx.measureText(e.title).width + ts * 0.22 > 590 && ts > 30) { ts -= 2; ctx.font = `italic 900 ${ts}px ${FONT}`; }
  outlined(e.title, 930, 158, ts, e.id === 'busted' ? '#ff4a3d' : '#ffffff');
  block(e.text, 930, 250, 560, 96, 24, CREAM, 'center', 700, true);
  const shown = Math.round(g.score * ease(clock / 1.0));
  slice9(img.card, 720, 318, 420, 84, 0.32);
  text(`SCORE  ${shown}`, 930, 362, 40, INK, 'center', 900, true);
  const best = scoresOf(g.episode)[0] ?? g.score;
  text(rank ? `RANK #${rank} ON THIS MACHINE   ·   BEST ${best}` : `BEST ON THIS MACHINE  ${best}`, 930, 430, 18, CREAM, 'center', 800, true);
  const found = endingsFound(g.episode);

  // collection of endings
  ENDING_ORDER.forEach((id, i) => {
    const x = 664 + i * 92, y = 470;
    const have = found.includes(id);
    const th = art(`end_${id}`);
    ctx.fillStyle = id === e.id ? '#ffd23a' : CREAM;
    ctx.fillRect(x - 4, y - 4, 84, 72);
    if (have && th) ctx.drawImage(th, x, y, 76, 64);
    else {
      ctx.fillStyle = INK;
      ctx.fillRect(x, y, 76, 64);
      text('?', x + 38, y + 34, 34, '#5b557a', 'center', 900);
    }
  });
  text(`ENDINGS FOUND ${found.length}/${ENDING_ORDER.length}`, 930, 566, 18, '#ffd23a', 'center', 900, true);
  if (clock > 1.4) {
    // two buttons: play the same case again, or go back and pick another case
    ctx.globalAlpha = 0.8 + Math.sin(now * 5) * 0.2;
    slice9(img.card, RETRY_BTN.x, RETRY_BTN.y, RETRY_BTN.w, RETRY_BTN.h, 0.32);
    text('\u21bb RETRY', RETRY_BTN.x + RETRY_BTN.w / 2, RETRY_BTN.y + 28, 26, INK, 'center', 900, true);
    text('SPACE', RETRY_BTN.x + RETRY_BTN.w / 2, RETRY_BTN.y + 54, 15, '#5a4a2c', 'center', 900, true);
    ctx.globalAlpha = 1;
    slice9(img.card, CASES_BTN.x, CASES_BTN.y, CASES_BTN.w, CASES_BTN.h, 0.32);
    text('OTHER CASES', CASES_BTN.x + CASES_BTN.w / 2, CASES_BTN.y + 28, 21, INK, 'center', 900, true);
    text('\u25c0 \u25b6  /  ESC', CASES_BTN.x + CASES_BTN.w / 2, CASES_BTN.y + 54, 15, '#5a4a2c', 'center', 900, true);
  }
}

// ---------- loop ----------
const ENDING_IDLE = 15;
let last = performance.now();
function frame(ts: number) {
  const dt = Math.min(1 / 30, (ts - last) / 1000);
  last = ts;
  now += dt;
  clock += dt;
  moodT += dt;
  beatPulse += dt;
  slam += dt;
  shake = Math.max(0, shake - dt);
  flash = Math.max(0, flash - dt);
  if (floater) { floater.t += dt; if (floater.t > 1.8) floater = null; }
  if (stamp) { stamp.t += dt; if (stamp.t > 1.7) stamp = null; }

  if (screen === 'play' && game) {
    game.step(dt);
    if (game.phase === 'spin') {
      if (game.beatIndex !== lastBeat) {
        if (game.beatIndex > lastBeat) { beatPulse = 0; voice.beat(game.holding); if (game.holding) shake = Math.max(shake, 0.08); }
        lastBeat = game.beatIndex;
      }
      const i = game.holding ? game.wedges.indexOf(game.under().wedge) : -1;
      if (i !== lastWedge) { lastWedge = i; if (i >= 0) voice.spin(); }
    } else lastBeat = 0;
    while (handled < game.outcomes.length) onOutcome(game, game.outcomes[handled++]);
    if (game.phase === 'done') {
      const ep = game.episode;
      const found = endingsFound(ep);
      newEnding = !found.includes(game.ending!.id);
      const scores = [...scoresOf(ep), game.score].sort((a, b) => b - a).slice(0, 10);
      rank = scores.indexOf(game.score) + 1;
      store({
        scores: { ...save.scores, [ep.id]: scores },
        endings: { ...save.endings, [ep.id]: newEnding ? [...found, game.ending!.id] : found },
      });
      sfx.end(game.ending!.id === 'clean');
      stopMusic(0.4);
      stinger(game.ending!.id === 'clean' ? 'win' : 'busted');
      go('ending');
    }
  } else if (screen === 'ending' && clock > ENDING_IDLE) go('title');
  // background music follows the screen: title theme, then each case's own loop
  if (audioOn) {
    if (screen === 'title') playMusic('title');
    else if (screen === 'play' && game) {
      playMusic(game.episode.id as Track);
      musicRate(1 + Math.min(100, game.suspicion) / 100 * 0.06);
    }
  }

  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 40, (Math.random() - 0.5) * shake * 40);
  if (screen === 'title') drawTitle();
  else if (game && screen === 'play') drawPlay(game);
  else if (game) drawEnding(game);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hook for the automated screenshot check.
(window as unknown as Record<string, unknown>).__alibi = {
  state: () => ({ screen, round: game?.round, phase: game?.phase, level: game?.level, holding: game?.holding, node: game?.node, suspicion: game?.suspicion, ending: game?.ending?.id, score: game?.score }),
};

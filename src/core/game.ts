// Pure rules of the interrogation: no DOM. Shared by the browser client and the simulator.
//
// The one button is held and released. While it is held, the words rise in your
// throat (level 0..100); letting go says whatever answer the level sits in.
// Every heartbeat kicks the level up a notch, and a nervous heart beats faster.
import type { Episode } from '../episodes/episode';
import { Answer, DELTA, Ending, EndingId, Quality, TOTAL, TUNING, WEDGE } from './script';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One answer's band on the 0..100 scale. */
export interface Wedge {
  answer: Answer;
  quality: Quality; // effective quality (a clashing answer becomes 'terrible')
  clash: boolean;
  start: number;
  size: number;
}

export type Phase = 'ask' | 'spin' | 'slide' | 'react' | 'done';

export interface Outcome {
  round: number;
  wedge: Wedge | null; // null = stayed silent
  burst: boolean; // held too long and blurted it out
  delta: number;
  precision: number; // 1 = dead center of the band
  points: number;
}

const POINTS: Record<Quality, number> = { great: 600, ok: 250, blame: 200, bad: 60, terrible: 0, confess: 150 };
const BADNESS: Quality[] = ['great', 'ok', 'blame', 'confess', 'bad', 'terrible'];

export class Game {
  round = 0; // how many questions have been answered so far
  node: string; // id of the current question
  path: string[];
  phase: Phase = 'ask';
  clock = 0; // seconds in the current phase
  suspicion = TUNING.startSuspicion;
  flags = new Set<string>();
  blames = 0;
  wedges: Wedge[] = [];
  level = 0; // 0..100, how far the words have risen
  holding = false;
  beats: number[] = []; // heartbeat times, in seconds of the 'spin' phase
  beatIndex = 0; // beats that have already happened
  score = 0;
  outcomes: Outcome[] = [];
  last: Outcome | null = null;
  ending: Ending | null = null;
  private rnd: () => number;

  constructor(readonly episode: Episode, seed: number) {
    this.node = episode.first;
    this.path = [episode.first];
    this.rnd = mulberry32(seed);
    this.setup();
  }

  get question() {
    return this.episode.questions[this.node];
  }

  /** Heart rate for this question, beats per minute. */
  bpm(): number {
    return TUNING.baseBpm + TUNING.bpmPerRound * this.round + this.suspicion * TUNING.bpmPerSuspicion;
  }

  /** How fast the level climbs while the button is held, units per second. */
  rise(): number {
    return TUNING.baseRise + TUNING.risePerRound * this.round;
  }

  private setup() {
    const r = this.rnd;
    const list = [...this.question.answers];
    // Shuffle, but never put the best answer at the very bottom: a quick tap must not be the right move.
    do {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    } while (list[0].quality === 'great');
    const eff = list.map((a) => {
      const clash = !!a.clash && this.flags.has(a.clash);
      return { a, clash, q: (clash ? 'terrible' : a.quality) as Quality };
    });
    const total = eff.reduce((s, e) => s + WEDGE[e.q], 0);
    let at = 0;
    this.wedges = eff.map((e) => {
      const size = (WEDGE[e.q] / total) * 100;
      const w: Wedge = { answer: e.a, quality: e.q, clash: e.clash, start: at, size };
      at += size;
      return w;
    });
    // Lay out this question's heartbeats. A calm heart is regular; a scared one skips.
    const gap = 60 / this.bpm();
    const jitter = Math.max(0, (this.suspicion - 50) / 50) * TUNING.beatJitter;
    this.beats = [];
    let t = gap * (0.4 + r() * 0.6);
    while (t < TUNING.answerTime + 8) {
      this.beats.push(t);
      t += gap * (1 + (r() * 2 - 1) * jitter);
    }
    this.beatIndex = 0;
    this.level = 0;
    this.holding = false;
    this.phase = 'ask';
    this.clock = 0;
  }

  /** The answer band the level is in right now. */
  under(level = this.level): { wedge: Wedge; precision: number } {
    const p = Math.min(99.999, Math.max(0, level));
    for (const w of this.wedges) {
      if (p >= w.start && p < w.start + w.size) {
        const off = Math.abs(p - (w.start + w.size / 2)) / (w.size / 2);
        return { wedge: w, precision: 1 - off };
      }
    }
    return { wedge: this.wedges[this.wedges.length - 1], precision: 0 };
  }

  step(dt: number) {
    if (this.phase === 'done') return;
    this.clock += dt;
    if (this.phase === 'ask') {
      if (this.clock >= TUNING.askTime) { this.phase = 'spin'; this.clock = 0; }
    } else if (this.phase === 'spin') {
      while (this.beatIndex < this.beats.length && this.beats[this.beatIndex] <= this.clock) {
        this.beatIndex++;
        if (this.holding) this.level += TUNING.beatKick;
      }
      if (this.holding) {
        this.level += this.rise() * dt;
        if (this.level >= 100) {
          // Held too long: the worst thing you could say comes out on its own.
          this.level = 100;
          this.holding = false;
          let worst = this.wedges[0];
          for (const w of this.wedges) if (BADNESS.indexOf(w.quality) > BADNESS.indexOf(worst.quality)) worst = w;
          this.resolve(worst, 0, true);
        }
      } else if (this.clock >= TUNING.answerTime) {
        this.resolve(null, 0, false);
      }
    } else if (this.phase === 'slide') {
      if (this.clock >= TUNING.slideTime) {
        const u = this.under();
        this.resolve(u.wedge, u.precision, false);
      }
    } else if (this.phase === 'react') {
      if (this.clock >= TUNING.reactTime) this.advance();
    }
  }

  /** Button down: start pushing the words out. Only one push per question. */
  press(): boolean {
    if (this.phase !== 'spin' || this.holding || this.level > 0) return false;
    this.holding = true;
    return true;
  }

  /** Button up: say it. */
  release(): boolean {
    if (this.phase !== 'spin' || !this.holding) return false;
    this.holding = false;
    this.phase = 'slide';
    this.clock = 0;
    return true;
  }

  private resolve(w: Wedge | null, precision: number, burst: boolean) {
    let delta: number;
    let points = 0;
    if (!w) delta = TUNING.silenceDelta;
    else if (w.clash) delta = TUNING.clashDelta;
    else {
      delta = DELTA[w.quality] + (burst ? TUNING.burstDelta : 0);
      points = burst ? 0 : Math.round(POINTS[w.quality] * (0.6 + 0.4 * precision));
      if (w.answer.sets) this.flags.add(w.answer.sets);
      if (w.quality === 'blame') this.blames++;
    }
    this.suspicion = Math.max(0, Math.min(100, this.suspicion + delta));
    this.score += points;
    this.last = { round: this.round, wedge: w, burst, delta, precision, points };
    this.outcomes.push(this.last);
    this.phase = 'react';
    this.clock = 0;
  }

  private advance() {
    const caught = this.suspicion >= 100;
    if (caught || this.round === TOTAL - 1) {
      this.finish(caught);
      return;
    }
    this.round++;
    if (this.round === TOTAL - 1) {
      // the closing question depends on how the talk went
      this.node = this.suspicion >= 70 ? 'final_hot' : this.blames >= 2 ? 'final_blame' : 'final';
    } else {
      const to = this.last?.wedge?.answer.to;
      const pick = Array.isArray(to) ? to[Math.floor(this.rnd() * to.length)] : to;
      this.node = pick ?? this.question.next;
    }
    this.path.push(this.node);
    this.setup();
  }

  private finish(caught: boolean) {
    let id: EndingId;
    if (caught) id = 'busted';
    else if (this.flags.has('confess')) id = 'honest';
    else if (this.blames >= 2 && this.suspicion < 70) id = 'scapegoat';
    else if (this.suspicion <= 15) id = 'clean';
    else if (this.suspicion <= 50) id = 'hook';
    else if (this.suspicion <= 75) id = 'probation';
    else id = 'busted';
    this.ending = this.episode.endings[id];
    this.score += this.ending.bonus + Math.round((100 - this.suspicion) * 20);
    this.phase = 'done';
    this.clock = 0;
  }
}

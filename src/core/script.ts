// Shared episode types and every tunable number. tools/balance.ts simulates these values.
// Episode content lives in src/episodes/.

export type Quality = 'great' | 'ok' | 'blame' | 'bad' | 'terrible' | 'confess';

export interface Answer {
  text: string; // what you say (keep it short: it is read at a glance)
  quality: Quality;
  reply: string; // how the coach reacts
  sets?: string; // story flag this answer plants
  clash?: string; // if this flag is already set, the answer contradicts your earlier story
  to?: string | string[]; // which question Coach asks next if you say this (one is picked if several)
}

/**
 * An episode is a graph of questions: the answer you land on decides what is asked next.
 * `next` is used when an answer names no follow-up (or you stay silent).
 * `evidence` is the number of the evidence photo dropped on the table (0 = none).
 * Every episode needs closing questions named 'final', 'final_blame' and 'final_hot'.
 */
export interface Question {
  ask: string;
  answers: Answer[];
  evidence: number;
  next: string;
}

/** Relative height of each kind of answer on the 0..100 scale. Good answers are narrow. */
export const WEDGE: Record<Quality, number> = {
  great: 30,
  ok: 78,
  blame: 70,
  bad: 100,
  terrible: 136,
  confess: 84,
};

/** Change in suspicion (0..100). */
export const DELTA: Record<Quality, number> = {
  great: -14,
  ok: 4,
  blame: 0,
  bad: 15,
  terrible: 28,
  confess: 0,
};

export const TUNING = {
  startSuspicion: 40,
  clashDelta: 32, // contradicting your own alibi
  silenceDelta: 20, // never pressing before the clock runs out
  burstDelta: 6, // extra suspicion for holding until it bursts out of you
  answerTime: 7, // seconds you have to start speaking
  baseRise: 60, // level units per second while the button is held
  risePerRound: 7,
  beatKick: 14, // level units each heartbeat adds while held
  baseBpm: 62, // heart rate on the first question at zero suspicion
  bpmPerRound: 6,
  bpmPerSuspicion: 0.75, // extra beats per minute per point of suspicion
  beatJitter: 0.3, // how irregular the beat gets as suspicion passes 50 (0..1 of the gap)
  slideTime: 0.18, // short beat between letting go and Coach hearing it
  askTime: 1.5, // question shown before you can speak
  reactTime: 2.1, // coach reaction shown after the answer
};

/** How many questions one interrogation lasts. The fifth is always a closing question. */
export const TOTAL = 5;

export type EndingId = 'clean' | 'hook' | 'probation' | 'busted' | 'scapegoat' | 'honest';

export interface Ending {
  id: EndingId;
  title: string;
  text: string;
  mood: 'happy' | 'calm' | 'suspicious' | 'angry';
  bonus: number;
}

export const ENDING_ORDER: EndingId[] = ['clean', 'hook', 'probation', 'scapegoat', 'honest', 'busted'];

// Timing-difficulty simulator for the hold-and-release heartbeat mechanic.
// Bots plan a push toward a target answer with human-like timing error;
// we look at which endings they land on.  Run: npm run balance
import { Game, mulberry32, Wedge } from '../src/core/game';
import { ENDING_ORDER, EndingId, Quality, TOTAL, TUNING } from '../src/core/script';
import { Episode, EPISODES } from '../src/episodes';

interface Skill {
  name: string;
  sigma: number; // timing error on press and on release (s)
  readsBeat: boolean; // sees a kick coming; otherwise notices it only after a reaction delay
  plansStart: boolean; // times the start of the push so no kick lands inside the target
  plan: 'best' | 'blamer' | 'random';
}
const SKILLS: Skill[] = [
  { name: 'masher', sigma: 0, readsBeat: false, plansStart: false, plan: 'random' },
  { name: 'novice', sigma: 0.11, readsBeat: false, plansStart: false, plan: 'best' },
  { name: 'regular', sigma: 0.065, readsBeat: true, plansStart: false, plan: 'best' },
  { name: 'expert', sigma: 0.03, readsBeat: true, plansStart: true, plan: 'best' },
  { name: 'blamer', sigma: 0.065, readsBeat: true, plansStart: false, plan: 'blamer' },
];
const RANK: Quality[] = ['great', 'ok', 'blame', 'confess', 'bad', 'terrible'];
const DT = 1 / 240;

function gauss(r: () => number) {
  let u = 0;
  while (u === 0) u = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

/** If the push starts at t0, when is the level inside the target band? Returns [from, to] or null. */
function windowFor(g: Game, target: Wedge, t0: number, useBeats: boolean): [number, number] | null {
  let level = 0;
  let bi = 0;
  while (bi < g.beats.length && g.beats[bi] <= t0) bi++;
  let from = -1;
  for (let t = t0; t < t0 + 5; t += 1 / 120) {
    if (useBeats) while (bi < g.beats.length && g.beats[bi] <= t) { level += TUNING.beatKick; bi++; }
    level += g.rise() / 120;
    const inside = level >= target.start && level < target.start + target.size;
    if (inside && from < 0) from = t;
    if (!inside && from >= 0) return [from, t];
    if (level >= 100) break;
  }
  return null;
}

const REACTION = 0.22; // seconds before an unexpected kick registers

function play(episode: Episode, skill: Skill, seed: number) {
  const g = new Game(episode, seed);
  const r = mulberry32(seed ^ 0x5bd1e995);
  let real = 0;
  let round = -1;
  let pressAt = -1;
  let randomRelease = -1;
  let aim = 0; // level at which the bot means to let go
  let target: Wedge | null = null;
  const seen: number[] = []; // level history, for the delayed view of a bot that does not read the beat
  while (g.phase !== 'done' && real < 200) {
    g.step(DT);
    real += DT;
    if (g.phase !== 'spin') continue;
    if (g.round !== round) {
      round = g.round;
      seen.length = 0;
      target = g.wedges[0];
      if (skill.plan === 'random') {
        pressAt = 0.3 + r() * 2;
        randomRelease = pressAt + 0.2 + r() * 2.2;
      } else {
        if (skill.plan === 'blamer') target = g.wedges.find((w) => w.quality === 'blame') ?? target;
        if (skill.plan === 'best' || target.quality !== 'blame') {
          for (const w of g.wedges) if (RANK.indexOf(w.quality) < RANK.indexOf(target.quality)) target = w;
        }
        let best = 0.5 + r() * 1.0;
        if (skill.plansStart) {
          let bestLen = -1;
          for (let t0 = 0.5; t0 < 2.6; t0 += 0.03) {
            const w = windowFor(g, target, t0, true);
            const len = w ? w[1] - w[0] : 0;
            if (len > bestLen + 1e-6) { bestLen = len; best = t0; }
          }
        }
        pressAt = Math.max(0.3, best + gauss(r) * skill.sigma);
        // timing error, expressed as how far past the center the level is when the finger lifts
        aim = target.start + target.size / 2 + gauss(r) * skill.sigma * g.rise();
      }
    }
    if (pressAt >= 0 && g.clock >= pressAt && !g.holding && g.level === 0) {
      g.press();
      pressAt = -1;
    }
    if (!g.holding) continue;
    if (skill.plan === 'random') {
      if (g.clock >= randomRelease) g.release();
      continue;
    }
    seen.push(g.level);
    const lag = Math.round(REACTION / DT);
    const perceived = skill.readsBeat || seen.length <= lag ? g.level : seen[seen.length - 1 - lag] + g.rise() * REACTION;
    if (perceived >= aim) g.release();
  }
  return { g, real };
}

const N = Number(process.argv[2] ?? 3000);

function simulate(episode: Episode) {
  const reach: Record<string, number> = {};
  console.log(`\n=== ${episode.title} (${episode.id}) ===`);
  console.log(`questions per run ${TOTAL} (of ${Object.keys(episode.questions).length} written), rise ${TUNING.baseRise}/s, kick ${TUNING.beatKick}, bpm ${TUNING.baseBpm}+`);
  console.log('skill     score p10/p50/p90    secs  susp  hit-great%  burst%   ' + ENDING_ORDER.map((e) => e.padStart(9)).join(''));
  for (const skill of SKILLS) {
    const scores: number[] = [];
    const ends: Record<EndingId, number> = { clean: 0, hook: 0, probation: 0, busted: 0, scapegoat: 0, honest: 0 };
    let secs = 0, susp = 0, great = 0, burst = 0, total = 0;
    for (let i = 0; i < N; i++) {
      const { g, real } = play(episode, skill, 77 + i * 104729);
      scores.push(g.score);
      ends[g.ending!.id]++;
      for (const id of g.path) reach[`${skill.name}:${id}`] = (reach[`${skill.name}:${id}`] ?? 0) + 1;
      secs += real;
      susp += g.suspicion;
      for (const o of g.outcomes) {
        total++;
        if (o.burst) burst++;
        else if (o.wedge && o.wedge.quality === 'great') great++;
      }
    }
    scores.sort((a, b) => a - b);
    const q = (p: number) => String(scores[Math.floor(p * (N - 1))]).padStart(5);
    console.log(
      `${skill.name.padEnd(9)} ${q(0.1)}/${q(0.5)}/${q(0.9)}   ${(secs / N).toFixed(1).padStart(5)}  ${(susp / N).toFixed(0).padStart(4)}  ${((100 * great) / total).toFixed(0).padStart(9)}%  ${((100 * burst) / total).toFixed(0).padStart(5)}%   ` +
      ENDING_ORDER.map((e) => `${((100 * ends[e]) / N).toFixed(1)}%`.padStart(9)).join(''),
    );
  }

  console.log('\nhow often each question comes up (% of runs)');
  console.log('question     ' + SKILLS.map((k) => k.name.padStart(9)).join(''));
  for (const id of Object.keys(episode.questions)) {
    console.log(id.padEnd(13) + SKILLS.map((k) => `${((100 * (reach[`${k.name}:${id}`] ?? 0)) / N).toFixed(0)}%`.padStart(9)).join(''));
  }
}

for (const episode of EPISODES) simulate(episode);

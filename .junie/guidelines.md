# ALIBI project guidelines

ALIBI is a one-button interrogation game for event booths (Cloud9 x JetBrains
hackathon, Event Mini Game category). The player holds one button to push an
answer out and lets go to say it, while a heartbeat keeps kicking the meter up.

## Stack

- TypeScript, Vite, HTML canvas 2D. No runtime dependencies, no framework.
- Logical canvas is 1280x720, scaled to the window in `fit()`.
- Must run fully offline: no CDN fonts, no network calls. Saves go to localStorage
  behind try/catch.

## Layout

- `src/core/script.ts` — shared types and ALL tunable numbers (`TUNING`,
  `WEDGE`, `DELTA`). Never hard-code gameplay numbers elsewhere.
- `src/core/game.ts` — the rules. Pure logic: no DOM, no canvas, no Date. It is
  shared with the balance simulator, so keep it deterministic (seeded `mulberry32`).
- `src/main.ts` — rendering, input, screens (title, play, ending), local save.
- `src/audio.ts` — all sound is synthesized with WebAudio. Do not add audio files.
- `src/episodes/*.ts` — episode data (`pudding`, `anniversary`, `monday`).
  `episode.ts` defines the `Episode` shape, `index.ts` lists them in order.
- `tools/balance.ts` — bot simulation. Run `npm run balance` after any rule change.
- `public/assets/` — art. Episode 1 files are at the top level, episodes 2 and 3
  are in `ep2/` and `ep3/` with the same file names.

## Rules of the game that must not break

- One button only: press = start pushing, release = answer. Space, Enter, mouse
  and touch all map to the same two functions (`down`, `up`).
- A run is exactly 5 questions (`TOTAL`), under a minute, no tutorial screen.
- The ending screen returns to the title by itself (`ENDING_IDLE`) so a booth resets.
- The best answer of a question is never the lowest band on the meter.
- Answer text is short (about 4 words): it is read at a glance.

## Conventions

- Comments say why, not what. Keep them short.
- No new npm packages without a strong reason.
- After changing rules or tuning: `npx tsc --noEmit`, `npm run balance`, and
  update the table in `docs/BALANCE.md`.
- UI art is image-based (generated), not drawn with canvas shapes, except for
  dynamic things: the meter bands, the heart trace, text.

## Commands

- `npm run dev` — play locally
- `npm run build` — type-check and build to `dist/`
- `npm run balance` — difficulty simulation

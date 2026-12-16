# ALIBI

A one-button interrogation game for event booths.

Coach's pudding vanished at 2 AM. You ate it. He asks five questions out of twelve, and what you say decides what he asks next. Your
answers are chosen with one button that you hold and release, while your own heartbeat
keeps knocking your timing off. One run takes under a minute.

## How it plays

- **Hold** Space / Enter / mouse / finger and the words rise up a meter through
  the possible answers. **Let go** and you say whichever answer the meter is in.
  One push per question.
- Every heartbeat kicks the meter up a notch. The heart monitor shows the beats
  that are about to arrive, so you can let go just before one. The more
  suspicious Coach is, the faster and less regular your heart beats.
- Green = solid alibi, yellow = shaky, purple = blame a teammate,
  orange = bad, red = disaster. An answer that contradicts what you said
  earlier turns red and is marked `!!`.
- Hold until the meter tops out and the worst answer bursts out of you. Say
  nothing for 7 seconds and Coach takes the silence badly.
- Six endings, decided by how suspicious Coach is at the end, whether you kept
  blaming teammates, and whether you confessed. Found endings are kept on the
  machine, along with the top ten scores.

## Episodes

1. **Coach's Pudding** — playable.
2. **Anniversary** — script (`src/episodes/anniversary.ts`) and art (`public/assets/ep2`) ready, not wired in yet.
3. **Monday Morning** — script (`src/episodes/monday.ts`) and art (`public/assets/ep3`) ready, not wired in yet.

The integration steps are in `docs/JUNIE_TASKS.md`.

## Run

```
npm install
npm run dev      # play at the printed local address
npm run build    # static site in dist/
npm run balance  # timing-difficulty simulation (see docs/BALANCE.md)
```

## Layout

- `src/core/script.ts` — questions, answers, endings and every tunable number
- `src/core/game.ts` — rules only, no rendering (shared with the simulator)
- `src/main.ts` — canvas rendering, input, screens, local save
- `src/audio.ts` — synthesized sound effects (no audio files)
- `tools/balance.ts` — simulator

## Art

Everything in `public/assets` (room, coach expressions, evidence photos, ending
panels, lie detector and UI frames) was generated with ChatGPT from one approved
screen mockup and cut into layers. The wolf team mark is invented by the image
model and stands for no real team. Asset file names are listed at the top of
`src/main.ts`.

## License

MIT

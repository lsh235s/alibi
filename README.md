# ALIBI

A one-button interrogation game for event booths.

**Play in the browser: https://lsh235s.github.io/alibi/**
(Hold Space, the mouse button or a finger to speak; let go to answer.)

Demo video: https://youtu.be/EXRMLklZvc8

Three cases, one button. Someone wants to know where you were, and you have a
bad alibi. Each interrogation is five questions out of twelve, and what you say
decides what is asked next. Your answers are chosen with one button that you hold
and release, while your own heartbeat keeps knocking your timing off. One run
takes under a minute.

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
- Six endings per episode, decided by how suspicious the interrogator is at the
  end, whether you kept blaming others, and whether you confessed. Found endings
  and the top ten scores are kept on the machine for each episode.
- On the title screen, the arrow keys or a tap on a card pick the episode. The
  button alone starts the picked one, and after an ending it replays the same
  episode, so a booth only ever needs the one button. The ending screen also
  has an "Other cases" button (or the arrow keys, or Esc) to go straight to
  another episode, and it returns to the title by itself after 15 seconds.

## Episodes

1. **Coach's Pudding** — Coach's pudding vanished at 2 AM. You ate it. An esports
   coach grills you in a night kitchen about a light left on, caramel on your
   keyboard and a spoon with your name on it.
2. **Anniversary** — Dinner was at seven. You were in ranked. Your partner has
   your online status, a pizza receipt for one and a neighbor who heard
   "PUSH MID".
3. **Monday Morning** — You "worked from home" on Friday. You were on a roller
   coaster. Your team lead has your VPN log, a one-line commit and your sunburn.

Each episode has the same shape (twelve questions, three closing questions,
six endings) and the same rules, so they play alike and differ in story and art.
Episodes 2 and 3 are a little easier than episode 1: see `docs/BALANCE.md`.

## Run

```
npm install
npm run dev      # play at the printed local address
npm run build    # static site in dist/
npm run balance  # timing-difficulty simulation (see docs/BALANCE.md)
```

## Hackathon materials

- `docs/SUBMISSION.md` — project description, methodology and JetBrains tooling explanation
- `AI_SHOWCASE.md` — how AI agents in WebStorm and Junie were used
- `docs/VIDEO_SCRIPT.md` — demo video plan

The site is deployed to GitHub Pages by `.github/workflows/pages.yml` on every push to `main`.

## Layout

- `src/episodes/` — one file per episode (questions, answers, endings), the
  `Episode` shape in `episode.ts`, and the list the game offers in `index.ts`
- `src/core/script.ts` — shared types and every tunable number
- `src/core/game.ts` — rules only, no rendering (shared with the simulator)
- `src/main.ts` — canvas rendering, input, screens, local save
- `src/audio.ts` — synthesized sound effects, plus the background music player
- `tools/balance.ts` — simulator, one table per episode

## Art

Everything in `public/assets` (rooms, interrogator expressions, evidence photos,
ending panels, lie detector and UI frames) was generated with ChatGPT from one
approved screen mockup and cut into layers. The wolf team mark is invented by the
image model and stands for no real team.

UI art shared by all episodes is at the top of `public/assets`. Each episode's
scene art (`bg.jpg`, `coach_*.png`, `evidence_N.png`, `end_*.jpg` and the table
prop) is in the folder its `assets` field names: the top level for episode 1
(whose prop is `cup.png`), `ep2/` and `ep3/` for the others (`prop.png`).

## Music

Each screen has its own background loop: a title theme and one loop per case,
which speeds up slightly as suspicion rises. An ending plays a short stinger
(a fanfare for a clean getaway, a sad trombone for the rest). Press M to mute
the music. The tracks in `public/audio` were made with Suno on a Pro plan and
downloaded from Suno, then trimmed into seamless loops and leveled. Sound
effects are still synthesized in code.

## License

The code and the art are MIT licensed (see `LICENSE`). The music files in
`public/audio` are not covered by the MIT license: they were generated with
Suno under its terms for paid plans and are included only to play with this
game.

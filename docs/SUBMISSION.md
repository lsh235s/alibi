# Devpost submission texts

> 한국어 메모: Devpost 제출 양식에 붙여 넣을 영어 원고예요. 섹션 제목 옆 괄호가
> 양식의 어느 칸인지 알려 줘요. 사실과 다른 내용이 있으면 고쳐서 쓰세요.

---

## Project name (Name)

ALIBI

## Tagline (Elevator pitch, 200 characters max)

A one-button interrogation game. Hold to speak, let go on the right answer, and
don't let your own heartbeat give you away.

## Category

Category 3: Event Mini Game

## Links

- Play in the browser: https://lsh235s.github.io/alibi/
- Source code (MIT): https://github.com/lsh235s/alibi
- Demo video: https://youtu.be/EXRMLklZvc8

---

## About the project (Project story)

### Inspiration

Booth games tend to be reaction tests: a light turns on, you press. They are fast,
but nobody laughs, and nobody behind you in line cares who is playing. I wanted
something just as fast to learn, but that people watch: a small comedy scene
where the crowd leans in and shouts "now!" at the player.

Everyone has been interrogated over something small. You know the right answer.
The problem is saying it calmly while someone stares at you. That gap between
knowing and saying became the mechanic.

### What it does

ALIBI is an interrogation in five questions. Someone across the table wants to
know where you were, and you have a bad alibi.

- **One button.** Hold it and your words rise up a meter through four possible
  answers. Let go, and you say whichever answer the meter is in. One push per
  question.
- **Your heartbeat works against you.** Every beat kicks the meter up a notch.
  A heart monitor shows the beats that are coming, so you can let go just before
  one lands. The more suspicious the interrogator gets, the faster and less
  regular your heart beats.
- **Good lies are narrow.** A solid alibi is a thin band on the meter. Shaky
  excuses, blaming a teammate and outright slips are wide. Hold too long and the
  worst answer bursts out of you. Stay silent and that counts against you too.
- **What you say decides what you are asked.** Each case has twelve questions;
  a run uses five of them. Claim you were asleep and you get asked why your light
  was on. Blame your roommate and he is called in as a witness. Contradict your
  own earlier story and that answer turns red.
- **Three cases, six endings each.** Coach's Pudding (an esports coach and a
  missing dessert), Anniversary (dinner was at seven, you were in ranked) and
  Monday Morning (you "worked from home" on a roller coaster). Endings range from
  a clean getaway to dish duty until the finals, and found endings are collected.

A run takes well under a minute, needs no tutorial, and always ends on a score
and an ending illustration.

### Built for an event booth

- Controls: Space, Enter, mouse or touch, all the same single button. Arrow keys
  or a tap pick the case on the title screen, but the button alone always works.
- Resets by itself: the ending screen returns to the title after 15 seconds, and
  a new run starts from one press. Players can also retry the same case or jump
  straight to another case from the ending screen.
- Fully offline: a static site with no network calls. Sound effects are
  synthesized in code; each case has its own background loop that speeds up as
  suspicion rises (music made with Suno on a paid plan, M mutes it). It runs
  from GitHub Pages or straight from a folder.
- Local leaderboard: the top ten scores and found endings are saved on the
  machine for each case, without Wi-Fi.
- Gamer skill: holding steady timing under pressure, while the game deliberately
  speeds up your pulse when you make mistakes.

### How I built it

- **Stack:** TypeScript, Vite and the HTML canvas, with no runtime dependencies.
- **Rules apart from rendering:** `src/core/game.ts` holds the rules as pure,
  seeded logic. The same code runs in the browser and in a balance simulator.
- **Balance by simulation:** `tools/balance.ts` plays thousands of runs per case
  with five bot profiles (random mashing, novice, regular, expert, "always blame
  someone"). I tuned the meter speed, heartbeat kick and band widths until random
  mashing almost always loses (about 99% busted), a regular player clears
  cleanly about a quarter of the time, and an expert who reads the heartbeat
  clears most of the time. The tables are in `docs/BALANCE.md`.
- **Content as data:** each case is one file in `src/episodes/` describing the
  question graph, answers, reactions and endings.
- **Art:** one approved screen mockup, then each element (room, six interrogator
  expressions, evidence photos, ending panels, UI frames) generated separately
  with ChatGPT in the same style and cut into layers.
- **Music:** a title theme, one loop per case and two ending stingers, made with
  Suno (paid plan) and cut into seamless loops; sound effects are synthesized.
- **JetBrains tools:** development, running, debugging and version control in
  WebStorm, with AI agents in WebStorm's AI chat for the multi-episode work. See
  "Built with JetBrains tools" below.

### Challenges

- **Making timing matter but not decide everything.** A plain spinning wheel
  felt random. Hold-and-release plus a visible heartbeat made it readable: you
  can see the next beat coming and plan around it.
- **Snowballing.** Early on, one mistake sped the heartbeat up so much that the
  run was lost, and endings split into only "perfect" or "busted". Softening the
  speed-up brought the middle endings back.
- **Replayability with little text.** Branching questions mean two runs rarely
  have the same conversation, while answers stay short enough to read in a
  second.

### Accomplishments

- A complete, polished loop in under a minute, controlled by one button.
- Three full cases (36 questions, 18 endings) on one rules engine.
- Difficulty tuned with data instead of guesswork.

### What's next

- A booth mode with a second screen showing the daily top scores.
- More cases, and a Korean translation.

---

## Built with JetBrains tools (required tooling explanation)

- **WebStorm** is the project's IDE. I opened the project there, ran it with the
  Vite dev server, used the terminal and npm scripts, ran the balance simulator,
  and handled all Git work (repository setup, commits and pushes to GitHub).
  The `.idea` folder is committed.
- **AI agents in WebStorm's AI chat** did the move from one case to three, as
  five planned tasks, one commit each: moving the first case into an `Episode`
  data format, loading scene art per episode, adding episode selection to the
  title screen, saving scores and endings per episode with migration of old
  saves, and a final check of every branch of all three cases.
- **Junie** shortened the answers of cases 2 and 3 so each fits on one line
  (commit "Shorten episode 2 and 3 answers"). The project guidelines Junie works
  from are in `.junie/guidelines.md`.

Before moving into WebStorm, the first prototype (rules, balance simulator, case
1 and the art pipeline) was made with Claude outside the IDE. Images were made
with ChatGPT.

> 한국어 메모: 작업 1~5는 WebStorm AI 채팅의 Claude 에이전트로 했어요. 위
> 원고는 "AI agents in WebStorm's AI chat"이라고만 썼는데, 에이전트 이름을
> 밝히고 싶으면 "Claude Agent in WebStorm's AI chat"으로 바꾸세요. 어느 쪽이든
> 사실과 다르지 않게만 쓰면 돼요.

---

## Methodology (required write-up)

The brief asks for a fun, fast mini-game that works at an event booth. I treated
that as three constraints and designed backwards from them.

1. **Instant to understand.** One button, one verb ("say it"), and a meter whose
   colors read at a glance. There is no tutorial screen: the first two questions
   show a one-line hint while the button is not yet held.
2. **Fun to watch.** A comedy interrogation gives the crowd something to react to:
   the interrogator's face changes with every answer, the table shakes when he
   slams it, and evidence photos slide onto the table. The heart monitor makes
   the tension visible, so people behind the player can shout when to let go.
3. **Reliable and replayable.** A static, offline build with no dependencies; a
   single-button flow that always returns to the title by itself; local scores
   per case; and branching questions with eighteen endings so the line keeps
   coming back.

I kept rules and content separate from rendering so the game could be tested
without a screen. A simulator plays thousands of runs with different bot skill
levels, and I tuned the numbers until skill clearly decides the outcome:
mashing loses, reading the heartbeat wins.

---

## Testing instructions (for judges)

- Open https://lsh235s.github.io/alibi/ in a desktop browser (Chrome, Edge or Firefox). No login.
- Press Space or click to start the selected case. Arrow keys or a click choose
  among the three cases.
- In a question, **hold** Space (or the mouse button) and **let go** when the
  white marker is on the green band. Watch the heart monitor: each beat pushes
  the marker up.
- Touch screens work the same way: hold a finger on the screen and lift it.
- Sound: music starts with the first key press or tap; press M to mute it.
- To run locally: `npm install`, then `npm run dev`.

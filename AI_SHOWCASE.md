# AI-Powered Workflow Story: ALIBI

> 한국어 메모: 보너스상(Best AI-Powered Workflow Story)용 초안이에요. 규정상
> 이 상은 JetBrains IDE, Junie, JetBrains Air를 쓴 경험을 보여줘야 해요.
> `[SCREENSHOT: ...]` 자리에 WebStorm에서 캡처한 화면을 `docs/img/`에 넣고
> 링크로 바꿔 주세요. 실제와 다른 부분은 고쳐 주세요. 이 메모 블록은 제출 전에
> 지우세요.

ALIBI is a one-button interrogation game for event booths. This is how AI tools
inside WebStorm took it from a single-case prototype to a three-case game.

## Starting point

When I moved the project into WebStorm it was a playable prototype with one case
(Coach's Pudding). The content for two more cases was ready (scripts and art)
but not wired in. The code assumed a single case everywhere: one question list,
one art folder, one save slot.

Before any agent touched the code, the project's rules were written down for the
agents in `.junie/guidelines.md`: the stack, where each kind of code lives,
which rules of the game must never break (one button only, five questions per
run, the ending screen resets itself, the best answer is never the lowest band),
and the commands to run after any change.

[SCREENSHOT: .junie/guidelines.md open in WebStorm]

## Planning the work as small tasks

Instead of one big "add episodes" request, I split the job into five tasks in
`docs/JUNIE_TASKS.md`, each small enough to review and commit on its own:

1. Move case 1 into an `Episode` data format, and prove with the balance
   simulator that no gameplay number changed.
2. Load scene art per episode, keep shared UI art shared.
3. Add episode selection to the title screen without breaking single-button play.
4. Save scores and endings per episode, migrating old saves instead of losing them.
5. Check every branch of all three cases for dead ends, missing art and text that
   does not fit.

## Running the tasks in WebStorm's AI chat

I ran the five tasks with an agent in WebStorm's AI chat, one commit per task.
Highlights:

- **Proof, not promises.** For task 1 the agent ran `npm run balance` before and
  after the refactor and compared the output: case 1's numbers were identical.
- **Found real problems.** The branch check in task 5 found two ending titles in
  case 3 that overlapped the ending illustration and fixed them, and reported
  that 19 and 20 answers in cases 2 and 3 needed two lines on their cards.
- **Stayed inside the rules.** It kept the one-button flow: arrow keys pick a
  case, but the button alone still starts and replays one.

[SCREENSHOT: the AI chat with the task list and the five commits]

## Junie: tightening the writing

The task 5 report left one question: should the long answers be shortened? In a
game where you read an answer while a meter is rising, one line matters. I gave
the job to **Junie**: shorten every answer in cases 2 and 3 that needed two lines,
keep the meaning and the joke, three to five words like case 1, show a
before/after list, and commit.

[SCREENSHOT: Junie's plan]
[SCREENSHOT: Junie's before/after list]

Examples (before → after):

- "My brother uses my account." → "My brother played instead."
- "Must be a bug. Blame the devs." → "Bug. Blame the devs."

> 한국어 메모: 위 예시 두 개는 실제 바뀐 문구예요. Junie가 보여준 전후 목록에서
> 마음에 드는 예시를 두세 개 더 골라 넣으세요.

## What worked, and what I would do differently

- Writing the guidelines file first paid off: the agents kept the one-button
  rule, checked their work with the type checker and the build, and even updated
  the guidelines when the file layout changed.
- Small, verifiable tasks were easy to review. Each one ended with a commit I
  could play-test.
- Next time I would ask Junie to tag its commits (for example "(Junie)") so the
  history shows which agent did what.

## Links

- Repository: https://github.com/lsh235s/alibi
- Guidelines for the agents: `.junie/guidelines.md`
- Task list: `docs/JUNIE_TASKS.md`
- Balance tables: `docs/BALANCE.md`

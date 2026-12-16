# AI-Powered Workflow Story: ALIBI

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

See [`.junie/guidelines.md`](.junie/guidelines.md) for the full file.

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

The five commits as WebStorm's Git log shows them, with the later Junie commit and the submission commits on top:

![WebStorm Git log](docs/img/webstorm-git-log.jpg)

## Junie: tightening the writing

The task 5 report left one question: should the long answers be shortened? In a
game where you read an answer while a meter is rising, one line matters. I gave
the job to **Junie**: shorten every answer in cases 2 and 3 that needed two lines,
keep the meaning and the joke, three to five words like case 1, show a
before/after list, and commit.

The request to Junie (written in Korean: "Shorten the answers in episodes 2 and 3
that shrink to two lines at 18px so they fit on one line. Keep the meaning and
the joke, three to five words like episode 1. Show me a before/after list and
commit.") and its summary: it shortened 17 answers.

![Junie task and summary](docs/img/junie-task.jpg)

Junie's before/after list for both episodes:

![Junie before/after list](docs/img/junie-changes.jpg)

Its report: the commit, the checks it ran (`npm run build`, `git diff --check`),
and a note that it left an unrelated IDE settings change out of the commit:

![Junie result](docs/img/junie-result.jpg)

Examples (before → after):

- "My brother uses my account." → "My brother played instead."
- "Must be a bug. Blame the devs." → "Bug. Blame the devs."
- "We agreed she'd say nothing!" → "She agreed to stay quiet!"
- "They're in drafts. Careful wording." → "Carefully worded drafts."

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

# Junie에게 시킬 작업

에피소드 2(ANNIVERSARY), 3(MONDAY MORNING)의 대본과 그림은 준비돼 있지만 아직
게임에 연결돼 있지 않아요. 아래 지시문을 WebStorm의 Junie 채팅에 순서대로 붙여
넣으면 돼요. 한 번에 하나씩 시키고, 끝날 때마다 `npm run dev`로 확인한 뒤 커밋하세요.

준비된 것:

- 대본: `src/episodes/anniversary.ts`, `src/episodes/monday.ts`
- 그림: `public/assets/ep2/`, `public/assets/ep3/` (에피소드 1과 같은 파일 이름)
- 탁자 가장자리 위치(`tableY`): 에피소드 1은 463, 2는 462, 3은 484

---

## 작업 1. 에피소드 1을 Episode 형식으로 옮기기

```
Read .junie/guidelines.md first.

Episode 1 content currently lives in src/core/script.ts as QUESTIONS, ENDINGS and
FIRST. Move it into a new file src/episodes/pudding.ts that exports
`PUDDING: Episode` using the Episode interface from src/episodes/episode.ts
(id 'pudding', title "COACH'S PUDDING", assets '' meaning the top-level
public/assets folder, tableY 463). Keep the shared types (Answer, Question,
Ending, EndingId, Quality) and the tuning constants (TUNING, WEDGE, DELTA, TOTAL)
in src/core/script.ts.

Create src/episodes/index.ts exporting `EPISODES = [PUDDING, ANNIVERSARY, MONDAY]`.

Change the Game class in src/core/game.ts so its constructor takes an Episode as
well as the seed, and reads questions, endings and the first question from that
episode instead of the globals. Update tools/balance.ts to simulate each episode
in turn and print one table per episode.

Do not change any gameplay numbers. Run `npx tsc --noEmit` and `npm run balance`
and show me that episode 1's numbers are unchanged.
```

## 작업 2. 에피소드별 그림 불러오기

```
In src/main.ts the asset loader loads a fixed list from public/assets. Make it
episode-aware: shared UI art (logo, monitor, marker, bubble, card, gauge, plate)
stays at public/assets, while bg.jpg, the six coach_*.png poses, evidence_N.png,
the six end_*.jpg panels and the table prop come from the episode's `assets`
folder (public/assets/ep2, public/assets/ep3). Episode 1 uses cup.png at the top
level as its table prop; episodes 2 and 3 have prop.png in their folder.

Use the episode's tableY instead of the TABLE_Y constant when drawing the coach
and the table overlay. Preload all three episodes at startup so switching is
instant, and keep the existing behaviour that a missing image falls back to a
plain shape instead of crashing.
```

## 작업 3. 타이틀에 에피소드 선택 넣기

```
Add episode selection to the title screen in src/main.ts. Show the three episodes
as cards (title + the two pitch lines + "ENDINGS n/6" for that episode). Left and
right arrow keys, or clicking/tapping a card, change the selection; Space, Enter
or tapping the selected card starts it. The background, interrogator and table
prop on the title screen should be those of the selected episode.

The game must stay playable with one button only: if no arrow key or card is
used, pressing the button starts the currently selected episode, and after an
ending the next press replays the same episode.
```

## 작업 4. 에피소드별 저장

```
The local save in src/main.ts (key 'alibi.save.v1') stores one list of scores and
one list of found endings. Make both per-episode: scores and endings keyed by
episode id. Migrate an existing v1 save into the 'pudding' episode instead of
dropping it, and bump the key to 'alibi.save.v2'. The ending screen should show
the six ending thumbnails and the best score of the episode that was just played.
```

## 작업 5. 마무리 점검

```
Play through each episode's branches by reading the three episode files and
check for: questions that can never be reached, `to` targets that do not exist,
evidence numbers with no matching image in the episode's asset folder, and answer
texts that overflow their card at 20px. Fix what you find and list it for me.
Then update README.md to describe the three episodes.
```

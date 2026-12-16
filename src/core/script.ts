// Story content and every tunable number. tools/balance.ts simulates these values.

export type Quality = 'great' | 'ok' | 'blame' | 'bad' | 'terrible' | 'confess';

export interface Answer {
  text: string; // what you say (keep it short: it is read at a glance)
  quality: Quality;
  reply: string; // how the coach reacts
  sets?: string; // story flag this answer plants
  clash?: string; // if this flag is already set, the answer contradicts your earlier story
  to?: string | string[]; // which question Coach asks next if you say this (one is picked if several)
}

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

/**
 * The interrogation is a graph: the answer you land on decides what Coach asks next.
 * `next` is used when an answer names no follow-up (or you stay silent).
 * `evidence` is the number of the evidence photo dropped on the table (0 = none).
 */
export const QUESTIONS: Record<string, Question> = {
  where: {
    ask: 'My pudding vanished at 2 AM. Where were you?',
    evidence: 0,
    next: 'room',
    answers: [
      { text: 'Asleep. Early scrims.', quality: 'great', reply: 'Hm. Responsible. Fine.', sets: 'asleep', to: 'light' },
      { text: 'In my room, I think.', quality: 'ok', reply: 'You THINK?', to: 'room' },
      { text: 'Near the kitchen...?', quality: 'bad', reply: 'Near. The. Kitchen.', to: 'kitchen' },
      { text: 'Eating— I mean, sleeping!', quality: 'terrible', reply: 'EATING WHAT, exactly?', to: 'kitchen' },
    ],
  },

  // ---- second question: follows up on where you said you were ----
  light: {
    ask: 'Asleep? Your light was on all night.',
    evidence: 2,
    next: 'keyboard',
    answers: [
      { text: 'I sleep with it on.', quality: 'great', reply: 'Weird. But ok.', to: ['keyboard', 'roommate'] },
      { text: 'I was reviewing replays.', quality: 'ok', reply: 'So NOT asleep.', clash: 'asleep', to: 'keyboard' },
      { text: 'My roommate was up.', quality: 'blame', reply: 'Then I will ask him.', sets: 'blame', to: 'roommate' },
      { text: 'I got a little hungry.', quality: 'terrible', reply: 'HUNGRY. Interesting word.', to: 'spoon' },
    ],
  },
  room: {
    ask: 'You THINK? Your light was on all night.',
    evidence: 2,
    next: 'keyboard',
    answers: [
      { text: 'Late replay review.', quality: 'great', reply: 'Finally, some dedication.', to: ['keyboard', 'roommate'] },
      { text: 'Fell asleep with it on.', quality: 'ok', reply: 'Convenient.', to: 'keyboard' },
      { text: 'Ask my roommate.', quality: 'blame', reply: 'Oh, I will ask him.', sets: 'blame', to: 'roommate' },
      { text: 'I was up. Not eating!', quality: 'bad', reply: 'Who said eating?', to: 'spoon' },
    ],
  },
  kitchen: {
    ask: 'The camera caught someone at the fridge.',
    evidence: 1,
    next: 'spoon',
    answers: [
      { text: "It's dark. Could be anyone.", quality: 'great', reply: 'Anyone your size, sure.', to: 'keyboard' },
      { text: 'I only got water.', quality: 'ok', reply: 'From the pudding shelf?', sets: 'water', to: 'spoon' },
      { text: "That's the mid laner's hoodie.", quality: 'blame', reply: 'Is it now.', sets: 'blame', to: 'roommate' },
      { text: 'Bad angle of me.', quality: 'terrible', reply: 'So it IS you.', to: 'spoon' },
    ],
  },

  // ---- third question ----
  keyboard: {
    ask: 'Then why is there caramel on your keyboard?',
    evidence: 3,
    next: 'spoon',
    answers: [
      { text: "That's energy drink.", quality: 'great', reply: 'Smells like it. Lucky you.', to: ['spoon', 'cup'] },
      { text: "It's always sticky.", quality: 'ok', reply: 'Disgusting. But plausible.', to: 'spoon' },
      { text: 'Mid laner borrowed it.', quality: 'blame', reply: 'Did he now.', sets: 'blame', to: 'witness' },
      { text: 'Okay, it IS caramel.', quality: 'bad', reply: 'So we agree on caramel.', to: 'cup' },
    ],
  },
  roommate: {
    ask: 'Funny. Your roommate says YOU left the room at 2.',
    evidence: 6,
    next: 'spoon',
    answers: [
      { text: 'He was dreaming. He snores.', quality: 'great', reply: 'He does snore.', to: ['spoon', 'cup'] },
      { text: 'Bathroom break.', quality: 'ok', reply: 'For forty minutes?', clash: 'asleep', to: 'spoon' },
      { text: "He's covering for himself.", quality: 'blame', reply: 'Then I will bring him in.', sets: 'blame', to: 'witness' },
      { text: 'He promised not to tell!', quality: 'terrible', reply: 'TELL. WHAT.', to: 'cup' },
    ],
  },
  spoon: {
    ask: 'The spoon in the sink has YOUR tag on it.',
    evidence: 4,
    next: 'cup',
    answers: [
      { text: 'Everyone uses my spoon.', quality: 'great', reply: 'True. You never wash it.', to: ['cup', 'witness'] },
      { text: 'I only got some water.', quality: 'ok', reply: 'Water. With a spoon.', clash: 'asleep', to: 'cup' },
      { text: 'Someone is framing me.', quality: 'blame', reply: 'A spoon conspiracy. Right.', sets: 'blame', to: 'witness' },
      { text: "It's my lucky spoon...", quality: 'terrible', reply: 'Lucky for ME.', to: 'cup' },
    ],
  },

  // ---- fourth question ----
  witness: {
    ask: 'Your teammate says he SAW you with a spoon.',
    evidence: 7,
    next: 'final',
    answers: [
      { text: "He's mad I took his role.", quality: 'great', reply: 'That... tracks, actually.' },
      { text: "It was dark. He's guessing.", quality: 'ok', reply: 'He seemed pretty sure.' },
      { text: 'Then HE was in the kitchen!', quality: 'blame', reply: 'Do not turn this around.', sets: 'blame' },
      { text: 'Snitch!', quality: 'terrible', reply: 'So there IS something to snitch.' },
    ],
  },
  cup: {
    ask: 'I found the cup. In YOUR trash can.',
    evidence: 5,
    next: 'final',
    answers: [
      { text: 'Anyone can use my trash.', quality: 'great', reply: 'Sadly, true.' },
      { text: "That's an old one.", quality: 'ok', reply: 'It is still cold.' },
      { text: 'I was going to recycle it.', quality: 'bad', reply: 'So you DID have it.' },
      { text: "Should've hidden it better.", quality: 'terrible', reply: 'Yes. You should have.' },
    ],
  },

  // ---- closing question: which one you get depends on how the talk went ----
  final: {
    ask: 'Last chance. Did you eat my pudding?',
    evidence: 0,
    next: 'final',
    answers: [
      { text: 'No, Coach.', quality: 'great', reply: '...I believe you.' },
      { text: 'Define "eat".', quality: 'bad', reply: 'Define "benched".' },
      { text: 'The support did it.', quality: 'blame', reply: 'The SUPPORT?', sets: 'blame' },
      { text: "...Yes. I'm sorry.", quality: 'confess', reply: 'Finally.', sets: 'confess' },
    ],
  },
  final_blame: {
    ask: "You've blamed half the team. Look at me. Was it you?",
    evidence: 0,
    next: 'final_blame',
    answers: [
      { text: 'No, Coach.', quality: 'great', reply: '...Fine. I believe you.' },
      { text: 'Maybe a little bit.', quality: 'bad', reply: 'A LITTLE BIT?' },
      { text: 'It was the support!', quality: 'blame', reply: 'Of course it was.', sets: 'blame' },
      { text: "...Yes. I'm sorry.", quality: 'confess', reply: 'Finally.', sets: 'confess' },
    ],
  },
  final_hot: {
    ask: 'I already know. I just want to hear you say it.',
    evidence: 0,
    next: 'final_hot',
    answers: [
      { text: "It wasn't me, Coach.", quality: 'great', reply: '...Huh. Maybe I was wrong.' },
      { text: 'How do you know?', quality: 'bad', reply: 'So there IS something to know.' },
      { text: 'Who told you?!', quality: 'terrible', reply: 'YOU just did.' },
      { text: "...Yes. I'm sorry.", quality: 'confess', reply: 'Finally.', sets: 'confess' },
    ],
  },
};

export const FIRST = 'where';

export type EndingId = 'clean' | 'hook' | 'probation' | 'busted' | 'scapegoat' | 'honest';

export interface Ending {
  id: EndingId;
  title: string;
  text: string;
  mood: 'happy' | 'calm' | 'suspicious' | 'angry';
  bonus: number;
}

export const ENDINGS: Record<EndingId, Ending> = {
  clean: { id: 'clean', title: 'CLEAN GETAWAY', text: 'Coach apologizes and buys YOU a pudding. It tastes like victory.', mood: 'happy', bonus: 3000 },
  hook: { id: 'hook', title: 'OFF THE HOOK', text: 'No proof. But Coach now labels everything in the fridge.', mood: 'calm', bonus: 1500 },
  probation: { id: 'probation', title: 'PUDDING PROBATION', text: 'Not guilty, not innocent. You are banned from the kitchen after midnight.', mood: 'suspicious', bonus: 600 },
  busted: { id: 'busted', title: 'BUSTED', text: 'Your story collapsed. You are on dish duty until the finals.', mood: 'angry', bonus: 0 },
  scapegoat: { id: 'scapegoat', title: 'SCAPEGOAT', text: 'Your teammate takes the fall. He stares at you through every scrim.', mood: 'suspicious', bonus: 900 },
  honest: { id: 'honest', title: 'CAME CLEAN', text: 'Coach respects the honesty. You still owe him two puddings.', mood: 'happy', bonus: 1200 },
};

export const ENDING_ORDER: EndingId[] = ['clean', 'hook', 'probation', 'scapegoat', 'honest', 'busted'];

// Episode 2: ANNIVERSARY. You forgot the anniversary dinner because you were
// playing ranked all evening. Your partner would like a word.
import { Episode } from './episode';

export const ANNIVERSARY: Episode = {
  id: 'anniversary',
  title: 'ANNIVERSARY',
  pitch: ['Dinner was at seven.', "You were in ranked. Don't get caught."],
  assets: 'ep2',
  tableY: 462, // far edge of the table in ep2/bg.jpg
  first: 'where',
  questions: {
    where: {
      ask: 'Our anniversary dinner was at 7. Where were you?',
      evidence: 0,
      next: 'traffic',
      answers: [
        { text: 'Stuck at work. Big deadline.', quality: 'great', reply: 'On a Friday. Hm.', sets: 'work', to: 'status' },
        { text: 'Traffic was terrible.', quality: 'ok', reply: 'Was it.', to: 'traffic' },
        { text: 'I lost track of time.', quality: 'bad', reply: 'Doing WHAT?', to: 'console' },
        { text: 'In a ranked— in a meeting!', quality: 'terrible', reply: 'A RANKED meeting?', to: 'console' },
      ],
    },

    // ---- second question ----
    status: {
      ask: 'At work? Your status said ONLINE all evening.',
      evidence: 2,
      next: 'receipt',
      answers: [
        { text: 'My brother uses my account.', quality: 'great', reply: 'He does lose a lot.', to: ['receipt', 'friend'] },
        { text: 'I was multitasking.', quality: 'ok', reply: 'So NOT working.', clash: 'work', to: 'receipt' },
        { text: 'Must be a bug. Blame the devs.', quality: 'blame', reply: 'The devs. Sure.', sets: 'blame', to: 'friend' },
        { text: 'One quick match. Or six.', quality: 'terrible', reply: 'SIX.', to: 'headset' },
      ],
    },
    traffic: {
      ask: 'Traffic? The roads were empty tonight.',
      evidence: 1,
      next: 'receipt',
      answers: [
        { text: 'Accident on the bridge.', quality: 'great', reply: 'I did hear sirens.', to: ['receipt', 'friend'] },
        { text: 'My map app was wrong.', quality: 'ok', reply: 'For three hours.', to: 'receipt' },
        { text: 'My boss kept me talking.', quality: 'blame', reply: 'I have his number.', sets: 'blame', to: 'friend' },
        { text: 'Okay, light traffic.', quality: 'bad', reply: 'So where WERE you?', to: 'headset' },
      ],
    },
    console: {
      ask: 'Lost track? The console is still warm.',
      evidence: 3,
      next: 'headset',
      answers: [
        { text: 'It was updating. Takes hours.', quality: 'great', reply: 'It does take forever.', to: 'receipt' },
        { text: 'I only checked the news.', quality: 'ok', reply: 'On a console.', to: 'headset' },
        { text: 'Your sister was playing.', quality: 'blame', reply: 'She is in another city.', sets: 'blame', to: 'friend' },
        { text: 'I was SO close to ranking up.', quality: 'terrible', reply: 'And I was so close to dessert.', to: 'headset' },
      ],
    },

    // ---- third question ----
    receipt: {
      ask: 'Then explain this pizza receipt. 7:12 PM. For one.',
      evidence: 4,
      next: 'headset',
      answers: [
        { text: 'Wrong address. Not mine.', quality: 'great', reply: 'It does say apartment 3.', to: ['headset', 'cake'] },
        { text: 'A small snack before dinner.', quality: 'ok', reply: 'A whole pizza.', to: 'headset' },
        { text: 'The delivery guy mixed it up.', quality: 'blame', reply: 'Poor delivery guy.', sets: 'blame', to: 'witness' },
        { text: 'Okay, I had ONE slice.', quality: 'bad', reply: 'At 7:12. At home.', to: 'cake' },
      ],
    },
    friend: {
      ask: "Your friend just texted: 'GG, you carried tonight.'",
      evidence: 6,
      next: 'headset',
      answers: [
        { text: 'Carried boxes. At work.', quality: 'great', reply: 'GG means good... boxes?', to: ['headset', 'cake'] },
        { text: "That's from last week.", quality: 'ok', reply: 'It says 9:41 PM.', to: 'headset' },
        { text: "He's trying to get me in trouble.", quality: 'blame', reply: 'It is working.', sets: 'blame', to: 'witness' },
        { text: "He wasn't supposed to text!", quality: 'terrible', reply: 'Supposed to WHAT?', to: 'cake' },
      ],
    },
    headset: {
      ask: "There's a headset-shaped dent in your hair.",
      evidence: 5,
      next: 'cake',
      answers: [
        { text: 'Conference calls. All afternoon.', quality: 'great', reply: 'That explains the hair.', to: ['cake', 'witness'] },
        { text: 'I was listening to music.', quality: 'ok', reply: 'With a microphone?', to: 'cake' },
        { text: "It's the new work headset.", quality: 'blame', reply: 'With RGB lights?', sets: 'blame', to: 'witness' },
        { text: "It's my lucky headset...", quality: 'terrible', reply: 'Not tonight it is not.', to: 'cake' },
      ],
    },

    // ---- fourth question ----
    witness: {
      ask: "The neighbor heard someone yell 'PUSH MID' at 8.",
      evidence: 7,
      next: 'final',
      answers: [
        { text: 'That was a documentary.', quality: 'great', reply: 'About... pushing mid.' },
        { text: 'Thin walls. Could be anyone.', quality: 'ok', reply: 'It sounded like you.' },
        { text: 'She yells that herself!', quality: 'blame', reply: 'She is seventy-four.', sets: 'blame' },
        { text: "We agreed she'd say nothing!", quality: 'terrible', reply: 'You AGREED?' },
      ],
    },
    cake: {
      ask: "I made your favorite. It's been cold for three hours.",
      evidence: 0,
      next: 'final',
      answers: [
        { text: "Saturday. Dinner's on me.", quality: 'great', reply: '...Somewhere nice.' },
        { text: 'It still looks great.', quality: 'ok', reply: 'It looked better at seven.' },
        { text: 'Can we microwave it?', quality: 'bad', reply: 'Microwave. My risotto.' },
        { text: 'Can I eat it while I play?', quality: 'terrible', reply: 'WHILE YOU WHAT?' },
      ],
    },

    // ---- closing question ----
    final: {
      ask: 'Last chance. Did you forget our anniversary to play games?',
      evidence: 0,
      next: 'final',
      answers: [
        { text: "Never. I'd never forget.", quality: 'great', reply: '...Okay. I believe you.' },
        { text: 'Define "forget".', quality: 'bad', reply: 'Define "couch".' },
        { text: 'My team needed me!', quality: 'blame', reply: 'Your TEAM?', sets: 'blame' },
        { text: "...Yes. I'm so sorry.", quality: 'confess', reply: 'Finally.', sets: 'confess' },
      ],
    },
    final_blame: {
      ask: "You've blamed everyone but the cat. Was it you?",
      evidence: 0,
      next: 'final_blame',
      answers: [
        { text: "It wasn't like that.", quality: 'great', reply: '...Fine. Maybe not.' },
        { text: 'Maybe a little.', quality: 'bad', reply: 'A LITTLE?' },
        { text: 'The cat unplugged my alarm!', quality: 'blame', reply: 'We do not have a cat.', sets: 'blame' },
        { text: "...Yes. I'm so sorry.", quality: 'confess', reply: 'Finally.', sets: 'confess' },
      ],
    },
    final_hot: {
      ask: 'I already know. I just want to hear you say it.',
      evidence: 0,
      next: 'final_hot',
      answers: [
        { text: "You've got it all wrong.", quality: 'great', reply: '...Have I?' },
        { text: 'How do you know?', quality: 'bad', reply: 'So there IS something.' },
        { text: 'Who told you?!', quality: 'terrible', reply: 'YOU just did.' },
        { text: "...Yes. I'm so sorry.", quality: 'confess', reply: 'Finally.', sets: 'confess' },
      ],
    },
  },
  endings: {
    clean: { id: 'clean', title: 'ALIBI ACCEPTED', text: 'She apologizes for doubting you. You owe the universe one.', mood: 'happy', bonus: 3000 },
    hook: { id: 'hook', title: 'BENEFIT OF THE DOUBT', text: 'No proof. But the console now has a parental lock.', mood: 'calm', bonus: 1500 },
    probation: { id: 'probation', title: 'COUCH TONIGHT', text: 'Not guilty, not innocent. You and the couch have a lot to talk about.', mood: 'suspicious', bonus: 600 },
    busted: { id: 'busted', title: 'GAME OVER', text: 'Your save file survived. Your weekend plans did not.', mood: 'angry', bonus: 0 },
    scapegoat: { id: 'scapegoat', title: 'COLLATERAL DAMAGE', text: 'Your boss, your friend and the neighbor would all like a word.', mood: 'suspicious', bonus: 900 },
    honest: { id: 'honest', title: 'CAME CLEAN', text: 'Honesty earns a second dinner. You are cooking. For a month.', mood: 'happy', bonus: 1200 },
  },
};

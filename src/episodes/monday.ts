// Episode 3: MONDAY MORNING. You "worked from home" on Friday. You were at an
// amusement park. Your team lead has questions.
import { Episode } from './episode';

export const MONDAY: Episode = {
  id: 'monday',
  title: 'MONDAY MORNING',
  pitch: ['You "worked from home" on Friday.', "You were on a roller coaster. Don't get caught."],
  assets: 'ep3',
  tableY: 484, // far edge of the table in ep3/bg.jpg
  first: 'where',
  questions: {
    where: {
      ask: 'You worked from home Friday. What did you work on?',
      evidence: 0,
      next: 'emails',
      answers: [
        { text: 'The quarterly report. All day.', quality: 'great', reply: 'Good. I need it by noon.', sets: 'report', to: 'status' },
        { text: 'Emails, mostly.', quality: 'ok', reply: 'Mostly.', to: 'emails' },
        { text: 'Planning. Mentally.', quality: 'bad', reply: 'Mentally.', to: 'photo' },
        { text: 'The beach— the BRIEF!', quality: 'terrible', reply: 'The WHAT?', to: 'photo' },
      ],
    },

    // ---- second question ----
    status: {
      ask: 'All day? Your status said AWAY for six hours.',
      evidence: 2,
      next: 'commits',
      answers: [
        { text: 'I mute everything to focus.', quality: 'great', reply: 'I should try that.', to: ['commits', 'vpn'] },
        { text: 'I was answering emails.', quality: 'ok', reply: 'So NOT the report.', clash: 'report', to: 'commits' },
        { text: 'IT broke my status again.', quality: 'blame', reply: 'I will ask IT.', sets: 'blame', to: 'vpn' },
        { text: 'The park Wi-Fi is bad.', quality: 'terrible', reply: 'The PARK.', to: 'sunburn' },
      ],
    },
    emails: {
      ask: 'Emails? You sent zero emails on Friday.',
      evidence: 1,
      next: 'commits',
      answers: [
        { text: "They're in drafts. Careful wording.", quality: 'great', reply: 'Careful is good.', to: ['commits', 'vpn'] },
        { text: 'I was reading them. Thoroughly.', quality: 'ok', reply: 'All eleven of them.', to: 'commits' },
        { text: 'The mail server ate them.', quality: 'blame', reply: 'It ate them.', sets: 'blame', to: 'vpn' },
        { text: 'I answered them in my head.', quality: 'bad', reply: 'I cannot read your head.', to: 'sunburn' },
      ],
    },
    photo: {
      ask: 'Someone tagged you at an amusement park. Friday, 2 PM.',
      evidence: 3,
      next: 'sunburn',
      answers: [
        { text: 'Old photo. Posted late.', quality: 'great', reply: 'People do that.', to: 'commits' },
        { text: 'It was my lunch break.', quality: 'ok', reply: 'A two-hour drive away.', to: 'sunburn' },
        { text: 'My nephew posted that.', quality: 'blame', reply: 'He is four.', sets: 'blame', to: 'vpn' },
        { text: 'The lines were so short!', quality: 'terrible', reply: 'On a WORKDAY. Yes.', to: 'sunburn' },
      ],
    },

    // ---- third question ----
    commits: {
      ask: "One commit all day. 'Fix typo.' At 4:59 PM.",
      evidence: 4,
      next: 'sunburn',
      answers: [
        { text: 'The rest is local. Big refactor.', quality: 'great', reply: 'Push it today, then.', to: ['sunburn', 'ticket'] },
        { text: 'Quality over quantity.', quality: 'ok', reply: 'One character of quality.', to: 'sunburn' },
        { text: 'CI lost my other pushes.', quality: 'blame', reply: 'CI lost them.', sets: 'blame', to: 'witness' },
        { text: 'It was an important typo.', quality: 'bad', reply: 'It was in a comment.', to: 'ticket' },
      ],
    },
    vpn: {
      ask: 'IT says you were on the VPN for three minutes.',
      evidence: 6,
      next: 'sunburn',
      answers: [
        { text: 'I work offline. Fewer distractions.', quality: 'great', reply: 'Offline. All right.', to: ['sunburn', 'ticket'] },
        { text: 'It kept disconnecting.', quality: 'ok', reply: 'Once. At 9:04.', to: 'sunburn' },
        { text: 'IT logs are always wrong.', quality: 'blame', reply: 'I will tell them you said so.', sets: 'blame', to: 'witness' },
        { text: 'Three minutes was plenty.', quality: 'terrible', reply: 'For a whole Friday.', to: 'ticket' },
      ],
    },
    sunburn: {
      ask: "That's a fresh sunburn. With a watch-shaped gap.",
      evidence: 5,
      next: 'ticket',
      answers: [
        { text: 'I sat by the window. Great light.', quality: 'great', reply: 'Must be some window.', to: ['ticket', 'witness'] },
        { text: "It's an allergy.", quality: 'ok', reply: 'To what, Fridays?', to: 'ticket' },
        { text: 'The office heater did that.', quality: 'blame', reply: 'You were not IN the office.', sets: 'blame', to: 'witness' },
        { text: 'SPF 30 is a lie.', quality: 'terrible', reply: 'So is "working from home".', to: 'ticket' },
      ],
    },

    // ---- fourth question ----
    witness: {
      ask: 'Dana from accounting saw you in the roller coaster line.',
      evidence: 7,
      next: 'final',
      answers: [
        { text: 'Dana was there? On a Friday?', quality: 'great', reply: '...Good point. DANA!' },
        { text: 'Lots of people look like me.', quality: 'ok', reply: 'In that lanyard?' },
        { text: 'Then Dana skipped work too!', quality: 'blame', reply: 'She had the day off.', sets: 'blame' },
        { text: "She promised she wouldn't tell!", quality: 'terrible', reply: 'PROMISED.' },
      ],
    },
    ticket: {
      ask: 'This fell out of your laptop bag. A day pass. Friday.',
      evidence: 8,
      next: 'final',
      answers: [
        { text: "A gift for my niece.", quality: 'great', reply: 'Lucky niece.' },
        { text: "That's a bookmark.", quality: 'ok', reply: 'With a barcode.' },
        { text: 'A team-building idea!', quality: 'bad', reply: 'Tested alone, on a Friday.' },
        { text: 'I kept it for the discount.', quality: 'terrible', reply: 'So you ARE going back.' },
      ],
    },

    // ---- closing question ----
    final: {
      ask: 'Simple question. Did you work on Friday?',
      evidence: 0,
      next: 'final',
      answers: [
        { text: 'Every minute, boss.', quality: 'great', reply: '...Good. Carry on.' },
        { text: 'Define "work".', quality: 'bad', reply: 'Define "performance review".' },
        { text: 'The team said it was fine!', quality: 'blame', reply: 'Which team?', sets: 'blame' },
        { text: "...No. I'm sorry.", quality: 'confess', reply: 'Thank you.', sets: 'confess' },
      ],
    },
    final_blame: {
      ask: 'IT, the mail server, Dana... Was it maybe you?',
      evidence: 0,
      next: 'final_blame',
      answers: [
        { text: 'I was working. Honestly.', quality: 'great', reply: '...All right.' },
        { text: 'Partially.', quality: 'bad', reply: 'PARTIALLY?' },
        { text: "It's the system's fault!", quality: 'blame', reply: 'The system. Of course.', sets: 'blame' },
        { text: "...No. I'm sorry.", quality: 'confess', reply: 'Thank you.', sets: 'confess' },
      ],
    },
    final_hot: {
      ask: "I've seen the photos. I just want to hear you say it.",
      evidence: 0,
      next: 'final_hot',
      answers: [
        { text: 'Photos can be misleading.', quality: 'great', reply: '...Can they.' },
        { text: 'Which photos?', quality: 'bad', reply: 'So there ARE photos.' },
        { text: 'Who sent them?!', quality: 'terrible', reply: 'YOU just confirmed them.' },
        { text: "...No. I'm sorry.", quality: 'confess', reply: 'Thank you.', sets: 'confess' },
      ],
    },
  },
  endings: {
    clean: { id: 'clean', title: 'EMPLOYEE OF THE MONTH', text: 'Your focus is praised in front of the whole team. You nod humbly.', mood: 'happy', bonus: 3000 },
    hook: { id: 'hook', title: 'NO FURTHER QUESTIONS', text: 'Nothing proven. Fridays now start with a mandatory video call.', mood: 'calm', bonus: 1500 },
    probation: { id: 'probation', title: 'PERFORMANCE PLAN', text: 'Status reports. Hourly. With screenshots.', mood: 'suspicious', bonus: 600 },
    busted: { id: 'busted', title: 'BUSTED', text: 'Remote work is cancelled. Your new desk faces the boss.', mood: 'angry', bonus: 0 },
    scapegoat: { id: 'scapegoat', title: 'UNDER THE BUS', text: 'IT, Dana and the mail server team have stopped saying hello.', mood: 'suspicious', bonus: 900 },
    honest: { id: 'honest', title: 'CAME CLEAN', text: 'The boss respects it. You are covering the holiday shift.', mood: 'happy', bonus: 1200 },
  },
};

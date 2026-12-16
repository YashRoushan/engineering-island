import { experience } from '../data/portfolio';

const topics = [
  {
    words: 'project projects software stock tracker task chess exhibitions repo github',
    text: 'Visit the Software Engineering District to inspect the project exhibits. Each project panel links to its repository. Browse Portfolio also lists the work without driving.',
  },
  {
    words: 'lab experiment experiments pathfinder tidepool cellular algorithm algorithms ai',
    text: 'The research lab houses Harbour Pathfinder and Tidepool Automaton. Try the same chart with A* and breadth-first search, or step through a glider in the culture dish.',
  },
  {
    words: 'network outage outages repair link device radio switch',
    text: 'In Harbour Telemetry, introduce a fault and inspect the devices. A disconnected device has a local failure. An isolated device has lost its upstream route. Select the disconnected device and restore its link.',
  },
  {
    words: 'career experience work jobs duties history education school degree university skills',
    text: 'Career Avenue presents professional milestones. The Education Centre covers studies and coursework. Browse Portfolio also contains the experience and education sections.',
  },
  {
    words: 'map lost travel district districts directions navigate',
    text: 'Open the island map, choose a destination and use its travel control to reach the district.',
  },
  {
    words: 'drive driving keyboard controls steer brake accelerate recover stuck',
    text: 'Use W or Up to accelerate, S or Down to brake and reverse, and A/D or Left/Right to steer. Press E to inspect a nearby exhibit and R to recover the rover.',
  },
  {
    words: 'contact linkedin connect lighthouse email',
    text: 'Contact Harbour has the public professional links. The same links are available in the conventional portfolio.',
  },
  {
    words: 'race racing lap circuit checkpoint checkpoints timer',
    text: 'Visit the racing circuit to begin a timed lap. Pass the checkpoints in order before returning to the finish line.',
  },
  {
    words: 'offline model chatbot privacy guide bot',
    text: 'This guide matches your words to a small set of island topics on your device. It uses no remote model. Leaving this exhibit clears the conversation.',
  },
] as const;
export function guideAnswer(question: string) {
  const words = new Set(
    question
      .toLowerCase()
      .normalize('NFKD')
      .match(/[a-z]+/g) ?? [],
  );
  const roles = experience.filter(
    (entry) =>
      (words.has('imp') && entry.organisation === 'IMP Solutions') ||
      (words.has('outlier') && entry.organisation === 'Outlier AI'),
  );
  if (roles.length) {
    const replies = roles.map((role) => `${role.organisation} · ${role.role} (${role.dates}). “${role.summary}”`);
    return { text: replies.join(' ') + ' Open Career Avenue for the full list of duties.', matched: true };
  }
  let best = 0,
    reply =
      'I could not match that to an island topic. Try “Where are the projects?”, “How do I drive?” or “How does the network exercise work?”';
  for (const topic of topics) {
    const count = topic.words.split(' ').filter((word) => words.has(word)).length;
    if (count > best) {
      best = count;
      reply = topic.text;
    }
  }
  return { text: reply, matched: best > 0 };
}

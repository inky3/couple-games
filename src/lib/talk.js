// "Spin & Talk": spin a wheel (or draw a random card), answer the question out loud.
export const CATS = [
  { id: 'deep', icon: '💭', name: 'Deep', color: '#7b5cff' },
  { id: 'funny', icon: '😂', name: 'Funny', color: '#ffb020' },
  { id: 'wyr', icon: '🤔', name: 'Would You Rather', color: '#22c7a9' },
  { id: 'memory', icon: '📸', name: 'Memories', color: '#ff5fa2' },
  { id: 'future', icon: '🔮', name: 'Future', color: '#3b9bff' },
  { id: 'hot', icon: '🔥', name: 'Hot Takes', color: '#ff6a3d' },
  { id: 'ours', icon: '✍️', name: 'Our Cards', color: '#b56cff' },
];

export const QUESTIONS = {
  deep: [
    'What is something you have never told anyone?', 'When did you feel most proud of yourself?',
    'What does a perfect day together look like to you?', 'What is a fear you are working on?',
    'What made you fall for me?', 'Which moment changed who you are?', 'What do you need more of from me?',
    'What is your love language — and mine?', 'What do you want to be remembered for?',
    'What is a small thing I do that means a lot to you?', 'When do you feel most like yourself?',
    'What is a dream you gave up on?', 'What does "home" mean to you?', 'What are you most grateful for this year?',
    'What is one thing you would change about your past?',
  ],
  funny: [
    'What is the weirdest food combo you secretly love?', 'Do your best impression of me.',
    'What is the most embarrassing song on your playlist?', 'What would your wrestler name be?',
    'If you were a kitchen appliance, which one and why?', 'What is the dumbest way you have hurt yourself?',
    'Which celebrity would play you in a movie of your life?', 'What is your most useless talent? Show it.',
    'What would you do if you were invisible for a day?', 'What animal do I remind you of?',
    'What is the worst gift you have ever received?', 'Describe me using only three emojis.',
    'What would be the title of your autobiography?', 'What is your most irrational fear?',
    'If our pet could talk, what would it complain about?',
  ],
  wyr: [
    'Would you rather travel to the past or the future?', 'Beach holiday or mountain cabin?',
    'Would you rather always be 10 minutes late or 20 minutes early?', 'Cook together every night or eat out every night?',
    'Would you rather read minds or be invisible?', 'Never use social media again or never watch movies again?',
    'Would you rather live in a big city or the countryside?', 'Morning person forever or night owl forever?',
    'Would you rather fight one horse-sized duck or 100 duck-sized horses?', 'Unlimited money or unlimited time?',
    'Would you rather be famous or rich and unknown?', 'Only sweet food or only salty food forever?',
    'Would you rather talk to animals or speak every language?', 'Road trip or flight to somewhere far?',
    'Would you rather relive our first date or skip to 10 years from now?',
  ],
  memory: [
    'What is your favourite memory of us?', 'What did you think of me when we first met?',
    'What is the funniest thing that has happened to us?', 'What was your best birthday ever?',
    'What is a childhood memory that makes you smile?', 'When did you know you liked me?',
    'What trip would you love to relive?', 'What is the best meal we have shared?',
    'Which photo of us is your favourite and why?', 'What is a song that reminds you of us?',
    'What is your proudest school memory?', 'What was our cutest date?',
    'What is the first gift you remember getting?', 'Tell a story about your best friend growing up.',
    'What was the hardest moment we got through together?',
  ],
  future: [
    'Where do you see us in five years?', 'What is one place we must visit together?',
    'What would our dream home look like?', 'What new hobby should we try together?',
    'What is on your bucket list this year?', 'What tradition should we start?',
    'What job would you do if money did not matter?', 'What do you want to learn next?',
    'How should we celebrate our next anniversary?', 'What does retirement look like for you?',
    'What pet should we get one day?', 'What would you name a boat?',
    'What is one goal you want me to cheer you on for?', 'What city would you move to for a year?',
    'What is something you want us to get better at together?',
  ],
  hot: [
    'Pineapple on pizza: yes or no? Defend it.', 'Which overrated movie do you secretly dislike?',
    'What is the best snack of all time?', 'Cats or dogs — final answer?', 'Which trend should disappear forever?',
    'Is it OK to recline your seat on a plane?', 'Best season of the year and why?',
    'What is the most overrated food?', 'Texting or calling?', 'What is the best decade for music?',
    'Is a hot dog a sandwich?', 'Who should do the dishes: cook or non-cook?',
    'What is a "normal" thing you find weird?', 'Best fast food chain — go.', 'Spoilers: harmless or a crime?',
  ],
};

export const MAX_CUSTOM = 140;
export const cleanCustom = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, MAX_CUSTOM);

// Categories on the wheel: "Our Cards" only appears once someone has added a question.
export const wheelCats = (s) => CATS.filter((c) => c.id !== 'ours' || s.custom.length);
const deckOf = (s, id) => (id === 'ours' ? s.custom : QUESTIONS[id]);

// Spin: pick a category (or any card when draw=true), a question not seen yet, and the wheel angle.
export function spin(s, rand, draw = false) {
  const cats = wheelCats(s);
  const slice = 360 / cats.length;
  let ci;
  if (draw) {
    const all = cats.flatMap((c, i) => deckOf(s, c.id).map(() => i)); // weight by deck size
    ci = all[Math.floor(rand() * all.length)];
  } else ci = Math.floor(rand() * cats.length);
  const cat = cats[ci];
  const deck = deckOf(s, cat.id);
  let fresh = deck.map((_, i) => i).filter((i) => !s.seen.includes(`${cat.id}:${i}`));
  if (!fresh.length) { s.seen = s.seen.filter((k) => !k.startsWith(cat.id + ':')); fresh = deck.map((_, i) => i); }
  const qi = fresh[Math.floor(rand() * fresh.length)];
  s.seen.push(`${cat.id}:${qi}`);
  // Turn the wheel clockwise at least 5 times so slice ci's centre ends under the top pointer.
  const target = -(ci + 0.5) * slice + (rand() - 0.5) * slice * 0.6;
  const base = s.rot || 0;
  s.rot = base + 1800 + (((target - base) % 360) + 360) % 360;
  s.cat = cat.id;
  s.q = deck[qi];
  s.n = (s.n || 0) + 1;
  s.draw = draw;
  return s;
}

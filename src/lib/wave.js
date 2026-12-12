// "Wavelength": the clue-giver secretly sees a target on a dial between two opposites;
// the other player slides the dial to where they think it is.
export const PAIRS = [
  ['Bad movie', 'Good movie'], ['Cold', 'Hot'], ['Overrated', 'Underrated'], ['Useless superpower', 'Useful superpower'],
  ['Cringe', 'Cool'], ['Boring job', 'Dream job'], ['Easy to cook', 'Hard to cook'], ['Ugly', 'Beautiful'],
  ['Bad date idea', 'Great date idea'], ['Cheap', 'Expensive'], ['Never', 'Always'], ['Villain', 'Hero'],
  ['Bad song', 'Banger'], ['Healthy', 'Unhealthy'], ['Tiny', 'Huge'], ['Scary', 'Cute'], ['Weekday', 'Weekend'],
  ['Embarrassing', 'Proud'], ['Soft', 'Hard'], ['Slow', 'Fast'], ['Awkward', 'Smooth'], ['Bad habit', 'Good habit'],
  ['Gross food', 'Yummy food'], ['Not romantic', 'Super romantic'], ['Forgettable', 'Unforgettable'],
  ['Easy to forgive', 'Hard to forgive'], ['Introvert activity', 'Extrovert activity'], ['Chill', 'Stressful'],
  ['Worst holiday', 'Best holiday'], ['Rude', 'Polite'], ['Old-fashioned', 'Modern'], ['Nap-worthy', 'Exciting'],
];
export const MAX_CUSTOM = 40;

export const cleanLabel = (t) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, 24);

// Distance from the target (dial is 0..100) -> points. Zones are drawn on the dial with the same half-widths.
export const ZONES = [[25, 1], [15, 2], [8, 3], [3, 4]];
export const points = (guess, target) => ZONES.reduce((p, [half, pts]) => (Math.abs(guess - target) <= half ? pts : p), 0);

export const randTarget = (rand = Math.random) => 8 + Math.round(rand() * 84); // keep zones on the dial

// Own pairs first, then the built-in ones; no repeats until everything has been used.
export function pickPair(s, rand = Math.random) {
  const left = (l) => l.filter((p) => !s.seen.includes(p.join('|')));
  let pool = left(s.custom);
  if (!pool.length) pool = left(PAIRS);
  if (!pool.length) { s.seen = []; pool = PAIRS; }
  const p = pool[Math.floor(rand() * pool.length)];
  s.seen.push(p.join('|'));
  return p;
}

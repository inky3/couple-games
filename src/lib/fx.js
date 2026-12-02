// Sound effects (synthesised with Web Audio, no files) + small animation helpers.
let ac;
export const muted = () => localStorage.cgMute === '1';

function tone(freq, { dur = 0.12, type = 'sine', vol = 0.2, to = freq, delay = 0 } = {}) {
  if (muted()) return;
  ac ||= new AudioContext();
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur);
}

const notes = (fs, step = 0.09, opts = {}) => fs.forEach((f, i) => tone(f, { ...opts, delay: i * step }));

export const sfx = {
  tap: () => tone(600, { dur: 0.05, type: 'triangle', vol: 0.12 }),
  pop: (n = 0) => tone(500 + n * 120, { to: 900 + n * 120, dur: 0.1, type: 'triangle' }),
  shoot: () => tone(300, { to: 700, dur: 0.12, type: 'square', vol: 0.06 }),
  click: (v = 1) => tone(1200, { dur: 0.03, type: 'square', vol: Math.min(0.15, 0.02 * v) }),
  cue: (v = 1) => tone(180, { to: 90, dur: 0.1, type: 'triangle', vol: Math.min(0.3, 0.03 * v) }),
  pocket: () => tone(220, { to: 80, dur: 0.25, vol: 0.3 }),
  good: () => notes([660, 880], 0.08, { type: 'triangle' }),
  bad: () => tone(220, { to: 110, dur: 0.3, type: 'sawtooth', vol: 0.08 }),
  start: () => notes([523, 659, 784], 0.1, { type: 'triangle' }),
  tick: () => tone(1000, { dur: 0.04, vol: 0.08 }),
  win: () => notes([523, 659, 784, 1047], 0.12, { type: 'triangle', dur: 0.25 }),
};

// Pulse an element (e.g. a score that just changed).
export const bump = (el) => el?.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 250, easing: 'ease-out' });

// Emoji confetti burst for a win.
export function confetti(emojis = ['💖', '🎉', '✨', '💕', '⭐']) {
  for (let i = 0; i < 40; i++) {
    const s = document.createElement('span');
    s.textContent = emojis[i % emojis.length];
    s.style.cssText = `position:fixed;left:${Math.random() * 100}vw;top:-40px;font-size:${18 + Math.random() * 18}px;pointer-events:none;z-index:9`;
    document.body.append(s);
    s.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: `translateY(110vh) rotate(${Math.random() * 720 - 360}deg)` }],
      { duration: 2000 + Math.random() * 1500, easing: 'ease-in', delay: Math.random() * 400 }).onfinish = () => s.remove();
  }
}

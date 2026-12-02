import { joinRoom, me, rng } from './room.js';

// Score race: host presses Start, both get the same seed, highest score when the timer ends wins.
// start(rand) builds a fresh board; stop() freezes input.
export function race(game, { seconds = 90, start, stop }) {
  const $ = (id) => document.getElementById(id);
  let scores = {}, timer = null, sendTimer = null;
  const r = joinRoom(game, {
    onPlayers: () => { $('start').hidden = !r.isHost(); render(); },
    onMsg(m) {
      if (m.type === 'start') begin(m.seed);
      if (m.type === 'score') { scores[m.from] = m.s; render(); }
    },
  });

  function render() {
    $('scores').textContent = r.players.map((p) => `${p.name} ${scores[p.id] || 0}`).join('  ·  ');
  }

  function begin(seed) {
    clearInterval(timer);
    scores = {};
    render();
    $('start').disabled = true;
    $('result').textContent = '';
    let left = seconds;
    $('timer').textContent = `⏱ ${left}s`;
    start(rng(seed));
    timer = setInterval(() => {
      $('timer').textContent = `⏱ ${--left}s`;
      if (left > 0) return;
      clearInterval(timer);
      stop();
      $('start').disabled = false;
      const ranked = [...r.players].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
      const tie = ranked.length > 1 && (scores[ranked[0].id] || 0) === (scores[ranked[1].id] || 0);
      $('result').textContent = tie ? "🤝 It's a tie!" : `🏆 ${ranked[0]?.name} wins!`;
    }, 1000);
  }

  $('start').onclick = () => {
    const seed = Math.floor(Math.random() * 2 ** 31);
    r.send('start', { seed });
    begin(seed);
  };

  return {
    setScore(s) {
      scores[me.id] = s;
      render();
      // Throttle: realtime has a per-client message rate limit.
      sendTimer ||= setTimeout(() => { sendTimer = null; r.send('score', { s: scores[me.id] }); }, 300);
    },
  };
}

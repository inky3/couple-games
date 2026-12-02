import { joinRoom, me, nameOf } from './room.js';
import { sfx, bump } from './fx.js';

// Shared engine for guess games. Host makes questions; everyone answers; +1 per correct answer.
// question = { round, options: [string], answer: index, ...media }
export function quiz(game, { makeQuestion, showMedia }) {
  const $ = (id) => document.getElementById(id);
  let q = null, scores = {}, picks = {};
  const r = joinRoom(game, {
    onPlayers() {
      renderScores();
      $('host').hidden = !r.isHost();
      $('wait').hidden = r.isHost() || !!q;
      if (r.isHost() && q) r.send('state', { q, scores, picks }); // catch up a late joiner
    },
    onMsg(m) {
      if (m.type === 'q') setQ(m.q);
      if (m.type === 'state' && (!q || q.round !== m.q.round)) { scores = m.scores; setQ(m.q); picks = m.picks; renderPicks(); }
      if (m.type === 'guess') guess(m.from, m.round, m.i);
    },
  });

  function setQ(nq) {
    q = nq; picks = {};
    $('wait').hidden = true;
    sfx.start();
    showMedia(q, $('media'));
    $('options').replaceChildren(...q.options.map((t, i) => {
      const b = document.createElement('button');
      b.textContent = t;
      b.style.animation = `popin .3s ${i * 70}ms both`;
      b.onclick = () => { if (picks[me.id] == null) { r.send('guess', { round: q.round, i }); guess(me.id, q.round, i); } };
      return b;
    }));
    renderPicks();
  }

  function guess(id, round, i) {
    if (!q || round !== q.round || picks[id] != null) return;
    picks[id] = i;
    if (i === q.answer) scores[id] = (scores[id] || 0) + 1;
    if (id === me.id) (i === q.answer ? sfx.good : sfx.bad)();
    else sfx.tap();
    renderPicks(); renderScores();
  }

  function renderPicks() {
    const mine = picks[me.id];
    [...$('options').children].forEach((b, i) => {
      b.disabled = mine != null;
      b.className = mine == null ? '' : i === q.answer ? 'right' : i === mine ? 'wrong' : '';
    });
    $('status').textContent = r.players.map((p) =>
      picks[p.id] == null ? `${p.name}: thinking…` : `${p.name}: ${mine == null && p.id !== me.id ? 'answered!' : picks[p.id] === q.answer ? '✅' : '❌'}`
    ).join('   ');
  }

  function renderScores() {
    const text = r.players.map((p) => `${nameOf(r.players, p.id)} ${scores[p.id] || 0}`).join('  ·  ');
    if ($('scores').textContent !== text) { $('scores').textContent = text; bump($('scores')); }
  }

  $('next').onclick = async () => {
    $('next').disabled = true;
    try {
      const nq = { ...(await makeQuestion()), round: (q?.round || 0) + 1 };
      r.send('q', { q: nq });
      setQ(nq);
    } catch (e) {
      $('status').textContent = '⚠️ ' + e.message;
    }
    $('next').disabled = false;
  };
}

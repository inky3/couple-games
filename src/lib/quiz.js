import { joinRoom, me } from './room.js';
import { sfx, bump, confetti } from './fx.js';

export const TIME = 20000; // ms per round
// Faster correct answer = more points: 1000 instantly, down to 100 at the buzzer.
export const points = (correct, ms) => (correct ? Math.round(1000 - 900 * Math.min(Math.max(ms, 0), TIME) / TIME) : 0);

// Shared engine for guess games. Host picks theme + rounds, then makes questions.
// Host decides when a round is revealed (both answered or time up) and sends everyone the same picks,
// so scores stay identical on both screens.
// makeQuestion(used) -> { options: [string], answer: index, ...media }
export function quiz(game, { makeQuestion, showMedia, onReveal = () => {}, revealMs = 3000 }) {
  const $ = (id) => document.getElementById(id);
  let q = null, scores = {}, picks = {}, revealed = false, over = true, t0 = 0, timeout, votes = new Set();
  const used = new Set();

  const r = joinRoom(game, {
    onPlayers() {
      renderScores();
      showSetup();
      if (r.isHost()) syncSetup();
      if (r.isHost() && q && !over) checkVotes();
      clearTimeout(timeout); // host may have changed: only the host runs the round timer
      if (r.isHost() && q && !revealed && !over) timeout = setTimeout(hostReveal, Math.max(0, TIME - (performance.now() - t0)));
      // Anyone who has the game shares it, so a player (even the host) who reloads gets it back.
      if (q) r.send('state', { q, scores, picks, revealed, over });
      if (r.isHost() && q && !revealed && !over) checkAll();
    },
    onMsg(m) {
      if (m.type === 'q') setQ(m.q, m.scores);
      if (m.type === 'state' && (!q || q.round !== m.q.round)) {
        setQ(m.q, m.scores);
        picks = m.picks;
        renderStatus();
        if (m.over) finish();
        else if (m.revealed) { revealed = true; clearTimeout(timeout); markButtons(); afterReveal(); }
      }
      if (m.type === 'guess' && q && m.round === q.round && !revealed) {
        picks[m.from] ??= m.p;
        renderStatus();
        sfx.tap();
        if (r.isHost()) checkAll();
      }
      if (m.type === 'reveal' && q && m.round === q.round) reveal(m.picks);
      if (m.type === 'setup' && !r.isHost()) applySetup(m.s);
      if (m.type === 'vote' && !over) { m.on ? votes.add(m.from) : votes.delete(m.from); renderVotes(); sfx.tap(); if (r.isHost()) checkVotes(); }
      if (m.type === 'end' && !over) finish();
    },
  });

  function showSetup() {
    $('setup').hidden = !over;
    $('setup').disabled = !r.isHost(); // partner sees the host's choices but can't change them
    $('wait').hidden = r.isHost() || !over;
  }

  // Mirror the host's setup (chips, inputs, shown/hidden rows) onto the partner's screen.
  const snapshot = () => ({
    on: [...$('setup').querySelectorAll('button')].map((b) => b.classList.contains('on')),
    values: [...$('setup').querySelectorAll('input, select')].map((x) => x.value),
    hidden: [...$('setup').querySelectorAll('[id]')].map((x) => x.hidden),
  });
  function applySetup(s) {
    $('setup').querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', !!s.on[i]));
    $('setup').querySelectorAll('input, select').forEach((x, i) => { x.value = s.values[i] ?? x.value; });
    $('setup').querySelectorAll('[id]').forEach((x, i) => { x.hidden = !!s.hidden[i]; });
  }
  const syncSetup = () => r.isHost() && r.send('setup', { s: snapshot() });
  ['click', 'input', 'change'].forEach((ev) => $('setup').addEventListener(ev, () => setTimeout(syncSetup)));

  // End game early: both players must vote.
  function renderVotes() {
    const n = r.players.filter((p) => votes.has(p.id)).length;
    $('endVote').textContent = votes.has(me.id) ? `✋ Voted to end (${n}/${r.players.length}) — tap to cancel` : `🏳️ End game${n ? ` (${n}/${r.players.length})` : ''}`;
    $('endVote').classList.toggle('on', votes.has(me.id));
  }
  function checkVotes() {
    if (r.players.length && r.players.every((p) => votes.has(p.id))) { r.send('end'); finish(); }
  }
  $('endVote').onclick = () => {
    const on = !votes.has(me.id);
    on ? votes.add(me.id) : votes.delete(me.id);
    r.send('vote', { on });
    renderVotes(); sfx.tap();
    if (r.isHost()) checkVotes();
  };

  function setQ(nq, sc) {
    q = nq; scores = sc || scores; picks = {}; revealed = false; over = false;
    t0 = performance.now();
    showSetup();
    $('results').hidden = true;
    $('play').hidden = false;
    renderVotes();
    $('roundNo').textContent = `Round ${q.round} / ${q.total}`;
    bump($('roundNo'));
    sfx.start();
    showMedia(q, $('media'));
    $('options').replaceChildren(...q.options.map((t, i) => {
      const b = document.createElement('button');
      const [main, sub] = t.split('\n'); // "Song\nArtist" -> title on top, artist below
      const strong = document.createElement('strong');
      strong.textContent = main;
      b.append(strong);
      if (sub) { const small = document.createElement('small'); small.textContent = sub; b.append(small); }
      b.style.animation = `popin .3s ${i * 70}ms both`;
      b.onclick = () => pick(i);
      return b;
    }));
    const bar = $('bar');
    bar.style.transition = 'none';
    bar.style.width = '100%';
    bar.offsetWidth; // restart the countdown bar
    bar.style.transition = `width ${TIME}ms linear`;
    bar.style.width = '0%';
    renderStatus(); renderScores();
    clearTimeout(timeout);
    if (r.isHost()) timeout = setTimeout(hostReveal, TIME);
  }

  function pick(i) {
    if (!q || revealed || picks[me.id]) return;
    picks[me.id] = { i, pts: points(i === q.answer, performance.now() - t0) };
    r.send('guess', { round: q.round, p: picks[me.id] });
    sfx.tap();
    markButtons(); renderStatus();
    if (r.isHost()) checkAll();
  }

  const checkAll = () => r.players.length && r.players.every((p) => picks[p.id]) && hostReveal();

  function hostReveal() {
    if (revealed) return;
    r.send('reveal', { round: q.round, picks });
    reveal(picks);
  }

  function reveal(pk) {
    if (revealed) return;
    revealed = true; picks = pk;
    clearTimeout(timeout);
    const bar = $('bar');
    bar.style.width = getComputedStyle(bar).width; // freeze the bar
    for (const [id, p] of Object.entries(picks)) scores[id] = (scores[id] || 0) + p.pts;
    markButtons(); renderStatus(); renderScores();
    (picks[me.id]?.pts ? sfx.good : sfx.bad)();
    onReveal(q, $('media'));
    afterReveal();
  }

  function afterReveal() {
    const round = q.round;
    setTimeout(() => {
      if (over || !q || q.round !== round) return;
      if (round >= q.total) finish();
      else if (r.isHost()) next();
    }, revealMs);
  }

  async function next() {
    try {
      const nq = { ...(await makeQuestion(used)), round: (q?.round || 0) + 1, total: q?.total || +$('rounds').value };
      r.send('q', { q: nq, scores });
      setQ(nq);
    } catch (e) {
      over = true; showSetup();
      $('play').hidden = true;
      $('err').textContent = '⚠️ ' + e.message;
    }
  }

  function finish() {
    over = true;
    votes.clear(); renderVotes();
    clearTimeout(timeout);
    const ranked = [...r.players].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
    const tie = ranked.length > 1 && (scores[ranked[0].id] || 0) === (scores[ranked[1].id] || 0);
    $('play').hidden = true;
    $('results').hidden = false;
    $('results').innerHTML = `<h2>${tie ? "🤝 It's a tie!" : '🏆 <span></span> wins!'}</h2>` +
      ranked.map((p, i) => `<p class="rank" style="animation-delay:${i * 150}ms">${['🥇', '🥈'][i] || '🎖️'} <b></b> ${scores[p.id] || 0}</p>`).join('');
    if (!tie) $('results').querySelector('h2 span').textContent = ranked[0].name;
    $('results').querySelectorAll('.rank b').forEach((b, i) => { b.textContent = ranked[i].name; });
    if (tie || ranked[0]?.id === me.id) { sfx.win(); confetti(); } else sfx.bad();
    showSetup();
  }

  function markButtons() {
    const mine = picks[me.id]?.i;
    [...$('options').children].forEach((b, i) => {
      b.disabled = mine != null || revealed;
      b.className = !revealed ? (i === mine ? 'chosen' : '') : i === q.answer ? 'right' : i === mine ? 'wrong' : '';
    });
  }

  function renderStatus() {
    $('status').replaceChildren(...r.players.map((p) => {
      const s = document.createElement('span');
      const pk = picks[p.id];
      s.textContent = !pk ? `${p.name}: thinking…` : !revealed ? `${p.name}: locked in 🔒` : `${p.name}: ${pk.pts ? `✅ +${pk.pts}` : '❌ +0'}`;
      if (revealed) s.className = 'gain';
      return s;
    }));
  }

  function renderScores() {
    const text = r.players.map((p) => `${p.name} ${scores[p.id] || 0}`).join('  ·  ');
    if ($('scores').textContent !== text) { $('scores').textContent = text; bump($('scores')); }
  }

  showSetup();

  $('go').onclick = async () => {
    $('go').disabled = true;
    used.clear(); scores = {}; q = null; $('err').textContent = '';
    await next();
    $('go').disabled = false;
  };
}

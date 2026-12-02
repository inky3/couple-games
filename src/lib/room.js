import { createClient } from '@supabase/supabase-js';

// Publishable key: safe in the browser. Only Realtime broadcast/presence is used, no tables.
const sb = createClient('https://owwfdnbwudpjpgzeihfz.supabase.co', 'sb_publishable_L9ffHzV6A1lWyJnEA-02Tg_BeoQUV4c');

export const room = (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
if (!room && location.pathname !== '/') location.href = '/';

export const me = {
  id: (sessionStorage.cgId ||= crypto.randomUUID()),
  name: room ? (localStorage.cgName ||= (prompt('Your name?') || 'Player').trim().slice(0, 16)) : '',
};

export const nameOf = (players, id) => players.find((p) => p.id === id)?.name || '?';

// One channel per room+game. players[0] (earliest joined) is the host.
export function joinRoom(game, { onMsg = () => {}, onPlayers = () => {} } = {}) {
  const ch = sb.channel(`${room}-${game}`, { config: { broadcast: { self: false }, presence: { key: me.id } } });
  let players = [];
  ch.on('broadcast', { event: 'm' }, ({ payload }) => onMsg(payload));
  ch.on('presence', { event: 'sync' }, () => {
    players = Object.values(ch.presenceState()).map((a) => a[0])
      .sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1));
    const el = document.getElementById('players');
    if (el && game !== 'lobby') el.textContent = players.map((p) => (p.id === me.id ? `${p.name} (you)` : p.name)).join(' 💞 ') +
      (players.length < 2 ? ' — send the link to your partner!' : '');
    onPlayers(players);
  });
  ch.subscribe((s) => s === 'SUBSCRIBED' && ch.track({ id: me.id, name: me.name, joined: Date.now() }));
  return {
    send: (type, data = {}) => ch.send({ type: 'broadcast', event: 'm', payload: { type, from: me.id, ...data } }),
    get players() { return players; },
    isHost: () => players[0]?.id === me.id,
  };
}

// Seeded RNG so both players get the same board.
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const shuffle = (a, r = Math.random) => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

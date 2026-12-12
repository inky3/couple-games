// Run: node tests/logic.test.js
import assert from 'node:assert';
import * as m3 from '../src/lib/match3.js';
import * as bb from '../src/lib/bubble.js';
import * as pool from '../src/lib/pool.js';
// room.js expects a browser; stub the globals it touches
Object.assign(globalThis, { location: { search: '', pathname: '/' }, sessionStorage: {}, localStorage: {} });
const { rng } = await import('../src/lib/room.js');

// match3: fresh board has no matches; same seed -> same board; collapse fills every cell
const a = m3.newBoard(rng(1)), b2 = m3.newBoard(rng(1));
assert.deepEqual(a, b2);
assert.equal(m3.findMatches(a).size, 0);
a[0][0] = a[0][1] = a[0][2] = 9;
assert.equal(m3.findMatches(a).size, 3);
m3.collapse(a, m3.findMatches(a), rng(2));
assert.ok(a.flat().every((v) => v != null && v < m3.KINDS));

// bubble: 3 same-colour pop, hanging bubble drops, addRow keeps geometry
const b = bb.newBoard(rng(3), 0);
b.g[0][0] = 1; b.g[0][1] = 1; b.g[1][0] = 2; // row1 shifted: (1,0) hangs from (0,0),(0,1)
assert.deepEqual(bb.place(b, 0, 2, 1), { popped: 3, dropped: 1 });
assert.ok(b.g.flat().every((v) => v == null));
b.g[0][5] = 3;
const [x0, y0] = bb.pos(b, 0, 5);
assert.equal(bb.addRow(b, rng(4)), false);
assert.deepEqual(bb.pos(b, 1, 5), [x0, y0 + bb.RH]); // old row keeps x after shift flip
assert.deepEqual(bb.snap(b, 1000, 1000) !== null, true);

// pool: break ends, balls stay on table bounds, judge assigns groups and passes turn
const balls = pool.rack(); balls[0].vx = 14;
let potted = [], n = 0;
while (pool.moving(balls) && n++ < 20000) potted.push(...pool.tick(balls));
assert.ok(n < 20000, 'balls stop');
assert.ok(balls.every((x) => x.in || (x.x >= 0 && x.x <= pool.W && x.y >= 0 && x.y <= pool.H)));
const s = { balls: pool.rack(), turn: 'A', other: 'B', groups: {}, winner: null };
pool.judge(s, [3], { A: 'a', B: 'b' });
assert.deepEqual([s.groups, s.turn], [{ A: 'solid', B: 'stripe' }, 'A']);
pool.judge(s, [0], { A: 'a', B: 'b' });
assert.equal(s.turn, 'B');
pool.judge(s, [8], { A: 'a', B: 'b' });
assert.equal(s.winner, 'A'); // B sank 8 early
// quiz: faster correct answers score more
const { points } = await import('../src/lib/quiz.js');
assert.deepEqual([points(true, 0), points(true, 10000), points(true, 20000), points(false, 0)], [1000, 550, 100, 0]);
// talk: the slice under the top pointer is the category picked; no repeats until a deck runs out
const talk = await import('../src/lib/talk.js');
const st = { custom: [], seen: [], rot: 0 }, rr = rng(9);
for (let i = 0; i < 200; i++) {
  talk.spin(st, rr, i % 3 === 0);
  const cats = talk.wheelCats(st), slice = 360 / cats.length;
  const under = Math.floor((((-st.rot) % 360) + 360) % 360 / slice);
  assert.equal(cats[under].id, st.cat, 'pointer lands on picked category');
}
assert.ok(!talk.wheelCats(st).some((c) => c.id === 'ours'));
st.custom.push(talk.cleanCustom('  what   is my habit?  ')); assert.equal(st.custom[0], 'what is my habit?');
assert.ok(talk.wheelCats(st).some((c) => c.id === 'ours'));
const fresh = { custom: [], seen: [], rot: 0 }, qs = new Set();
for (let i = 0; i < 15; i++) { talk.spin(fresh, () => 0.01); qs.add(fresh.q); }
assert.equal(qs.size, 15, 'no repeat within a deck');
// wavelength: zones score by distance; pairs don't repeat; custom pairs come first
const wave = await import('../src/lib/wave.js');
assert.deepEqual([0, 3, 4, 8, 9, 15, 16, 25, 26].map((d) => wave.points(50 + d, 50)), [4, 4, 3, 3, 2, 2, 1, 1, 0]);
assert.equal(wave.points(10, 50), 0);
const ws = { custom: [['A', 'B']], seen: [] };
assert.deepEqual(wave.pickPair(ws, () => 0.5), ['A', 'B']);
const got = new Set();
for (let i = 0; i < wave.PAIRS.length; i++) got.add(wave.pickPair(ws, rng(i + 1)).join('|'));
assert.equal(got.size, wave.PAIRS.length, 'every built-in pair once before any repeat');
for (let i = 0; i < 500; i++) { const t = wave.randTarget(rng(i)); assert.ok(t >= 8 && t <= 92); }
assert.equal(wave.cleanLabel('  hi   there  '), 'hi there');
console.log('all logic checks passed');

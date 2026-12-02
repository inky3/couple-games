export const W = 800, H = 400, BR = 11, PR = 22, CUSHION = 30;
export const POCKETS = [[CUSHION, CUSHION], [W / 2, CUSHION - 6], [W - CUSHION, CUSHION], [CUSHION, H - CUSHION], [W / 2, H - CUSHION + 6], [W - CUSHION, H - CUSHION]];
export const kind = (n) => (n === 0 ? 'cue' : n === 8 ? 'eight' : n < 8 ? 'solid' : 'stripe');

export function rack() {
  const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
  const balls = [{ n: 0, x: 200, y: H / 2, vx: 0, vy: 0, in: false }];
  let i = 0;
  for (let col = 0; col < 5; col++) for (let k = 0; k <= col; k++)
    balls.push({ n: order[i++], x: 560 + col * BR * 1.8, y: H / 2 + (k - col / 2) * BR * 2.05, vx: 0, vy: 0, in: false });
  return balls;
}

// One physics tick. Returns numbers of balls potted this tick.
export function tick(balls, onHit = () => {}) {
  const potted = [];
  const live = balls.filter((b) => !b.in);
  for (const b of live) {
    b.x += b.vx; b.y += b.vy;
    b.vx *= 0.991; b.vy *= 0.991;
    if (Math.hypot(b.vx, b.vy) < 0.03) b.vx = b.vy = 0;
    if (POCKETS.some(([px, py]) => Math.hypot(b.x - px, b.y - py) < PR)) { b.in = true; b.vx = b.vy = 0; potted.push(b.n); continue; }
    if (b.x < CUSHION + BR) { b.x = CUSHION + BR; b.vx = Math.abs(b.vx) * 0.8; }
    if (b.x > W - CUSHION - BR) { b.x = W - CUSHION - BR; b.vx = -Math.abs(b.vx) * 0.8; }
    if (b.y < CUSHION + BR) { b.y = CUSHION + BR; b.vy = Math.abs(b.vy) * 0.8; }
    if (b.y > H - CUSHION - BR) { b.y = H - CUSHION - BR; b.vy = -Math.abs(b.vy) * 0.8; }
  }
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j];
    if (a.in || b.in) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d >= BR * 2 || d === 0) continue;
    const nx = dx / d, ny = dy / d, overlap = (BR * 2 - d) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap; b.x += nx * overlap; b.y += ny * overlap;
    const p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; // equal-mass elastic collision
    if (p > 0) { a.vx -= p * nx; a.vy -= p * ny; b.vx += p * nx; b.vy += p * ny; onHit(p); }
  }
  return potted;
}

export const moving = (balls) => balls.some((b) => !b.in && (b.vx || b.vy));

// 8-ball rules (simplified). s = { balls, turn, other, groups: {id: 'solid'|'stripe'}, winner, msg }
export function judge(s, potted, names) {
  const me = s.turn, groupOf = (id) => s.groups[id];
  const scratch = potted.includes(0);
  const objs = potted.filter((n) => n !== 0 && n !== 8);
  const name = names[me] || 'Player';
  if (potted.includes(8)) {
    const cleared = groupOf(me) && s.balls.every((b) => kind(b.n) !== groupOf(me) || b.in);
    s.winner = cleared && !scratch ? me : s.other;
    s.msg = s.winner === me ? `🎉 ${name} sank the 8 and wins!` : `💀 ${name} sank the 8 too early — ${names[s.other]} wins!`;
    return s;
  }
  if (!groupOf(me) && objs.length) {
    s.groups[me] = kind(objs[0]);
    s.groups[s.other] = kind(objs[0]) === 'solid' ? 'stripe' : 'solid';
  }
  const good = objs.some((n) => kind(n) === groupOf(me));
  if (scratch) {
    const cue = s.balls[0];
    Object.assign(cue, { in: false, x: 200, y: H / 2, vx: 0, vy: 0 });
    while (s.balls.some((b) => b !== cue && !b.in && Math.hypot(b.x - cue.x, b.y - cue.y) < BR * 2)) cue.y += BR * 2;
  }
  if (scratch || !good) [s.turn, s.other] = [s.other, s.turn];
  s.msg = scratch ? `Scratch! ${names[s.turn]}'s turn` : good ? `Nice! ${name} goes again` : `${names[s.turn]}'s turn`;
  return s;
}

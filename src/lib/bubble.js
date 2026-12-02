// Hex bubble grid. Row r is shifted right by R when (r + parity) is odd; parity flips when a row is pushed on top.
export const COLS = 12, ROWS = 16, R = 15, RH = R * Math.sqrt(3), COLORS = 5;

const shifted = (b, r) => (r + b.parity) % 2 === 1;
export const len = (b, r) => (shifted(b, r) ? COLS - 1 : COLS);
export const pos = (b, r, c) => [R + c * 2 * R + (shifted(b, r) ? R : 0), R + r * RH];

const randRow = (n, rand) => Array.from({ length: n }, () => Math.floor(rand() * COLORS));

export function newBoard(rand, filled = 6) {
  const b = { parity: 0, g: [] };
  for (let r = 0; r < ROWS; r++) b.g.push(r < filled ? randRow(len(b, r), rand) : Array(len(b, r)).fill(null));
  return b;
}

export function neighbors(b, r, c) {
  const d = shifted(b, r)
    ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]]
    : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
  return d.map(([dr, dc]) => [r + dr, c + dc]).filter(([r, c]) => r >= 0 && r < ROWS && c >= 0 && c < len(b, r));
}

// Nearest empty cell that touches the ceiling or another bubble.
export function snap(b, x, y) {
  let best = null, bd = Infinity;
  b.g.forEach((row, r) => row.forEach((v, c) => {
    if (v != null || (r > 0 && !neighbors(b, r, c).some(([nr, nc]) => b.g[nr][nc] != null))) return;
    const [px, py] = pos(b, r, c), d = (px - x) ** 2 + (py - y) ** 2;
    if (d < bd) { bd = d; best = [r, c]; }
  }));
  return best;
}

// Place a bubble; pop its same-colour group (3+) and drop anything no longer hanging from the ceiling.
export function place(b, r, c, color) {
  b.g[r][c] = color;
  const group = flood(b, [[r, c]], (v) => v === color);
  let popped = 0, dropped = 0;
  if (group.size >= 3) {
    group.forEach((k) => { const [gr, gc] = k.split(',').map(Number); b.g[gr][gc] = null; });
    popped = group.size;
    const top = b.g[0].map((v, c) => [0, c]).filter(([, c]) => b.g[0][c] != null);
    const held = flood(b, top, (v) => v != null);
    b.g.forEach((row, r) => row.forEach((v, c) => {
      if (v != null && !held.has(`${r},${c}`)) { row[c] = null; dropped++; }
    }));
  }
  return { popped, dropped };
}

function flood(b, start, ok) {
  const seen = new Set(start.map(([r, c]) => `${r},${c}`)), stack = [...start];
  while (stack.length) {
    const [r, c] = stack.pop();
    for (const [nr, nc] of neighbors(b, r, c)) {
      const k = `${nr},${nc}`;
      if (!seen.has(k) && ok(b.g[nr][nc])) { seen.add(k); stack.push([nr, nc]); }
    }
  }
  return seen;
}

export function addRow(b, rand) {
  b.parity ^= 1;
  const gone = b.g.pop();
  b.g.unshift(randRow(len(b, 0), rand));
  return gone.some((v) => v != null);
}

export const lost = (b) => b.g[ROWS - 1].some((v) => v != null);
export const colorsLeft = (b) => [...new Set(b.g.flat().filter((v) => v != null))];

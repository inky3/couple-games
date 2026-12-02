export const N = 8, KINDS = 6;

export function newBoard(rand) {
  const g = [];
  for (let r = 0; r < N; r++) {
    g.push([]);
    for (let c = 0; c < N; c++) {
      let k;
      do k = Math.floor(rand() * KINDS);
      while ((c > 1 && g[r][c - 1] === k && g[r][c - 2] === k) || (r > 1 && g[r - 1][c] === k && g[r - 2][c] === k));
      g[r].push(k);
    }
  }
  return g;
}

// Cells that are part of a horizontal or vertical run of 3+.
export function findMatches(g) {
  const hit = new Set();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const k = g[r][c];
    if (k == null) continue;
    if (c < N - 2 && g[r][c + 1] === k && g[r][c + 2] === k) [0, 1, 2].forEach((d) => hit.add(`${r},${c + d}`));
    if (r < N - 2 && g[r + 1][c] === k && g[r + 2][c] === k) [0, 1, 2].forEach((d) => hit.add(`${r + d},${c}`));
  }
  return hit;
}

// Clear hits, drop cells down, refill from the top. Mutates g.
export function collapse(g, hit, rand) {
  hit.forEach((p) => { const [r, c] = p.split(',').map(Number); g[r][c] = null; });
  for (let c = 0; c < N; c++) {
    const col = [];
    for (let r = N - 1; r >= 0; r--) if (g[r][c] != null) col.push(g[r][c]);
    for (let r = N - 1, i = 0; r >= 0; r--, i++) g[r][c] = i < col.length ? col[i] : Math.floor(rand() * KINDS);
  }
}

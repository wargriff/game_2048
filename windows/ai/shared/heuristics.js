/** Heuristiques d'évaluation pour expectimax. */

function emptyCount(grid) {
  let n = 0;
  for (const row of grid) for (const v of row) if (v === 0) n++;
  return n;
}

function smoothness(grid) {
  let score = 0;
  const size = grid.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const v = grid[r][c];
      if (!v) continue;
      if (c + 1 < size && grid[r][c + 1]) {
        score -= Math.abs(Math.log2(v) - Math.log2(grid[r][c + 1]));
      }
      if (r + 1 < size && grid[r + 1][c]) {
        score -= Math.abs(Math.log2(v) - Math.log2(grid[r + 1][c]));
      }
    }
  }
  return score;
}

function monotonicity(grid) {
  let inc = 0;
  let dec = 0;
  const size = grid.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size - 1; c++) {
      if (grid[r][c] > grid[r][c + 1]) inc++;
      else if (grid[r][c] < grid[r][c + 1]) dec++;
    }
  }
  for (let c = 0; c < size; c++) {
    for (let r = 0; r < size - 1; r++) {
      if (grid[r][c] > grid[r + 1][c]) inc++;
      else if (grid[r][c] < grid[r + 1][c]) dec++;
    }
  }
  return Math.max(inc, dec);
}

function maxCorner(grid) {
  const size = grid.length;
  let max = 0;
  for (const row of grid) for (const v of row) if (v > max) max = v;
  const corners = [
    grid[0][0],
    grid[0][size - 1],
    grid[size - 1][0],
    grid[size - 1][size - 1],
  ];
  return corners.includes(max) ? max : 0;
}

export function evaluateGrid(grid) {
  if (!grid?.length) return 0;
  const empty = emptyCount(grid);
  const mono = monotonicity(grid);
  const smooth = smoothness(grid);
  const corner = maxCorner(grid);
  let tileSum = 0;
  for (const row of grid) for (const v of row) tileSum += v;
  return (
    empty * 2.7 +
    mono * 1.0 +
    smooth * 0.1 +
    Math.log2(corner + 1) * 3.0 +
    tileSum * 0.01
  );
}

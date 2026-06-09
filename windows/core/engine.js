import { GAME_CONFIG } from './config.js';
import { DIRECTIONS } from './config.js';

function emptyGrid(size) {
  return Array.from({ length: size }, () => Array(size).fill(0));
}

function cloneGrid(grid) {
  return grid.map((row) => row.slice());
}

function randomEmptyCell(grid) {
  const cells = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] === 0) cells.push([r, c]);
    }
  }
  if (!cells.length) return null;
  return cells[Math.floor(Math.random() * cells.length)];
}

function slideLine(line) {
  const filtered = line.filter((v) => v !== 0);
  const merged = [];
  let score = 0;
  let i = 0;
  while (i < filtered.length) {
    if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
      const v = filtered[i] * 2;
      merged.push(v);
      score += v;
      i += 2;
    } else {
      merged.push(filtered[i]);
      i += 1;
    }
  }
  while (merged.length < line.length) merged.push(0);
  return { line: merged, score };
}

function rotateGrid(grid, times) {
  let g = cloneGrid(grid);
  for (let t = 0; t < times; t++) {
    const n = g.length;
    const r = emptyGrid(n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) r[j][n - 1 - i] = g[i][j];
    }
    g = r;
  }
  return g;
}

function gridsEqual(a, b) {
  for (let r = 0; r < a.length; r++) {
    for (let c = 0; c < a[r].length; c++) {
      if (a[r][c] !== b[r][c]) return false;
    }
  }
  return true;
}

export function applyMove(grid, direction) {
  const size = grid.length;
  let work = cloneGrid(grid);
  const rotations = { [DIRECTIONS.UP]: 0, [DIRECTIONS.RIGHT]: 1, [DIRECTIONS.DOWN]: 2, [DIRECTIONS.LEFT]: 3 };
  work = rotateGrid(work, rotations[direction]);
  let totalScore = 0;
  const next = emptyGrid(size);
  for (let r = 0; r < size; r++) {
    const { line, score } = slideLine(work[r]);
    next[r] = line;
    totalScore += score;
  }
  const unrotated = rotateGrid(next, (4 - rotations[direction]) % 4);
  const moved = !gridsEqual(grid, unrotated);
  return { grid: unrotated, score: totalScore, moved };
}

export function spawnTile(grid, value = null) {
  const cell = randomEmptyCell(grid);
  if (!cell) return { grid, spawned: null };
  const [r, c] = cell;
  const next = cloneGrid(grid);
  const v = value ?? (Math.random() < GAME_CONFIG.spawn2Chance ? 2 : 4);
  next[r][c] = v;
  return { grid: next, spawned: { r, c, value: v } };
}

export function maxTile(grid) {
  let m = 0;
  for (const row of grid) for (const v of row) if (v > m) m = v;
  return m;
}

export function hasMoves(grid) {
  const size = grid.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === 0) return true;
      if (c + 1 < size && grid[r][c] === grid[r][c + 1]) return true;
      if (r + 1 < size && grid[r][c] === grid[r + 1][c]) return true;
    }
  }
  return false;
}

export function hasWon(grid, target = GAME_CONFIG.winTile) {
  return maxTile(grid) >= target;
}

export class GameEngine {
  constructor(size = GAME_CONFIG.defaultSize) {
    this.size = size;
    this.reset(false);
  }

  reset(addTiles = true) {
    this.grid = emptyGrid(this.size);
    this.score = 0;
    this.moves = 0;
    this.over = false;
    this.won = false;
    this.keepPlaying = false;
    if (addTiles) {
      let g = this.grid;
      ({ grid: g } = spawnTile(g));
      ({ grid: g } = spawnTile(g));
      this.grid = g;
    }
  }

  loadState(data) {
    if (!data) return;
    this.size = data.size || this.size;
    this.grid = cloneGrid(data.grid || emptyGrid(this.size));
    this.score = data.score || 0;
    this.moves = data.moves || 0;
    this.over = !!data.over;
    this.won = !!data.won;
    this.bestScore = data.bestScore || 0;
    this.keepPlaying = this.won;
  }

  toJSON() {
    return {
      size: this.size,
      grid: cloneGrid(this.grid),
      score: this.score,
      bestScore: this.bestScore || 0,
      over: this.over,
      won: this.won,
      moves: this.moves,
      ts: Date.now(),
    };
  }

  move(direction) {
    if (this.over) return { moved: false };
    const { grid, score, moved } = applyMove(this.grid, direction);
    if (!moved) return { moved: false };
    this.grid = grid;
    this.score += score;
    this.moves += 1;
    const spawned = spawnTile(this.grid);
    this.grid = spawned.grid;
    if (!this.won && hasWon(this.grid)) this.won = true;
    if (!hasMoves(this.grid)) this.over = true;
    if (this.score > (this.bestScore || 0)) this.bestScore = this.score;
    return { moved: true, score, spawned: spawned.spawned };
  }

  canMove(direction) {
    return applyMove(this.grid, direction).moved;
  }
}

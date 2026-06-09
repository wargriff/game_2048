import { applyMove } from './move.js';
import { evaluateGrid } from './heuristics.js';
import { enumerateMoves, emptyCells } from './move.js';
import { adaptiveDepth, adaptiveBeam } from './fast-ai.js';

const MAX_CHANCE_CELLS = 8;
const MAX_MS = 2800;

/**
 * Expectimax avec élagage par faisceau (beam) et limite de temps.
 */
export function expectimax(grid, depth, beam, stats = { nodes: 0 }) {
  const deadline = Date.now() + MAX_MS;
  stats.deadline = deadline;
  stats.timedOut = false;

  depth = adaptiveDepth(grid, depth);
  beam = adaptiveBeam(grid, beam);

  const moves = enumerateMoves(grid);
  if (!moves.length) {
    return { move: null, score: evaluateGrid(grid), nodes: stats.nodes, plan: [] };
  }

  let bestMove = moves[0];
  let bestScore = -Infinity;
  const candidates = [];

  for (const move of moves) {
    if (Date.now() > deadline) {
      stats.timedOut = true;
      break;
    }
    const { grid: next } = applyMove(grid, move);
    const score = chanceNode(next, depth - 1, beam, stats);
    candidates.push({ move, score });
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return {
    move: bestMove,
    score: bestScore,
    nodes: stats.nodes,
    plan: candidates.slice(0, 5).map((c) => c.move),
    depth,
    beam,
  };
}

function chanceNode(grid, depth, beam, stats) {
  stats.nodes += 1;
  if (stats.deadline && Date.now() > stats.deadline) {
    stats.timedOut = true;
    return evaluateGrid(grid);
  }
  if (depth <= 0) return evaluateGrid(grid);

  let cells = emptyCells(grid);
  if (!cells.length) return evaluateGrid(grid);
  if (cells.length > MAX_CHANCE_CELLS) {
    cells = sampleCells(cells, MAX_CHANCE_CELLS);
  }

  let total = 0;
  let weight = 0;
  const outcomes = [];

  for (const [r, c] of cells) {
    for (const [val, prob] of [[2, 0.9], [4, 0.1]]) {
      if (stats.deadline && Date.now() > stats.deadline) {
        stats.timedOut = true;
        return evaluateGrid(grid);
      }
      const g = grid.map((row) => row.slice());
      g[r][c] = val;
      const s = maxNode(g, depth, beam, stats);
      outcomes.push({ score: s, prob });
      total += s * prob;
      weight += prob;
    }
  }

  if (beam > 0 && outcomes.length > beam) {
    outcomes.sort((a, b) => b.score - a.score);
    let bTotal = 0;
    let bWeight = 0;
    for (let i = 0; i < beam; i++) {
      bTotal += outcomes[i].score * outcomes[i].prob;
      bWeight += outcomes[i].prob;
    }
    return bWeight ? bTotal / bWeight : evaluateGrid(grid);
  }

  return weight ? total / weight : evaluateGrid(grid);
}

function maxNode(grid, depth, beam, stats) {
  stats.nodes += 1;
  if (stats.deadline && Date.now() > stats.deadline) {
    stats.timedOut = true;
    return evaluateGrid(grid);
  }
  if (depth <= 0) return evaluateGrid(grid);

  const moves = enumerateMoves(grid);
  if (!moves.length) return evaluateGrid(grid);

  let best = -Infinity;
  const scores = [];

  for (const move of moves) {
    if (stats.deadline && Date.now() > stats.deadline) {
      stats.timedOut = true;
      break;
    }
    const { grid: next } = applyMove(grid, move);
    const s = chanceNode(next, depth - 1, beam, stats);
    scores.push(s);
    if (s > best) best = s;
  }

  if (beam > 0 && scores.length > beam) {
    scores.sort((a, b) => b - a);
    return scores[0];
  }
  return best;
}

function sampleCells(cells, count) {
  const picked = [];
  const pool = cells.slice();
  while (picked.length < count && pool.length) {
    const i = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(i, 1)[0]);
  }
  return picked;
}

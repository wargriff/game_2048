import { applyMove, spawnTile } from './move.js';
import { evaluateGrid } from './heuristics.js';
import { enumerateMoves, emptyCells } from './move.js';

/**
 * Expectimax avec élagage par faisceau (beam).
 * depth: profondeur de recherche, beam: largeur du faisceau.
 */
export function expectimax(grid, depth, beam, stats = { nodes: 0 }) {
  const moves = enumerateMoves(grid);
  if (!moves.length) return { move: null, score: evaluateGrid(grid), nodes: stats.nodes };

  let bestMove = moves[0];
  let bestScore = -Infinity;
  const candidates = [];

  for (const move of moves) {
    const { grid: next } = applyMove(grid, move);
    const score = chanceNode(next, depth - 1, beam, stats);
    candidates.push({ move, score });
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return { move: bestMove, score: bestScore, nodes: stats.nodes, plan: candidates.slice(0, 5).map((c) => c.move) };
}

function chanceNode(grid, depth, beam, stats) {
  stats.nodes += 1;
  if (depth <= 0) return evaluateGrid(grid);

  const cells = emptyCells(grid);
  if (!cells.length) return evaluateGrid(grid);

  let total = 0;
  let weight = 0;
  const outcomes = [];

  for (const [r, c] of cells) {
    for (const [val, prob] of [[2, 0.9], [4, 0.1]]) {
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
  if (depth <= 0) return evaluateGrid(grid);

  const moves = enumerateMoves(grid);
  if (!moves.length) return evaluateGrid(grid);

  let best = -Infinity;
  const scores = [];

  for (const move of moves) {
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

import { applyMove } from './move.js';
import { evaluateGrid } from './heuristics.js';
import { enumerateMoves } from './move.js';

/** Coup rapide (heuristique seule) — secours si expectimax trop lent. */
export function pickFastMove(grid) {
  const moves = enumerateMoves(grid);
  if (!moves.length) return { move: null, score: evaluateGrid(grid), nodes: moves.length };

  let bestMove = moves[0];
  let bestScore = -Infinity;
  for (const move of moves) {
    const { grid: next } = applyMove(grid, move);
    const score = evaluateGrid(next);
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }
  return { move: bestMove, score: bestScore, nodes: moves.length, plan: [bestMove] };
}

export function adaptiveDepth(grid, requestedDepth) {
  const size = grid.length;
  let empty = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === 0) empty++;
    }
  }
  if (empty >= 10) return Math.min(requestedDepth, 6);
  if (empty >= 7) return Math.min(requestedDepth, 8);
  if (empty >= 5) return Math.min(requestedDepth, 10);
  if (empty >= 3) return Math.min(requestedDepth, 12);
  return Math.min(requestedDepth, 14);
}

export function adaptiveBeam(grid, requestedBeam) {
  const size = grid.length;
  let empty = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === 0) empty++;
    }
  }
  if (empty >= 8) return Math.min(requestedBeam, 24);
  if (empty >= 5) return Math.min(requestedBeam, 40);
  return requestedBeam;
}

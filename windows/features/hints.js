import { enumerateMoves } from '../ai/shared/move.js';
import { evaluateGrid } from '../ai/shared/heuristics.js';
import { applyMove } from '../core/engine.js';

/** Conseils de coup pour le joueur. */
export function suggestMove(grid) {
  const moves = enumerateMoves(grid);
  if (!moves.length) return null;
  let best = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    const { grid: next } = applyMove(grid, m);
    const s = evaluateGrid(next);
    if (s > bestScore) {
      bestScore = s;
      best = m;
    }
  }
  return best;
}

export class Hints {
  constructor() {
    this.enabled = false;
    this.last = null;
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  update(grid) {
    if (!this.enabled) {
      this.last = null;
      return null;
    }
    this.last = suggestMove(grid);
    return this.last;
  }
}

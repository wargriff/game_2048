/** Opérations de déplacement partagées (moteur + IA). */
import {
  applyMove,
  spawnTile,
  maxTile,
  hasMoves,
  hasWon,
} from '../../core/engine.js';

export { applyMove, spawnTile, maxTile, hasMoves, hasWon };

export function cloneGrid(grid) {
  return grid.map((row) => row.slice());
}

export function emptyCells(grid) {
  const cells = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] === 0) cells.push([r, c]);
    }
  }
  return cells;
}

export function enumerateMoves(grid) {
  const moves = [];
  for (let d = 0; d < 4; d++) {
    const { moved } = applyMove(grid, d);
    if (moved) moves.push(d);
  }
  return moves;
}

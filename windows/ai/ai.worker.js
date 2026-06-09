import { expectimax } from './shared/search.js';

let busy = false;

self.onmessage = (ev) => {
  const { id, grid, depth, beam } = ev.data;
  if (busy) return;
  busy = true;
  try {
    const stats = { nodes: 0 };
    const result = expectimax(grid, depth, beam, stats);
    self.postMessage({ id, ok: true, move: result.move, score: result.score, nodes: stats.nodes, plan: result.plan });
  } catch (e) {
    self.postMessage({ id, ok: false, error: String(e) });
  } finally {
    busy = false;
  }
};

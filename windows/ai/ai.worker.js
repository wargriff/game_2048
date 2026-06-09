import { expectimax } from './shared/search.js';
import { pickFastMove } from './shared/fast-ai.js';

let currentJob = null;

self.onmessage = (ev) => {
  currentJob = ev.data;
  processCurrent();
};

function processCurrent() {
  const job = currentJob;
  if (!job) return;

  const { id, grid, depth, beam, fastOnly } = job;
  try {
    if (fastOnly) {
      const fast = pickFastMove(grid);
      self.postMessage({ id, ok: true, ...fast, fast: true });
      return;
    }

    const stats = { nodes: 0 };
    const result = expectimax(grid, depth, beam, stats);
    if (result.move == null || stats.timedOut) {
      const fast = pickFastMove(grid);
      self.postMessage({
        id,
        ok: true,
        move: fast.move,
        score: fast.score,
        nodes: stats.nodes + (fast.nodes || 0),
        plan: fast.plan,
        fallback: true,
      });
      return;
    }
    self.postMessage({
      id,
      ok: true,
      move: result.move,
      score: result.score,
      nodes: stats.nodes,
      plan: result.plan,
      depthUsed: result.depth,
    });
  } catch (e) {
    try {
      const fast = pickFastMove(grid);
      self.postMessage({ id, ok: true, ...fast, error: String(e), fallback: true });
    } catch (err) {
      self.postMessage({ id, ok: false, error: String(err) });
    }
  } finally {
    if (currentJob === job) currentJob = null;
    if (currentJob) processCurrent();
  }
}

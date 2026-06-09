import { parsePrefs, defaultAiState } from './config.js';
import { applyPreset } from './presets.js';
import { maxTile } from './shared/move.js';

export class AIController {
  constructor({ onMove, onStateChange } = {}) {
    this.onMove = onMove;
    this.onStateChange = onStateChange;
    this.state = defaultAiState();
    this.active = false;
    this._timer = null;
    this._reqId = 0;
    this._worker = null;
    this._initWorker();
  }

  _initWorker() {
    try {
      this._worker = new Worker(new URL('./ai.worker.js', import.meta.url), { type: 'module' });
      this._worker.onmessage = (ev) => this._handleWorkerResult(ev.data);
      this._worker.onerror = (e) => console.warn('[IA] worker error', e);
    } catch (e) {
      console.warn('[IA] worker indisponible, recherche synchrone', e);
      this._worker = null;
    }
  }

  load(data) {
    if (!data) return;
    this.state = { ...defaultAiState(), ...data };
    if (data.prefs) this.state.prefs = { ...this.state.prefs, ...data.prefs };
    if (data.wasActive) this.start();
  }

  toJSON() {
    return {
      version: this.state.version,
      stats: { ...this.state.stats, active: this.active },
      bestPlans: this.state.bestPlans?.slice(0, 20) || [],
      prefs: { ...this.state.prefs },
      wasActive: this.active,
      ts: Date.now(),
    };
  }

  get prefs() {
    return parsePrefs(this.state.prefs);
  }

  setPreset(name) {
    this.state.prefs = applyPreset(name, this.state.prefs);
    this._notify();
  }

  updatePrefs(patch) {
    this.state.prefs = { ...this.state.prefs, ...patch };
    this._notify();
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.state.stats.active = true;
    this._notify();
    this._schedule();
  }

  stop() {
    this.active = false;
    this.state.stats.active = false;
    if (this._timer) clearTimeout(this._timer);
    this._timer = null;
    this._notify();
  }

  toggle() {
    if (this.active) this.stop();
    else this.start();
  }

  _notify() {
    this.onStateChange?.(this.toJSON());
  }

  _schedule() {
    if (!this.active) return;
    const { speed } = this.prefs;
    this._timer = setTimeout(() => this._think(), Math.max(5, speed));
  }

  async _think() {
    if (!this.active) return;
    const grid = this._currentGrid?.();
    if (!grid) {
      this._schedule();
      return;
    }
    const { depth, beam } = this.prefs;
    const id = ++this._reqId;

    if (this._worker) {
      this._worker.postMessage({ id, grid, depth, beam });
      return;
    }

    const { expectimax } = await import('./shared/search.js');
    const stats = { nodes: 0 };
    const result = expectimax(grid, depth, beam, stats);
    this._handleWorkerResult({ id, ok: true, move: result.move, score: result.score, nodes: stats.nodes, plan: result.plan });
  }

  _handleWorkerResult(msg) {
    if (!this.active || msg.id !== this._reqId) {
      if (this.active) this._schedule();
      return;
    }
    if (!msg.ok || msg.move == null) {
      this._schedule();
      return;
    }

    this.state.stats.nodesVisited = (this.state.stats.nodesVisited || 0) + (msg.nodes || 0);
    this._recordPlan(msg);

    const moved = this.onMove?.(msg.move);
    if (!moved) {
      this._schedule();
      return;
    }
    this._schedule();
  }

  _recordPlan(msg) {
    const score = this._currentScore?.() || 0;
    const entry = { plan: msg.plan || [msg.move], score, nodes: msg.nodes || 0, ts: Date.now() };
    const plans = this.state.bestPlans || [];
    plans.unshift(entry);
    plans.sort((a, b) => b.score - a.score);
    this.state.bestPlans = plans.slice(0, 20);
  }

  bindGame(getGrid, getScore) {
    this._currentGrid = getGrid;
    this._currentScore = getScore;
  }

  onGameOver(score) {
    this.state.stats.gamesPlayed = (this.state.stats.gamesPlayed || 0) + 1;
    this.state.stats.lastScore = score;
    const tile = this._currentGrid ? maxTile(this._currentGrid()) : 0;
    if (tile > (this.state.stats.maxTile || 0)) this.state.stats.maxTile = tile;
    this._notify();
    const { autoRestart } = this.prefs;
    if (autoRestart && this.active) {
      setTimeout(() => this.onRestart?.(), 500);
    }
  }

  onWin(continueAfterWin) {
    if (!continueAfterWin && this.prefs.continueAfterWin === false) this.stop();
  }
}

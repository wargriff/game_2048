import { parsePrefs, defaultAiState } from './config.js';
import { applyPreset } from './presets.js';
import { maxTile } from './shared/move.js';
import { pickFastMove } from './shared/fast-ai.js';

export class AIController {
  constructor({ onMove, onStateChange, onThinking } = {}) {
    this.onMove = onMove;
    this.onStateChange = onStateChange;
    this.onThinking = onThinking;
    this.state = defaultAiState();
    this.active = false;
    this._timer = null;
    this._watchdog = null;
    this._reqId = 0;
    this._worker = null;
    this._lastMove = null;
    this._stuckCount = 0;
    this._initWorker();
  }

  _initWorker() {
    try {
      this._worker = new Worker(new URL('./ai.worker.js', import.meta.url), { type: 'module' });
      this._worker.onmessage = (ev) => this._handleWorkerResult(ev.data);
      this._worker.onerror = (e) => {
        console.warn('[IA] worker error', e);
        this._worker = null;
      };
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
    this._stuckCount = 0;
    this._notify();
    this._schedule(80);
  }

  stop() {
    this.active = false;
    this.state.stats.active = false;
    if (this._timer) clearTimeout(this._timer);
    if (this._watchdog) clearTimeout(this._watchdog);
    this._timer = null;
    this._watchdog = null;
    this.onThinking?.(false);
    this._notify();
  }

  toggle() {
    if (this.active) this.stop();
    else this.start();
  }

  _notify() {
    this.onStateChange?.(this.toJSON());
  }

  _schedule(delay) {
    if (!this.active) return;
    if (this._timer) clearTimeout(this._timer);
    const ms = delay ?? Math.max(20, this.prefs.speed);
    this._timer = setTimeout(() => this._think(), ms);
  }

  _clearWatchdog() {
    if (this._watchdog) clearTimeout(this._watchdog);
    this._watchdog = null;
    this.onThinking?.(false);
  }

  _armWatchdog(id) {
    this._clearWatchdog();
    this.onThinking?.(true);
    this._watchdog = setTimeout(() => {
      if (!this.active || id !== this._reqId) return;
      this._runFastMove(id);
    }, 3500);
  }

  async _think() {
    if (!this.active) return;

    if (this._isGameOver?.()) {
      const { autoRestart } = this.prefs;
      if (autoRestart) {
        this.onRestart?.();
        this._schedule(200);
      } else {
        this.stop();
      }
      return;
    }

    const grid = this._currentGrid?.();
    if (!grid) {
      this._schedule();
      return;
    }

    const { depth, beam } = this.prefs;
    const id = ++this._reqId;
    this._armWatchdog(id);

    if (this._worker) {
      this._worker.postMessage({ id, grid, depth, beam });
      return;
    }

    await this._runSyncSearch(id, grid, depth, beam);
  }

  async _runSyncSearch(id, grid, depth, beam) {
    try {
      const { expectimax } = await import('./shared/search.js');
      const stats = { nodes: 0 };
      const result = expectimax(grid, depth, beam, stats);
      let move = result.move;
      let plan = result.plan;
      if (move == null || stats.timedOut) {
        const fast = pickFastMove(grid);
        move = fast.move;
        plan = fast.plan;
      }
      this._handleWorkerResult({
        id,
        ok: true,
        move,
        score: result.score,
        nodes: stats.nodes,
        plan,
      });
    } catch (e) {
      const fast = pickFastMove(grid);
      this._handleWorkerResult({
        id,
        ok: true,
        move: fast.move,
        score: fast.score,
        nodes: 0,
        plan: fast.plan,
        fallback: true,
      });
    }
  }

  _runFastMove(id) {
    const grid = this._currentGrid?.();
    if (!grid || id !== this._reqId) {
      if (this.active) this._schedule(50);
      return;
    }
    const fast = pickFastMove(grid);
    this._handleWorkerResult({
      id,
      ok: true,
      move: fast.move,
      score: fast.score,
      nodes: 0,
      plan: fast.plan,
      fallback: true,
    });
  }

  _handleWorkerResult(msg) {
    this._clearWatchdog();

    if (!this.active) return;
    if (msg.id !== this._reqId) {
      this._schedule();
      return;
    }
    if (!msg.ok || msg.move == null) {
      this._stuckCount += 1;
      if (this._stuckCount > 5) {
        this._runFastMove(this._reqId);
        return;
      }
      this._schedule(100);
      return;
    }

    this._stuckCount = 0;
    this.state.stats.nodesVisited = (this.state.stats.nodesVisited || 0) + (msg.nodes || 0);
    if (msg.fallback) this.state.stats.fallbacks = (this.state.stats.fallbacks || 0) + 1;
    this._recordPlan(msg);

    if (msg.move === this._lastMove) {
      this._stuckCount += 1;
    } else {
      this._lastMove = msg.move;
      this._stuckCount = 0;
    }

    const moved = this.onMove?.(msg.move);
    if (!moved) {
      if (this._isGameOver?.()) {
        const { autoRestart } = this.prefs;
        if (autoRestart) this.onRestart?.();
      }
      this._schedule(this._stuckCount > 2 ? 150 : 60);
      return;
    }

    this._notify();
    this._schedule();
  }

  _recordPlan(msg) {
    const score = this._currentScore?.() || 0;
    const entry = {
      plan: msg.plan || [msg.move],
      score,
      nodes: msg.nodes || 0,
      ts: Date.now(),
    };
    const plans = this.state.bestPlans || [];
    plans.unshift(entry);
    plans.sort((a, b) => b.score - a.score);
    this.state.bestPlans = plans.slice(0, 20);
  }

  bindGame(getGrid, getScore, isGameOver) {
    this._currentGrid = getGrid;
    this._currentScore = getScore;
    this._isGameOver = isGameOver;
  }

  onGameOver(score) {
    this.state.stats.gamesPlayed = (this.state.stats.gamesPlayed || 0) + 1;
    this.state.stats.lastScore = score;
    const tile = this._currentGrid ? maxTile(this._currentGrid()) : 0;
    if (tile > (this.state.stats.maxTile || 0)) this.state.stats.maxTile = tile;
    this._notify();
    const { autoRestart } = this.prefs;
    if (autoRestart && this.active) {
      setTimeout(() => this.onRestart?.(), 400);
    }
  }

  onWin(continueAfterWin) {
    if (!continueAfterWin && this.prefs.continueAfterWin === false) this.stop();
  }
}

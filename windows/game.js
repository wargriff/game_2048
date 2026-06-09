import { GameEngine } from './core/engine.js';
import { Renderer } from './core/renderer.js';
import { bus } from './core/events.js';
import { DIR_KEYS, DIRECTIONS } from './core/config.js';
import { maxTile } from './core/engine.js';
import { UI } from './ui.js';
import { Storage } from './storage.js';
import { audio } from './audio.js';
import { AIController } from './ai/controller.js';
import { LearningTracker } from './ai/learning.js';
import { ThemeManager } from './features/themes.js';
import { Stats } from './features/stats.js';
import { Achievements } from './features/achievements.js';
import { bindTouch } from './features/touch.js';
import { GameTimer } from './features/timer.js';
import { Hints } from './features/hints.js';
import { exportSaveBundle } from './features/export.js';
import { importFromFile, validateBundle } from './storage/file-save.js';

class GameApp {
  constructor() {
    this.ui = new UI();
    this.storage = new Storage();
    this.engine = new GameEngine(4);
    this.renderer = new Renderer(this.ui.els.board, this.ui.els.tiles);
    this.ai = new AIController({
      onMove: (dir) => this.handleMove(dir, true),
      onStateChange: () => this.persist(),
      onThinking: (busy) => this.ui.setAiThinking(busy),
    });
    this.learning = new LearningTracker();
    this.stats = new Stats();
    this.achievements = new Achievements();
    this.themes = new ThemeManager();
    this.hints = new Hints();
    this.timer = new GameTimer((s) => this.ui.updateTimer(this.timer.format(s)));
    this._history = [];
    this.bestScore = 0;
  }

  async init() {
    this.ui.fillPresetSelect();
    await this.renderer.preloadTiles();
    this.bindEvents();
    bindTouch(this.ui.els.board, (dir) => this.handleMove(dir));

    const params = new URLSearchParams(window.location.search);
    const forceNew = params.get('new') === '1';
    const startAi = params.get('ai') === '1';
    const practice = params.get('practice') === '1';

    const saved = await this.storage.load();
    if (saved.ok && !forceNew) {
      if (saved.game) {
        this.engine.loadState(saved.game);
        this.bestScore = saved.game.bestScore || 0;
        this.engine.bestScore = this.bestScore;
        this.renderer.setSize(saved.game.size || 4);
      }
      if (saved.ai) this.ai.load(saved.ai);
      if (saved.learning) this.learning.load(saved.learning);
    } else {
      this.engine.reset();
      if (saved.ok && saved.game?.bestScore) {
        this.bestScore = saved.game.bestScore;
        this.engine.bestScore = this.bestScore;
      }
    }

    this.ai.bindGame(
      () => this.engine.grid,
      () => this.engine.score,
      () => this.engine.over && !this.engine.keepPlaying,
    );
    this.ai.onRestart = () => this.newGame(false);

    if (practice) {
      this.hints.enabled = true;
      this.ui.toast('Mode entraînement — conseils activés');
    }

    this.refresh();
    this.timer.start();
    audio.play('start');

    this.storage.startAutoSave(() => this.buildPayload());
    this.loadBackups();

    if (startAi) {
      this.ai.start();
      this.ui.setAiActive(true);
    } else if (this.ai.state.wasActive) {
      this.ai.start();
    }

    if (forceNew && !startAi) {
      this.ui.toast('Nouvelle quête commencée');
    }
  }

  bindEvents() {
    document.addEventListener('keydown', (e) => {
      const key = DIR_KEYS[e.key];
      if (key != null) {
        e.preventDefault();
        this.handleMove(key);
      }
    });

    this.ui.on('new', () => this.newGame(true));
    this.ui.on('undo', () => this.undo());
    this.ui.on('ai', () => {
      this.ai.toggle();
      this.ui.setAiActive(this.ai.active);
      this.persist();
    });
    this.ui.on('hint', () => {
      this.hints.toggle();
      this.ui.toast(this.hints.enabled ? 'Conseils activés' : 'Conseils désactivés');
      this.refreshHint();
    });
    this.ui.on('sound', () => {
      const on = audio.toggle();
      this.ui.toast(on ? 'Son activé' : 'Son coupé');
    });
    this.ui.on('export', () => this.exportSave());
    this.ui.on('back', () => {
      window.location.href = '/start_2048.html';
    });
    this.ui.on('overlayRestart', () => {
      this.ui.hideOverlay();
      this.newGame(true);
    });
    this.ui.on('overlayContinue', () => {
      this.ui.hideOverlay();
      this.engine.keepPlaying = true;
    });
    this.ui.on('aiPreset', (v) => {
      this.ai.setPreset(v);
      this.ui.updateAiPrefs(this.ai.prefs);
      this.persist();
    });
    this.ui.on('aiDepth', (v) => {
      this.ai.updatePrefs({ depth: String(v) });
      this.persist();
    });
    this.ui.on('aiBeam', (v) => {
      this.ai.updatePrefs({ beam: String(v) });
      this.persist();
    });
    this.ui.on('aiSpeed', (v) => {
      this.ai.updatePrefs({ speed: String(v), speedPreset: 'custom' });
      this.persist();
    });
  }

  buildPayload() {
    const game = this.engine.toJSON();
    game.bestScore = Math.max(this.bestScore, game.score, game.bestScore || 0);
    return {
      game,
      ai: this.ai.toJSON(),
      learning: this.learning.toJSON(),
      ts: Date.now(),
    };
  }

  persist(createBackup = false) {
    this.storage.markDirty();
    return this.storage.save(this.buildPayload(), { createBackup });
  }

  async loadBackups() {
    const res = await this.storage.listBackups();
    this.ui.renderBackups(res.backups, async (id) => {
      const r = await this.storage.restore(id);
      if (r.ok && r.data) {
        if (r.data.game) {
          this.engine.loadState(r.data.game);
          this.bestScore = r.data.game.bestScore || 0;
        }
        if (r.data.ai) this.ai.load(r.data.ai);
        if (r.data.learning) this.learning.load(r.data.learning);
        this.refresh();
        this.ui.toast(`Sauvegarde ${id} restaurée`);
      }
    });
  }

  exportSave() {
    const p = this.buildPayload();
    exportSaveBundle(p.game, p.ai, p.learning);
    this.ui.toast('Export JSON téléchargé');
  }

  async importSave() {
    const data = await importFromFile();
    if (!validateBundle(data)) return;
    if (data.game) this.engine.loadState(data.game);
    if (data.ai) this.ai.load(data.ai);
    if (data.learning) this.learning.load(data.learning);
    this.refresh();
    this.persist();
  }

  newGame(manual = true) {
    this._history = [];
    const size = this.ai.prefs.gridSize || 4;
    this.engine = new GameEngine(size);
    this.engine.bestScore = this.bestScore;
    this.engine.reset();
    this.renderer.setSize(size);
    this.stats.reset();
    this.timer.stop();
    this.timer.start();
    this.ui.hideOverlay();
    if (manual) audio.play('start');
    this.refresh();
    this.persist();
  }

  undo() {
    const prev = this._history.pop();
    if (!prev) return;
    this.engine.grid = prev.grid;
    this.engine.score = prev.score;
    this.engine.moves = prev.moves;
    this.engine.over = prev.over;
    this.engine.won = prev.won;
    this.refresh();
    this.persist();
  }

  handleMove(direction, fromAi = false) {
    if (this.ai.active && !fromAi) return false;
    if (this.engine.over && !this.engine.keepPlaying) return false;

    const snap = {
      grid: this.engine.grid.map((r) => r.slice()),
      score: this.engine.score,
      moves: this.engine.moves,
      over: this.engine.over,
      won: this.engine.won,
    };

    const result = this.engine.move(direction);
    if (!result.moved) return false;

    this._history.push(snap);
    if (this._history.length > 30) this._history.shift();

    this.stats.onMove(result.score, this.engine.grid);
    this.bestScore = Math.max(this.bestScore, this.engine.score, this.engine.bestScore || 0);
    this.engine.bestScore = this.bestScore;

    audio.play(result.score > 0 ? 'merge' : 'move');

    this.achievements.check(this.engine.score, maxTile(this.engine.grid), (a) => {
      this.ui.toast(`Succès : ${a.label}`);
    });

    this.refresh();
    this.refreshHint();
    this.persist();

    if (this.engine.won && !this.engine.keepPlaying) {
      audio.play('win');
      this.ui.showOverlay('Victoire !', 'Vous avez atteint 2048 !', { win: true });
      this.ai.onWin(this.ai.prefs.continueAfterWin);
    } else if (this.engine.over) {
      audio.play('over');
      this.learning.recordGame(this.engine.score);
      this.ai.onGameOver(this.engine.score);
      this.ui.showOverlay('Partie terminée', `Score : ${this.engine.score}`, { over: true });
      this.persist(true);
    }

    bus.emit('move', { direction, fromAi });
    return true;
  }

  refreshHint() {
    const dir = this.hints.update(this.engine.grid);
    this.ui.showHint(dir);
  }

  refresh() {
    this.renderer.render(this.engine.grid);
    this.ui.updateScores(this.engine.score, this.bestScore, this.engine.moves);
    this.ui.setAiActive(this.ai.active);
    this.ui.updateAiPrefs(this.ai.prefs);
    this.ui.updateAiStats(this.ai.state.stats);
  }
}

const app = new GameApp();
app.init().catch((e) => console.error('[game]', e));

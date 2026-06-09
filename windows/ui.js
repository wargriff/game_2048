import { DIR_LABELS } from './core/config.js';
import { SPEED_PRESETS } from './ai/presets.js';

/** Liaison DOM ↔ état du jeu. */
export class UI {
  constructor() {
    this.els = {
      score: document.getElementById('score'),
      best: document.getElementById('best-score'),
      moves: document.getElementById('moves'),
      timer: document.getElementById('timer'),
      board: document.getElementById('board'),
      tiles: document.getElementById('tile-layer'),
      overlay: document.getElementById('overlay'),
      overlayTitle: document.getElementById('overlay-title'),
      overlayMsg: document.getElementById('overlay-msg'),
      btnNew: document.getElementById('btn-new'),
      btnUndo: document.getElementById('btn-undo'),
      btnAi: document.getElementById('btn-ai'),
      btnHint: document.getElementById('btn-hint'),
      btnSound: document.getElementById('btn-sound'),
      btnExport: document.getElementById('btn-export'),
      btnBack: document.getElementById('btn-back'),
      aiStatus: document.getElementById('ai-status'),
      aiNodes: document.getElementById('ai-nodes'),
      aiDepth: document.getElementById('ai-depth'),
      aiBeam: document.getElementById('ai-beam'),
      aiSpeed: document.getElementById('ai-speed'),
      aiPreset: document.getElementById('ai-preset'),
      hintArrow: document.getElementById('hint-arrow'),
      toast: document.getElementById('toast'),
      backupList: document.getElementById('backup-list'),
    };
    this._handlers = {};
  }

  on(event, fn) {
    this._handlers[event] = fn;
    const map = {
      new: this.els.btnNew,
      undo: this.els.btnUndo,
      ai: this.els.btnAi,
      hint: this.els.btnHint,
      sound: this.els.btnSound,
      export: this.els.btnExport,
      back: this.els.btnBack,
      overlayRestart: document.getElementById('btn-overlay-restart'),
      overlayContinue: document.getElementById('btn-overlay-continue'),
    };
    const el = map[event];
    if (el) el.addEventListener('click', fn);
    if (event === 'aiPreset' && this.els.aiPreset) {
      this.els.aiPreset.addEventListener('change', (e) => fn(e.target.value));
    }
    ['aiDepth', 'aiBeam', 'aiSpeed'].forEach((key) => {
      if (event === key && this.els[key]) {
        this.els[key].addEventListener('change', (e) => fn(e.target.value));
      }
    });
  }

  updateScores(score, best, moves) {
    if (this.els.score) this.els.score.textContent = String(score);
    if (this.els.best) this.els.best.textContent = String(best);
    if (this.els.moves) this.els.moves.textContent = String(moves);
  }

  updateTimer(text) {
    if (this.els.timer) this.els.timer.textContent = text;
  }

  setAiActive(active) {
    if (this.els.btnAi) {
      this.els.btnAi.textContent = active ? '⚔ IA : ON' : '⚔ IA : OFF';
      this.els.btnAi.classList.toggle('active', active);
    }
    if (this.els.aiStatus) {
      this.els.aiStatus.textContent = active ? 'Sanctuaire actif — l’IA joue' : 'IA au repos';
    }
  }

  setAiThinking(busy) {
    if (!this.els.aiStatus || !this.els.btnAi?.classList.contains('active')) return;
    this.els.aiStatus.textContent = busy ? 'Réflexion… (expectimax)' : 'Sanctuaire actif — l’IA joue';
    this.els.btnAi?.classList.toggle('thinking', busy);
  }

  updateAiStats(stats = {}) {
    if (this.els.aiNodes) {
      const nodes = stats.nodesVisited || 0;
      const fb = stats.fallbacks || 0;
      this.els.aiNodes.textContent = `${nodes.toLocaleString('fr-FR')} nœuds · ${fb} secours`;
    }
  }

  updateAiPrefs(prefs) {
    if (this.els.aiDepth) this.els.aiDepth.value = String(prefs.depth);
    if (this.els.aiBeam) this.els.aiBeam.value = String(prefs.beam);
    if (this.els.aiSpeed) this.els.aiSpeed.value = String(prefs.speed);
    if (this.els.aiPreset) this.els.aiPreset.value = prefs.speedPreset || 'expert';
  }

  showHint(direction) {
    if (!this.els.hintArrow) return;
    const arrows = ['↑', '→', '↓', '←'];
    this.els.hintArrow.textContent = direction != null ? `${arrows[direction]} ${DIR_LABELS[direction]}` : '';
  }

  showOverlay(title, msg, { win = false, over = false } = {}) {
    if (!this.els.overlay) return;
    this.els.overlay.hidden = false;
    if (this.els.overlayTitle) this.els.overlayTitle.textContent = title;
    if (this.els.overlayMsg) this.els.overlayMsg.textContent = msg;
    const cont = document.getElementById('btn-overlay-continue');
    if (cont) cont.hidden = !win || over;
  }

  hideOverlay() {
    if (this.els.overlay) this.els.overlay.hidden = true;
  }

  toast(msg, ms = 2500) {
    if (!this.els.toast) return;
    this.els.toast.textContent = msg;
    this.els.toast.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.els.toast.classList.remove('show'), ms);
  }

  renderBackups(backups, onRestore) {
    if (!this.els.backupList) return;
    this.els.backupList.innerHTML = '';
    for (const b of backups || []) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.textContent = `${b.id} — ${b.savedAt || '?'}`;
      btn.addEventListener('click', () => onRestore(b.id));
      li.appendChild(btn);
      this.els.backupList.appendChild(li);
    }
  }

  fillPresetSelect() {
    if (!this.els.aiPreset) return;
    this.els.aiPreset.innerHTML = '';
    for (const [key, p] of Object.entries(SPEED_PRESETS)) {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = p.label;
      this.els.aiPreset.appendChild(opt);
    }
  }
}

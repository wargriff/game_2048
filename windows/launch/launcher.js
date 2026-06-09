import { audio } from '../audio.js';
import { applyPreset } from '../ai/presets.js';
import { exportSaveBundle } from '../features/export.js';
import { importFromFile, validateBundle } from '../storage/file-save.js';

const SETTINGS_KEY = 'sinistre_launcher_settings';

function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveSettings(patch) {
  const cur = loadSettings();
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...cur, ...patch }));
}

function toast(msg, ms = 2800) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), ms);
}

function spawnEmbers(count = 24) {
  const field = document.getElementById('ember-field');
  if (!field) return;
  for (let i = 0; i < count; i++) {
    const e = document.createElement('span');
    e.className = 'd4-ember';
    e.style.left = `${Math.random() * 100}%`;
    e.style.animationDuration = `${4 + Math.random() * 8}s`;
    e.style.animationDelay = `${Math.random() * 6}s`;
    field.appendChild(e);
  }
}

async function fetchSave() {
  try {
    const res = await fetch('/api/save');
    if (res.ok) return res.json();
  } catch {
    /* offline */
  }
  return { ok: false };
}

async function fetchBackups() {
  try {
    const res = await fetch('/api/save/backups');
    if (res.ok) {
      const data = await res.json();
      return data.backups || [];
    }
  } catch {
    /* ignore */
  }
  return [];
}

function renderStats(save) {
  const best = save.game?.bestScore ?? save.learning?.bestScore ?? 0;
  const score = save.game?.score ?? 0;
  const aiGames = save.ai?.stats?.gamesPlayed ?? 0;
  let maxTile = save.ai?.stats?.maxTile ?? 0;
  if (save.game?.grid) {
    for (const row of save.game.grid) {
      for (const v of row) if (v > maxTile) maxTile = v;
    }
  }

  document.getElementById('stat-best').textContent = best.toLocaleString('fr-FR');
  document.getElementById('stat-score').textContent = score.toLocaleString('fr-FR');
  document.getElementById('stat-ai-games').textContent = String(aiGames);
  document.getElementById('stat-max-tile').textContent = maxTile || '—';
}

function renderBackups(backups, onRestore) {
  const list = document.getElementById('backup-list');
  if (!list) return;
  list.innerHTML = '';
  if (!backups.length) {
    list.innerHTML = '<li style="color:#8a7a62;font-size:0.75rem">Aucune sauvegarde</li>';
    return;
  }
  for (const b of backups.slice(0, 12)) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.textContent = `${b.id} · ${b.savedAt || '?'}`;
    btn.addEventListener('click', () => onRestore(b.id));
    li.appendChild(btn);
    list.appendChild(li);
  }
}

async function applyLauncherSettingsToSave(settings) {
  const save = await fetchSave();
  if (!save.ok) return;

  const ai = save.ai || { prefs: {}, stats: {} };
  ai.prefs = applyPreset(settings.aiPreset || 'expert', {
    ...ai.prefs,
    gridSize: String(settings.gridSize || 4),
    autoRestart: settings.autoRestart !== false,
    continueAfterWin: settings.continueWin !== false,
  });

  await fetch('/api/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      game: save.game,
      ai,
      learning: save.learning,
      ts: new Date().toISOString(),
    }),
  });
}

function goToGame(query = '') {
  audio.play('start');
  window.location.href = `/game_2048.html${query}`;
}

function bindSettingsUI(settings) {
  const grid = document.getElementById('setting-grid');
  const preset = document.getElementById('setting-ai-preset');
  const autoRestart = document.getElementById('setting-auto-restart');
  const continueWin = document.getElementById('setting-continue-win');
  const volume = document.getElementById('setting-volume');

  if (grid) grid.value = String(settings.gridSize || 4);
  if (preset) preset.value = settings.aiPreset || 'expert';
  if (autoRestart) autoRestart.checked = settings.autoRestart !== false;
  if (continueWin) continueWin.checked = settings.continueWin !== false;
  if (volume) {
    volume.value = String(settings.volume ?? 70);
    audio.setVolume((settings.volume ?? 70) / 100);
  }

  const persist = () => {
    const next = {
      gridSize: parseInt(grid?.value || '4', 10),
      aiPreset: preset?.value || 'expert',
      autoRestart: autoRestart?.checked ?? true,
      continueWin: continueWin?.checked ?? true,
      volume: parseInt(volume?.value || '70', 10),
    };
    saveSettings(next);
    audio.setVolume(next.volume / 100);
    applyLauncherSettingsToSave(next);
  };

  grid?.addEventListener('change', persist);
  preset?.addEventListener('change', persist);
  autoRestart?.addEventListener('change', persist);
  continueWin?.addEventListener('change', persist);
  volume?.addEventListener('input', persist);
}

async function initLauncher() {
  spawnEmbers(30);

  const settings = {
    gridSize: 4,
    aiPreset: 'expert',
    autoRestart: true,
    continueWin: true,
    volume: 70,
    ...loadSettings(),
  };
  bindSettingsUI(settings);

  try {
    const res = await fetch('/api/version');
    if (res.ok) {
      const data = await res.json();
      const v = document.getElementById('version');
      if (v) v.textContent = `${data.name} · v${data.version} · Sanctuaire D4`;
    }
  } catch {
    const v = document.getElementById('version');
    if (v) v.textContent = '2048 Sinistre · Sanctuaire D4';
  }

  const save = await fetchSave();
  const hasGame = save.ok && save.game && !save.game.over;
  const continueBtn = document.getElementById('btn-continue');
  const badge = document.getElementById('continue-badge');

  if (hasGame) {
    continueBtn.hidden = false;
    badge.hidden = false;
  }
  renderStats(save.ok ? save : {});

  const backups = await fetchBackups();
  renderBackups(backups, async (id) => {
    const res = await fetch('/api/save/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ backupId: id }),
    });
    const data = await res.json();
    if (data.ok) {
      toast(`Sauvegarde ${id} restaurée`);
      renderStats(data.data || {});
    } else {
      toast('Échec de la restauration');
    }
  });

  document.getElementById('btn-continue')?.addEventListener('click', () => goToGame('?continue=1'));
  document.getElementById('btn-play')?.addEventListener('click', async () => {
    await applyLauncherSettingsToSave(settings);
    goToGame('?new=1');
  });
  document.getElementById('btn-ai-demo')?.addEventListener('click', async () => {
    await applyLauncherSettingsToSave({ ...settings, aiPreset: 'expert' });
    goToGame('?ai=1');
  });
  document.getElementById('btn-practice')?.addEventListener('click', () => goToGame('?practice=1'));

  document.getElementById('btn-export')?.addEventListener('click', async () => {
    const s = await fetchSave();
    if (s.ok) {
      exportSaveBundle(s.game, s.ai, s.learning);
      toast('Export téléchargé');
    } else {
      toast('Rien à exporter');
    }
  });

  document.getElementById('btn-import')?.addEventListener('click', async () => {
    try {
      const data = await importFromFile();
      if (!validateBundle(data)) {
        toast('Fichier invalide');
        return;
      }
      await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game: data.game,
          ai: data.ai,
          learning: data.learning,
          createBackup: true,
          ts: new Date().toISOString(),
        }),
      });
      toast('Import réussi');
      location.reload();
    } catch {
      toast('Import annulé');
    }
  });

  document.getElementById('btn-help')?.addEventListener('click', () => {
    document.getElementById('modal-help').hidden = false;
  });
  document.getElementById('btn-close-help')?.addEventListener('click', () => {
    document.getElementById('modal-help').hidden = true;
  });

  document.getElementById('btn-fullscreen')?.addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        toast('Plein écran activé');
      } else {
        await document.exitFullscreen();
      }
    } catch {
      toast('Plein écran non supporté');
    }
  });

  const soundBtn = document.getElementById('btn-sound-menu');
  soundBtn?.addEventListener('click', () => {
    const on = audio.toggle();
    soundBtn.textContent = on ? '🔊 Son activé' : '🔇 Muet';
  });

  document.addEventListener('click', () => audio.play('move'), { once: true });
}

initLauncher().catch((e) => console.error('[launcher]', e));

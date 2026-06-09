import { GAME_CONFIG } from './core/config.js';

/** Persistance via API serveur /api/save. */
export class Storage {
  constructor() {
    this._timer = null;
    this._dirty = false;
    this.lastPayload = null;
  }

  async load() {
    try {
      const res = await fetch('/api/save');
      if (!res.ok) return { ok: false };
      return await res.json();
    } catch (e) {
      console.warn('[storage] chargement échoué', e);
      return { ok: false };
    }
  }

  async save(payload, { createBackup = false } = {}) {
    const body = {
      ...payload,
      ts: payload.ts || new Date().toISOString(),
      createBackup,
    };
    try {
      const res = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this._dirty = false;
      this.lastPayload = body;
      return await res.json();
    } catch (e) {
      console.warn('[storage] sauvegarde échouée', e);
      return { ok: false, error: String(e) };
    }
  }

  async listBackups() {
    const res = await fetch('/api/save/backups');
    return res.ok ? res.json() : { ok: false, backups: [] };
  }

  async restore(backupId) {
    const res = await fetch('/api/save/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ backupId }),
    });
    return res.ok ? res.json() : { ok: false };
  }

  markDirty() {
    this._dirty = true;
  }

  startAutoSave(getPayload, intervalMs = GAME_CONFIG.autoSaveIntervalMs) {
    this.stopAutoSave();
    this._timer = setInterval(async () => {
      if (!this._dirty) return;
      const payload = getPayload();
      await this.save(payload, { createBackup: false });
    }, intervalMs);
  }

  stopAutoSave() {
    if (this._timer) clearInterval(this._timer);
    this._timer = null;
  }
}

import { downloadJson, pickJsonFile } from '../features/export.js';

/** Sauvegarde fichier locale (complément API). */
export async function exportToFile(bundle) {
  downloadJson('2048_sinistre_save.json', bundle);
}

export async function importFromFile() {
  return pickJsonFile();
}

export function validateBundle(data) {
  if (!data || typeof data !== 'object') return false;
  return !!(data.game || data.ai || data.learning);
}

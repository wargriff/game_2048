/** Préréglages de vitesse IA. */
export const SPEED_PRESETS = {
  lent: { label: 'Lent', speed: 400, depth: 6, beam: 16 },
  normal: { label: 'Normal', speed: 150, depth: 10, beam: 32 },
  rapide: { label: 'Rapide', speed: 60, depth: 8, beam: 24 },
  expert: { label: 'Expert', speed: 15, depth: 17, beam: 72 },
  custom: { label: 'Personnalisé', speed: 15, depth: 17, beam: 72 },
};

export function applyPreset(name, prefs) {
  const preset = SPEED_PRESETS[name];
  if (!preset || name === 'custom') return prefs;
  return {
    ...prefs,
    speedPreset: name,
    speed: String(preset.speed),
    depth: String(preset.depth),
    beam: String(preset.beam),
    mode: name === 'expert' ? 'expert' : 'auto',
  };
}

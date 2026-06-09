/** Préréglages de vitesse IA. */
export const SPEED_PRESETS = {
  casual: { label: 'Casual', speed: 350, depth: 5, beam: 12 },
  lent: { label: 'Lent', speed: 400, depth: 6, beam: 16 },
  normal: { label: 'Normal', speed: 120, depth: 8, beam: 28 },
  rapide: { label: 'Rapide', speed: 60, depth: 8, beam: 24 },
  expert: { label: 'Expert', speed: 40, depth: 10, beam: 36 },
  sinistre: { label: 'Sinistre', speed: 25, depth: 12, beam: 48 },
  custom: { label: 'Personnalisé', speed: 40, depth: 10, beam: 36 },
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
    mode: ['expert', 'sinistre'].includes(name) ? 'expert' : 'auto',
  };
}

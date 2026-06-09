/** Configuration IA par défaut (compatible ai.json). */
export const AI_VERSION = 3;

export const DEFAULT_AI_PREFS = {
  mode: 'expert',
  depth: '17',
  beam: '72',
  speed: '15',
  speedPreset: 'custom',
  targetScore: '100000000',
  autoRestart: true,
  continueAfterWin: true,
  gridSize: '4',
};

export function parsePrefs(prefs = {}) {
  return {
    mode: prefs.mode || DEFAULT_AI_PREFS.mode,
    depth: parseInt(prefs.depth ?? DEFAULT_AI_PREFS.depth, 10),
    beam: parseInt(prefs.beam ?? DEFAULT_AI_PREFS.beam, 10),
    speed: parseInt(prefs.speed ?? DEFAULT_AI_PREFS.speed, 10),
    speedPreset: prefs.speedPreset || DEFAULT_AI_PREFS.speedPreset,
    targetScore: parseInt(prefs.targetScore ?? DEFAULT_AI_PREFS.targetScore, 10),
    autoRestart: prefs.autoRestart !== false,
    continueAfterWin: prefs.continueAfterWin !== false,
    gridSize: parseInt(prefs.gridSize ?? DEFAULT_AI_PREFS.gridSize, 10),
  };
}

export function defaultAiState() {
  return {
    version: AI_VERSION,
    stats: {
      gamesPlayed: 0,
      lastScore: 0,
      maxTile: 0,
      active: false,
      nodesVisited: 0,
    },
    bestPlans: [],
    prefs: { ...DEFAULT_AI_PREFS },
    wasActive: false,
    ts: Date.now(),
  };
}

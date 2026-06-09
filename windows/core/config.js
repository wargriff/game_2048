/** Configuration centrale du jeu 2048 Sinistre. */
export const GAME_CONFIG = {
  version: '3.3.0',
  name: '2048 Sinistre',
  defaultSize: 4,
  winTile: 2048,
  spawn2Chance: 0.9,
  animationMs: 120,
  autoSaveIntervalMs: 15000,
  tileAssetsPath: '/server_securiser/frontend/assets/tiles',
};

export const DIRECTIONS = {
  UP: 0,
  RIGHT: 1,
  DOWN: 2,
  LEFT: 3,
};

export const DIR_KEYS = {
  ArrowUp: DIRECTIONS.UP,
  ArrowRight: DIRECTIONS.RIGHT,
  ArrowDown: DIRECTIONS.DOWN,
  ArrowLeft: DIRECTIONS.LEFT,
  w: DIRECTIONS.UP,
  d: DIRECTIONS.RIGHT,
  s: DIRECTIONS.DOWN,
  a: DIRECTIONS.LEFT,
};

export const DIR_LABELS = ['Haut', 'Droite', 'Bas', 'Gauche'];

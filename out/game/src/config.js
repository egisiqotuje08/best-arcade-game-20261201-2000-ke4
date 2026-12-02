// SALT MIRROR — shared constants: arena, palette, tuning. One place for every number the game balances on.

export const VIEW = { width: 1280, height: 800 };
export const ARENA = { x: 40, y: 96, w: 1200, h: 640 };
export const STEP = 1 / 60;

export const PALETTE = {
  bg: '#0a0c14',
  bgDeep: '#07080f',
  grid: 'rgba(148,163,205,0.07)',
  frame: '#2b3350',
  salt: '#f4f6ff',
  saltDim: '#aab4d4',
  amber: '#ffb02e',
  amberHot: '#ffd166',
  bolt: '#ff3355',
  boltCore: '#fff1f2',
  reflected: '#ffc53d',
  cyan: '#37e0d4',
  magenta: '#ff4fd8',
  violet: '#9a6bff',
  orange: '#ff7a29',
  crimson: '#ff3355',
  teal: '#2ee6a8',
  text: '#eef1ff',
  dim: '#8b94b8',
  danger: '#ff3355',
  good: '#2ee6a8',
};

export const PLAYER = {
  radius: 13,
  speed: 305,
  hearts: 3,
  maxHearts: 5,
  invulnTime: 1.1,
  grazeRadius: 34,
};

export const PARRY = {
  arcHalf: 0.92, // radians, half-width of the mirror arc
  mirrorDist: 26,
  perfectWindow: 0.12, // 120 ms
  window: 0.26,
  cooldown: 0.42,
  reflectSpeed: 720,
};

export const CHAIN = {
  max: 8,
  decayTime: 2.6, // seconds of no scoring before the chain starts bleeding
  bleedRate: 1.6, // chain levels per second once bleeding
};

export const SCORE = {
  graze: 15,
  parry: 40,
  perfectParry: 120,
  perfectWave: 500,
  bossKill: 1500,
  rammerParry: 200,
  heartShard: 250,
};

// Wave mutators: every 3rd wave rolls one — a readable twist the banner announces.
export const MUTATORS = [
  { id: 'swift', name: 'SWIFT BOLTS', desc: 'Bolts fly 25% faster, score x1.5', boltSpeed: 1.25, spawnMul: 1, scoreMul: 1.5 },
  { id: 'dense', name: 'DENSE SKY', desc: '40% more enemies, score x1.5', boltSpeed: 1, spawnMul: 1.4, scoreMul: 1.5 },
  { id: 'glass', name: 'GLASS RAIN', desc: 'Wraiths split twice, score x1.5', boltSpeed: 1, spawnMul: 1, scoreMul: 1.5 },
];

export const SURGE = {
  streakNeeded: 3, // perfect parries in a row
  duration: 5,
  chainGainMul: 2,
};

// Boss beat table: THE GLAZIER cycles fan -> ring -> triples; below 33% HP it enrages
// (beats 25% faster, ring gap narrows, palette shifts to crimson).
export const BOSS = {
  beats: ['fan', 'ring', 'triples'],
  fanBolts: 9,
  fanSpread: 0.14,
  fanSpeed: 300,
  ringBolts: 22,
  ringSpeed: 250,
  ringGap: 0.34,
  tripleSpeed: 430,
  enrageAt: 0.33,
  enrageSpeedMul: 1.25,
};

// Per-wave composition planner targets: kind weights shift as waves climb so early waves
// teach one bolt at a time and late waves layer crossfire.
export const WAVE_PLAN = [
  { upTo: 1, weights: { lancer: 1 } },
  { upTo: 2, weights: { lancer: 0.7, fanlance: 0.3 } },
  { upTo: 3, weights: { lancer: 0.5, fanlance: 0.3, burster: 0.2 } },
  { upTo: 4, weights: { lancer: 0.4, fanlance: 0.25, burster: 0.2, needle: 0.15 } },
  { upTo: 6, weights: { lancer: 0.3, fanlance: 0.22, burster: 0.18, needle: 0.15, wraith: 0.15 } },
  { upTo: 7, weights: { lancer: 0.24, fanlance: 0.2, burster: 0.16, needle: 0.14, wraith: 0.14, orbiter: 0.12 } },
  { upTo: 99, weights: { lancer: 0.2, fanlance: 0.18, burster: 0.15, needle: 0.13, wraith: 0.13, orbiter: 0.11, rammer: 0.1 } },
];

export function planForWave(wave) {
  return WAVE_PLAN.find((p) => wave <= p.upTo) || WAVE_PLAN[WAVE_PLAN.length - 1];
}

// Score sources tracked separately so the game-over screen can show where the score came from.
export const SCORE_SOURCES = ['parry', 'graze', 'kill', 'bonus'];

// Draft synergy hints shown on upgrade cards.
export const SYNERGY = {
  wide: 'Pairs with LONG WINDOW',
  window: 'Pairs with WIDE MIRROR',
  saver: 'Pairs with GRAZE MAGNET',
  graze: 'Pairs with CHAIN SAVER',
  swift: 'Pairs with SLOW FIELD',
  heart: 'Pairs with CHAIN SAVER',
  split: 'Pairs with AMBER EDGE',
  slow: 'Pairs with SWIFT SALT',
  edge: 'Pairs with PRISM SPLIT',
};

export function isBossWave(wave) {
  return wave % 5 === 0;
}

export const UPGRADES = [
  { id: 'wide', name: 'WIDE MIRROR', desc: 'Mirror arc +24 degrees', max: 3 },
  { id: 'window', name: 'LONG WINDOW', desc: 'Perfect window +60ms', max: 3 },
  { id: 'saver', name: 'CHAIN SAVER', desc: 'A hit keeps half your chain', max: 1 },
  { id: 'graze', name: 'GRAZE MAGNET', desc: 'Graze radius +40%, graze pays x2', max: 2 },
  { id: 'swift', name: 'SWIFT SALT', desc: 'Move speed +12%', max: 3 },
  { id: 'heart', name: 'SECOND HEART', desc: '+1 max heart, heal 1', max: 2 },
  { id: 'split', name: 'PRISM SPLIT', desc: 'Reflected bolts split in two', max: 1 },
  { id: 'slow', name: 'SLOW FIELD', desc: 'Enemy bolts fly 18% slower', max: 2 },
  { id: 'edge', name: 'AMBER EDGE', desc: 'Reflected bolts deal +1 damage', max: 2 },
];

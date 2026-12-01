// Starfall Courier — config.js
// Every tunable number of the game lives here, so balancing is one file.
// The canvas is a fixed logical 960x600; CSS scales it to the window.

export const VIEW = {
  width: 960,
  height: 600,
  groundY: 548, // the courier ship's flight line
};

export const SHIP = {
  speed: 560, // px per second when a key is held
  catchRadius: 52, // how close a shard must be to count as caught
  hitRadius: 30, // how close a meteor must be to count as a hit
  width: 64,
  height: 34,
};

export const LIVES = 3;

export const SCORE = {
  shard: 10, // base points per star shard, before the combo multiplier
  comet: 150, // base points for a golden comet
  comboStep: 4, // catches per multiplier step (x2 after 4, x3 after 8, ...)
  maxMultiplier: 8,
};

export const FALL = {
  shardBaseSpeed: 130, // px/s at wave 1
  shardSpeedPerWave: 16,
  meteorBaseSpeed: 210,
  meteorSpeedPerWave: 22,
  cometSpeed: 520, // golden comets streak across fast
};

export const SPAWN = {
  shardIntervalBase: 0.78, // seconds between shard spawns at wave 1
  shardIntervalPerWave: -0.05, // spawns get denser (floor at minInterval)
  shardIntervalMin: 0.32,
  meteorChanceBase: 0.14, // share of spawns that are meteors at wave 1
  meteorChancePerWave: 0.04,
  meteorChanceMax: 0.45,
  cometEverySeconds: 26, // a golden comet shows up about this often
};

export const WAVE = {
  secondsPerWave: 22, // wave rises on the clock, so survival itself escalates
};

export const SHIELD = {
  seconds: 9, // how long a caught comet's shield lasts
};

export const INVULN = {
  seconds: 1.6, // grace period after a meteor hit
};

export const COLORS = {
  skyTop: '#0b1030',
  skyMid: '#1b1445',
  skyBottom: '#3a1c5e',
  shard: '#8ef1ff',
  shardCore: '#ffffff',
  meteor: '#8a7f8d',
  meteorCrack: '#ff7a3c',
  comet: '#ffd94a',
  cometTail: '#ff9d2e',
  shipHull: '#e8f6ff',
  shipTrim: '#37c8ff',
  shipGlow: '#6fd8ff',
  hudText: '#f4f7ff',
  hudDim: '#9fb0d8',
  danger: '#ff5d6c',
  gold: '#ffd94a',
};

export const SHOT_SEED = 1;

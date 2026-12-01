// Starfall Courier — world.js
// The game's state and rules, with no drawing and no DOM: a world is
// created from a seed, stepped with updateWorld(world, dt, input), and
// read by the renderer. Everything random comes from the world's seeded
// RNG, so the same seed replays the same sky.

import { VIEW, SHIP, LIVES, SCORE, FALL, SPAWN, WAVE, SHIELD, INVULN } from './config.js';
import { makeRng, range } from './rng.js';
import {
  playCatch,
  playComet,
  playHit,
  playShieldBlock,
  playWaveUp,
  playGameOver,
} from './audio.js';

export const STATES = {
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  OVER: 'over',
};

export function createWorld(seed) {
  const rng = makeRng(seed);
  // A fixed backdrop of twinkling stars, drawn behind everything.
  const backdrop = [];
  for (let i = 0; i < 130; i++) {
    backdrop.push({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height,
      size: 0.6 + rng() * 1.9,
      phase: rng() * Math.PI * 2,
      speed: 0.6 + rng() * 1.8,
    });
  }
  return {
    seed,
    rng,
    backdrop,
    state: STATES.TITLE,
    time: 0,
    wave: 1,
    waveClock: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    lives: LIVES,
    shieldUntil: -1,
    invulnUntil: -1,
    ship: { x: VIEW.width / 2, tilt: 0, trail: [] },
    shards: [],
    meteors: [],
    comets: [],
    particles: [],
    floaters: [],
    spawnTimer: 0.6,
    cometTimer: SPAWN.cometEverySeconds * 0.6,
    shake: 0,
    caught: 0,
    missed: 0,
    dodged: 0,
    muted: false,
    overReason: '',
  };
}

export function multiplierOf(world) {
  return Math.min(1 + Math.floor(world.combo / SCORE.comboStep), SCORE.maxMultiplier);
}

function shieldActive(world) {
  return world.time < world.shieldUntil;
}

function spawnShard(world) {
  const speed = FALL.shardBaseSpeed + FALL.shardSpeedPerWave * (world.wave - 1);
  world.shards.push({
    x: range(world.rng, 30, VIEW.width - 30),
    y: -18,
    vy: speed * range(world.rng, 0.85, 1.2),
    vx: range(world.rng, -24, 24),
    r: 13,
    rot: world.rng() * Math.PI * 2,
    vr: range(world.rng, -1.6, 1.6),
    hue: world.rng(),
    kind: 'shard',
  });
}

function spawnMeteor(world) {
  const speed = FALL.meteorBaseSpeed + FALL.meteorSpeedPerWave * (world.wave - 1);
  world.meteors.push({
    x: range(world.rng, 36, VIEW.width - 36),
    y: -30,
    vy: speed * range(world.rng, 0.9, 1.25),
    vx: range(world.rng, -30, 30),
    r: range(world.rng, 17, 26),
    rot: world.rng() * Math.PI * 2,
    vr: range(world.rng, -2.2, 2.2),
    points: rockPoints(world.rng),
    kind: 'meteor',
  });
}

// A jagged rock outline, fixed at spawn so the meteor keeps its shape.
function rockPoints(rng) {
  const points = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2;
    const radius = 0.72 + rng() * 0.4;
    points.push({ angle, radius });
  }
  return points;
}

function spawnComet(world) {
  const fromLeft = world.rng() < 0.5;
  world.comets.push({
    x: fromLeft ? -40 : VIEW.width + 40,
    y: range(world.rng, 70, 300),
    vx: (fromLeft ? 1 : -1) * FALL.cometSpeed * range(world.rng, 0.9, 1.15),
    vy: range(world.rng, 40, 110),
    r: 18,
    kind: 'comet',
  });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng() * Math.PI * 2;
    const v = speed * (0.35 + world.rng() * 0.65);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 30,
      life: 0.45 + world.rng() * 0.35,
      maxLife: 0.8,
      size: 1.5 + world.rng() * 2.5,
      color,
    });
  }
}

function floater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

function catchShard(world, shard) {
  world.combo += 1;
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  const mult = multiplierOf(world);
  const points = SCORE.shard * mult;
  world.score += points;
  world.caught += 1;
  burst(world, shard.x, shard.y, '#8ef1ff', 12, 190);
  floater(world, shard.x, shard.y - 14, `+${points}`, mult > 1 ? '#ffd94a' : '#8ef1ff');
  playCatch(world.combo);
}

function catchComet(world, comet) {
  const mult = multiplierOf(world);
  const points = SCORE.comet * mult;
  world.score += points;
  world.caught += 1;
  world.shieldUntil = world.time + SHIELD.seconds;
  burst(world, comet.x, comet.y, '#ffd94a', 26, 280);
  floater(world, comet.x, comet.y - 18, `COMET +${points}`, '#ffd94a');
  floater(world, comet.x, comet.y + 8, 'SHIELD UP', '#6fd8ff');
  playComet();
}

function hitMeteor(world, meteor) {
  if (world.time < world.invulnUntil) return;
  if (shieldActive(world)) {
    world.shieldUntil = -1;
    burst(world, meteor.x, meteor.y, '#6fd8ff', 22, 260);
    floater(world, meteor.x, meteor.y - 16, 'SHIELD BLOCK', '#6fd8ff');
    playShieldBlock();
    world.invulnUntil = world.time + 0.8;
    return;
  }
  world.lives -= 1;
  world.combo = 0;
  world.shake = 14;
  burst(world, meteor.x, meteor.y, '#ff7a3c', 30, 320);
  burst(world, world.ship.x, VIEW.groundY, '#ff5d6c', 18, 240);
  playHit();
  world.invulnUntil = world.time + INVULN.seconds;
  if (world.lives <= 0) {
    world.lives = 0;
    world.state = STATES.OVER;
    world.overReason = 'The void took the last ship.';
    playGameOver();
  }
}

function dropCombo(world, shard) {
  if (world.combo > 0) {
    floater(world, shard.x, VIEW.height - 46, 'COMBO LOST', '#ff5d6c');
  }
  world.combo = 0;
  world.missed += 1;
}

function stepSpawning(world, dt) {
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    const interval = Math.max(
      SPAWN.shardIntervalMin,
      SPAWN.shardIntervalBase + SPAWN.shardIntervalPerWave * (world.wave - 1),
    );
    world.spawnTimer = interval * range(world.rng, 0.8, 1.25);
    const meteorChance = Math.min(
      SPAWN.meteorChanceMax,
      SPAWN.meteorChanceBase + SPAWN.meteorChancePerWave * (world.wave - 1),
    );
    if (world.rng() < meteorChance) spawnMeteor(world);
    else spawnShard(world);
  }
  world.cometTimer -= dt;
  if (world.cometTimer <= 0) {
    spawnComet(world);
    world.cometTimer = SPAWN.cometEverySeconds * range(world.rng, 0.8, 1.3);
  }
}

function stepShip(world, dt, input) {
  const ship = world.ship;
  const dir = input.steerDirection();
  const target = input.mouseTargetX();
  const before = ship.x;
  if (dir !== 0) {
    ship.x += dir * SHIP.speed * dt;
    input.clearMouse();
  } else if (target !== null) {
    const diff = target - ship.x;
    const step = SHIP.speed * 1.25 * dt;
    ship.x += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
  }
  ship.x = Math.max(SHIP.width / 2, Math.min(VIEW.width - SHIP.width / 2, ship.x));
  const velocity = (ship.x - before) / Math.max(dt, 0.0001);
  ship.tilt += (Math.max(-1, Math.min(1, velocity / SHIP.speed)) * 0.35 - ship.tilt) * Math.min(1, dt * 12);
  ship.trail.unshift({ x: ship.x, y: VIEW.groundY + 8 });
  if (ship.trail.length > 14) ship.trail.pop();
}

function stepEntities(world, dt) {
  const shipX = world.ship.x;
  const shipY = VIEW.groundY;
  for (const shard of world.shards) {
    shard.y += shard.vy * dt;
    shard.x += shard.vx * dt + Math.sin(world.time * 2 + shard.rot) * 12 * dt;
    shard.rot += shard.vr * dt;
  }
  for (const meteor of world.meteors) {
    meteor.y += meteor.vy * dt;
    meteor.x += meteor.vx * dt;
    meteor.rot += meteor.vr * dt;
  }
  for (const comet of world.comets) {
    comet.x += comet.vx * dt;
    comet.y += comet.vy * dt;
  }
  // Shards: caught by the ship, or missed at the bottom.
  world.shards = world.shards.filter((shard) => {
    const dx = shard.x - shipX;
    const dy = shard.y - shipY;
    if (dx * dx + dy * dy < SHIP.catchRadius * SHIP.catchRadius) {
      catchShard(world, shard);
      return false;
    }
    if (shard.y > VIEW.height + 24) {
      dropCombo(world, shard);
      return false;
    }
    return true;
  });
  // Meteors: a hit costs a life (or the shield); dodged ones just pass.
  world.meteors = world.meteors.filter((meteor) => {
    const dx = meteor.x - shipX;
    const dy = meteor.y - shipY;
    if (dx * dx + dy * dy < (meteor.r + SHIP.hitRadius) * (meteor.r + SHIP.hitRadius) * 0.55) {
      hitMeteor(world, meteor);
      return false;
    }
    if (meteor.y > VIEW.height + 40) {
      world.dodged += 1;
      return false;
    }
    return true;
  });
  // Golden comets streak across; catching one pays big and shields.
  world.comets = world.comets.filter((comet) => {
    const dx = comet.x - shipX;
    const dy = comet.y - shipY;
    if (dx * dx + dy * dy < 62 * 62) {
      catchComet(world, comet);
      return false;
    }
    if (comet.x < -80 || comet.x > VIEW.width + 80 || comet.y > VIEW.height + 60) return false;
    return true;
  });
}

function stepParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) {
    f.y -= 42 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

function stepWave(world, dt) {
  world.waveClock += dt;
  if (world.waveClock >= WAVE.secondsPerWave) {
    world.waveClock -= WAVE.secondsPerWave;
    world.wave += 1;
    floater(world, VIEW.width / 2, 190, `WAVE ${world.wave}`, '#ffd94a');
    playWaveUp();
  }
}

export function updateWorld(world, dt, input) {
  if (world.state !== STATES.PLAYING) return;
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 34);
  stepWave(world, dt);
  stepSpawning(world, dt);
  stepShip(world, dt, input);
  stepEntities(world, dt);
  stepParticles(world, dt);
}

// Ambient drift for the title screen: shards fall, nothing is scored.
export function updateAmbient(world, dt) {
  world.time += dt;
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    world.spawnTimer = 0.7;
    spawnShard(world);
  }
  for (const shard of world.shards) {
    shard.y += shard.vy * dt * 0.6;
    shard.rot += shard.vr * dt;
  }
  world.shards = world.shards.filter((s) => s.y < VIEW.height + 24);
  stepParticles(world, dt);
}

export function startGame(world) {
  const fresh = createWorld((world.seed + 7919) >>> 0);
  // Keep the backdrop so the title-to-game transition does not flicker.
  fresh.backdrop = world.backdrop;
  Object.assign(world, fresh);
  world.state = STATES.PLAYING;
}

export function resetToTitle(world) {
  const fresh = createWorld(world.seed);
  Object.assign(world, fresh);
  world.state = STATES.TITLE;
}

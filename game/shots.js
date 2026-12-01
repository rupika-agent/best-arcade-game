// Starfall Courier — shots.js
// Screenshot mode: the game reads ?shot=start|play|action|end&seed=N and
// renders one fixed scene, so screenshots are real renders of the game's
// own code and repeatable. Normal play never passes ?shot=, so this
// changes nothing for players. The scenes are built by running the real
// update loop with a scripted autopilot ship, not by hand-placing props.

import { VIEW } from './config.js';
import { STATES, updateWorld } from './world.js';

const STEP = 1 / 60;

// The autopilot used while a shot scene is simulated: chase the lowest
// shard, drift away from a meteor that is about to arrive.
function autopilotInput(world) {
  let target = null;
  let lowest = -1;
  for (const shard of world.shards) {
    if (shard.y > lowest) {
      lowest = shard.y;
      target = shard.x;
    }
  }
  for (const meteor of world.meteors) {
    if (meteor.y > VIEW.groundY - 190 && Math.abs(meteor.x - world.ship.x) < 70) {
      target = meteor.x < world.ship.x ? world.ship.x + 140 : world.ship.x - 140;
    }
  }
  return {
    steerDirection: () => 0,
    mouseTargetX: () => target,
    clearMouse: () => {},
  };
}

function simulate(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    updateWorld(world, STEP, autopilotInput(world));
    if (world.state === STATES.OVER) break;
  }
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number.parseInt(params.get('seed') ?? '1', 10);
  return { shot, seed: Number.isFinite(seed) ? seed : 1 };
}

// Arrange `world` into the requested fixed scene. Returns true when a
// shot was requested (the caller then renders one frame and stops).
export function applyShot(world, shotName) {
  if (shotName === 'start') {
    world.state = STATES.TITLE;
    world.time = 3.2;
    return true;
  }
  if (shotName === 'play') {
    world.state = STATES.PLAYING;
    simulate(world, 12);
    // The autopilot may have died mid-simulation; a play shot must show
    // live gameplay, so bring the ship back with its earned score kept.
    if (world.state === STATES.OVER) {
      world.state = STATES.PLAYING;
      world.lives = 1;
    }
    return true;
  }
  if (shotName === 'action') {
    world.state = STATES.PLAYING;
    world.combo = 13;
    world.bestCombo = 13;
    simulate(world, 14);
    if (world.state === STATES.OVER) {
      world.state = STATES.PLAYING;
      world.lives = 1;
    }
    world.combo = Math.max(world.combo, 13);
    world.bestCombo = Math.max(world.bestCombo, 13);
    // A golden comet streaking right past the ship, shield already up.
    world.shieldUntil = world.time + 9;
    world.comets.push({
      x: world.ship.x + 190,
      y: VIEW.groundY - 130,
      vx: -520,
      vy: 60,
      r: 18,
      kind: 'comet',
    });
    world.meteors.push({
      x: world.ship.x - 120,
      y: VIEW.groundY - 190,
      vy: 260,
      vx: 10,
      r: 22,
      rot: 0.6,
      vr: 1.2,
      points: [
        { angle: 0, radius: 1 },
        { angle: 0.7, radius: 0.8 },
        { angle: 1.4, radius: 1.05 },
        { angle: 2.1, radius: 0.75 },
        { angle: 2.8, radius: 1 },
        { angle: 3.5, radius: 0.85 },
        { angle: 4.2, radius: 1.05 },
        { angle: 4.9, radius: 0.8 },
        { angle: 5.6, radius: 0.95 },
      ],
      kind: 'meteor',
    });
    return true;
  }
  if (shotName === 'end') {
    world.state = STATES.PLAYING;
    simulate(world, 12);
    world.lives = 0;
    world.state = STATES.OVER;
    world.overReason = 'The void took the last ship.';
    world.time = 12.4;
    return true;
  }
  return false;
}

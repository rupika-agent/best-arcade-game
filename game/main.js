// Starfall Courier — main.js
// Bootstrap and the game loop. Wires the canvas, input, world, renderer
// and audio together; owns the state machine (title -> playing -> paused
// -> game over -> restart) and the screenshot path (?shot=... renders
// one frozen frame and stops, so a headless browser can capture it).

import { VIEW } from './config.js';
import { createWorld, updateWorld, updateAmbient, startGame, resetToTitle, STATES } from './world.js';
import { drawScene } from './render.js';
import { createInput } from './input.js';
import { unlockAudio, toggleMute, playStart } from './audio.js';
import { shotFromUrl, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const shot = shotFromUrl();
const seed = shot ? shot.seed : (Date.now() % 2147483647);
const world = createWorld(seed);
const input = createInput(canvas);

input.handlers.onStart = () => {
  unlockAudio();
  if (world.state === STATES.TITLE) {
    startGame(world);
    playStart();
  }
};
input.handlers.onPause = () => {
  if (world.state === STATES.PLAYING) world.state = STATES.PAUSED;
  else if (world.state === STATES.PAUSED) world.state = STATES.PLAYING;
};
input.handlers.onRestart = () => {
  unlockAudio();
  if (world.state === STATES.OVER || world.state === STATES.PAUSED) {
    startGame(world);
    playStart();
  }
};
input.handlers.onMute = () => {
  world.muted = toggleMute();
};

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 1 / 30);
  lastTime = now;
  if (world.state === STATES.PLAYING) updateWorld(world, dt, input);
  else if (world.state === STATES.TITLE) updateAmbient(world, dt);
  else if (world.state === STATES.OVER) world.time += dt;
  drawScene(ctx, world);
  requestAnimationFrame(frame);
}

if (shot && applyShot(world, shot.shot)) {
  // Screenshot mode: one frozen render, no loop, no audio.
  document.title = `Starfall Courier — shot:${shot.shot}`;
  drawScene(ctx, world);
} else {
  requestAnimationFrame(frame);
}

// A tiny hook for headless checks: the page is ready once this is set.
window.__starfallReady = true;

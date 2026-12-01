// Starfall Courier — input.js
// Keyboard and mouse, both driving the same ship. Keys are tracked as a
// held set so left+right cancels cleanly; the mouse sets a target x the
// ship chases. Callbacks keep this file free of game rules: the game
// decides what "start", "pause" and "restart" mean.

export function createInput(canvas) {
  const held = new Set();
  const handlers = {
    onStart: () => {},
    onPause: () => {},
    onRestart: () => {},
    onMute: () => {},
  };
  let mouseX = null;
  let mouseActive = false;

  function keyDown(event) {
    const code = event.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(code);
    if (code === 'Enter' || code === 'Space') handlers.onStart();
    if (code === 'KeyP') handlers.onPause();
    if (code === 'KeyR') handlers.onRestart();
    if (code === 'KeyM') handlers.onMute();
  }

  function keyUp(event) {
    held.delete(event.code);
  }

  function pointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    mouseX = (event.clientX - rect.left) * scaleX;
    mouseActive = true;
  }

  function pointerDown(event) {
    pointerMove(event);
    handlers.onStart();
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('blur', () => held.clear());

  return {
    handlers,
    // -1, 0 or +1 from the keys currently held.
    steerDirection() {
      const left = held.has('ArrowLeft') || held.has('KeyA');
      const right = held.has('ArrowRight') || held.has('KeyD');
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    // The mouse target, or null when the mouse has not moved yet.
    mouseTargetX() {
      return mouseActive ? mouseX : null;
    },
    clearMouse() {
      mouseActive = false;
      mouseX = null;
    },
  };
}

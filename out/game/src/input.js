// SALT MIRROR — keyboard and mouse input, translated into one intent object the world reads each step.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    moveX: 0,
    moveY: 0,
    aimX: 640,
    aimY: 300,
    parry: false,
    parryPressed: false,
    shatter: false,
    shatterPressed: false,
    pausePressed: false,
    restartPressed: false,
    mutePressed: false,
    confirmPressed: false,
    pick: -1,
    anyPressed: false,
  };
  let parryHeld = false;
  let shatterHeld = false;

  function toGame(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (ev) => {
    const p = toGame(ev);
    input.aimX = p.x;
    input.aimY = p.y;
  });
  canvas.addEventListener('mousedown', (ev) => {
    const p = toGame(ev);
    input.aimX = p.x;
    input.aimY = p.y;
    if (ev.button === 0) parryHeld = true;
    if (ev.button === 2) shatterHeld = true;
    input.anyPressed = true;
  });
  window.addEventListener('mouseup', (ev) => {
    if (ev.button === 0) parryHeld = false;
    if (ev.button === 2) shatterHeld = false;
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  window.addEventListener('keydown', (ev) => {
    const code = ev.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) ev.preventDefault();
    if (!keys.has(code)) {
      input.anyPressed = true;
      if (code === 'KeyP' || code === 'Escape') input.pausePressed = true;
      if (code === 'KeyR') input.restartPressed = true;
      if (code === 'KeyM') input.mutePressed = true;
      if (code === 'Enter') input.confirmPressed = true;
      if (code === 'Digit1') input.pick = 0;
      if (code === 'Digit2') input.pick = 1;
      if (code === 'Digit3') input.pick = 2;
    }
    keys.add(code);
  });
  window.addEventListener('keyup', (ev) => keys.delete(ev.code));

  input.poll = function poll() {
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');
    const up = keys.has('KeyW') || keys.has('ArrowUp');
    const down = keys.has('KeyS') || keys.has('ArrowDown');
    input.moveX = (right ? 1 : 0) - (left ? 1 : 0);
    input.moveY = (down ? 1 : 0) - (up ? 1 : 0);
    const parryNow = parryHeld || keys.has('Space');
    input.parryPressed = parryNow && !input.parry;
    input.parry = parryNow;
    const shatterNow = shatterHeld || keys.has('KeyX');
    input.shatterPressed = shatterNow && !input.shatter;
    input.shatter = shatterNow;
  };

  input.endFrame = function endFrame() {
    input.pausePressed = false;
    input.restartPressed = false;
    input.mutePressed = false;
    input.confirmPressed = false;
    input.anyPressed = false;
    input.pick = -1;
  };

  return input;
}

// A scripted intent with the same shape, used by the autopilot and screenshot staging.
export function blankIntent() {
  return {
    moveX: 0, moveY: 0, aimX: 640, aimY: 300,
    parry: false, parryPressed: false, shatter: false, shatterPressed: false,
    pausePressed: false, restartPressed: false, mutePressed: false,
    confirmPressed: false, pick: -1, anyPressed: false,
    poll() {}, endFrame() {},
  };
}

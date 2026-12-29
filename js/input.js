const PREVENT_DEFAULT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

export function createInput(canvas = null, screenToWorld = null) {
  const pressed = new Set();
  const pointer = { x: 0, y: 0, active: false };

  function onKeyDown(e) {
    if (PREVENT_DEFAULT_KEYS.has(e.code)) {
      e.preventDefault();
    }
    pressed.add(e.code);
  }

  function onKeyUp(e) {
    pressed.delete(e.code);
  }

  function onPointerMove(e) {
    if (!screenToWorld) return;
    const worldPos = screenToWorld(e.clientX, e.clientY);
    pointer.x = worldPos.x;
    pointer.y = worldPos.y;
    pointer.active = true;
  }

  function onPointerLeave() {
    pointer.active = false;
  }

  function onBlur() {
    pressed.clear();
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  if (canvas) {
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
  }

  return {
    isDown(code) {
      return pressed.has(code);
    },
    getThrottle() {
      let throttle = 0;
      if (pressed.has('ArrowUp') || pressed.has('KeyW')) throttle += 1;
      if (pressed.has('ArrowDown') || pressed.has('KeyS')) throttle -= 1;
      return throttle;
    },
    getTurn() {
      let turn = 0;
      if (pressed.has('ArrowLeft') || pressed.has('KeyA')) turn -= 1;
      if (pressed.has('ArrowRight') || pressed.has('KeyD')) turn += 1;
      return turn;
    },
    getTurretTurn() {
      let turn = 0;
      if (pressed.has('KeyQ')) turn -= 1;
      if (pressed.has('KeyE')) turn += 1;
      return turn;
    },
    getPointer() {
      return pointer.active ? { x: pointer.x, y: pointer.y } : null;
    },
    getMoveVector() {
      let x = 0;
      let y = 0;
      if (pressed.has('ArrowLeft') || pressed.has('KeyA')) x -= 1;
      if (pressed.has('ArrowRight') || pressed.has('KeyD')) x += 1;
      if (pressed.has('ArrowUp') || pressed.has('KeyW')) y -= 1;
      if (pressed.has('ArrowDown') || pressed.has('KeyS')) y += 1;

      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.SQRT2;
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      if (canvas) {
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerleave', onPointerLeave);
      }
    },
  };
}

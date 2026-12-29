const PREVENT_DEFAULT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

export function createInput() {
  const pressed = new Set();

  function onKeyDown(e) {
    if (PREVENT_DEFAULT_KEYS.has(e.code)) {
      e.preventDefault();
    }
    pressed.add(e.code);
  }

  function onKeyUp(e) {
    pressed.delete(e.code);
  }

  function onBlur() {
    pressed.clear();
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  return {
    isDown(code) {
      return pressed.has(code);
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
    },
  };
}

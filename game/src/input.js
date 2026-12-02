// Keyboard and mouse, read once a frame: flip is an edge (pressed this
// frame), pause and restart are edges too, held keys are for the title screen.
export function createInput(canvas) {
  const keys = new Set();
  const pressedKeys = new Set();
  let mouseFired = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    pressedKeys.add(event.code);
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'ArrowDown') {
      event.preventDefault();
    }
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function onPointerDown(event) {
    event.preventDefault();
    mouseFired = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    held(code) {
      return keys.has(code);
    },
    pressed(code) {
      return pressedKeys.has(code);
    },
    /** Space, ArrowUp, ArrowDown or a click/tap: the one flip button. */
    flipPressed() {
      return pressedKeys.has('Space') || pressedKeys.has('ArrowUp') || pressedKeys.has('ArrowDown') || mouseFired;
    },
    mouseFired() {
      return mouseFired;
    },
    endFrame() {
      pressedKeys.clear();
      mouseFired = false;
    },
  };
}

// Keyboard and pointer input. Held keys steer the gardener; one-shot presses
// (confirm, pause, tool keys) are queued as flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SELL = 4;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SELL = new Set(['KeyX']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  let toolKey = null; // last tool/crop key pressed, e.g. '1'..'6', 'c', 'h', 'b'
  let click = null; // { x, y } in logical 1280x720 coordinates, consumed once
  let hover = { x: -1, y: -1 };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (SELL.has(event.code)) { if (!event.repeat) actions |= ACTION_SELL; }
    else if (MUTE.has(event.code)) { if (!event.repeat) toolKey = 'mute'; }
    else if (event.code === 'KeyC') { if (!event.repeat) toolKey = 'can'; }
    else if (event.code === 'KeyH') { if (!event.repeat) toolKey = 'hoe'; }
    else if (event.code === 'KeyB') { if (!event.repeat) toolKey = 'basket'; }
    else if (/^Digit[1-6]$/.test(event.code)) { if (!event.repeat) toolKey = event.code.slice(5); }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => { up = down = left = right = false; });

  canvas.addEventListener('pointerdown', (event) => {
    click = toLogical(event);
  });
  canvas.addEventListener('pointermove', (event) => {
    hover = toLogical(event);
  });
  canvas.addEventListener('pointerleave', () => { hover = { x: -1, y: -1 }; });

  return {
    /** Steering direction as { x, y }, each -1, 0 or 1. */
    steer() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last tool/crop key pressed since the last call, or null. */
    takeToolKey() {
      const k = toolKey;
      toolKey = null;
      return k;
    },
    /** The last pointer click since the last call, or null. */
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    hover() { return hover; },
  };
}

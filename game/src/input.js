// Input: keyboard and mouse, one place. Keys are read as a held set; clicks
// and one-shot actions are queued and taken once per frame by the loop.
export const ACTION_CONFIRM = 1;
export const ACTION_MAP = 2;
export const ACTION_SCAN = 4;
export const ACTION_ONE = 8;
export const ACTION_TWO = 16;
export const ACTION_JUMP = 32;
export const ACTION_DOCK = 64;
export const ACTION_THREE = 128;

export function createInput(canvas) {
  const keys = new Set();
  const queue = [];
  let mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

  function keyAction(code) {
    if (code === 'Space' || code === 'Enter') return ACTION_CONFIRM;
    if (code === 'KeyM' || code === 'Escape' || code === 'Tab') return ACTION_MAP;
    if (code === 'KeyS') return ACTION_SCAN;
    if (code === 'KeyJ') return ACTION_JUMP;
    if (code === 'KeyE') return ACTION_DOCK;
    if (code === 'Digit1' || code === 'Numpad1') return ACTION_ONE;
    if (code === 'Digit2' || code === 'Numpad2') return ACTION_TWO;
    if (code === 'Digit3' || code === 'Numpad3') return ACTION_THREE;
    return 0;
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
    if (!e.repeat) {
      const a = keyAction(e.code);
      if (a) queue.push(a);
    }
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 1280;
    mouse.y = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.clickX = ((e.clientX - r.left) / r.width) * 1280;
    mouse.clickY = ((e.clientY - r.top) / r.height) * 720;
    mouse.clicked = true;
  });

  function thrustVector() {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
    // Down is arrows only: S is the scan key, never thrust.
    if (keys.has('ArrowDown')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  return {
    thrustVector,
    scanning: () => keys.has('KeyS'),
    takeActions() {
      let out = 0;
      while (queue.length) out |= queue.shift();
      return out;
    },
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
    mouse: () => ({ x: mouse.x, y: mouse.y }),
  };
}

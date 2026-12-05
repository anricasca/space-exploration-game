// Voidfarer v2 — keyboard + mouse. One object, read fresh every frame by the
// loop: held keys, the mouse position in canvas pixels, and clicks (edge).
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_LOG = 'log';
export const ACTION_MAP = 'map';
export const ACTION_FACTIONS = 'factions';

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    up: false, down: false, left: false, right: false,
    scan: false, mine: false, fire: false,
    aimX: undefined, aimY: undefined,
    mouseX: 0, mouseY: 0,
    clicked: false, clickX: 0, clickY: 0,
    pressed: new Set(),
  };

  function keyName(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!e.repeat) input.pressed.add(k);
    keys.add(k);
    sync();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(keyName(e));
    sync();
  });
  window.addEventListener('blur', () => { keys.clear(); sync(); });

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.clicked = true;
    input.clickX = ((e.clientX - r.left) / r.width) * canvas.width;
    input.clickY = ((e.clientY - r.top) / r.height) * canvas.height;
    input.fire = true;
    if (e.button === 0) e.preventDefault();
  });
  window.addEventListener('mouseup', () => { input.fire = false; });

  function sync() {
    input.up = keys.has('w') || keys.has('arrowup');
    input.down = keys.has('s') || keys.has('arrowdown');
    input.left = keys.has('a') || keys.has('arrowleft');
    input.right = keys.has('d') || keys.has('arrowright');
    input.scan = keys.has('e');
    input.mine = keys.has('m');
    if (keys.has(' ')) input.fire = true;
  }

  // Edge-triggered keys, consumed by the loop once per frame.
  input.consume = (name) => {
    if (input.pressed.has(name)) { input.pressed.delete(name); return true; }
    return false;
  };
  input.consumeClick = () => {
    if (input.clicked) { input.clicked = false; return { x: input.clickX, y: input.clickY }; }
    return null;
  };
  input.endFrame = () => { input.pressed.clear(); };
  return input;
}

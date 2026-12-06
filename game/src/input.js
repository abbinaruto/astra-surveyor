// ASTRA SURVEYOR — input.js
// One job: keyboard and mouse state, nothing else. The game reads keys and
// clicks from here; this file never touches game state.

export function makeInput() {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered: consumed by the game each frame
  const clicks = []; // {x, y} in canvas coordinates
  let onKey = null;
  let onClick = null;

  function keyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!keys.has(e.code)) pressed.add(e.code);
    keys.add(e.code);
    if (onKey) onKey(e.code);
  }
  function keyUp(e) {
    keys.delete(e.code);
  }
  function mouseDown(e) {
    const rect = e.target.getBoundingClientRect();
    clicks.push({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    if (onClick) onClick(clicks[clicks.length - 1]);
  }

  return {
    keys,
    pressed,
    clicks,
    attach(canvas) {
      window.addEventListener('keydown', keyDown);
      window.addEventListener('keyup', keyUp);
      canvas.addEventListener('mousedown', mouseDown);
    },
    setKeyHandler(fn) { onKey = fn; },
    setClickHandler(fn) { onClick = fn; },
    endFrame() {
      pressed.clear();
      clicks.length = 0;
    },
  };
}

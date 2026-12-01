// Keyboard and mouse input. Held keys steer the gardener; one-shot presses
// (tools, seeds, day end, shop) are queued as flags and taken once by the
// loop. Mouse position is tracked in logical 1280x720 coordinates, and a
// click is reported once with its position.

import { FIELD } from './config.js';

export const ACT = {
  confirm: 1, pause: 2, mute: 4, endDay: 8, shop: 16, interact: 32,
  nextSeed: 64, prevSeed: 128, deliver: 256, help: 512, restart: 1024,
};

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);

export function createInput(canvas) {
  const held = { left: false, right: false, up: false, down: false };
  let actions = 0;
  let toolPick = -1;
  let click = null;
  let mouse = { x: FIELD.width / 2, y: FIELD.height / 2, down: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = rect.left + (rect.width - FIELD.width * scale) / 2;
    const oy = rect.top + (rect.height - FIELD.height * scale) / 2;
    return { x: (event.clientX - ox) / scale, y: (event.clientY - oy) / scale };
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) held.left = true;
    else if (RIGHT.has(event.code)) held.right = true;
    else if (UP.has(event.code)) held.up = true;
    else if (DOWN.has(event.code)) held.down = true;
    else if (!event.repeat) {
      if (event.code === 'Enter' || event.code === 'Space') actions |= ACT.confirm | ACT.interact;
      else if (event.code === 'KeyE') actions |= ACT.interact;
      else if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACT.pause;
      else if (event.code === 'KeyM') actions |= ACT.mute;
      else if (event.code === 'KeyN') actions |= ACT.endDay;
      else if (event.code === 'KeyB') actions |= ACT.shop;
      else if (event.code === 'KeyC') actions |= ACT.deliver;
      else if (event.code === 'KeyH') actions |= ACT.help;
      else if (event.code === 'KeyR') actions |= ACT.restart;
      else if (event.code === 'Tab' || event.code === 'KeyQ') actions |= ACT.nextSeed;
      else if (event.code === 'Digit1') toolPick = 0;
      else if (event.code === 'Digit2') toolPick = 1;
      else if (event.code === 'Digit3') toolPick = 2;
      else if (event.code === 'Digit4') toolPick = 3;
      else if (event.code === 'Digit5') toolPick = 4;
      else return;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) held.left = false;
    else if (RIGHT.has(event.code)) held.right = false;
    else if (UP.has(event.code)) held.up = false;
    else if (DOWN.has(event.code)) held.down = false;
  });
  window.addEventListener('blur', () => {
    held.left = held.right = held.up = held.down = false;
    mouse.down = false;
  });
  canvas.addEventListener('pointermove', (event) => { mouse = { ...toLogical(event), down: mouse.down }; });
  canvas.addEventListener('pointerdown', (event) => {
    mouse = { ...toLogical(event), down: true };
    click = { x: mouse.x, y: mouse.y };
  });
  canvas.addEventListener('pointerup', () => { mouse.down = false; });

  return {
    move() {
      return { x: (held.right ? 1 : 0) - (held.left ? 1 : 0), y: (held.down ? 1 : 0) - (held.up ? 1 : 0) };
    },
    takeActions() { const taken = actions; actions = 0; return taken; },
    takeToolPick() { const taken = toolPick; toolPick = -1; return taken; },
    takeClick() { const taken = click; click = null; return taken; },
    mouse() { return mouse; },
  };
}

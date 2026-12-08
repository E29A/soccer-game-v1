// Keyboard and mouse: WASD/arrows move, mouse aims, click passes, right-click shoots.
import { VIEW } from './config.js';

export function createInput(canvas) {
  const input = {
    keys: new Set(), mouse: { x: VIEW.w * 0.72, y: VIEW.h * 0.5, down: false },
    passPressed: false, shootPressed: false, switchPressed: false,
    pressHeld: false, restartPressed: false, pausePressed: false, anyGesture: false,
  };
  const toView = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * VIEW.w, y: ((e.clientY - r.top) / r.height) * VIEW.h };
  };
  canvas.addEventListener('mousemove', (e) => { Object.assign(input.mouse, toView(e)); });
  canvas.addEventListener('mousedown', (e) => {
    Object.assign(input.mouse, toView(e)); input.anyGesture = true;
    if (e.button === 0) { input.mouse.down = true; input.passPressed = true; }
    if (e.button === 2) input.shootPressed = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ([' ', 'tab', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (e.repeat) return;
    input.keys.add(k); input.anyGesture = true;
    if (k === 'e' || k === 'j') input.passPressed = true;
    if (k === 'q' || k === 'k') input.shootPressed = true;
    if (k === 'tab' || k === 'c') input.switchPressed = true;
    if (k === 'r') input.restartPressed = true;
    if (k === 'p' || k === 'escape') input.pausePressed = true;
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  return input;
}

export function moveVector(input) {
  let x = 0, y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  const m = Math.hypot(x, y);
  return m ? { x: x / m, y: y / m } : { x: 0, y: 0 };
}
export function isSprinting(input) { return input.keys.has('shift'); }
export function isPressing(input) { return input.keys.has(' '); }
export function consumePresses(input) {
  const out = {
    pass: input.passPressed, shoot: input.shootPressed, switchPlayer: input.switchPressed,
    restart: input.restartPressed, pause: input.pausePressed,
  };
  input.passPressed = input.shootPressed = input.switchPressed = false;
  input.restartPressed = input.pausePressed = false;
  return out;
}

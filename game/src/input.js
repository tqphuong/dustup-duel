// Dustup Duel — keyboard input.
// Tracks which keys are held down and which were just pressed this frame.
// p1() and p2() translate the raw keys into per-fighter control objects with
// edge-triggered attack/jump presses (held keys never auto-repeat a punch).

const held = new Set();
const pressed = new Set();

const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], block: ['KeyS'],
  punch: ['KeyF'], kick: ['KeyG'], special: ['KeyH'],
};
const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], block: ['ArrowDown'],
  punch: ['Comma'], kick: ['Period'], special: ['Slash'],
};

function anyHeld(codes) { return codes.some((c) => held.has(c)); }
function anyPressed(codes) { return codes.some((c) => pressed.has(c)); }

function controlsFor(map) {
  return {
    left: anyHeld(map.left),
    right: anyHeld(map.right),
    jump: anyPressed(map.jump),
    block: anyHeld(map.block),
    punch: anyPressed(map.punch),
    kick: anyPressed(map.kick),
    special: anyPressed(map.special),
  };
}

export function p1() { return controlsFor(P1_KEYS); }
export function p2() { return controlsFor(P2_KEYS); }

// Called once per animation frame, after the match has consumed the presses.
export function endFrame() { pressed.clear(); }

export function installInput() {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    held.add(e.code);
    pressed.add(e.code);
    // Keep the page from scrolling on arrows / space while fighting.
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
  // Enter (or a click on the canvas) starts the match and rematches.
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Enter' || e.code === 'NumpadEnter') pressed.add('__start__');
  });
  window.addEventListener('pointerdown', () => pressed.add('__start__'));
}

export function startPressed() { return pressed.has('__start__'); }

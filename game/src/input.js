// Ember Clash — input.js
// One clear job: turn raw keyboard and mouse events into the two fighters'
// intents, and report clicks on the menu buttons. The game reads only this
// module for input, so remapping a key touches one table.
//
// Player 1 (left hand): A/D move, W jump, S block, F jab, G slash, H sweep,
// T uppercut, R fireball.  Player 2 (right hand): arrows move/jump/block,
// Comma jab, Period slash, Slash sweep, Shift uppercut, Quote fireball —
// plus N/M as alternates for the attack keys, for keyboards where the
// punctuation row is awkward. Enter starts, M mutes, Esc goes back.

export const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  jab: ['KeyF'],
  slash: ['KeyG'],
  sweep: ['KeyH'],
  uppercut: ['KeyT'],
  projectile: ['KeyR'],
};

export const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  jab: ['Comma', 'KeyN'],
  slash: ['Period', 'KeyM'],
  sweep: ['Slash'],
  uppercut: ['ShiftRight', 'ShiftLeft'],
  projectile: ['Quote'],
};

/** Fresh, empty intent for one fighter: held directions and pressed attacks. */
export function emptyIntent() {
  return {
    left: false, right: false, jump: false, block: false,
    jab: false, slash: false, sweep: false, uppercut: false, projectile: false,
  };
}

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set(); // currently held physical codes
    this.pressed = new Set(); // codes pressed since the last poll
    this.mouse = { x: 0, y: 0, clicked: false, clickedX: 0, clickedY: 0 };
    this.onKey = null; // (code) => void, for menu shortcuts like Enter
    this.onClick = null; // (x, y) => void, for menu buttons

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.down.add(event.code);
      this.pressed.add(event.code);
      if (this.onKey) this.onKey(event.code);
      // Arrows and space scroll the page; the game owns them.
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    });
    window.addEventListener('keyup', (event) => {
      this.down.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.down.clear();
      this.pressed.clear();
    });
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    });
    canvas.addEventListener('click', (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) * (canvas.width / rect.width);
      const y = (event.clientY - rect.top) * (canvas.height / rect.height);
      this.mouse.clicked = true;
      this.mouse.clickedX = x;
      this.mouse.clickedY = y;
      if (this.onClick) this.onClick(x, y);
    });
  }

  /** Build one fighter's intent from the current key state. */
  intentFor(mapping) {
    const intent = emptyIntent();
    const held = (codes) => codes.some((code) => this.down.has(code));
    const hit = (codes) => codes.some((code) => this.pressed.has(code));
    intent.left = held(mapping.left);
    intent.right = held(mapping.right);
    intent.jump = hit(mapping.jump);
    intent.block = held(mapping.block);
    intent.jab = hit(mapping.jab);
    intent.slash = hit(mapping.slash);
    intent.sweep = hit(mapping.sweep);
    intent.uppercut = hit(mapping.uppercut);
    intent.projectile = hit(mapping.projectile);
    return intent;
  }

  /** Clear the edge-triggered presses after the game has read them. */
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }

  /** Was `code` pressed since the last poll (menu shortcuts)? */
  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** Inject a scripted intent (screenshot scenes and the demo autopilot). */
  static scripted(overrides) {
    return { ...emptyIntent(), ...overrides };
  }
}

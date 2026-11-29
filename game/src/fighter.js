// Ember Clash — fighter.js
// One clear job: one fighter's body, state machine and moves. A fighter is a
// position, a facing, a health bar and a state: idle, walk, jump, crouch,
// block, attack (with startup / active / recovery), hitstun, blockstun or
// down. Nothing here knows about the other fighter — combat.js resolves hits.

import { ARENA, FLOOR_Y, GRAVITY } from './config.js';

export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  CROUCH: 'crouch',
  BLOCK: 'block',
  ATTACK: 'attack',
  HITSTUN: 'hitstun',
  BLOCKSTUN: 'blockstun',
  DOWN: 'down',
  WIN: 'win',
};

export class Fighter {
  constructor(def, side, x) {
    this.def = def;
    this.side = side; // 1 for the left fighter, 2 for the right
    this.x = x;
    this.y = FLOOR_Y; // feet on the floor
    this.vx = 0;
    this.vy = 0;
    this.facing = side === 1 ? 1 : -1;
    this.hp = def.hp;
    this.maxHp = def.hp;
    this.displayHp = def.hp; // lagging bar value the HUD drains through
    this.meter = 0; // 0..100; a full meter super-charges the next projectile
    this.state = STATE.IDLE;
    this.stateTime = 0; // seconds in the current state
    this.attack = null; // active move definition, while attacking
    this.attackPhase = null; // 'startup' | 'active' | 'recovery'
    this.attackHasHit = false; // one hit per swing
    this.onGround = true;
    this.roundsWon = 0;
    this.walkCycle = 0; // drives the walk bob in render.js
    this.superReady = false;
  }

  get width() {
    return this.def.width;
  }

  get height() {
    return this.state === STATE.CROUCH || this.state === STATE.BLOCK ? this.def.height * 0.72 : this.def.height;
  }

  get busy() {
    // States that ignore new input until they finish.
    return this.state === STATE.ATTACK || this.state === STATE.HITSTUN || this.state === STATE.BLOCKSTUN || this.state === STATE.DOWN;
  }

  get blocking() {
    return this.state === STATE.BLOCK;
  }

  /** Start a move. Returns false when the fighter cannot act right now. */
  startAttack(moveName) {
    if (this.busy || this.state === STATE.JUMP) return false;
    const move = this.def.moves[moveName];
    if (!move) return false;
    this.attack = move;
    this.attackName = moveName;
    this.attackPhase = 'startup';
    this.attackHasHit = false;
    this.state = STATE.ATTACK;
    this.stateTime = 0;
    this.vx = 0;
    return true;
  }

  /** The attack's hit box while its active frames are running, or null. */
  attackBox() {
    if (this.state !== STATE.ATTACK || this.attackPhase !== 'active' || !this.attack) return null;
    const move = this.attack;
    const chestY = this.y - this.height * 0.62;
    const reach = move.reach;
    const front = this.facing === 1 ? this.x + this.width / 2 : this.x - this.width / 2 - reach;
    return {
      x: Math.min(front, front + reach),
      y: move.low ? this.y - 34 : chestY - move.height / 2,
      width: reach,
      height: move.height,
      move,
    };
  }

  /** Body box for receiving hits. Low sweeps only catch a standing body low. */
  bodyBox() {
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height,
      width: this.width,
      height: this.height,
    };
  }

  /** Take a hit: lose health, gain meter for the attacker, enter hitstun. */
  takeHit(move, blocked) {
    if (this.state === STATE.DOWN) return 0;
    const damage = blocked ? Math.max(1, Math.round(move.damage * 0.25)) : move.damage;
    this.hp = Math.max(0, this.hp - damage);
    if (blocked) {
      this.state = STATE.BLOCKSTUN;
      this.stateTime = 0;
      this.blockstunTime = 0.16;
      this.vx = (this.facing === 1 ? -1 : 1) * move.knockback * 0.35;
    } else {
      this.state = STATE.HITSTUN;
      this.stateTime = 0;
      this.hitstunTime = move.launches ? 0.55 : 0.3;
      this.vx = (this.facing === 1 ? -1 : 1) * move.knockback;
      if (move.launches) {
        this.vy = -520;
        this.onGround = false;
      }
    }
    this.attack = null;
    this.attackPhase = null;
    return damage;
  }

  /** Fall down at the end of a lost round. */
  knockOut() {
    this.state = STATE.DOWN;
    this.stateTime = 0;
    this.attack = null;
    this.attackPhase = null;
    this.hp = 0;
  }

  /** Reset for a new round: health, position and meter stay earned. */
  resetForRound(x, facing) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = this.maxHp;
    this.state = STATE.IDLE;
    this.stateTime = 0;
    this.attack = null;
    this.attackPhase = null;
    this.onGround = true;
  }

  /** Advance one fixed step. `intent` is this fighter's input; `foeX` is the
   *  other fighter's position, used to keep the fighters facing each other. */
  step(dt, intent, foeX) {
    this.stateTime += dt;
    if (this.state === STATE.DOWN || this.state === STATE.WIN) return;

    // Face the foe whenever free to turn.
    if (!this.busy) this.facing = foeX > this.x ? 1 : -1;

    if (this.state === STATE.ATTACK) {
      const move = this.attack;
      if (this.attackPhase === 'startup' && this.stateTime >= move.startup) {
        this.attackPhase = 'active';
        this.stateTime = 0;
      } else if (this.attackPhase === 'active' && this.stateTime >= move.active) {
        this.attackPhase = 'recovery';
        this.stateTime = 0;
      } else if (this.attackPhase === 'recovery' && this.stateTime >= move.recovery) {
        this.state = STATE.IDLE;
        this.attack = null;
        this.attackPhase = null;
      }
      // A sweep lunges forward a little; an uppercut rises off the ground.
      if (move.kind === 'sweep' && this.attackPhase !== 'recovery') this.vx = this.facing * 130;
      else if (move.kind === 'uppercut' && this.attackPhase === 'active') { this.vy = -300; this.onGround = false; }
      else this.vx = 0;
    } else if (this.state === STATE.HITSTUN) {
      if (this.stateTime >= this.hitstunTime && this.onGround) {
        this.state = STATE.IDLE;
        this.vx = 0;
      }
    } else if (this.state === STATE.BLOCKSTUN) {
      if (this.stateTime >= this.blockstunTime) {
        this.state = STATE.IDLE;
        this.vx = 0;
      }
    } else {
      // Free states: walk, jump, crouch, block, or start an attack.
      if (intent.uppercut) { this.startAttack('uppercut'); }
      else if (intent.projectile) { this.startAttack('projectile'); }
      else if (intent.sweep) { this.startAttack('sweep'); }
      else if (intent.slash) { this.startAttack('slash'); }
      else if (intent.jab) { this.startAttack('jab'); }
      else if (intent.jump && this.onGround) {
        this.state = STATE.JUMP;
        this.vy = -this.def.jumpSpeed;
        this.onGround = false;
        this.jumpSound = true;
      } else if (intent.block && this.onGround) {
        // Guard: blocks mid and high attacks. Low sweeps are unblockable —
        // jump them or beat them with a faster attack.
        this.state = STATE.BLOCK;
        this.vx = 0;
      } else if ((intent.left || intent.right) && this.onGround) {
        const dir = intent.left ? -1 : 1;
        this.state = STATE.WALK;
        this.vx = dir * this.def.speed;
        this.walkCycle += dt * 11;
      } else if (!this.onGround) {
        this.state = STATE.JUMP;
      } else if (intent.block) {
        this.state = STATE.BLOCK;
      } else {
        this.state = STATE.IDLE;
        this.vx = 0;
      }
    }

    // Gravity and the floor.
    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= FLOOR_Y) {
        this.y = FLOOR_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === STATE.JUMP) this.state = STATE.IDLE;
      }
    }
    // Horizontal motion, clamped to the arena and pushed apart by the foe.
    this.x += this.vx * dt;
    if (this.x < ARENA.left + this.width / 2) this.x = ARENA.left + this.width / 2;
    if (this.x > ARENA.right - this.width / 2) this.x = ARENA.right - this.width / 2;
    // Knockback friction on the ground.
    if (this.onGround && (this.state === STATE.HITSTUN || this.state === STATE.BLOCKSTUN)) {
      this.vx *= Math.max(0, 1 - 6 * dt);
    }
  }
}

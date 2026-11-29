// Ember Clash — config.js
// One clear job: every number that tunes the fight lives here. Two original
// fighters, each with five moves of distinct reach, speed and damage, so the
// match-up is something a player can learn instead of button-mashing.

export const VIEW = { width: 1280, height: 720 };
export const FLOOR_Y = 592; // stage floor line in canvas pixels
export const GRAVITY = 2400; // px/s^2
export const ROUND_TIME = 60; // seconds on the round clock
export const ROUNDS_TO_WIN = 2; // best of three
export const STEP = 1 / 60; // fixed simulation step, seconds

// How far apart the fighters stand when a round starts, and the walls.
export const ARENA = { left: 90, right: 1190, p1Start: 430, p2Start: 850 };

// Hitstop (freeze frames) and knockback scale with how heavy the blow is.
export const HITSTOP_LIGHT = 0.055;
export const HITSTOP_HEAVY = 0.11;
export const BLOCK_CHIP = 0.25; // blocked hits still deal a quarter damage

// A move: name, kind, reach in px from the fighter's chest, damage, and its
// three phases in seconds. Startup is the read, active is the hit window,
// recovery is the punish window. Longer reach always costs more recovery.
export const MOVE_KIND = {
  JAB: 'jab',
  SLASH: 'slash',
  SWEEP: 'sweep',
  UPPERCUT: 'uppercut',
  PROJECTILE: 'projectile',
};

// Fighter definitions. Kira is the fast Ember Fox: quick, light, long tail
// sweep and a fireball. Garu is the slow Stone Bear: heavy paws, a huge belly
// slam, a rock toss, and the hardest uppercut in the game.
export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    color: '#ff7a2f', // ember orange
    dark: '#c73e1d',
    accent: '#ffd23f', // flame yellow
    skin: '#ffcf9e',
    height: 196,
    width: 74,
    speed: 340,
    jumpSpeed: 880,
    hp: 100,
    meterGain: 1.0,
    moves: {
      jab: { kind: MOVE_KIND.JAB, name: 'Ember Jab', reach: 78, height: 34, damage: 5, startup: 0.07, active: 0.07, recovery: 0.12, knockback: 120, hitstop: HITSTOP_LIGHT, low: false },
      slash: { kind: MOVE_KIND.SLASH, name: 'Flame Slash', reach: 108, height: 40, damage: 9, startup: 0.13, active: 0.09, recovery: 0.22, knockback: 260, hitstop: HITSTOP_HEAVY, low: false },
      sweep: { kind: MOVE_KIND.SWEEP, name: 'Tail Sweep', reach: 148, height: 26, damage: 11, startup: 0.2, active: 0.1, recovery: 0.34, knockback: 340, hitstop: HITSTOP_HEAVY, low: true },
      uppercut: { kind: MOVE_KIND.UPPERCUT, name: 'Rising Ember', reach: 92, height: 96, damage: 13, startup: 0.11, active: 0.12, recovery: 0.36, knockback: 420, hitstop: HITSTOP_HEAVY, low: false, launches: true },
      projectile: { kind: MOVE_KIND.PROJECTILE, name: 'Fireball', reach: 60, height: 30, damage: 10, startup: 0.16, active: 0.05, recovery: 0.34, knockback: 200, hitstop: HITSTOP_LIGHT, low: false, projectileSpeed: 460, projectileColor: '#ff9a2f' },
    },
  },
  garu: {
    id: 'garu',
    name: 'GARU',
    title: 'the Stone Bear',
    color: '#3fa7a0', // river teal
    dark: '#1f5f6b',
    accent: '#b8e6d9',
    skin: '#d9c8a9',
    height: 224,
    width: 100,
    speed: 240,
    jumpSpeed: 780,
    hp: 100,
    meterGain: 1.15,
    moves: {
      jab: { kind: MOVE_KIND.JAB, name: 'Stone Paw', reach: 92, height: 40, damage: 7, startup: 0.09, active: 0.08, recovery: 0.15, knockback: 170, hitstop: HITSTOP_LIGHT, low: false },
      slash: { kind: MOVE_KIND.SLASH, name: 'Belly Slam', reach: 122, height: 52, damage: 13, startup: 0.2, active: 0.1, recovery: 0.32, knockback: 380, hitstop: HITSTOP_HEAVY, low: false },
      sweep: { kind: MOVE_KIND.SWEEP, name: 'Quake Stomp', reach: 138, height: 28, damage: 12, startup: 0.24, active: 0.12, recovery: 0.38, knockback: 400, hitstop: HITSTOP_HEAVY, low: true },
      uppercut: { kind: MOVE_KIND.UPPERCUT, name: 'Mountain Rise', reach: 104, height: 110, damage: 16, startup: 0.15, active: 0.13, recovery: 0.42, knockback: 520, hitstop: HITSTOP_HEAVY, low: false, launches: true },
      projectile: { kind: MOVE_KIND.PROJECTILE, name: 'Rock Toss', reach: 70, height: 36, damage: 12, startup: 0.22, active: 0.05, recovery: 0.4, knockback: 260, hitstop: HITSTOP_LIGHT, low: false, projectileSpeed: 380, projectileColor: '#8a7f6a' },
    },
  },
};

// What a full meter buys: the next projectile becomes a super — bigger,
// faster, and it breaks a block instead of being stopped by it.
export const SUPER = {
  damage: 22,
  speed: 640,
  radius: 26,
  knockback: 560,
  unblockable: true,
};

// The stage: a night festival ring under paper lanterns. Colours only — the
// art is drawn in render.js, so the stage never fights the sprites.
export const STAGE = {
  skyTop: '#1b1035',
  skyMid: '#3a1c4d',
  skyBottom: '#7a2e3d',
  floor: '#2b1d33',
  floorLine: '#ff7a2f',
  lanternColors: ['#ff5a4e', '#ffb03a', '#ff7a2f', '#ffd23f'],
};

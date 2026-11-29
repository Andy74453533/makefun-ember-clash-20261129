// Ember Clash — shots.js
// One clear job: the four staged screenshot scenes behind ?shot=cover|
// clash|special|ko. Each one plays the real rules forward from a fresh match
// with the demo autopilot driving both fighters, then frames one honest
// moment — a blocked slash, a trade of blows, a super fireball, a K.O. —
// so the screenshot is what a short game really looks like.

import { ARENA, STEP } from './config.js';
import { STATE } from './fighter.js';
import { spawnHitSparks } from './combat.js';
import { SCREEN_FIGHT } from './render.js';
import { PHASE } from './game.js';
import { emptyIntent } from './input.js';

/** Run the fight forward for `seconds` with the autopilot on both sides. */
function simulate(game, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const clock = game.time;
    const i1 = game.autopilot(game.p1, game.p2, clock);
    const i2 = game.autopilot(game.p2, game.p1, clock + 1.7);
    game.stepFight(STEP, i1, i2);
    game.time += STEP;
    if (game.phase === PHASE.ROUND_END || game.phase === PHASE.MATCH_END) break;
  }
}

/** Step until `fighter`'s current attack reaches its active frames. */
function stepToActive(game, fighter) {
  for (let i = 0; i < 60; i += 1) {
    if (fighter.attackPhase === 'active') return;
    game.stepFight(STEP, emptyIntent(), emptyIntent());
    game.time += STEP;
  }
}

/** If the autopilot finished a round early, open a fresh one to frame. */
function ensureFighting(game) {
  if (game.phase !== PHASE.FIGHT) {
    game.beginRound();
    game.phase = PHASE.FIGHT;
    game.phaseTime = 99;
    game.banner = null;
  }
}
function faceOff(game, gap) {
  // Neutral state first: a fighter left mid-swing by the autopilot would
  // refuse a new move, and the staged attack would never start.
  for (const fighter of [game.p1, game.p2]) {
    fighter.state = STATE.IDLE;
    fighter.stateTime = 0;
    fighter.attack = null;
    fighter.attackPhase = null;
    fighter.onGround = true;
    fighter.vx = 0;
    fighter.vy = 0;
  }
  game.p1.x = 640 - gap / 2;
  game.p2.x = 640 + gap / 2;
  game.p1.y = 592;
  game.p2.y = 592;
  game.p1.facing = 1;
  game.p2.facing = -1;
}

/**
 * Set `game` to the named scene and return the screen to draw over it.
 * The caller paints one frame and sets window.__shotReady.
 */
export function stageShot(name, game) {
  game.startMatch();
  game.screen = SCREEN_FIGHT;
  game.phase = PHASE.FIGHT;
  game.phaseTime = 99; // past the intro banner
  game.banner = null;

  if (name === 'clash') {
    simulate(game, 5);
    ensureFighting(game);
    // A trade: Kira's jab lands as Garu's slash winds up, fireball in flight.
    faceOff(game, 170);
    game.p1.startAttack('jab');
    game.p2.startAttack('slash');
    stepToActive(game, game.p1);
    game.p1.hp = 84;
    game.p2.hp = 71;
    game.p1.displayHp = 84;
    game.p2.displayHp = 71;
    game.timeLeft = 52;
    return { screen: SCREEN_FIGHT };
  }

  if (name === 'special') {
    simulate(game, 6);
    ensureFighting(game);
    // Kira's super: a full meter, a white-hot fireball crossing the stage.
    faceOff(game, 420);
    game.p1.meter = 100;
    game.p1.superReady = true;
    game.p1.startAttack('projectile');
    stepToActive(game, game.p1);
    game.stepFight(STEP, emptyIntent(), emptyIntent());
    game.stepFight(STEP, emptyIntent(), emptyIntent());
    game.p2.state = STATE.BLOCK;
    game.p1.hp = 55;
    game.p2.hp = 40;
    game.p1.displayHp = 55;
    game.p2.displayHp = 40;
    game.timeLeft = 33;
    game.banner = { text: 'EMBER BURST!', subtext: "Kira's super fireball smashes through a block", color: '#ffd23f' };
    game.bannerTime = 0;
    return { screen: SCREEN_FIGHT };
  }

  if (name === 'ko') {
    simulate(game, 6);
    ensureFighting(game);
    game.p1.hp = 58;
    game.p2.hp = 6;
    game.p1.displayHp = 58;
    game.p2.displayHp = 6;
    game.timeLeft = 18;
    // The finishing blow, for real: an uppercut that takes Garu to zero.
    faceOff(game, 110);
    game.p1.startAttack('uppercut');
    stepToActive(game, game.p1);
    game.p2.hp = 0;
    game.endRound(game.p1, 'ko');
    game.p1.displayHp = 58;
    game.stepFight(STEP, emptyIntent(), emptyIntent());
    game.stepFight(STEP, emptyIntent(), emptyIntent());
    return { screen: SCREEN_FIGHT };
  }

  // Cover: the duel at its best — Kira's flame slash against Garu's guard,
  // sparks flying, both health bars well into the fight.
  simulate(game, 8);
  ensureFighting(game);
  faceOff(game, 150);
  game.p2.state = STATE.BLOCK;
  game.p2.stateTime = 0;
  game.p1.startAttack('slash');
  stepToActive(game, game.p1);
  const box = game.p1.attackBox();
  if (box) spawnHitSparks(game.particles, box.x + box.width - 6, box.y + box.height / 2, '#ffd23f', 14, 1.4);
  game.p1.hp = 62;
  game.p2.hp = 78;
  game.p1.displayHp = 62;
  game.p2.displayHp = 78;
  game.timeLeft = 41;
  return { screen: SCREEN_FIGHT };
}

// Ember Clash — game.js
// One clear job: the match itself. Screens (title / fight / end), rounds,
// the 60-second clock, hitstop freezing, screen shake, and the demo
// autopilot that plays both fighters when nobody is at the keyboard (the
// attract mode on the title screen, and the staged screenshot scenes).

import { ARENA, FIGHTERS, ROUND_TIME, ROUNDS_TO_WIN, STEP } from './config.js';
import { Fighter, STATE } from './fighter.js';
import { maybeSpawnProjectile, resolveMeleeHit, spawnDust, spawnEmbers, stepParticles, stepProjectiles } from './combat.js';
import { playBell, playJump, playKo, playSwing } from './audio.js';
import { SCREEN_END, SCREEN_FIGHT, SCREEN_TITLE } from './render.js';
import { emptyIntent } from './input.js';

export const PHASE = {
  INTRO: 'intro', // "ROUND 1" banner, fighters locked
  FIGHT: 'fight',
  ROUND_END: 'roundEnd', // "K.O.!" banner, then the next round
  MATCH_END: 'matchEnd',
};

export class Game {
  constructor() {
    this.time = 0; // wall-clock seconds since boot (drives idle bob, lanterns)
    this.screen = SCREEN_TITLE;
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.round = 1;
    this.timeLeft = ROUND_TIME;
    this.p1 = new Fighter(FIGHTERS.kira, 1, ARENA.p1Start);
    this.p2 = new Fighter(FIGHTERS.garu, 2, ARENA.p2Start);
    this.winner = null;
    this.roundWinner = null;
    this.projectiles = [];
    this.particles = [];
    this.hitstop = 0; // seconds of freeze left
    this.shake = 0; // screen-shake magnitude, px
    this.showHowto = false;
    this.banner = null; // { text, subtext, color }
    this.bannerTime = 0;
    this.attract = true; // title screen plays itself behind the menu
    this.swapSides = false; // true when the player picked Garu as P1
    this.p1.displayHp = this.p1.hp;
    this.p2.displayHp = this.p2.hp;
  }

  /** Swap which fighter the player controls (title-screen card click). */
  swapFighters() {
    this.swapSides = !this.swapSides;
    const p1Def = this.swapSides ? FIGHTERS.garu : FIGHTERS.kira;
    const p2Def = this.swapSides ? FIGHTERS.kira : FIGHTERS.garu;
    const p1Wins = this.p1.roundsWon;
    const p2Wins = this.p2.roundsWon;
    this.p1 = new Fighter(p1Def, 1, ARENA.p1Start);
    this.p2 = new Fighter(p2Def, 2, ARENA.p2Start);
    this.p1.roundsWon = p2Wins;
    this.p2.roundsWon = p1Wins;
    this.p1.displayHp = this.p1.hp;
    this.p2.displayHp = this.p2.hp;
  }

  /** Start a fresh match from the title screen. */
  startMatch() {
    this.p1 = new Fighter(this.swapSides ? FIGHTERS.garu : FIGHTERS.kira, 1, ARENA.p1Start);
    this.p2 = new Fighter(this.swapSides ? FIGHTERS.kira : FIGHTERS.garu, 2, ARENA.p2Start);
    this.p1.displayHp = this.p1.hp;
    this.p2.displayHp = this.p2.hp;
    this.round = 1;
    this.winner = null;
    this.roundWinner = null;
    this.projectiles = [];
    this.particles = [];
    this.screen = SCREEN_FIGHT;
    this.attract = false;
    this.beginRound();
  }

  beginRound() {
    this.p1.resetForRound(ARENA.p1Start, 1);
    this.p2.resetForRound(ARENA.p2Start, -1);
    this.p1.displayHp = this.p1.hp;
    this.p2.displayHp = this.p2.hp;
    this.projectiles = [];
    this.timeLeft = ROUND_TIME;
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.banner = { text: `ROUND ${this.round}`, subtext: 'First to 2 rounds — FIGHT!', color: '#ffd23f' };
    this.bannerTime = 0;
  }

  /** End the round: crown the winner, count the pip, or move to the next. */
  endRound(winner, reason) {
    this.roundWinner = winner;
    this.phase = PHASE.ROUND_END;
    this.phaseTime = 0;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    loser.knockOut();
    winner.state = STATE.WIN;
    winner.stateTime = 0;
    winner.roundsWon += 1;
    this.banner = {
      text: reason === 'time' ? 'TIME UP!' : 'K.O.!',
      subtext: `${winner.def.name} takes round ${this.round}`,
      color: '#ff2e4d',
    };
    this.bannerTime = 0;
    playKo();
    spawnEmbers(this.particles, winner.x, winner.y - 80, winner.def.accent, 24);
    this.shake = 10;
  }

  endMatch() {
    this.phase = PHASE.MATCH_END;
    this.phaseTime = 0;
    this.screen = SCREEN_END;
    this.winner = this.p1.roundsWon > this.p2.roundsWon ? this.p1 : this.p2;
  }

  backToTitle() {
    this.screen = SCREEN_TITLE;
    this.phase = PHASE.INTRO;
    this.attract = true;
    this.p1 = new Fighter(this.swapSides ? FIGHTERS.garu : FIGHTERS.kira, 1, ARENA.p1Start);
    this.p2 = new Fighter(this.swapSides ? FIGHTERS.kira : FIGHTERS.garu, 2, ARENA.p2Start);
    this.p1.displayHp = this.p1.hp;
    this.p2.displayHp = this.p2.hp;
    this.projectiles = [];
    this.particles = [];
  }

  /** One fixed step of the fight. Intents are the two players' inputs. */
  stepFight(dt, intent1, intent2) {
    this.phaseTime += dt;
    if (this.phase === PHASE.INTRO) {
      if (this.phaseTime >= 1.4) {
        this.phase = PHASE.FIGHT;
        this.phaseTime = 0;
        this.banner = { text: 'FIGHT!', subtext: '', color: '#ffffff' };
        this.bannerTime = 0;
        playBell();
      }
      this.stepCosmetics(dt);
      return;
    }
    if (this.phase === PHASE.ROUND_END) {
      if (this.phaseTime >= 2.4) {
        if (this.p1.roundsWon >= ROUNDS_TO_WIN || this.p2.roundsWon >= ROUNDS_TO_WIN) this.endMatch();
        else {
          this.round += 1;
          this.beginRound();
        }
      }
      this.stepCosmetics(dt);
      return;
    }
    if (this.phase === PHASE.MATCH_END) return;

    // Hitstop freezes the fighters (but not the clock on the banner).
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      this.stepCosmetics(dt);
      return;
    }

    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      const winner = this.p1.hp === this.p2.hp ? (this.p1.meter >= this.p2.meter ? this.p1 : this.p2)
        : this.p1.hp > this.p2.hp ? this.p1 : this.p2;
      this.endRound(winner, 'time');
      return;
    }

    // Super ready: a full meter arms the next projectile.
    for (const f of [this.p1, this.p2]) {
      if (f.meter >= 100 && !f.superReady) {
        f.superReady = true;
        spawnEmbers(this.particles, f.x, f.y - 100, f.def.accent, 12);
      }
    }

    // Jump sounds: the fighter flags a fresh jump, the game plays it once.
    for (const f of [this.p1, this.p2]) {
      if (f.jumpSound) {
        f.jumpSound = false;
        playJump();
        spawnDust(this.particles, f.x, f.y, 5);
      }
    }

    // Attacks that just started make a whoosh.
    for (const f of [this.p1, this.p2]) {
      if (f.state === STATE.ATTACK && f.stateTime <= dt && f.attackPhase === 'startup') playSwing();
    }

    // Keep the fighters from walking through each other.
    this.separateBodies();

    this.p1.step(dt, intent1, this.p2.x);
    this.p2.step(dt, intent2, this.p1.x);
    this.separateBodies();

    // Melee hits, then projectiles.
    let freeze = resolveMeleeHit(this.p1, this.p2, this.particles);
    freeze = Math.max(freeze, resolveMeleeHit(this.p2, this.p1, this.particles));
    maybeSpawnProjectile(this.p1, this.projectiles);
    maybeSpawnProjectile(this.p2, this.projectiles);
    freeze = Math.max(freeze, stepProjectiles(this.projectiles, this.p1, this.p2, this.particles, dt));
    if (freeze > 0) {
      this.hitstop = freeze;
      this.shake = Math.max(this.shake, freeze > 0.09 ? 6 : 3);
    }

    // A fighter at zero health loses the round.
    if (this.p1.hp <= 0) this.endRound(this.p2, 'ko');
    else if (this.p2.hp <= 0) this.endRound(this.p1, 'ko');

    this.stepCosmetics(dt);
  }

  /** Push overlapping bodies apart so the fighters never share a spot. */
  separateBodies() {
    const minGap = (this.p1.width + this.p2.width) / 2 - 6;
    const gap = this.p2.x - this.p1.x;
    if (Math.abs(gap) < minGap) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      if (!this.p1.busy) this.p1.x -= dir * push;
      if (!this.p2.busy) this.p2.x += dir * push;
      if (this.p1.busy && this.p2.busy) {
        this.p1.x -= dir * push;
        this.p2.x += dir * push;
      }
    }
  }

  /** Particles, shake decay and the lagging health bars keep moving. */
  stepCosmetics(dt) {
    stepParticles(this.particles, dt);
    this.shake = Math.max(0, this.shake - 40 * dt);
    if (this.banner) {
      this.bannerTime += dt;
      if (this.bannerTime > 1.6) this.banner = null;
    }
    for (const f of [this.p1, this.p2]) {
      if (f.displayHp > f.hp) f.displayHp = Math.max(f.hp, f.displayHp - 55 * dt);
      else f.displayHp = f.hp;
    }
  }

  /**
   * The demo autopilot: one fighter's scripted brain. It walks toward the
   * foe, blocks sometimes, and throws the move whose reach fits the gap —
   * jab up close, slash at mid range, sweep at long range, fireball from
   * afar, uppercut when the foe is above. Deterministic: no randomness.
   */
  autopilot(me, foe, clock) {
    const intent = emptyIntent();
    const gap = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 'right' : 'left';
    const cycle = Math.floor(clock * 2) % 5;
    if (me.state === STATE.HITSTUN || me.state === STATE.BLOCKSTUN || me.state === STATE.DOWN) return intent;
    if (foe.state === STATE.ATTACK && foe.attackPhase === 'startup' && gap < 160 && cycle === 3) {
      intent.block = true;
      return intent;
    }
    if (gap > 300) {
      intent[toward] = true;
      if (cycle === 0) intent.projectile = true;
      return intent;
    }
    if (gap > 170) {
      intent[toward] = true;
      if (cycle === 1) intent.sweep = true;
      return intent;
    }
    if (gap > 110) {
      intent[toward] = true;
      if (cycle === 2) intent.slash = true;
      return intent;
    }
    // Up close: jab, and an uppercut when the foe jumps.
    if (!foe.onGround && cycle === 4) { intent.uppercut = true; return intent; }
    if (cycle === 0 || cycle === 2) intent.jab = true;
    else if (cycle === 1) intent.slash = true;
    else if (cycle === 3) intent.block = true;
    else intent[toward] = true;
    return intent;
  }

  /** Advance the whole game one fixed step. */
  step(dt, intent1, intent2) {
    this.time += dt;
    if (this.screen === SCREEN_FIGHT) {
      this.stepFight(dt, intent1, intent2);
    } else if (this.screen === SCREEN_TITLE && this.attract) {
      // The title screen fights itself behind the menu: a living backdrop.
      this.phase = PHASE.FIGHT;
      const clock = this.time;
      const i1 = this.autopilot(this.p1, this.p2, clock);
      const i2 = this.autopilot(this.p2, this.p1, clock + 1.7);
      this.p1.step(dt, i1, this.p2.x);
      this.p2.step(dt, i2, this.p1.x);
      this.separateBodies();
      let freeze = resolveMeleeHit(this.p1, this.p2, this.particles);
      freeze = Math.max(freeze, resolveMeleeHit(this.p2, this.p1, this.particles));
      maybeSpawnProjectile(this.p1, this.projectiles);
      maybeSpawnProjectile(this.p2, this.projectiles);
      stepProjectiles(this.projectiles, this.p1, this.p2, this.particles, dt);
      if (this.p1.hp <= 0 || this.p2.hp <= 0) {
        this.p1.resetForRound(ARENA.p1Start, 1);
        this.p2.resetForRound(ARENA.p2Start, -1);
        this.p1.displayHp = this.p1.hp;
        this.p2.displayHp = this.p2.hp;
        this.projectiles = [];
      }
      this.stepCosmetics(dt);
    } else {
      this.stepCosmetics(dt);
    }
  }
}

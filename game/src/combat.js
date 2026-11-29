// Ember Clash — combat.js
// One clear job: what happens when fists meet bodies. Hit-box overlap,
// blocking and chip damage, projectiles and the super, hitstop, screen shake
// and the sparks and embers a hit leaves behind.

import { ARENA, FLOOR_Y, SUPER } from './config.js';
import { STATE } from './fighter.js';
import { playBlock, playFireball, playHit } from './audio.js';

export function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/** One spark burst: a bright impact flash plus a ring of fast, fading lines. */
export function spawnHitSparks(particles, x, y, color, count, power = 1) {
  particles.push({
    kind: 'flash', x, y, vx: 0, vy: 0,
    life: 0.22, maxLife: 0.22,
    size: 18 * power, color,
  });
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const speed = (180 + Math.random() * 260) * power;
    particles.push({
      kind: 'spark', x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60,
      life: 0.28 + Math.random() * 0.14, maxLife: 0.42,
      size: 2 + Math.random() * 3, color,
    });
  }
}

export function spawnDust(particles, x, y, count = 6) {
  for (let i = 0; i < count; i += 1) {
    particles.push({
      kind: 'dust', x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 6,
      vx: (Math.random() - 0.5) * 90, vy: -20 - Math.random() * 50,
      life: 0.4 + Math.random() * 0.25, maxLife: 0.65,
      size: 4 + Math.random() * 6, color: '#c9b8a3',
    });
  }
}

export function spawnEmbers(particles, x, y, color, count = 10) {
  for (let i = 0; i < count; i += 1) {
    particles.push({
      kind: 'ember', x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 90,
      life: 0.6 + Math.random() * 0.5, maxLife: 1.1,
      size: 2 + Math.random() * 3, color,
    });
  }
}

/**
 * Resolve one attacker's active hit box against the defender.
 * Returns the hitstop seconds to freeze, or 0 when nothing landed.
 * A low sweep cannot be blocked; anything else is blocked when the defender
 * is guarding and facing the attacker.
 */
export function resolveMeleeHit(attacker, defender, particles) {
  const box = attacker.attackBox();
  if (!box || attacker.attackHasHit) return 0;
  const body = defender.bodyBox();
  if (defender.state === STATE.DOWN) return 0;
  if (!boxesOverlap(box, body)) return 0;
  attacker.attackHasHit = true;
  const move = box.move;
  const blocked = defender.blocking && !move.low && defender.facing !== attacker.facing;
  const hitX = defender.facing === 1 ? body.x : body.x + body.width;
  const hitY = box.y + box.height / 2;
  if (blocked) {
    defender.takeHit(move, true);
    playBlock();
    spawnHitSparks(particles, hitX, hitY, '#9fd8ff', 6, 0.7);
    return move.hitstop * 0.6;
  }
  const damage = defender.takeHit(move, false);
  attacker.meter = Math.min(100, attacker.meter + damage * attacker.def.meterGain * 1.6);
  defender.meter = Math.min(100, defender.meter + damage * 0.5);
  playHit(move.damage >= 9);
  spawnHitSparks(particles, hitX, hitY, attacker.def.accent, move.damage >= 9 ? 14 : 9, move.damage >= 9 ? 1.4 : 1);
  return move.hitstop;
}

/** Launch a projectile when a projectile move reaches its active frames. */
export function maybeSpawnProjectile(fighter, projectiles) {
  if (fighter.state !== STATE.ATTACK || fighter.attackPhase !== 'active' || !fighter.attack) return;
  if (fighter.attack.kind !== 'projectile' || fighter.attackHasHit) return;
  fighter.attackHasHit = true;
  const move = fighter.attack;
  const isSuper = fighter.superReady;
  if (isSuper) fighter.superReady = false;
  const startX = fighter.x + fighter.facing * (fighter.width / 2 + 24);
  projectiles.push({
    owner: fighter,
    x: startX,
    y: fighter.y - fighter.height * 0.6,
    vx: fighter.facing * (isSuper ? SUPER.speed : move.projectileSpeed),
    radius: isSuper ? SUPER.radius : 15,
    damage: isSuper ? SUPER.damage : move.damage,
    knockback: isSuper ? SUPER.knockback : move.knockback,
    hitstop: isSuper ? 0.14 : move.hitstop,
    color: isSuper ? '#ffffff' : move.projectileColor,
    core: fighter.def.accent,
    unblockable: isSuper ? SUPER.unblockable : false,
    life: 2.2,
  });
  fighter.meter = Math.max(0, fighter.meter - (isSuper ? 100 : 12));
  playFireball();
}

/**
 * Step projectiles: fly, expire at the arena walls, and hit the foe.
 * Returns hitstop seconds when one lands.
 */
export function stepProjectiles(projectiles, fighterA, fighterB, particles, dt) {
  let hitstop = 0;
  for (let i = projectiles.length - 1; i >= 0; i -= 1) {
    const p = projectiles[i];
    p.x += p.vx * dt;
    p.life -= dt;
    if (Math.random() < 0.5) {
      particles.push({
        kind: 'ember', x: p.x - Math.sign(p.vx) * p.radius, y: p.y + (Math.random() - 0.5) * p.radius,
        vx: -Math.sign(p.vx) * 40, vy: -30 - Math.random() * 40,
        life: 0.35, maxLife: 0.35, size: 2 + Math.random() * 2, color: p.core,
      });
    }
    const foe = p.owner === fighterA ? fighterB : fighterA;
    const body = foe.bodyBox();
    const hit = p.x + p.radius > body.x && p.x - p.radius < body.x + body.width
      && p.y + p.radius > body.y && p.y - p.radius < body.y + body.height;
    if (hit && foe.state !== STATE.DOWN) {
      const blocked = foe.blocking && !p.unblockable && foe.facing !== p.owner.facing;
      if (blocked) {
        foe.takeHit({ damage: p.damage, knockback: p.knockback, launches: false }, true);
        playBlock();
        spawnHitSparks(particles, p.x, p.y, '#9fd8ff', 6, 0.7);
        hitstop = Math.max(hitstop, p.hitstop * 0.6);
      } else {
        foe.takeHit({ damage: p.damage, knockback: p.knockback, launches: false }, false);
        p.owner.meter = Math.min(100, p.owner.meter + p.damage * 1.6);
        playHit(true);
        spawnHitSparks(particles, p.x, p.y, p.core, 14, 1.4);
        hitstop = Math.max(hitstop, p.hitstop);
      }
      projectiles.splice(i, 1);
      continue;
    }
    if (p.life <= 0 || p.x < ARENA.left - 40 || p.x > ARENA.right + 40) projectiles.splice(i, 1);
  }
  return hitstop;
}

/** Step particles: drift, fade, and drop the dead. */
export function stepParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'spark') { p.vx *= 0.92; p.vy = p.vy * 0.92 + 500 * dt; }
    if (p.kind === 'dust') { p.vy -= 40 * dt; p.vx *= 0.96; }
    if (p.kind === 'ember') { p.vy -= 60 * dt; p.vx *= 0.98; }
    if (p.y > FLOOR_Y) { p.y = FLOOR_Y; p.vy = 0; }
  }
}

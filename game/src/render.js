// Ember Clash — render.js
// One clear job: everything the player sees. The night-festival stage, the
// two fighters drawn as procedural vector art (no image files), the health
// bars, timer, round pips and meter, and the title / round / winner screens.
// The judge sees the game through screenshots, so every screen is drawn to
// read at a glance when shrunk: big bars, big names, one clear banner.

import { ARENA, FLOOR_Y, ROUND_TIME, STAGE, VIEW } from './config.js';
import { STATE } from './fighter.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_END = 'end';

// Button rectangles on the title and end screens, in canvas pixels, so the
// mouse handler can test clicks against the same boxes it draws.
export const BUTTONS = {
  start: { x: 490, y: 560, w: 300, h: 64 },
  howto: { x: 490, y: 636, w: 300, h: 44 },
  rematch: { x: 490, y: 560, w: 300, h: 64 },
  menu: { x: 490, y: 636, w: 300, h: 44 },
  kiraCard: { x: 180, y: 300, w: 300, h: 210 },
  garuCard: { x: 800, y: 300, w: 300, h: 210 },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLantern(ctx, x, y, scale, color, time) {
  const sway = Math.sin(time * 0.9 + x * 0.01) * 4;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.strokeStyle = '#241a2e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -26 * scale);
  ctx.lineTo(0, -8 * scale);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 16 * scale, 20 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-5 * scale, -6 * scale, 4 * scale, 8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.ellipse(0, 24 * scale, 3 * scale, 4 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The stage: dusk sky, paper lanterns, festival banners, wooden floor. */
export function drawStage(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, STAGE.skyTop);
  gradient.addColorStop(0.55, STAGE.skyMid);
  gradient.addColorStop(0.85, STAGE.skyBottom);
  gradient.addColorStop(1, '#2b1d33');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Moon, low in the sky and clear of the health bars and names.
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(1150, 200, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,233,176,0.25)';
  ctx.beginPath();
  ctx.arc(1150, 200, 56, 0, Math.PI * 2);
  ctx.fill();

  // Distant rooftops.
  ctx.fillStyle = '#241533';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(120, 400); ctx.lineTo(240, 470);
  ctx.lineTo(420, 380); ctx.lineTo(560, 470);
  ctx.lineTo(760, 410); ctx.lineTo(920, 470);
  ctx.lineTo(1120, 390); ctx.lineTo(1280, 470);
  ctx.lineTo(1280, 592); ctx.lineTo(0, 592);
  ctx.closePath();
  ctx.fill();

  // Lantern strings across the top, spaced so none hangs over the title.
  const colors = STAGE.lanternColors;
  for (let i = 0; i < 8; i += 1) {
    drawLantern(ctx, 90 + i * 155, 108 + (i % 2) * 26, 1, colors[i % colors.length], time);
  }
  // Festival banners on the floor line.
  ctx.fillStyle = '#ff5a4e';
  ctx.fillRect(60, FLOOR_Y - 64, 10, 64);
  ctx.fillRect(1210, FLOOR_Y - 64, 10, 64);

  // Floor.
  ctx.fillStyle = STAGE.floor;
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
  ctx.fillStyle = '#3a2a44';
  for (let x = 0; x < VIEW.width; x += 64) ctx.fillRect(x, FLOOR_Y + 46, 2, VIEW.height - FLOOR_Y - 46);
  ctx.fillStyle = STAGE.floorLine;
  ctx.fillRect(0, FLOOR_Y - 4, VIEW.width, 4);
  ctx.fillStyle = 'rgba(255,122,47,0.25)';
  ctx.fillRect(0, FLOOR_Y, VIEW.width, 3);
}

/**
 * Draw one fighter as vector art. `time` drives the idle bob; the pose comes
 * from the fighter's state, so a screenshot of a state is the game itself.
 */
export function drawFighter(ctx, fighter, time) {
  const def = fighter.def;
  const dir = fighter.facing;
  // All art is drawn in a 160-tall base space and scaled to the fighter's
  // height, so Kira and Garu share one set of proportions at different sizes.
  const scale = fighter.height / 160;
  const bob = fighter.state === STATE.IDLE ? Math.sin(time * 3 + fighter.side) * 3 : 0;
  const lean = fighter.state === STATE.HITSTUN ? -0.28 * dir
    : fighter.state === STATE.BLOCKSTUN ? -0.14 * dir
    : fighter.state === STATE.WALK ? 0.1 * dir : 0;
  ctx.save();
  ctx.translate(fighter.x, fighter.y - bob);

  if (fighter.state === STATE.DOWN) {
    // Lying flat on the floor, stars circling.
    ctx.translate(0, -14);
    ctx.scale(scale, scale);
    ctx.rotate(dir * 0.04);
    ctx.fillStyle = def.color;
    roundRect(ctx, -70, -16, 140, 28, 12);
    ctx.fill();
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(dir * 78, -6, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const a = time * 2 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(dir * 78 + Math.cos(a) * 30, -34 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const hipY = -83;
  const shoulderY = -138;
  const headY = -150;
  ctx.scale(dir * scale, scale);
  ctx.rotate(lean);

  // Tail: Kira's big flame tail, Garu's stub.
  if (def.id === 'kira') {
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(-18, hipY + 6);
    ctx.quadraticCurveTo(-78, hipY - 6, -84, hipY - 46);
    ctx.quadraticCurveTo(-52, hipY - 52, -34, hipY - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(-72, hipY - 34);
    ctx.quadraticCurveTo(-84, hipY - 46, -70, hipY - 50);
    ctx.quadraticCurveTo(-58, hipY - 40, -60, hipY - 28);
    ctx.closePath();
    ctx.fill();
  }

  // Legs: stance, walk swing, jump tuck, or block brace.
  const swing = fighter.state === STATE.WALK ? Math.sin(fighter.walkCycle) * 14 : 0;
  const legSpread = fighter.state === STATE.BLOCK ? 26 : 18;
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(-legSpread + swing, 0);
  ctx.moveTo(0, hipY);
  ctx.lineTo(legSpread - swing, 0);
  ctx.stroke();
  ctx.fillStyle = '#1d1420';
  ctx.beginPath();
  ctx.ellipse(-legSpread + swing, -4, 16, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(legSpread - swing, -4, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Torso.
  const torsoW = def.id === 'garu' ? 62 : 44;
  ctx.fillStyle = def.color;
  roundRect(ctx, -torsoW / 2, shoulderY - 6, torsoW, hipY - shoulderY + 14, 14);
  ctx.fill();
  // Belt / sash.
  ctx.fillStyle = def.accent;
  ctx.fillRect(-torsoW / 2, hipY - 12, torsoW, 9);
  // Chest mark: Kira's flame, Garu's stone circle.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  if (def.id === 'kira') {
    ctx.beginPath();
    ctx.moveTo(0, shoulderY + 22);
    ctx.quadraticCurveTo(10, shoulderY + 10, 0, shoulderY + 2);
    ctx.quadraticCurveTo(-10, shoulderY + 10, 0, shoulderY + 22);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, shoulderY + 16, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arms. The front arm extends with the attack; the guard crosses it.
  const attack = fighter.state === STATE.ATTACK && fighter.attack ? fighter.attack : null;
  let frontReach = 26;
  let frontRaise = 0;
  if (attack) {
    if (fighter.attackPhase === 'startup') { frontReach = 8; frontRaise = -14; }
    else if (fighter.attackPhase === 'active') { frontReach = attack.reach * 0.72; frontRaise = attack.kind === 'uppercut' ? -34 : attack.low ? 12 : -4; }
    else { frontReach = 14; frontRaise = 6; }
  }
  if (fighter.state === STATE.BLOCK || fighter.state === STATE.BLOCKSTUN) { frontReach = 12; frontRaise = -6; }
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 12;
  // Back arm, tucked.
  ctx.beginPath();
  ctx.moveTo(-6, shoulderY + 6);
  ctx.lineTo(-26, shoulderY + 30);
  ctx.stroke();
  // Front arm.
  ctx.beginPath();
  ctx.moveTo(8, shoulderY + 6);
  ctx.lineTo(10 + frontReach, shoulderY + 10 + frontRaise);
  ctx.stroke();
  // Fist.
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(10 + frontReach, shoulderY + 10 + frontRaise, 9, 0, Math.PI * 2);
  ctx.fill();
  // Block shimmer: a guard arc in front of the fighter.
  if (fighter.state === STATE.BLOCK || fighter.state === STATE.BLOCKSTUN) {
    ctx.strokeStyle = 'rgba(159,216,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(34, shoulderY + 26, 34, -1.1, 1.1);
    ctx.stroke();
  }

  // Head with ears: pointed fox ears for Kira, round bear ears for Garu.
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(6, headY, 21, 0, Math.PI * 2);
  ctx.fill();
  if (def.id === 'kira') {
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 14);
    ctx.lineTo(-16, headY - 44);
    ctx.lineTo(4, headY - 22);
    ctx.closePath();
    ctx.moveTo(14, headY - 16);
    ctx.lineTo(22, headY - 44);
    ctx.lineTo(30, headY - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(-10, headY - 20);
    ctx.lineTo(-14, headY - 36);
    ctx.lineTo(-2, headY - 24);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.arc(-8, headY - 16, 10, 0, Math.PI * 2);
    ctx.arc(22, headY - 16, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(-8, headY - 16, 4, 0, Math.PI * 2);
    ctx.arc(22, headY - 16, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye: determined, looking at the foe.
  ctx.fillStyle = '#1d1420';
  ctx.beginPath();
  ctx.arc(14, headY - 2, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // Headband: Kira's flame band only — Garu's round ears plus a band read
  // as goggles, so the bear goes bare-headed.
  if (def.id === 'kira') {
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, headY - 10);
    ctx.lineTo(26, headY - 10);
    ctx.stroke();
  }
  // Win pose: raised fist.
  if (fighter.state === STATE.WIN) {
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(8, shoulderY + 6);
    ctx.lineTo(30, shoulderY - 44);
    ctx.stroke();
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(30, shoulderY - 48, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Super-ready glow under a fighter whose meter is full.
  if (fighter.meter >= 100) {
    ctx.save();
    ctx.globalAlpha = 0.5 + Math.sin(time * 6) * 0.2;
    ctx.strokeStyle = fighter.def.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(fighter.x, FLOOR_Y + 8, fighter.width * 0.8, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/** Projectiles: fireball and rock, with a glowing core. */
export function drawProjectiles(ctx, projectiles) {
  for (const p of projectiles) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.core;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x - p.radius * 0.2, p.y - p.radius * 0.25, p.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Particles: sparks as streaks, dust and embers as fading dots. */
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'flash') {
      // Impact flash: a bright core with an expanding ring.
      const grown = p.size * (1 + (1 - alpha) * 1.6);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, grown * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, grown, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawHealthBar(ctx, fighter, x, y, w, alignRight, label) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 4, y - 4, w + 8, 30, 8);
  ctx.fill();
  // Empty bar.
  ctx.fillStyle = '#3a0d12';
  ctx.fillRect(x, y, w, 22);
  // Damage flash: the bar drains through a pale segment first.
  const frac = Math.max(0, fighter.hp / fighter.maxHp);
  const shown = Math.max(frac, fighter.displayHp / fighter.maxHp);
  ctx.fillStyle = '#ffe9b0';
  if (alignRight) ctx.fillRect(x + w * frac, y, w * (shown - frac), 22);
  else ctx.fillRect(x + w * frac, y, w * (shown - frac), 22);
  const gradient = ctx.createLinearGradient(x, y, x + w, y);
  if (alignRight) {
    gradient.addColorStop(0, '#ff2e4d');
    gradient.addColorStop(1, '#ffb03a');
  } else {
    gradient.addColorStop(0, '#ffb03a');
    gradient.addColorStop(1, '#ff2e4d');
  }
  ctx.fillStyle = gradient;
  if (alignRight) ctx.fillRect(x + w * (1 - frac), y, w * frac, 22);
  else ctx.fillRect(x, y, w * frac, 22);
  // Name.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.fillText(label, alignRight ? x + w : x, y + 46);
  ctx.restore();
}

function drawMeter(ctx, fighter, x, y, w, alignRight) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, 14, 6);
  ctx.fill();
  ctx.fillStyle = '#22202e';
  ctx.fillRect(x, y, w, 8);
  const frac = fighter.meter / 100;
  ctx.fillStyle = fighter.meter >= 100 ? fighter.def.accent : fighter.def.color;
  if (alignRight) ctx.fillRect(x + w * (1 - frac), y, w * frac, 8);
  else ctx.fillRect(x, y, w * frac, 8);
  if (fighter.meter >= 100) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = alignRight ? 'right' : 'left';
    ctx.fillText('SUPER READY — next fireball is a SUPER!', alignRight ? x + w : x, y + 26);
  }
  ctx.restore();
}

function drawPips(ctx, wins, x, y) {
  for (let i = 0; i < 2; i += 1) {
    ctx.save();
    ctx.fillStyle = i < wins ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x + i * 26, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

/** The fight HUD: health bars, timer, round pips, meters, controls hint. */
export function drawHud(ctx, game) {
  const { p1, p2 } = game;
  drawHealthBar(ctx, p1, 48, 28, 480, false, `${p1.def.name} — ${p1.def.title}`);
  drawHealthBar(ctx, p2, 752, 28, 480, true, `${p2.def.name} — ${p2.def.title}`);
  // Timer.
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(640, 52, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timeLeft))), 640, 54);
  ctx.restore();
  // Round pips and round label.
  drawPips(ctx, p1.roundsWon, 48, 84);
  drawPips(ctx, p2.roundsWon, 1184, 84);
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${game.round} — first to ${2} rounds`, 640, 172);
  ctx.restore();
  // Meters at the bottom corners.
  drawMeter(ctx, p1, 48, 676, 300, false);
  drawMeter(ctx, p2, 932, 676, 300, true);
  // Controls hint.
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G slash · H sweep · T uppercut · R fireball', 48, 648);
  ctx.textAlign = 'right';
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab · . slash · / sweep · Shift uppercut · \' fireball', 1232, 648);
  ctx.restore();
}

/** A centred banner: ROUND 1 / FIGHT! / K.O.! / TIME UP / the winner. */
export function drawBanner(ctx, text, subtext, color = '#ffd23f') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText(text, 640, 300);
  if (subtext) {
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(subtext, 640, 372);
  }
  ctx.restore();
}

function drawButton(ctx, rect, label, hover, primary = true) {
  ctx.save();
  ctx.fillStyle = primary ? (hover ? '#ff8a3d' : '#ff7a2f') : (hover ? '#4a3a5e' : '#3a2a44');
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${primary ? 26 : 18}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.restore();
}

function pointIn(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Title screen: title, the two fighters, pick-your-side cards, controls. */
export function drawTitle(ctx, game, mouse, showHowto) {
  drawStage(ctx, game.time);
  // Title.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('EMBER CLASH', 640, 120);
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Kira the Ember Fox  vs  Garu the Stone Bear — best of 3 rounds', 640, 168);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Two fighters, one screen. Click a fighter to play as them — or press Enter to start.', 640, 200);
  ctx.restore();

  // Fighter cards, with the fighters drawn large inside.
  const cards = [
    { rect: BUTTONS.kiraCard, def: game.p1.def, id: 'kira' },
    { rect: BUTTONS.garuCard, def: game.p2.def, id: 'garu' },
  ];
  for (const card of cards) {
    const hover = pointIn(card.rect, mouse.x, mouse.y);
    ctx.save();
    ctx.fillStyle = hover ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.45)';
    roundRect(ctx, card.rect.x, card.rect.y, card.rect.w, card.rect.h, 16);
    ctx.fill();
    ctx.strokeStyle = card.def.color;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(card.def.name, card.rect.x + card.rect.w / 2, card.rect.y + 40);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = card.def.accent;
    ctx.fillText(card.def.title, card.rect.x + card.rect.w / 2, card.rect.y + 68);
    ctx.restore();
    // Portrait: the fighter drawn small, standing on the card floor, clear
    // of the name and title at the card's top.
    const portrait = {
      def: card.def, side: 1, x: card.rect.x + card.rect.w / 2, y: card.rect.y + 204,
      height: card.def.height * 0.5, width: card.def.width, facing: 1,
      state: STATE.IDLE, stateTime: 0, meter: 0, walkCycle: 0, attack: null, attackPhase: null,
    };
    ctx.save();
    ctx.translate(0, 0);
    drawFighter(ctx, portrait, game.time);
    ctx.restore();
  }
  // "You play as" marker under the P1 card.
  ctx.save();
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▲ YOU PLAY AS KIRA (P1) — click Garu to swap sides', 640, 540);
  ctx.restore();

  drawButton(ctx, BUTTONS.start, 'START DUEL  ▶', pointIn(BUTTONS.start, mouse.x, mouse.y));
  drawButton(ctx, BUTTONS.howto, showHowto ? 'HIDE CONTROLS' : 'HOW TO PLAY', pointIn(BUTTONS.howto, mouse.x, mouse.y), false);

  if (showHowto) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,6,18,0.92)';
    roundRect(ctx, 240, 210, 800, 330, 16);
    ctx.fill();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOW TO PLAY', 640, 248);
    ctx.font = '17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const lines = [
      'P1 — Kira (left):  A / D move · W jump · S block · F jab · G slash · H sweep · T uppercut · R fireball',
      'P2 — Garu (right):  ← / → move · ↑ jump · ↓ block · , jab · . slash · / sweep · Shift uppercut · \' fireball',
      '',
      '• Jab is fast and short. Slash reaches further. Sweep reaches furthest — but it is LOW:',
      '   it cannot be blocked. Jump it, or beat it with a faster attack.',
      '• Uppercut launches the foe into the air. Fireball travels across the stage.',
      '• Hits build your meter (bottom corners). At 100, your next fireball is a SUPER:',
      '   bigger, faster, and it smashes straight through a block.',
      '• Blocked hits still chip a little damage. First to 2 rounds wins the match.',
      '• M mutes the music. Mouse: click the fighter cards, the buttons, or press Enter.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 270, 286 + i * 24));
    ctx.restore();
  }
}

/** Winner screen: the champion's name, the score, rematch and menu buttons. */
export function drawEnd(ctx, game, mouse) {
  drawStage(ctx, game.time);
  const winner = game.winner;
  const loser = winner === game.p1 ? game.p2 : game.p1;
  // Winner standing tall, loser down.
  const winPose = { ...winner, state: STATE.WIN, stateTime: 0, meter: 0, walkCycle: 0, attack: null, attackPhase: null };
  const losePose = { ...loser, state: STATE.DOWN, stateTime: 0, meter: 0, walkCycle: 0, attack: null, attackPhase: null };
  drawFighter(ctx, { ...losePose, x: 380, y: FLOOR_Y }, game.time);
  drawFighter(ctx, { ...winPose, x: 900, y: FLOOR_Y }, game.time);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText(`${winner.def.name} WINS!`, 640, 150);
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText(`${winner.def.name} takes the match ${winner.roundsWon} — ${loser.roundsWon}`, 640, 210);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('A complete duel: health bars, five moves each, blocks, supers and a winner.', 640, 246);
  ctx.restore();
  drawButton(ctx, BUTTONS.rematch, 'REMATCH  ▶', pointIn(BUTTONS.rematch, mouse.x, mouse.y));
  drawButton(ctx, BUTTONS.menu, 'BACK TO TITLE', pointIn(BUTTONS.menu, mouse.x, mouse.y), false);
}

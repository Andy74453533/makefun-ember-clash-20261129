// Ember Clash — main.js
// One clear job: boot the game and run it. The fixed-step loop, the canvas,
// the screen dispatch (title / fight / end), the menu's keyboard and mouse
// wiring, and the ?shot= scene mode that paints one staged frame for the
// screenshots and sets window.__shotReady.

import { STEP, VIEW } from './config.js';
import { Game } from './game.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { BUTTONS, SCREEN_END, SCREEN_FIGHT, SCREEN_TITLE, drawBanner, drawEnd, drawFighter, drawHud, drawParticles, drawProjectiles, drawStage, drawTitle } from './render.js';
import { ensureAudio, isMuted, startMusic, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const game = new Game();
const input = new Input(canvas);

function pointIn(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Draw the current screen, with screen shake applied to the fight. */
function render() {
  ctx.save();
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (game.screen === SCREEN_TITLE) {
    drawTitle(ctx, game, input.mouse, game.showHowto);
  } else if (game.screen === SCREEN_END) {
    drawEnd(ctx, game, input.mouse);
  } else {
    if (game.shake > 0) {
      ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    }
    drawStage(ctx, game.time);
    drawFighter(ctx, game.p2, game.time);
    drawFighter(ctx, game.p1, game.time);
    drawProjectiles(ctx, game.projectiles);
    drawParticles(ctx, game.particles);
    drawHud(ctx, game);
    if (game.banner) drawBanner(ctx, game.banner.text, game.banner.subtext, game.banner.color);
  }
  ctx.restore();
}

/** Title-screen keys: Enter starts, M mutes, 1/2 pick a side. */
function handleTitleKey(code) {
  if (code === 'Enter' || code === 'Space') {
    ensureAudio();
    startMusic();
    game.startMatch();
  } else if (code === 'KeyM') {
    ensureAudio();
    toggleMute();
  } else if (code === 'Digit1' || code === 'Digit2') {
    if ((code === 'Digit2') !== game.swapSides) game.swapFighters();
  }
}

/** Title-screen clicks: fighter cards swap sides, buttons act. */
function handleTitleClick(x, y) {
  ensureAudio();
  if (pointIn(BUTTONS.kiraCard, x, y)) {
    if (game.swapSides) game.swapFighters();
    startMusic();
    return;
  }
  if (pointIn(BUTTONS.garuCard, x, y)) {
    if (!game.swapSides) game.swapFighters();
    startMusic();
    return;
  }
  if (pointIn(BUTTONS.start, x, y)) {
    startMusic();
    game.startMatch();
    return;
  }
  if (pointIn(BUTTONS.howto, x, y)) game.showHowto = !game.showHowto;
}

/** Winner-screen keys and clicks: Enter rematches, Esc goes to the title. */
function handleEndKey(code) {
  if (code === 'Enter' || code === 'Space') {
    ensureAudio();
    startMusic();
    game.startMatch();
  } else if (code === 'Escape') {
    game.backToTitle();
  }
}

function handleEndClick(x, y) {
  ensureAudio();
  if (pointIn(BUTTONS.rematch, x, y)) {
    startMusic();
    game.startMatch();
  } else if (pointIn(BUTTONS.menu, x, y)) {
    game.backToTitle();
  }
}

input.onKey = (code) => {
  if (code === 'KeyM' && game.screen === SCREEN_FIGHT) {
    ensureAudio();
    toggleMute();
    return;
  }
  if (game.screen === SCREEN_TITLE) handleTitleKey(code);
  else if (game.screen === SCREEN_END) handleEndKey(code);
  else if (code === 'Escape') game.backToTitle();
};

input.onClick = (x, y) => {
  if (game.screen === SCREEN_TITLE) handleTitleClick(x, y);
  else if (game.screen === SCREEN_END) handleEndClick(x, y);
  else ensureAudio();
};

// Screenshot scenes: ?shot=cover|clash|special|ko paints one staged frame
// of the real game and stops — no loop, no audio, no input needed.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  try {
    stageShot(shotName, game);
    render();
  } catch (error) {
    document.title = `shot error: ${error.message}`;
    console.error(error);
  }
  window.__shotReady = true;
} else {
  // The live game: fixed steps, rendering each animation frame.
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const intent1 = input.intentFor(P1_KEYS);
      const intent2 = input.intentFor(P2_KEYS);
      game.step(STEP, intent1, intent2);
      input.endFrame();
    }
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Mute state for the HUD hint, and a debug handle for playtesting.
window.__emberMuted = () => isMuted();
window.__game = game;

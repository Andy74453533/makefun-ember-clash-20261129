# Ember Clash — Two-Player Fighting Game

[![make.fun — best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Andy74453533/makefun-ember-clash-20261129/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Andy74453533/makefun-ember-clash-20261129/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Entry for the [make.fun bounty "Make the best two-player fighting game"](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) — a $100 prize pool shared by the top 50 entries.

## The game

**Ember Clash** is an original 2D fighting game that runs entirely from static files — no build step, no network requests. Two fighters share one screen in a night-festival ring under paper lanterns:

- **Kira the Ember Fox** — fast and light: quick jab, flame slash, long tail sweep, rising uppercut, fireball.
- **Garu the Stone Bear** — slow and heavy: stone paw, belly slam, quake stomp, mountain uppercut, rock toss.

Every move has its own reach, startup, active frames and recovery, so the match-up is something you can learn: jab is fast and short, slash reaches further, sweep reaches furthest but is **low and unblockable** — jump it or beat it with a faster attack. Uppercut launches the foe into the air. Fireballs travel across the stage, and blocked hits still chip a little damage.

- **Best of 3 rounds**, 60-second clock, round pips, and a K.O. / TIME UP banner that names the round winner.
- **Meter and super:** hits build your meter (bottom corners). At 100, your next fireball becomes a **super** — bigger, faster, and it smashes straight through a block.
- **Feel:** hitstop freezes the action on every landed blow, hits burst into sparks and an impact flash, heavy hits shake the screen, and a guard shows a blue shimmer.
- **Sound:** every effect and the festival groove are synthesised live with Web Audio — no audio files. `M` mutes.
- **Mouse + keyboard:** click the fighter cards to choose your side, click START DUEL / REMATCH, or press Enter. The title screen plays itself behind the menu as an attract mode.

### Controls

| | P1 — Kira (left) | P2 — Garu (right) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab | F | , (or N) |
| Slash | G | . (or M) |
| Sweep (low, unblockable) | H | / |
| Uppercut | T | Shift |
| Fireball / super | R | ' |

## How it runs

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Serve `game/` with any static server and open `game/index.html` in desktop Chrome to play.

## Layout

- `game/index.html` — page shell: canvas, no external references
- `game/src/config.js` — fighters, moves, stage and tuning numbers
- `game/src/audio.js` — synthesised Web Audio effects and music (no audio files)
- `game/src/input.js` — keyboard + mouse intents for both players
- `game/src/fighter.js` — one fighter's body, state machine and moves
- `game/src/combat.js` — hit resolution, projectiles, hitstop, sparks
- `game/src/render.js` — stage, vector-art fighters, HUD, menus
- `game/src/game.js` — the match: screens, rounds, timer, demo autopilot
- `game/src/shots.js` — the four staged screenshot scenes (`?shot=…`)
- `game/src/main.js` — boot and the fixed-step game loop

## License

MIT — see [LICENSE](LICENSE).

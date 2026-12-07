// Main: wires the canvas, the game loop and the input together. It owns the
// clock, the walking animation and the moment a walk ends and the queued
// action fires ("walk there, then use it"). It also handles the ?shot=
// query that stages a deterministic frame for screenshots.

import { createWorld, walkTo } from './world.js';
import { render } from './render.js';
import { clickAt, keyDown, toGameCoords, hoverAt } from './input.js';
import { stageShot } from './shots.js';
import { sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = createWorld();
game.fresh = restartGame;
window.__game = game; // handy for play-testing from the console

/** Start over from a fresh world, straight into play. */
function restartGame() {
  const fresh = createWorld();
  for (const key of Object.keys(fresh)) game[key] = fresh[key];
  game.fresh = restartGame;
  game.screen = 'play';
  game.startedAt = game.time;
  sfx.success();
}

// ---- the clock and the loop ----------------------------------------------

let lastNow = performance.now();
let stepSoundAt = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  if (!game.shotMode) {
    game.time += dt;
    update(dt);
  }
  render(ctx, game, game.shotTime ?? game.time);
  requestAnimationFrame(frame);
}

/** Advance walking; when Pip arrives, run the queued action at once. */
function update(dt) {
  const p = game.player;
  if (p.walking && p.targetX !== null) {
    const dx = p.targetX - p.x;
    const step = 260 * dt;
    p.phase += dt;
    if (Math.abs(dx) <= step) {
      p.x = p.targetX;
      p.targetX = null;
      p.walking = false;
      const action = game.pendingAction;
      game.pendingAction = null;
      if (action) action();
    } else {
      p.x += Math.sign(dx) * step;
      p.facing = Math.sign(dx);
      if (game.time - stepSoundAt > 0.28) {
        stepSoundAt = game.time;
        sfx.step();
      }
    }
  } else if (p.walking) {
    p.walking = false;
  }
}

// ---- input wiring --------------------------------------------------------

canvas.addEventListener('mousemove', (event) => {
  const { x, y } = toGameCoords(canvas, event);
  const hover = hoverAt(game, x, y);
  game.hover = { x, y, label: hover.label };
  canvas.style.cursor = hover.cursor;
});

canvas.addEventListener('mouseleave', () => {
  game.hover = null;
  canvas.style.cursor = 'default';
});

canvas.addEventListener('click', (event) => {
  const { x, y } = toGameCoords(canvas, event);
  clickAt(game, x, y);
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'm' || event.key === 'M') {
    const muted = toggleMute();
    game.toast = muted ? 'Sound off.' : 'Sound on.';
    game.toastUntil = game.time + 1.5;
    return;
  }
  keyDown(game, event.key);
});

// ---- screenshot staging ---------------------------------------------------

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  game.shotMode = true;
  game.shotTime = 3.0; // a fixed moment, so twinkles and glints never move
  stageShot(game, shot);
  // One synchronous paint so the frame exists even before the first rAF tick.
  render(ctx, game, game.shotTime);
}

requestAnimationFrame(frame);

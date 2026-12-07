// Rendering: one frame of the game. It draws, in order: the room's painted
// background, the cat, Pip, the hotspot glints, the hover label, the dialogue
// box, the inventory strip and any toast. It never changes game state.

import { INVENTORY_Y, PALETTE, VIEW_WIDTH, VIEW_HEIGHT } from './config.js';
import {
  drawBakery, drawPantry, drawGarden, drawPip, drawCat, rr,
} from './art.js';
import { hotspotsFor } from './world.js';
import { currentLine } from './dialogue.js';
import { drawInventory } from './inventory.js';
import { currentHint } from './world.js';

/** Draw the whole game for the current moment. */
export function render(ctx, game, time) {
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (game.screen === 'title') {
    drawTitle(ctx, game, time);
    return;
  }
  if (game.screen === 'win') {
    drawWin(ctx, game, time);
    return;
  }
  drawScene(ctx, game, time);
  drawInventory(ctx, game);
  drawDialogueBox(ctx, game, time);
  drawToast(ctx, game, time);
}

function drawScene(ctx, game, time) {
  const flags = game.flags;
  if (game.room === 'pantry') drawPantry(ctx, flags, time);
  else if (game.room === 'garden') drawGarden(ctx, flags, time);
  else drawBakery(ctx, flags, time);

  // Barnaby: asleep on the flour sack, or sitting by the oven once lured.
  if (game.room === 'bakery') {
    const pose = game.flags.catAwake ? (game.flags.catFed ? 'purring' : 'awake') : 'asleep';
    drawCat(ctx, game.cat.x, game.cat.y, pose, time);
  }

  // Hotspot glints: small pulsing dots that say "something here answers".
  const pulse = 0.55 + 0.45 * Math.sin(time * 2.4);
  for (const hs of hotspotsFor(game)) {
    const cx = hs.x + hs.w / 2;
    const cy = hs.y + hs.h / 2;
    ctx.fillStyle = `rgba(255, 233, 168, ${(0.35 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 10 + pulse * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 233, 168, ${(0.85 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pip, walking or standing.
  const p = game.player;
  drawPip(ctx, p.x, p.y, p.facing, p.phase, p.walking);

  // Hover label: a little tag above the cursor's hotspot.
  if (game.hover && game.hover.label) {
    const label = game.hover.label;
    ctx.font = 'bold 15px Georgia, serif';
    const w = ctx.measureText(label).width + 24;
    const lx = Math.max(8, Math.min(1272 - w, game.hover.x + 14));
    const ly = Math.max(8, game.hover.y - 34);
    ctx.fillStyle = 'rgba(30, 20, 12, 0.88)';
    rr(ctx, lx, ly, w, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'left';
    ctx.fillText(label, lx + 12, ly + 18);
  }

  // Room name and hint, top corners.
  ctx.fillStyle = 'rgba(30, 20, 12, 0.55)';
  rr(ctx, 12, 12, 210, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#f7e8c8';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  const roomName = game.room === 'pantry' ? 'The Pantry' : game.room === 'garden' ? 'The Night Garden' : 'The Bakery';
  ctx.fillText(roomName, 26, 32);
  ctx.fillStyle = 'rgba(30, 20, 12, 0.55)';
  const hint = `★ ${currentHint(game)}`;
  ctx.font = '14px Georgia, serif';
  const hw = ctx.measureText(hint).width + 24;
  rr(ctx, 1280 - hw - 12, 12, hw, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(hint, 1280 - hw, 32);
}

function drawDialogueBox(ctx, game, time) {
  const line = currentLine(game);
  if (!line) return;
  // The box sits low so the character stays visible above it.
  const boxY = 496;
  ctx.fillStyle = 'rgba(24, 16, 10, 0.92)';
  rr(ctx, 90, boxY, 1100, 104, 14);
  ctx.fill();
  ctx.strokeStyle = '#c98a3e';
  ctx.lineWidth = 3;
  rr(ctx, 90, boxY, 1100, 104, 14);
  ctx.stroke();
  // Speaker tag.
  ctx.fillStyle = '#e8a94e';
  rr(ctx, 110, boxY - 14, 170, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(line.speaker, 195, boxY + 6);
  // Blinking "click to continue", top right inside the box.
  if (Math.sin(time * 4) > -0.2) {
    ctx.fillStyle = '#b8a67e';
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('click to continue ▸', 1170, boxY + 16);
    ctx.textAlign = 'left';
  }
  // Text, wrapped to the box.
  ctx.fillStyle = '#fdf6e3';
  ctx.font = '19px Georgia, serif';
  ctx.textAlign = 'left';
  const words = line.text.split(' ');
  const lines = [''];
  for (const word of words) {
    const trial = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
    if (ctx.measureText(trial).width > 1020) lines.push(word);
    else lines[lines.length - 1] = trial;
  }
  lines.slice(0, 3).forEach((textLine, i) => {
    ctx.fillText(textLine, 120, boxY + 42 + i * 26);
  });
}

function drawToast(ctx, game, time) {
  if (!game.toast || time > game.toastUntil) return;
  const alpha = Math.min(1, (game.toastUntil - time) / 0.6);
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 22px Georgia, serif';
  const w = ctx.measureText(game.toast).width + 48;
  ctx.fillStyle = 'rgba(30, 20, 12, 0.85)';
  rr(ctx, 640 - w / 2, 210, w, 44, 12);
  ctx.fill();
  ctx.strokeStyle = '#e8a94e';
  ctx.lineWidth = 2;
  rr(ctx, 640 - w / 2, 210, w, 44, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.fillText(`★ ${game.toast}`, 640, 239);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, game, time) {
  // Dawn-to-dusk bakery backdrop: warm gradient, big moon, oven silhouette.
  const sky = ctx.createLinearGradient(0, 0, 0, 600);
  sky.addColorStop(0, '#1c2340');
  sky.addColorStop(0.6, '#4a2f4e');
  sky.addColorStop(1, '#c96f2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 600);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(1060, 130, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 233, 168, 0.25)';
  ctx.beginPath();
  ctx.arc(1060, 130, 100, 0, Math.PI * 2);
  ctx.fill();
  // Rolling rooftops.
  ctx.fillStyle = '#241a2e';
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.lineTo(0, 470);
  ctx.quadraticCurveTo(200, 400, 420, 470);
  ctx.quadraticCurveTo(640, 540, 860, 460);
  ctx.quadraticCurveTo(1080, 380, 1280, 470);
  ctx.lineTo(1280, 600);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f7e8c8';
  for (const wx of [180, 520, 900]) {
    ctx.fillRect(wx, 480, 26, 34);
    ctx.fillStyle = 'rgba(247, 232, 200, 0.5)';
    ctx.fillRect(wx + 30, 500, 20, 24);
    ctx.fillStyle = '#f7e8c8';
  }
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(0, 600, 1280, 120);

  // Title text.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText('Pip & the Midnight Loaf', 640, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f7e8c8';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('A tiny mouse. A sleeping cat. One legendary loaf — before dawn.', 640, 240);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#d8cbb0';
  ctx.fillText('A point-and-click adventure: explore, talk, collect, and bake.', 640, 280);
  ctx.fillText('Click to walk. Click things to use them. Click an item, then a hotspot, to combine.', 640, 310);

  // Pip and Barnaby posing together.
  drawPip(ctx, 480, 560, 1, time, false);
  drawCat(ctx, 800, 560, 'awake', time);

  // Start button.
  const pulse = 0.75 + 0.25 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#e8a94e';
  rr(ctx, 520, 620, 240, 56, 14);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#241a12';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('▶  Start Baking', 640, 657);
  ctx.fillStyle = '#b8a67e';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Best played with a mouse. Sound on, if you like. (M mutes.)', 640, 700);
  ctx.textAlign = 'left';
}

function drawWin(ctx, game, time) {
  // Dawn breaking over the bakery: warm gold sky, the loaf glowing.
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#f7c95e');
  sky.addColorStop(0.55, '#f2a54e');
  sky.addColorStop(1, '#d96b4e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#fff3c8';
  ctx.beginPath();
  ctx.arc(640, 330, 90 + Math.sin(time * 1.5) * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 200, 0.4)';
  ctx.beginPath();
  ctx.arc(640, 330, 150, 0, Math.PI * 2);
  ctx.fill();
  // The loaf, big and proud, on a pedestal of light.
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(560, 470, 160, 16);
  ctx.fillStyle = '#c98a3e';
  ctx.beginPath();
  ctx.ellipse(640, 440, 120, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a86a24';
  ctx.beginPath();
  ctx.moveTo(570, 410);
  ctx.lineTo(600, 392);
  ctx.moveTo(630, 400);
  ctx.lineTo(660, 384);
  ctx.moveTo(690, 408);
  ctx.lineTo(715, 394);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(640, 440, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#5d2a12';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('The Midnight Loaf!', 640, 120);
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('Pip baked the moon into bread — just as the sun came up.', 640, 165);
  if (game.flags.catFed) {
    ctx.fillText('Barnaby purred the whole time. He earned the first slice.', 640, 200);
  } else {
    ctx.fillText('Barnaby woke to the smell and forgave everything.', 640, 200);
  }
  // Stats.
  const seconds = Math.max(0, Math.round((game.finishedAt || game.time) - game.startedAt));
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  ctx.font = '20px Georgia, serif';
  ctx.fillText(
    `Baked in ${minutes}:${String(secs).padStart(2, '0')}  •  ${game.clicks} clicks  •  ${game.puzzlesSolved} puzzles solved`,
    640, 540,
  );
  ctx.fillStyle = '#241a12';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('Click anywhere to bake it all over again.', 640, 690);
  ctx.textAlign = 'left';
}

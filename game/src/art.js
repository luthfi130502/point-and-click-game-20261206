// Procedural painting: every background, character and icon is drawn with
// canvas paths from this module alone. There are no image files in the game.
// All randomness is seeded, so the same moment always paints the same frame.

import { PALETTE, WALK_FLOOR_Y } from './config.js';

/** Deterministic pseudo-random generator (mulberry32). */
export function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One fixed star field, shared by every night scene.
const starRand = seededRandom(20261206);
const STARS = [];
for (let i = 0; i < 90; i += 1) {
  STARS.push({
    x: starRand() * 1280,
    y: starRand() * 300,
    r: 0.6 + starRand() * 1.5,
    twinkle: starRand() * Math.PI * 2,
  });
}

/** Rounded rectangle path, filled by the caller. */
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

/** Night sky with twinkling stars and a big soft moon. */
export function drawNightSky(ctx, time, moonX, moonY, moonR) {
  const sky = ctx.createLinearGradient(0, 0, 0, 600);
  sky.addColorStop(0, PALETTE.nightDeep);
  sky.addColorStop(0.7, PALETTE.night);
  sky.addColorStop(1, '#2c3358');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 600);
  for (const star of STARS) {
    const alpha = 0.35 + 0.55 * Math.abs(Math.sin(time * 0.7 + star.twinkle));
    ctx.fillStyle = `rgba(255, 244, 200, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Moon with a soft halo.
  const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 2.6);
  halo.addColorStop(0, 'rgba(255, 233, 168, 0.55)');
  halo.addColorStop(1, 'rgba(255, 233, 168, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - moonR * 3, moonY - moonR * 3, moonR * 6, moonR * 6);
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 178, 110, 0.55)';
  ctx.beginPath();
  ctx.arc(moonX - moonR * 0.3, moonY - moonR * 0.2, moonR * 0.14, 0, Math.PI * 2);
  ctx.arc(moonX + moonR * 0.25, moonY + moonR * 0.3, moonR * 0.1, 0, Math.PI * 2);
  ctx.fill();
}

/** The moonbeam that falls through the open shutter onto the windowsill. */
function drawMoonbeam(ctx, time) {
  const beam = ctx.createLinearGradient(150, 120, 330, 470);
  beam.addColorStop(0, 'rgba(255, 233, 168, 0.34)');
  beam.addColorStop(1, 'rgba(255, 233, 168, 0.02)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(150, 120);
  ctx.lineTo(330, 120);
  ctx.lineTo(430, 470);
  ctx.lineTo(210, 470);
  ctx.closePath();
  ctx.fill();
  // Dust motes drifting in the beam.
  const moteRand = seededRandom(77);
  for (let i = 0; i < 14; i += 1) {
    const mx = 180 + moteRand() * 180 + Math.sin(time * 0.4 + i) * 8;
    const my = 150 + moteRand() * 300;
    ctx.fillStyle = `rgba(255, 240, 190, ${0.25 + 0.3 * Math.abs(Math.sin(time + i))})`;
    ctx.beginPath();
    ctx.arc(mx, my, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The bakery: brick oven, shuttered window, counter, flour sack, doors. */
export function drawBakery(ctx, flags, time) {
  // Walls and floor.
  const wall = ctx.createLinearGradient(0, 0, 0, 520);
  wall.addColorStop(0, '#f3dfb6');
  wall.addColorStop(1, '#e3c48f');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 1280, 520);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(0, 470, 1280, 50);
  ctx.fillStyle = '#a06a3e';
  for (let x = 0; x < 1280; x += 64) ctx.fillRect(x, 470, 3, 50);
  ctx.fillStyle = '#7c4a26';
  ctx.fillRect(0, 520, 1280, 80);
  ctx.fillStyle = '#8f5a30';
  for (let x = 0; x < 1280; x += 90) ctx.fillRect(x, 520, 4, 80);

  // Window with wooden shutters (left): the night sky is painted clipped to
  // the window opening, so it never spills onto the bakery wall.
  ctx.fillStyle = '#5d3a1e';
  rr(ctx, 130, 90, 260, 250, 10);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.rect(146, 106, 228, 218);
  ctx.clip();
  ctx.fillStyle = '#101830';
  ctx.fillRect(146, 106, 228, 218);
  drawNightSky(ctx, time, 260, 180, 34);
  ctx.fillStyle = 'rgba(16, 24, 48, 0.25)';
  ctx.fillRect(146, 106, 228, 218);
  ctx.restore();
  ctx.strokeStyle = '#5d3a1e';
  ctx.lineWidth = 10;
  ctx.strokeRect(146, 106, 228, 218);
  ctx.beginPath();
  ctx.moveTo(260, 106);
  ctx.lineTo(260, 324);
  ctx.moveTo(146, 215);
  ctx.lineTo(374, 215);
  ctx.stroke();
  // Shutter panels: closed they cover the window; open they fold aside.
  ctx.fillStyle = '#6d4a2f';
  if (!flags.shutterOpen) {
    rr(ctx, 138, 98, 110, 234, 6);
    ctx.fill();
    rr(ctx, 272, 98, 110, 234, 6);
    ctx.fill();
    ctx.fillStyle = '#4e3018';
    for (let y = 120; y < 320; y += 26) {
      ctx.fillRect(146, y, 94, 6);
      ctx.fillRect(280, y, 94, 6);
    }
    ctx.fillStyle = '#e8a94e';
    ctx.beginPath();
    ctx.arc(246, 215, 7, 0, Math.PI * 2);
    ctx.arc(274, 215, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    rr(ctx, 96, 98, 44, 234, 6);
    ctx.fill();
    rr(ctx, 380, 98, 44, 234, 6);
    ctx.fill();
    drawMoonbeam(ctx, time);
  }

  // Moonflower pot on the windowsill.
  ctx.fillStyle = '#8a4a2e';
  rr(ctx, 205, 330, 110, 54, 8);
  ctx.fill();
  ctx.fillStyle = '#6d3a22';
  ctx.fillRect(205, 330, 110, 12);
  drawMoonflowerPlant(ctx, 260, 330, flags, time);

  // Recipe card pinned on the wall.
  ctx.fillStyle = PALETTE.paper;
  rr(ctx, 560, 70, 190, 150, 6);
  ctx.fill();
  ctx.strokeStyle = '#b98d4e';
  ctx.lineWidth = 2;
  ctx.strokeRect(568, 78, 174, 134);
  ctx.fillStyle = '#8a2f2f';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE MIDNIGHT LOAF', 655, 102);
  ctx.textAlign = 'left';
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = PALETTE.ink;
  const steps = [
    ['flourTaken', 'Moon Flour'],
    ['ovenLit', 'Light the oven'],
    ['moonflowerTaken', 'Pick a moonflower'],
    ['loafBaked', 'Bake before dawn'],
  ];
  steps.forEach(([flag, label], i) => {
    const y = 128 + i * 20;
    ctx.strokeStyle = '#8a6a3e';
    ctx.strokeRect(580, y - 11, 13, 13);
    if (flags[flag]) {
      ctx.strokeStyle = '#2f7a3a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(581, y - 4);
      ctx.lineTo(586, y + 1);
      ctx.lineTo(594, y - 9);
      ctx.stroke();
      ctx.lineWidth = 2;
    }
    ctx.fillStyle = flags[flag] ? '#7a7a6a' : PALETTE.ink;
    ctx.fillText(label, 600, y);
  });

  // Brick oven (right), with a fire that glows when lit.
  ctx.fillStyle = PALETTE.brickDark;
  rr(ctx, 880, 170, 320, 350, 24);
  ctx.fill();
  ctx.fillStyle = PALETTE.brick;
  rr(ctx, 892, 182, 296, 338, 18);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 210; y < 500; y += 34) ctx.fillRect(892, y, 296, 4);
  for (let x = 910; x < 1180; x += 58) ctx.fillRect(x, 182, 4, 338);
  // Arched mouth.
  ctx.fillStyle = '#241407';
  ctx.beginPath();
  ctx.moveTo(950, 470);
  ctx.lineTo(950, 400);
  ctx.arc(1040, 400, 90, Math.PI, 0);
  ctx.lineTo(1130, 470);
  ctx.closePath();
  ctx.fill();
  if (flags.ovenLit) {
    const fire = ctx.createRadialGradient(1040, 450, 8, 1040, 450, 110);
    fire.addColorStop(0, 'rgba(255, 214, 120, 0.95)');
    fire.addColorStop(0.5, 'rgba(255, 140, 50, 0.7)');
    fire.addColorStop(1, 'rgba(255, 90, 20, 0)');
    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.arc(1040, 450, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffcf6e';
    ctx.beginPath();
    const flick = Math.sin(time * 9) * 8;
    ctx.moveTo(1000, 470);
    ctx.quadraticCurveTo(1010, 400 + flick, 1040, 392 + flick);
    ctx.quadraticCurveTo(1070, 400 - flick, 1080, 470);
    ctx.closePath();
    ctx.fill();
    // Warm light spilling onto the floor.
    const glow = ctx.createRadialGradient(1040, 500, 10, 1040, 500, 260);
    glow.addColorStop(0, 'rgba(255, 170, 80, 0.22)');
    glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(780, 300, 520, 300);
  } else {
    ctx.fillStyle = '#3a2415';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('(cold and dark)', 1040, 440);
  }
  // Chimney and oven sign.
  ctx.fillStyle = PALETTE.brickDark;
  ctx.fillRect(1000, 110, 80, 66);
  ctx.fillStyle = PALETTE.paper;
  rr(ctx, 960, 250, 160, 34, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.brickDark;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('OVEN', 1040, 273);

  // Wooden counter (centre) with mixing bowl and matches.
  ctx.fillStyle = '#5d3a1e';
  rr(ctx, 470, 420, 360, 100, 10);
  ctx.fill();
  ctx.fillStyle = '#7a5230';
  rr(ctx, 470, 420, 360, 22, 10);
  ctx.fill();
  ctx.fillStyle = '#3d2712';
  ctx.fillRect(490, 470, 12, 50);
  ctx.fillRect(800, 470, 12, 50);
  // Mixing bowl.
  ctx.fillStyle = '#7a86c8';
  ctx.beginPath();
  ctx.arc(560, 418, 42, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8b96d8';
  ellipse(ctx, 560, 418, 42, 10);
  if (flags.doughInBowl) {
    ctx.fillStyle = '#f2ddb0';
    ellipse(ctx, 560, 416, 32, 8);
  }
  // Matches box, unless already taken.
  if (!flags.matchesTaken) {
    ctx.fillStyle = '#c94e3a';
    rr(ctx, 700, 392, 56, 28, 4);
    ctx.fill();
    ctx.fillStyle = '#f7e8c8';
    ctx.fillRect(700, 400, 56, 12);
    ctx.fillStyle = '#c94e3a';
    ctx.font = 'bold 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('MATCHES', 728, 409);
  }

  // Flour sack on the floor (left), with Barnaby asleep on it until lured away.
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(150, 520);
  ctx.quadraticCurveTo(140, 450, 185, 432);
  ctx.quadraticCurveTo(230, 420, 268, 440);
  ctx.quadraticCurveTo(292, 470, 280, 520);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b8a67e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(185, 432);
  ctx.quadraticCurveTo(210, 448, 240, 438);
  ctx.stroke();
  ctx.fillStyle = '#8a6a3e';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FLOUR', 214, 490);
  if (!flags.flourTaken) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ellipse(ctx, 214, 430, 26, 7);
  }

  // Doors: pantry (far left) and garden (far right edge).
  drawDoor(ctx, 18, 240, 92, 280, '#3f6a45', 'PANTRY');
  drawDoor(ctx, 1208, 240, 60, 280, '#2c4a6e', 'GARDEN');
}

function drawDoor(ctx, x, y, w, h, color, label) {
  ctx.fillStyle = '#3a2412';
  rr(ctx, x - 6, y - 8, w + 12, h + 12, 10);
  ctx.fill();
  ctx.fillStyle = color;
  rr(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x + 8, y + 8, w - 16, h * 0.4);
  ctx.fillStyle = '#e8c94e';
  ctx.beginPath();
  ctx.arc(x + w - 14, y + h / 2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7e8c8';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 34);
}

/** The moonflower: a closed bud, or an open glowing bloom in moonlight. */
export function drawMoonflowerPlant(ctx, x, potTop, flags, time) {
  ctx.strokeStyle = PALETTE.leafDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, potTop);
  ctx.quadraticCurveTo(x - 8, potTop - 34, x + 4, potTop - 62);
  ctx.stroke();
  ctx.fillStyle = PALETTE.leaf;
  ellipse(ctx, x - 22, potTop - 22, 20, 9);
  ellipse(ctx, x + 24, potTop - 40, 20, 9);
  const cx = x + 4;
  const cy = potTop - 78;
  if (flags.moonflowerBloomed) {
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 46);
    glow.addColorStop(0, 'rgba(255, 233, 168, 0.8)');
    glow.addColorStop(1, 'rgba(255, 233, 168, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6cf';
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + Math.sin(time * 0.5) * 0.05;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, 13, 7, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8a94e';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#7a86b8';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 10, 16, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d6a9a';
    ctx.beginPath();
    ctx.ellipse(cx - 6, cy + 2, 7, 12, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The pantry: shelves of jars, the toy, the oil can, yeast and milk. */
export function drawPantry(ctx, flags, time) {
  const wall = ctx.createLinearGradient(0, 0, 0, 520);
  wall.addColorStop(0, '#e8d3a8');
  wall.addColorStop(1, '#d3b57e');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 1280, 520);
  ctx.fillStyle = '#7c4a26';
  ctx.fillRect(0, 520, 1280, 80);
  ctx.fillStyle = '#8f5a30';
  for (let x = 0; x < 1280; x += 90) ctx.fillRect(x, 520, 4, 80);

  // Three long shelves.
  for (const shelfY of [150, 290, 430]) {
    ctx.fillStyle = '#6d4a2f';
    ctx.fillRect(180, shelfY, 920, 16);
    ctx.fillStyle = '#4e3018';
    ctx.fillRect(200, shelfY + 16, 14, 22);
    ctx.fillRect(1066, shelfY + 16, 14, 22);
  }
  // Jars and tins along the shelves (decorative).
  const jarColors = ['#c98a6a', '#8aa86a', '#c8a94e', '#7a86c8', '#b87a9a'];
  const jarRand = seededRandom(4242);
  for (const shelfY of [150, 290, 430]) {
    for (let i = 0; i < 7; i += 1) {
      const jx = 210 + i * 62 + jarRand() * 18;
      const jh = 44 + jarRand() * 26;
      const jc = jarColors[Math.floor(jarRand() * jarColors.length)];
      ctx.fillStyle = jc;
      rr(ctx, jx, shelfY - jh, 40, jh, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(jx + 6, shelfY - jh + 6, 8, jh - 12);
      ctx.fillStyle = '#f7e8c8';
      ctx.fillRect(jx + 8, shelfY - jh - 8, 24, 10);
    }
  }
  // The squeaky toy mouse, on the middle shelf (until taken).
  if (!flags.toyTaken) {
    drawToyMouse(ctx, 640, 268, 1);
  }
  // Oil can on the top shelf (until taken).
  if (!flags.oilTaken) {
    ctx.fillStyle = '#8a9a4e';
    rr(ctx, 880, 96, 54, 54, 8);
    ctx.fill();
    ctx.fillStyle = '#6d7a38';
    ctx.beginPath();
    ctx.moveTo(934, 110);
    ctx.lineTo(962, 96);
    ctx.lineTo(962, 108);
    ctx.lineTo(934, 122);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d6a2c';
    ctx.fillRect(888, 84, 20, 16);
  }
  // Star yeast jar on the bottom shelf (until taken).
  if (!flags.yeastTaken) {
    ctx.fillStyle = '#e8c94e';
    rr(ctx, 420, 372, 46, 58, 8);
    ctx.fill();
    ctx.fillStyle = '#f7e8c8';
    ctx.fillRect(424, 366, 38, 10);
    ctx.fillStyle = '#8a6a1e';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('YEAST', 443, 402);
  }
  // Warm milk bottle (until taken).
  if (!flags.milkTaken) {
    ctx.fillStyle = '#fbf7ee';
    rr(ctx, 980, 380, 34, 50, 8);
    ctx.fill();
    ctx.fillStyle = '#d96b7a';
    ctx.fillRect(988, 366, 18, 16);
    ctx.fillStyle = '#e8e0cc';
    ctx.fillRect(980, 398, 34, 14);
  }
  // A hanging sign and the door back to the bakery.
  ctx.fillStyle = PALETTE.paper;
  rr(ctx, 520, 40, 240, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#8a6a3e';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE PANTRY', 640, 69);
  drawDoor(ctx, 18, 240, 92, 280, '#7a5230', 'BAKERY');
}

/** A small grey toy mouse with pink ears. */
export function drawToyMouse(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#9a9aa8';
  ellipse(ctx, 0, 0, 26, 16);
  ctx.beginPath();
  ctx.arc(-24, -6, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d96b7a';
  ctx.beginPath();
  ctx.arc(-18, -16, 8, 0, Math.PI * 2);
  ctx.arc(-30, -14, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9a9aa8';
  ctx.beginPath();
  ctx.arc(-18, -16, 4, 0, Math.PI * 2);
  ctx.arc(-30, -14, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c2118';
  ctx.beginPath();
  ctx.arc(-32, -8, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9a9aa8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(24, 2);
  ctx.quadraticCurveTo(40, 6, 44, -6);
  ctx.stroke();
  ctx.restore();
}

/** The night garden: moon, oak, fence, firewood and fireflies. */
export function drawGarden(ctx, flags, time) {
  drawNightSky(ctx, time, 1080, 130, 58);
  // Rolling hills.
  ctx.fillStyle = '#24402a';
  ctx.beginPath();
  ctx.moveTo(0, 420);
  ctx.quadraticCurveTo(320, 330, 640, 410);
  ctx.quadraticCurveTo(960, 480, 1280, 400);
  ctx.lineTo(1280, 600);
  ctx.lineTo(0, 600);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c4a30';
  ctx.beginPath();
  ctx.moveTo(0, 480);
  ctx.quadraticCurveTo(400, 420, 800, 480);
  ctx.quadraticCurveTo(1080, 520, 1280, 470);
  ctx.lineTo(1280, 600);
  ctx.lineTo(0, 600);
  ctx.closePath();
  ctx.fill();
  // Old oak tree (left).
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath();
  ctx.moveTo(150, 520);
  ctx.quadraticCurveTo(160, 360, 130, 300);
  ctx.lineTo(190, 300);
  ctx.quadraticCurveTo(180, 380, 210, 520);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c4a22';
  ctx.beginPath();
  ctx.arc(165, 250, 110, 0, Math.PI * 2);
  ctx.arc(80, 290, 70, 0, Math.PI * 2);
  ctx.arc(250, 290, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#33552c';
  ctx.beginPath();
  ctx.arc(165, 220, 70, 0, Math.PI * 2);
  ctx.arc(110, 260, 50, 0, Math.PI * 2);
  ctx.arc(225, 255, 50, 0, Math.PI * 2);
  ctx.fill();
  // Picket fence.
  ctx.fillStyle = '#d8cbb0';
  for (let x = 420; x < 1280; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, 470);
    ctx.lineTo(x + 12, 450);
    ctx.lineTo(x + 24, 470);
    ctx.lineTo(x + 24, 520);
    ctx.lineTo(x, 520);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(420, 486, 860, 8);
  // Firewood pile (right), until taken.
  if (!flags.firewoodTaken) {
    ctx.fillStyle = '#6d4a2f';
    for (const [lx, ly] of [[980, 500], [1010, 500], [995, 478], [1040, 500], [1025, 478]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 26, 12, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c8a06a';
      ctx.beginPath();
      ctx.ellipse(lx - 18, ly, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6d4a2f';
    }
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, 1010, 508, 60, 10);
  }
  // Fireflies drifting over the grass.
  const flyRand = seededRandom(99);
  for (let i = 0; i < 12; i += 1) {
    const fx = 300 + flyRand() * 850 + Math.sin(time * 0.6 + i * 2.1) * 26;
    const fy = 380 + flyRand() * 120 + Math.cos(time * 0.8 + i * 1.3) * 14;
    const glow = 0.3 + 0.7 * Math.abs(Math.sin(time * 1.6 + i));
    ctx.fillStyle = `rgba(220, 255, 140, ${glow.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stone path from the bakery door.
  ctx.fillStyle = '#8a8578';
  for (let i = 0; i < 6; i += 1) {
    ellipse(ctx, 120 + i * 46, 540 + (i % 2) * 8, 26, 10);
  }
  drawDoor(ctx, 18, 240, 92, 280, '#7a5230', 'BAKERY');
}

/** Pip, the little mouse baker: grey fur, pink ears, white apron, long tail. */
export function drawPip(ctx, x, y, facing, walkPhase, walking) {
  const bob = walking ? Math.sin(walkPhase * 10) * 3 : Math.sin(walkPhase * 2) * 1.2;
  ctx.save();
  ctx.translate(x, y + bob * 0.4);
  ctx.scale(1.3 * facing, 1.3);
  // Tail.
  ctx.strokeStyle = '#d8a0a8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-16, -14);
  ctx.quadraticCurveTo(-38, -6, -44, 8 + Math.sin(walkPhase * 6) * 3);
  ctx.stroke();
  // Feet.
  const step = walking ? Math.sin(walkPhase * 10) * 7 : 0;
  ctx.fillStyle = '#8a7a72';
  ellipse(ctx, -6 + step, -4, 9, 5);
  ellipse(ctx, 8 - step, -4, 9, 5);
  // Body with apron.
  ctx.fillStyle = '#9a9aa8';
  ellipse(ctx, 0, -30, 17, 24);
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath();
  ctx.moveTo(-12, -46);
  ctx.quadraticCurveTo(0, -50, 12, -46);
  ctx.lineTo(10, -12);
  ctx.quadraticCurveTo(0, -8, -10, -12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d8cbb0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, -46);
  ctx.lineTo(-16, -56);
  ctx.moveTo(12, -46);
  ctx.lineTo(16, -56);
  ctx.stroke();
  // Head and big round ears.
  ctx.fillStyle = '#9a9aa8';
  ctx.beginPath();
  ctx.arc(-12, -62, 11, 0, Math.PI * 2);
  ctx.arc(12, -62, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a0b0';
  ctx.beginPath();
  ctx.arc(-12, -62, 6, 0, Math.PI * 2);
  ctx.arc(12, -62, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a8a8b6';
  ctx.beginPath();
  ctx.arc(0, -52, 16, 0, Math.PI * 2);
  ctx.fill();
  // Snout, nose, eyes, whiskers.
  ctx.fillStyle = '#b8b8c6';
  ctx.beginPath();
  ctx.ellipse(12, -48, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d96b7a';
  ctx.beginPath();
  ctx.arc(20, -50, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1a20';
  ctx.beginPath();
  ctx.arc(6, -56, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(14, -48);
  ctx.lineTo(28, -52);
  ctx.moveTo(14, -45);
  ctx.lineTo(28, -43);
  ctx.stroke();
  // Baker's hat.
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath();
  ctx.moveTo(-14, -62);
  ctx.quadraticCurveTo(-16, -80, 0, -80);
  ctx.quadraticCurveTo(16, -80, 14, -62);
  ctx.quadraticCurveTo(0, -68, -14, -62);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Barnaby, the big orange tabby: curled asleep, sitting up, or purring. */
export function drawCat(ctx, x, y, pose, time) {
  ctx.save();
  ctx.translate(x, y);
  if (pose === 'asleep') {
    // Curled ball, tail wrapped round, slow breathing.
    const breathe = 1 + Math.sin(time * 1.2) * 0.02;
    ctx.scale(breathe, breathe);
    ctx.fillStyle = PALETTE.catOrange;
    ellipse(ctx, 0, -18, 52, 30);
    ctx.fillStyle = PALETTE.catCream;
    ellipse(ctx, 8, -8, 34, 16);
    // Head tucked on paws.
    ctx.fillStyle = PALETTE.catOrange;
    ctx.beginPath();
    ctx.arc(38, -26, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(24, -42);
    ctx.lineTo(28, -56);
    ctx.lineTo(36, -42);
    ctx.closePath();
    ctx.moveTo(44, -44);
    ctx.lineTo(50, -58);
    ctx.lineTo(56, -42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8a0b0';
    ctx.beginPath();
    ctx.moveTo(27, -44);
    ctx.lineTo(29, -52);
    ctx.lineTo(33, -44);
    ctx.closePath();
    ctx.moveTo(47, -45);
    ctx.lineTo(50, -53);
    ctx.lineTo(54, -44);
    ctx.closePath();
    ctx.fill();
    // Closed eyes and stripes.
    ctx.strokeStyle = '#8a4a1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(30, -28);
    ctx.quadraticCurveTo(34, -25, 38, -28);
    ctx.moveTo(44, -28);
    ctx.quadraticCurveTo(48, -25, 52, -28);
    ctx.stroke();
    ctx.strokeStyle = '#c96f2e';
    ctx.lineWidth = 5;
    for (const sx of [-30, -12, 6]) {
      ctx.beginPath();
      ctx.moveTo(sx, -44);
      ctx.lineTo(sx - 4, -20);
      ctx.stroke();
    }
    // Tail wrapped around.
    ctx.strokeStyle = PALETTE.catOrange;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-48, -6);
    ctx.quadraticCurveTo(-58, 6, -30, 8);
    ctx.stroke();
    ctx.fillStyle = '#f6d9a8';
    ctx.beginPath();
    ctx.arc(-30, 8, 6, 0, Math.PI * 2);
    ctx.fill();
    // A little "Z" floating above.
    ctx.fillStyle = '#7a86b8';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('z', 52, -72 - Math.sin(time) * 4);
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('z', 66, -88 - Math.sin(time + 1) * 4);
  } else {
    // Sitting up, tail curled, eyes open (awake or purring).
    ctx.fillStyle = PALETTE.catOrange;
    ellipse(ctx, 0, -26, 34, 42);
    ctx.fillStyle = PALETTE.catCream;
    ellipse(ctx, 0, -12, 22, 24);
    ctx.fillStyle = PALETTE.catOrange;
    ctx.beginPath();
    ctx.arc(0, -76, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-16, -92);
    ctx.lineTo(-12, -110);
    ctx.lineTo(-2, -94);
    ctx.closePath();
    ctx.moveTo(16, -92);
    ctx.lineTo(12, -110);
    ctx.lineTo(2, -94);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8a0b0';
    ctx.beginPath();
    ctx.moveTo(-14, -94);
    ctx.lineTo(-12, -104);
    ctx.lineTo(-6, -94);
    ctx.closePath();
    ctx.moveTo(14, -94);
    ctx.lineTo(12, -104);
    ctx.lineTo(6, -94);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1c1a20';
    ctx.beginPath();
    ctx.arc(-9, -78, 3, 0, Math.PI * 2);
    ctx.arc(9, -78, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d96b7a';
    ctx.beginPath();
    ctx.moveTo(-4, -68);
    ctx.lineTo(4, -68);
    ctx.lineTo(0, -63);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-6, -66);
    ctx.lineTo(-20, -70);
    ctx.moveTo(-6, -63);
    ctx.lineTo(-20, -60);
    ctx.moveTo(6, -66);
    ctx.lineTo(20, -70);
    ctx.moveTo(6, -63);
    ctx.lineTo(20, -60);
    ctx.stroke();
    ctx.strokeStyle = '#c96f2e';
    ctx.lineWidth = 4;
    for (const sx of [-18, 0, 18]) {
      ctx.beginPath();
      ctx.moveTo(sx, -64);
      ctx.lineTo(sx, -44);
      ctx.stroke();
    }
    // Tail with a happy curl; purring adds a little heart.
    ctx.strokeStyle = PALETTE.catOrange;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(30, -8);
    ctx.quadraticCurveTo(58, -2, 52, -30 + Math.sin(time * 3) * 3);
    ctx.stroke();
    if (pose === 'purring') {
      ctx.fillStyle = '#d96b7a';
      ctx.font = '20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('♥', 52, -52 - Math.sin(time * 2) * 4);
    }
  }
  ctx.restore();
}

/** A small painted icon for an inventory item, drawn at (x, y) inside `size`. */
export function drawItemIcon(ctx, itemId, x, y, size) {
  const s = size / 56;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineWidth = 2;
  if (itemId === 'toy') {
    drawToyMouse(ctx, 0, 2, 0.9);
  } else if (itemId === 'flour') {
    ctx.fillStyle = '#f7f2e4';
    ctx.beginPath();
    ctx.moveTo(-16, 20);
    ctx.quadraticCurveTo(-20, -8, -6, -14);
    ctx.quadraticCurveTo(6, -18, 14, -10);
    ctx.quadraticCurveTo(20, 4, 16, 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b8a67e';
    ctx.stroke();
    ctx.fillStyle = '#8a6a3e';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('FLOUR', 0, 8);
  } else if (itemId === 'matches') {
    ctx.fillStyle = '#c94e3a';
    rr(ctx, -20, -8, 40, 20, 3);
    ctx.fill();
    ctx.fillStyle = '#f7e8c8';
    ctx.fillRect(-20, -2, 40, 8);
    ctx.strokeStyle = '#e8c94e';
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.lineTo(-8, -8);
    ctx.moveTo(0, -18);
    ctx.lineTo(2, -8);
    ctx.moveTo(10, -15);
    ctx.lineTo(12, -8);
    ctx.stroke();
  } else if (itemId === 'firewood') {
    ctx.fillStyle = '#6d4a2f';
    ctx.beginPath();
    ctx.ellipse(-6, 4, 18, 8, 0.2, 0, Math.PI * 2);
    ctx.ellipse(8, -6, 18, 8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c8a06a';
    ctx.beginPath();
    ctx.ellipse(-22, 0, 5, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(-8, -10, 5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'oil') {
    ctx.fillStyle = '#8a9a4e';
    rr(ctx, -16, -6, 32, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#6d7a38';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(28, -8);
    ctx.lineTo(28, 0);
    ctx.lineTo(16, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d6a2c';
    ctx.fillRect(-10, -16, 12, 10);
  } else if (itemId === 'yeast') {
    ctx.fillStyle = '#e8c94e';
    rr(ctx, -14, -14, 28, 32, 6);
    ctx.fill();
    ctx.fillStyle = '#f7e8c8';
    ctx.fillRect(-14, -18, 28, 7);
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(-6, 2, 2.4, 0, Math.PI * 2);
    ctx.arc(4, 8, 2.4, 0, Math.PI * 2);
    ctx.arc(8, -2, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'moonflower') {
    ctx.strokeStyle = '#33552c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(0, -4);
    ctx.stroke();
    ctx.fillStyle = '#fff6cf';
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 10, -10 + Math.sin(a) * 10, 8, 4.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8a94e';
    ctx.beginPath();
    ctx.arc(0, -10, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'dough') {
    ctx.fillStyle = '#f2ddb0';
    ctx.beginPath();
    ctx.ellipse(0, 4, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(-8, 0, 2.4, 0, Math.PI * 2);
    ctx.arc(6, 8, 2.4, 0, Math.PI * 2);
    ctx.arc(10, -2, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'milk') {
    ctx.fillStyle = '#fbf7ee';
    rr(ctx, -10, -16, 20, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#d96b7a';
    ctx.fillRect(-7, -22, 14, 8);
    ctx.fillStyle = '#e8e0cc';
    ctx.fillRect(-10, 2, 20, 8);
  } else if (itemId === 'loaf') {
    ctx.fillStyle = '#c98a3e';
    ctx.beginPath();
    ctx.ellipse(0, 2, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a86a24';
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-6, -10);
    ctx.moveTo(0, -8);
    ctx.lineTo(6, -12);
    ctx.moveTo(10, -5);
    ctx.lineTo(16, -9);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(0, 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

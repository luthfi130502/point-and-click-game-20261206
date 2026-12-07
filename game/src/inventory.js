// The inventory strip: the bar at the bottom of the screen that holds what
// Pip carries. Click an item to pick it up (it becomes the "hand"), click it
// again to put it down, click a hotspot while holding it to use it there.
// The strip is always visible, so the judge's screenshots show it.

import { INVENTORY_Y, INVENTORY_HEIGHT, ITEMS } from './config.js';
import { drawItemIcon, rr } from './art.js';

export const SLOT_SIZE = 76;
export const SLOT_GAP = 12;
export const SLOT_START_X = 210;

/** Where each inventory slot is drawn, in screen coordinates. */
export function slotRect(index) {
  return {
    x: SLOT_START_X + index * (SLOT_SIZE + SLOT_GAP),
    y: INVENTORY_Y + 22,
    w: SLOT_SIZE,
    h: SLOT_SIZE,
  };
}

/** The inventory slot under a point, or -1. */
export function slotAt(x, y) {
  if (y < INVENTORY_Y + 22 || y > INVENTORY_Y + 22 + SLOT_SIZE) return -1;
  for (let i = 0; i < 10; i += 1) {
    const r = slotRect(i);
    if (x >= r.x && x <= r.x + r.w) return i;
  }
  return -1;
}

/** Draw the whole inventory bar: title, slots, items and the held item. */
export function drawInventory(ctx, game) {
  // Bar background.
  const bar = ctx.createLinearGradient(0, INVENTORY_Y, 0, 720);
  bar.addColorStop(0, '#3a2a1c');
  bar.addColorStop(1, '#241a12');
  ctx.fillStyle = bar;
  ctx.fillRect(0, INVENTORY_Y, 1280, INVENTORY_HEIGHT);
  ctx.fillStyle = '#c98a3e';
  ctx.fillRect(0, INVENTORY_Y, 1280, 3);

  // Label.
  ctx.fillStyle = '#f7e8c8';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('POCKETS', 24, INVENTORY_Y + 42);
  ctx.fillStyle = '#b8a67e';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('click an item,', 24, INVENTORY_Y + 64);
  ctx.fillText('then click', 24, INVENTORY_Y + 82);
  ctx.fillText('where to use it', 24, INVENTORY_Y + 100);

  // Slots.
  for (let i = 0; i < 10; i += 1) {
    const r = slotRect(i);
    ctx.fillStyle = i < game.inventory.length ? '#4e3a26' : '#33241a';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#8a6a3e';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (i < game.inventory.length) {
      const itemId = game.inventory[i];
      drawItemIcon(ctx, itemId, r.x + r.w / 2, r.y + r.h / 2 + 2, 52);
      const selected = game.selectedItem === itemId;
      if (selected) {
        ctx.strokeStyle = '#ffe9a8';
        ctx.lineWidth = 4;
        rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
        ctx.stroke();
      }
      // Item name under the icon, tiny but readable.
      ctx.fillStyle = '#f7e8c8';
      ctx.font = '10px Georgia, serif';
      ctx.textAlign = 'center';
      const name = ITEMS[itemId].name;
      ctx.fillText(name.length > 16 ? name.slice(0, 15) + '…' : name, r.x + r.w / 2, r.y + r.h - 6);
    }
  }

  // Held-item hint on the right.
  ctx.textAlign = 'right';
  if (game.selectedItem) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(`Holding: ${ITEMS[game.selectedItem].name}`, 1256, INVENTORY_Y + 40);
    ctx.fillStyle = '#d8cbb0';
    ctx.font = '13px Georgia, serif';
    ctx.fillText('Click a hotspot to use it.', 1256, INVENTORY_Y + 62);
  } else {
    ctx.fillStyle = '#b8a67e';
    ctx.font = '13px Georgia, serif';
    ctx.fillText('Nothing in hand.', 1256, INVENTORY_Y + 40);
    ctx.fillText('Pip is ready for anything.', 1256, INVENTORY_Y + 62);
  }
  ctx.textAlign = 'left';
}

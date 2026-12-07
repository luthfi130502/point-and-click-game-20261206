// Input: mouse and keyboard. One job: turn a pointer position into a hover
// (what the cursor says) and a click into a game action (walk, talk, take,
// use). The game itself decides what each action means; this module only
// routes the pointer.
//
// Cursor language: a hand over anything usable, a walking boot over the
// floor, a pointing finger over dialogue, an open hand over inventory.

import { INVENTORY_Y } from './config.js';
import { hotspotAt, useItemOn, walkTo, hasItem, removeItem } from './world.js';
import { advanceDialogue, currentLine } from './dialogue.js';
import { slotAt } from './inventory.js';
import { sfx, unlockAudio } from './audio.js';

/** Convert a mouse event on the canvas to game coordinates (1280x720). */
export function toGameCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 1280;
  const y = ((event.clientY - rect.top) / rect.height) * 720;
  return { x, y };
}

/** What the cursor should say at this point: a label and a CSS cursor. */
export function hoverAt(game, x, y) {
  if (game.screen !== 'play') return { label: '', cursor: 'pointer' };
  if (currentLine(game)) return { label: 'Click to continue…', cursor: 'pointer' };
  if (y >= INVENTORY_Y) {
    const slot = slotAt(x, y);
    if (slot >= 0 && slot < game.inventory.length) {
      const id = game.inventory[slot];
      return { label: game.selectedItem === id ? 'Put it away' : `Use the ${id}`, cursor: 'pointer' };
    }
    return { label: '', cursor: 'default' };
  }
  const hotspot = hotspotAt(game, x, y);
  if (hotspot) {
    const verb = game.selectedItem ? `Use ${game.selectedItem} on` : 'Look at';
    return { label: `${verb} ${hotspot.label}`, cursor: 'pointer' };
  }
  return { label: 'Walk here', cursor: 'crosshair' };
}

/** Handle a click at game coordinates. */
export function clickAt(game, x, y) {
  game.clicks += 1;
  unlockAudio();
  if (game.screen === 'title') {
    game.screen = 'play';
    game.startedAt = game.time;
    sfx.success();
    return;
  }
  if (game.screen === 'win') {
    // Clicking the end screen starts a fresh game.
    const fresh = game.fresh;
    if (fresh) fresh();
    return;
  }
  if (currentLine(game)) {
    advanceDialogue(game);
    sfx.click();
    return;
  }
  if (y >= INVENTORY_Y) {
    const slot = slotAt(x, y);
    if (slot >= 0 && slot < game.inventory.length) {
      const id = game.inventory[slot];
      game.selectedItem = game.selectedItem === id ? null : id;
      sfx.click();
    }
    return;
  }
  const hotspot = hotspotAt(game, x, y);
  if (hotspot) {
    if (game.selectedItem) {
      const itemId = game.selectedItem;
      walkTo(game, hotspot.standX, false);
      game.pendingAction = () => useItemOn(game, itemId, hotspot);
    } else {
      walkTo(game, hotspot.standX, false);
      game.pendingAction = () => hotspot.onClick(game);
    }
    return;
  }
  // Bare floor: just walk there.
  walkTo(game, x, false);
  game.pendingAction = null;
}

/** Handle a key press: Space/Enter advances dialogue, Esc puts the item away. */
export function keyDown(game, key) {
  unlockAudio();
  if (key === ' ' || key === 'Enter') {
    if (game.screen === 'title') {
      game.screen = 'play';
      game.startedAt = game.time;
      sfx.success();
      return;
    }
    if (currentLine(game)) {
      advanceDialogue(game);
      sfx.click();
    }
  }
  if (key === 'Escape') game.selectedItem = null;
  if (key === 'm' || key === 'M') {
    // M toggles sound; handled by the caller through toggleMute.
  }
}

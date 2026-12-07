// Screenshot staging: each shot plays the real game forward from a fresh
// world, using the same hotspot handlers a player's clicks would call, with
// instant walks. The frame it leaves behind is what a short real game looks
// like, and the same shot always leaves the same frame.
//
//   cover   — the bakery mid-game: dialogue from Barnaby, two items in the
//             inventory, the oven and the moonflower glowing as hotspots.
//   pantry  — Pip in the pantry, toy in hand, eyeing the oil can.
//   garden  — the night garden, firewood waiting under the moon.
//   ending  — the win screen: the Midnight Loaf at dawn.

import {
  changeRoom, hotspotsFor, useItemOn, walkTo, hasItem,
} from './world.js';
import { say, clearDialogue } from './dialogue.js';

/** Find a hotspot by id in the room the player is standing in. */
function hotspot(game, id) {
  return hotspotsFor(game).find((hs) => hs.id === id);
}

/**
 * Do what a click on a hotspot would do, at once: walk to its stand point
 * instantly, then run its handler. With `itemId`, use that item on it.
 */
function act(game, id, itemId) {
  const hs = hotspot(game, id);
  if (!hs) return;
  walkTo(game, hs.standX, true);
  if (itemId) useItemOn(game, itemId, hs);
  else hs.onClick(game);
}

/** Go to a room and clear the chatter from the trip over. */
function goTo(game, room, entryX) {
  changeRoom(game, room, entryX);
  clearDialogue(game);
}

function stageCover(game) {
  game.screen = 'play';
  game.startedAt = 0;
  // Pantry first: take the squeaky toy.
  goTo(game, 'pantry', 140);
  act(game, 'toy');
  clearDialogue(game);
  // Back to the bakery: lure Barnaby off the flour, then take the flour.
  goTo(game, 'bakery', 140);
  act(game, 'cat', 'toy');
  clearDialogue(game);
  act(game, 'flour-sack');
  clearDialogue(game);
  // Talk to the cat so his line is on screen, then stand by the counter.
  act(game, 'cat');
  walkTo(game, 640, true);
  game.player.facing = 1;
  game.hover = { x: 980, y: 430, label: 'Look at The Brick Oven' };
}

function stagePantry(game) {
  game.screen = 'play';
  game.startedAt = 0;
  goTo(game, 'pantry', 140);
  act(game, 'toy');
  clearDialogue(game);
  say(game, 'Pip', 'One squeaky toy... and there is the oil can. That crank will not know what hit it.');
  walkTo(game, 880, true);
  game.player.facing = 1;
  game.hover = { x: 920, y: 110, label: 'Look at Oil Can' };
}

function stageGarden(game) {
  game.screen = 'play';
  game.startedAt = 0;
  goTo(game, 'pantry', 140);
  act(game, 'toy');
  clearDialogue(game);
  goTo(game, 'bakery', 140);
  act(game, 'cat', 'toy');
  clearDialogue(game);
  act(game, 'flour-sack');
  clearDialogue(game);
  goTo(game, 'garden', 140);
  say(game, 'Pip', 'Dry oak logs, under the moon! The oven will love these.');
  walkTo(game, 930, true);
  game.player.facing = 1;
  game.hover = { x: 1010, y: 490, label: 'Look at Firewood Pile' };
}

function stageEnding(game) {
  game.screen = 'play';
  game.startedAt = 0;
  // Play the whole chain quickly, through the real handlers, then bake.
  goTo(game, 'pantry', 140);
  act(game, 'toy');
  act(game, 'oil');
  act(game, 'yeast');
  act(game, 'milk');
  clearDialogue(game);
  goTo(game, 'bakery', 140);
  act(game, 'cat', 'toy');
  act(game, 'flour-sack');
  act(game, 'matches');
  act(game, 'crank', 'oil');
  act(game, 'crank');
  act(game, 'moonflower');
  clearDialogue(game);
  goTo(game, 'garden', 140);
  act(game, 'firewood');
  clearDialogue(game);
  goTo(game, 'bakery', 140);
  act(game, 'oven', 'firewood');
  act(game, 'oven', 'matches');
  act(game, 'bowl', 'flour');
  act(game, 'bowl', 'moonflower');
  act(game, 'bowl', 'yeast');
  act(game, 'bowl');
  clearDialogue(game);
  act(game, 'oven', 'dough');
  clearDialogue(game);
  // Present the win screen with believable stats.
  game.screen = 'win';
  game.startedAt = 0;
  game.finishedAt = 247;
  game.clicks = 52;
  game.puzzlesSolved = 7;
  game.time = 247;
}

/** Set `game` to the named scene. Any other name stages the cover. */
export function stageShot(game, name) {
  if (name === 'pantry') stagePantry(game);
  else if (name === 'garden') stageGarden(game);
  else if (name === 'ending') stageEnding(game);
  else stageCover(game);
}

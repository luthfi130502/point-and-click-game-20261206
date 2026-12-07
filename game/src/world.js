// The world: rooms, hotspots, the puzzle chain and every line of story.
// This is the game's brain. Rendering never decides anything here; it only
// draws what this module's state says.
//
// The puzzle chain, in story order:
//   1. The cat sleeps on the flour sack. Lure him off with the squeaky toy.
//   2. The oven is cold. Firewood from the garden, then a match.
//   3. The moonflower only blooms in moonlight. Oil the rusty shutter crank,
//      open the shutter, and the moonbeam does the rest.
//   4. Flour + moonflower + star yeast in the bowl make moon dough; bake it
//      in the lit oven and the Midnight Loaf is born before dawn.
// A saucer of warm milk is optional: the cat remembers kindness, and pays
// it back with the one hint the recipe card does not give.

import { ITEMS } from './config.js';
import { say, sayLines } from './dialogue.js';
import { sfx } from './audio.js';

export const PIP = 'Pip';
export const CAT = 'Barnaby';

/** A brand-new game state. */
export function createWorld() {
  return {
    screen: 'title', // title | play | win
    room: 'bakery',
    flags: {
      toyTaken: false,
      flourTaken: false,
      matchesTaken: false,
      firewoodTaken: false,
      oilTaken: false,
      yeastTaken: false,
      milkTaken: false,
      moonflowerTaken: false,
      catAwake: false,
      catFed: false,
      woodInOven: false,
      ovenLit: false,
      crankOiled: false,
      shutterOpen: false,
      moonflowerBloomed: false,
      flourInBowl: false,
      flowerInBowl: false,
      yeastInBowl: false,
      doughInBowl: false,
      loafBaked: false,
    },
    inventory: [],
    selectedItem: null,
    player: { x: 640, y: 520, targetX: null, facing: 1, walking: false, phase: 0 },
    cat: { x: 300, y: 505 },
    dialogue: [],
    toast: null,
    toastUntil: 0,
    startedAt: 0,
    finishedAt: 0,
    clicks: 0,
    puzzlesSolved: 0,
    time: 0,
  };
}

// ---- small helpers -------------------------------------------------------

export function hasItem(game, id) {
  return game.inventory.includes(id);
}

export function addItem(game, id) {
  if (!hasItem(game, id)) game.inventory.push(id);
}

export function removeItem(game, id) {
  const at = game.inventory.indexOf(id);
  if (at >= 0) game.inventory.splice(at, 1);
  if (game.selectedItem === id) game.selectedItem = null;
}

function solvePuzzle(game, name) {
  game.puzzlesSolved += 1;
  sfx.success();
  game.toast = name;
  game.toastUntil = game.time + 2.6;
}

/** Move the player instantly (used by shot staging) or start a walk. */
export function walkTo(game, x, instant) {
  const p = game.player;
  p.targetX = Math.max(60, Math.min(1220, x));
  p.facing = p.targetX >= p.x ? 1 : -1;
  if (instant) {
    p.x = p.targetX;
    p.targetX = null;
    p.walking = false;
  } else {
    p.walking = true;
  }
}

export function changeRoom(game, room, entryX) {
  game.room = room;
  game.dialogue.length = 0;
  game.selectedItem = null;
  game.player.x = entryX;
  game.player.targetX = null;
  game.player.walking = false;
}

// ---- the cat remembers ---------------------------------------------------

function talkToCat(game) {
  const f = game.flags;
  if (f.catFed && f.loafBaked) {
    sayLines(game, CAT, [
      'Mrrrp. That loaf smells like the moon itself.',
      'You did it, little baker. I shall allow you to feed me first slice.',
    ]);
  } else if (f.catFed) {
    sayLines(game, CAT, [
      'Warm milk... you may be the best baker in this house, mouse.',
      'The moonflower only opens for moonlight, by the way.',
      'That shutter has been stuck since the Great Moth Incident.',
    ]);
  } else if (!f.catAwake) {
    sayLines(game, CAT, [
      'Mrrp. Five more minutes...',
      'The flour is warm. The flour is MINE. Go away.',
    ]);
  } else if (f.ovenLit) {
    sayLines(game, CAT, [
      'The oven is lit. I can feel it in my whiskers.',
      'Hurry, mouse. Dawn is coming, and I am hungry.',
    ]);
  } else {
    sayLines(game, CAT, [
      'You threw the squeaky thing. I had to chase it. Obviously.',
      'The flour is yours. Do not expect me to apologise.',
    ]);
  }
  sfx.meow();
}

function useOnCat(game, itemId) {
  const f = game.flags;
  if (itemId === 'toy') {
    if (!f.catAwake) {
      f.catAwake = true;
      game.cat.x = 870;
      game.cat.y = 508;
      sfx.squeak();
      sfx.meow();
      sayLines(game, CAT, [
        '...Did that toy just SQUEAK?',
        'I am a dignified hunter. I do NOT chase toys. ...Okay, once.',
      ]);
      say(game, PIP, 'He is gone! The flour sack is free at last.');
      solvePuzzle(game, 'Barnaby lured away!');
    } else {
      say(game, CAT, 'I have already murdered that toy once. It was glorious.');
      sfx.squeak();
    }
    return true;
  }
  if (itemId === 'milk') {
    if (f.catFed) {
      say(game, CAT, 'More milk? ...Well. If you insist.');
      return true;
    }
    f.catFed = true;
    removeItem(game, 'milk');
    sfx.meow();
    sayLines(game, CAT, [
      'Warm milk. For ME?',
      'Mrrrp... you may be the best baker in this house, mouse.',
      'The moonflower only opens for moonlight, by the way. That shutter has been stuck since the Great Moth Incident.',
    ]);
    solvePuzzle(game, 'Barnaby purrs. He remembers this.');
    return true;
  }
  if (itemId === 'flour') {
    say(game, CAT, 'You are showing ME flour? I sleep on flour. I know flour.');
    return true;
  }
  say(game, PIP, 'Barnaby sniffs it, unimpressed. Cats are tough critics.');
  return true;
}

// ---- hotspot actions -----------------------------------------------------

function takeItem(game, id, flagKey, line) {
  game.flags[flagKey] = true;
  addItem(game, id);
  sfx.pickup();
  say(game, PIP, line);
}

function bakeryHotspots(game) {
  return [
    {
      id: 'door-pantry', label: 'To the Pantry', x: 18, y: 240, w: 92, h: 280,
      standX: 130, standY: 520,
      onClick(game) { changeRoom(game, 'pantry', 140); sfx.click(); },
    },
    {
      id: 'door-garden', label: 'To the Garden', x: 1208, y: 240, w: 60, h: 280,
      standX: 1180, standY: 520,
      onClick(game) { changeRoom(game, 'garden', 140); sfx.click(); },
    },
    {
      // Barnaby sleeps curled beside the flour sack; once lured away he sits
      // by the oven instead, so his hotspot moves with him.
      id: 'cat', label: 'Barnaby the Cat',
      x: game.flags.catAwake ? 800 : 250,
      y: game.flags.catAwake ? 420 : 425,
      w: game.flags.catAwake ? 150 : 120,
      h: game.flags.catAwake ? 100 : 95,
      standX: game.flags.catAwake ? 800 : 380, standY: 520,
      onClick(game) { talkToCat(game); },
      onUse(game, itemId) { return useOnCat(game, itemId); },
    },
    {
      id: 'flour-sack', label: 'Flour Sack', x: 140, y: 430, w: 105, h: 90,
      standX: 240, standY: 520,
      onClick(game) {
        const f = game.flags;
        if (f.flourTaken) {
          say(game, PIP, 'An empty sack. It smells faintly of cat.');
        } else if (!f.catAwake) {
          sayLines(game, CAT, ['Mrrp. Touch the flour and lose a whisker.', '...I mean, lose a finger. You have no whiskers.']);
          sfx.fail();
        } else {
          takeItem(game, 'flour', 'flourTaken', 'Moon Flour, acquired! One step closer to the Midnight Loaf.');
          solvePuzzle(game, 'Moon Flour secured!');
        }
      },
    },
    {
      id: 'oven', label: 'The Brick Oven', x: 880, y: 170, w: 320, h: 350,
      standX: 860, standY: 520,
      onClick(game) {
        const f = game.flags;
        if (f.loafBaked) {
          say(game, PIP, 'The oven ticks as it cools. The Midnight Loaf is done. We did it!');
        } else if (hasItem(game, 'dough') && f.ovenLit) {
          removeItem(game, 'dough');
          f.loafBaked = true;
          game.finishedAt = game.time;
          sfx.win();
          sayLines(game, PIP, [
            'Into the oven you go, little dough...',
            'It is rising! It is GLOWING! The Midnight Loaf!',
          ]);
          setTimeout(() => { game.screen = 'win'; }, 2600);
        } else if (f.ovenLit) {
          say(game, PIP, 'The oven roars, warm and ready. It is waiting for the moon dough.');
        } else if (f.woodInOven) {
          say(game, PIP, 'The wood is stacked inside. Now it needs a spark — a match would do.');
        } else {
          say(game, PIP, 'Cold and dark. An oven with no fire is just a brick cave.');
        }
      },
      onUse(game, itemId) {
        const f = game.flags;
        if (itemId === 'firewood') {
          if (f.woodInOven) { say(game, PIP, 'The oven already has wood.'); return true; }
          f.woodInOven = true;
          removeItem(game, 'firewood');
          sfx.step();
          say(game, PIP, 'Wood stacked. Now for a spark.');
          return true;
        }
        if (itemId === 'matches') {
          if (f.ovenLit) { say(game, PIP, 'The oven is already lit. No need to waste a match.'); return true; }
          if (!f.woodInOven) {
            say(game, PIP, 'A match alone will not light a cold brick oven. It needs wood first.');
            sfx.fail();
            return true;
          }
          f.ovenLit = true;
          removeItem(game, 'matches');
          sfx.fire();
          say(game, PIP, 'Whoosh! The oven wakes up, warm and golden.');
          solvePuzzle(game, 'The oven is lit!');
          return true;
        }
        if (itemId === 'dough') {
          if (!f.ovenLit) {
            say(game, PIP, 'The oven is cold. The dough would just sit there, judging me.');
            return true;
          }
          this.onClick(game);
          return true;
        }
        say(game, PIP, 'That does not belong in the oven. Probably.');
        return true;
      },
    },
    {
      id: 'matches', label: 'Box of Matches', x: 700, y: 392, w: 56, h: 28,
      standX: 720, standY: 520,
      onClick(game) {
        if (game.flags.matchesTaken) return;
        takeItem(game, 'matches', 'matchesTaken', 'Matches! Strike gently — Pip is a mouse, not a firework.');
      },
    },
    {
      id: 'bowl', label: 'Mixing Bowl', x: 510, y: 370, w: 100, h: 50,
      standX: 560, standY: 520,
      onClick(game) {
        const f = game.flags;
        if (f.doughInBowl) {
          say(game, PIP, 'The dough is in the bowl, glowing faintly. Take it to the oven!');
        } else if (f.flourInBowl && f.flowerInBowl && f.yeastInBowl) {
          f.doughInBowl = true;
          addItem(game, 'dough');
          sfx.bloom();
          sayLines(game, PIP, [
            'Flour, moonflower, star yeast... stir three times widdershins...',
            'It is alive! Moon Dough! Now — into the lit oven!',
          ]);
          solvePuzzle(game, 'Moon Dough made!');
        } else {
          const missing = [];
          if (!f.flourInBowl) missing.push('moon flour');
          if (!f.flowerInBowl) missing.push('a moonflower');
          if (!f.yeastInBowl) missing.push('star yeast');
          say(game, PIP, `The bowl waits. It still needs ${missing.join(', ')}.`);
        }
      },
      onUse(game, itemId) {
        const f = game.flags;
        if (itemId === 'flour' && !f.flourInBowl) {
          f.flourInBowl = true;
          removeItem(game, 'flour');
          sfx.pickup();
          say(game, PIP, 'Flour in. Soft as a cloud.');
          return true;
        }
        if (itemId === 'moonflower' && !f.flowerInBowl) {
          f.flowerInBowl = true;
          removeItem(game, 'moonflower');
          sfx.bloom();
          say(game, PIP, 'The petal melts into the flour like a drop of moonlight.');
          return true;
        }
        if (itemId === 'yeast' && !f.yeastInBowl) {
          f.yeastInBowl = true;
          removeItem(game, 'yeast');
          sfx.pickup();
          say(game, PIP, 'The yeast fizzes happily. It knows what it is for.');
          return true;
        }
        if (itemId === 'flour' || itemId === 'moonflower' || itemId === 'yeast') {
          say(game, PIP, 'That is already in the bowl.');
          return true;
        }
        say(game, PIP, 'The bowl is for baking, not for that.');
        return true;
      },
    },
    {
      id: 'crank', label: 'Rusty Shutter Crank', x: 380, y: 98, w: 44, h: 234,
      standX: 430, standY: 520,
      onClick(game) {
        const f = game.flags;
        if (f.shutterOpen) {
          say(game, PIP, 'The shutter stands open. Moonlight pours in like honey.');
        } else if (!f.crankOiled) {
          say(game, PIP, 'The crank is rusted solid. It squeaks a rude noise at me. It needs oil.');
          sfx.fail();
        } else {
          f.shutterOpen = true;
          f.moonflowerBloomed = true;
          sfx.bloom();
          sayLines(game, PIP, [
            'Creeeak... the shutter swings open!',
            'Moonlight floods the sill — and the moonflower is BLOOMING!',
          ]);
          solvePuzzle(game, 'Moonlight, at last!');
        }
      },
      onUse(game, itemId) {
        const f = game.flags;
        if (itemId === 'oil') {
          if (f.crankOiled) { say(game, PIP, 'Already oiled. It turns like a dream now.'); return true; }
          f.crankOiled = true;
          removeItem(game, 'oil');
          sfx.pickup();
          say(game, PIP, 'Oil on the crank. It turns — well, it wobbles. It is ready to open the shutter.');
          return true;
        }
        say(game, PIP, 'That will not help this crank.');
        return true;
      },
    },
    {
      id: 'moonflower', label: 'Moonflower Pot', x: 200, y: 240, w: 120, h: 100,
      standX: 260, standY: 520,
      onClick(game) {
        const f = game.flags;
        if (f.moonflowerTaken) {
          say(game, PIP, 'An empty pot. It still smells of moonlight.');
        } else if (!f.moonflowerBloomed) {
          say(game, PIP, 'The moonflower is shut tight as a secret. It only opens for moonlight — and the shutter is closed.');
        } else {
          takeItem(game, 'moonflower', 'moonflowerTaken', 'A moonflower, glowing in my paws! The recipe is nearly complete.');
          solvePuzzle(game, 'Moonflower picked!');
        }
      },
    },
    {
      id: 'recipe', label: 'Recipe Card', x: 560, y: 70, w: 190, h: 150,
      standX: 655, standY: 520,
      onClick(game) {
        const f = game.flags;
        if (f.loafBaked) {
          say(game, PIP, 'Every box is ticked. The Midnight Loaf is real!');
        } else if (!f.flourTaken) {
          say(game, PIP, 'Step one: moon flour. But Barnaby is asleep on the sack... and he looks very comfortable. A squeak might move him.');
        } else if (!f.ovenLit) {
          say(game, PIP, 'Step two: light the oven. Wood first, then a match. There is firewood in the garden, I think.');
        } else if (!f.moonflowerTaken) {
          say(game, PIP, 'Step three: a moonflower, picked in moonlight. The shutter crank is rusted — oil would fix it.');
        } else if (!f.doughInBowl) {
          say(game, PIP, 'Step four: flour, moonflower and star yeast in the bowl. Then bake it in the lit oven!');
        } else {
          say(game, PIP, 'The dough is ready! Into the lit oven it goes!');
        }
      },
    },
    {
      id: 'window', label: 'Window', x: 146, y: 106, w: 114, h: 218,
      standX: 260, standY: 520,
      onClick(game) {
        if (game.flags.shutterOpen) say(game, PIP, 'The moon hangs low and fat, like a wheel of cheese. Beautiful.');
        else say(game, PIP, 'The shutters are closed. Something rustles behind them — probably a moth with ambitions.');
      },
    },
  ];
}

function pantryHotspots() {
  return [
    {
      id: 'door-bakery', label: 'Back to the Bakery', x: 18, y: 240, w: 92, h: 280,
      standX: 130, standY: 520,
      onClick(game) { changeRoom(game, 'bakery', 140); sfx.click(); },
    },
    {
      id: 'toy', label: 'Squeaky Toy Mouse', x: 610, y: 238, w: 60, h: 40,
      standX: 640, standY: 520,
      onClick(game) {
        if (game.flags.toyTaken) return;
        takeItem(game, 'toy', 'toyTaken', 'A squeaky toy mouse! Somewhere, a cat just felt a disturbance.');
      },
    },
    {
      id: 'oil', label: 'Oil Can', x: 880, y: 84, w: 82, h: 66,
      standX: 920, standY: 520,
      onClick(game) {
        if (game.flags.oilTaken) return;
        takeItem(game, 'oil', 'oilTaken', 'An oil can. Squeak-be-gone, ready for duty.');
      },
    },
    {
      id: 'yeast', label: 'Star Yeast', x: 420, y: 360, w: 46, h: 66,
      standX: 443, standY: 520,
      onClick(game) {
        if (game.flags.yeastTaken) return;
        takeItem(game, 'yeast', 'yeastTaken', 'Star yeast! It fizzes when I shake it. The recipe needs this.');
      },
    },
    {
      id: 'milk', label: 'Warm Milk', x: 980, y: 360, w: 34, h: 56,
      standX: 997, standY: 520,
      onClick(game) {
        if (game.flags.milkTaken) return;
        takeItem(game, 'milk', 'milkTaken', 'Warm milk. A cat would trade secrets for this. I wonder...');
      },
    },
    {
      id: 'jars', label: 'Shelves of Jars', x: 200, y: 60, w: 880, h: 380,
      standX: 640, standY: 520,
      onClick(game) {
        say(game, PIP, 'Jars of everything: cinnamon, nutmeg, and one labelled "DO NOT OPEN. EVER. (Pickles.)"');
      },
    },
  ];
}

function gardenHotspots() {
  return [
    {
      id: 'door-bakery', label: 'Back to the Bakery', x: 18, y: 240, w: 92, h: 280,
      standX: 130, standY: 520,
      onClick(game) { changeRoom(game, 'bakery', 140); sfx.click(); },
    },
    {
      id: 'firewood', label: 'Firewood Pile', x: 950, y: 460, w: 130, h: 60,
      standX: 1010, standY: 520,
      onClick(game) {
        if (game.flags.firewoodTaken) {
          say(game, PIP, 'Just a bare patch of grass now. The logs are all in the oven.');
        } else {
          takeItem(game, 'firewood', 'firewoodTaken', 'Dry oak logs! The oven will love these.');
        }
      },
    },
    {
      id: 'oak', label: 'The Old Oak', x: 60, y: 180, w: 230, h: 340,
      standX: 200, standY: 520,
      onClick(game) {
        say(game, PIP, 'The old oak has watched a hundred bakers come and go. It says nothing. Trees are like that.');
      },
    },
    {
      id: 'moon', label: 'The Moon', x: 1000, y: 60, w: 170, h: 150,
      standX: 1080, standY: 520,
      onClick(game) {
        say(game, PIP, 'The moon is so close tonight I could spread it on toast. Dawn is coming, though — I must hurry!');
      },
    },
    {
      id: 'fence', label: 'Picket Fence', x: 420, y: 440, w: 860, h: 80,
      standX: 700, standY: 520,
      onClick(game) {
        say(game, PIP, 'Beyond the fence: the village, asleep. Nobody knows a mouse is about to bake the moon.');
      },
    },
  ];
}

/** Hotspots for the room the player is standing in. */
export function hotspotsFor(game) {
  if (game.room === 'pantry') return pantryHotspots();
  if (game.room === 'garden') return gardenHotspots();
  return bakeryHotspots(game);
}

/** The hotspot under a scene point, or null. */
export function hotspotAt(game, x, y) {
  if (y >= 600) return null;
  for (const hs of hotspotsFor(game)) {
    if (x >= hs.x && x <= hs.x + hs.w && y >= hs.y && y <= hs.y + hs.h) return hs;
  }
  return null;
}

/** Use an inventory item on a hotspot. Returns true when handled. */
export function useItemOn(game, itemId, hotspot) {
  if (hotspot.onUse) return hotspot.onUse(game, itemId);
  say(game, PIP, `That does not work on the ${hotspot.label.toLowerCase()}.`);
  return true;
}

/** The one-line hint the recipe card would give right now. */
export function currentHint(game) {
  const f = game.flags;
  if (f.loafBaked) return 'The Midnight Loaf is baked!';
  if (!f.flourTaken) return 'Barnaby sleeps on the flour. A squeak might move him.';
  if (!f.ovenLit) return 'Light the oven: wood first, then a match.';
  if (!f.moonflowerTaken) return 'The moonflower needs moonlight. Oil the shutter crank.';
  if (!f.doughInBowl) return 'Mix flour, moonflower and yeast in the bowl.';
  return 'Bake the dough in the lit oven!';
}

export { ITEMS };

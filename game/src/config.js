// Shared constants for Pip & the Midnight Loaf: canvas size, palette, and the
// catalogue of every item the player can carry. Nothing here knows about rooms
// or puzzles; it is only the numbers and names the other modules agree on.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

// The play area is the scene itself; the bottom strip is the inventory bar.
export const SCENE_HEIGHT = 600;
export const INVENTORY_Y = 600;
export const INVENTORY_HEIGHT = 120;

export const WALK_SPEED = 260; // pixels per second
export const WALK_FLOOR_Y = 520; // the line Pip's feet walk on in most rooms

// Warm bakery palette: cream, honey, brick and night blue.
export const PALETTE = {
  cream: '#f7e8c8',
  dough: '#f2d8a0',
  honey: '#e8a94e',
  crust: '#b96f2e',
  brick: '#9a4f35',
  brickDark: '#7a3b28',
  wood: '#6d4a2f',
  woodDark: '#4e3018',
  night: '#1c2340',
  nightDeep: '#12172e',
  moon: '#ffe9a8',
  leaf: '#4f7a45',
  leafDark: '#33552c',
  ink: '#2c2118',
  paper: '#fdf6e3',
  rose: '#d96b7a',
  catOrange: '#e08a3c',
  catCream: '#f6d9a8',
};

// Every carriable item: its id, display name, a one-line description, and the
// colour its inventory icon is painted with.
export const ITEMS = {
  toy: {
    name: 'Squeaky Toy Mouse',
    blurb: 'It squeaks. Cats cannot resist a squeak.',
    tint: '#c96f7a',
  },
  flour: {
    name: 'Moon Flour',
    blurb: 'Fine white flour, still warm from the sack.',
    tint: '#f7f2e4',
  },
  matches: {
    name: 'Matches',
    blurb: 'A little box. Strike gently.',
    tint: '#d96b4e',
  },
  firewood: {
    name: 'Firewood',
    blurb: 'Dry oak logs, perfect for an oven.',
    tint: '#7a5230',
  },
  oil: {
    name: 'Oil Can',
    blurb: 'Squeak-be-gone, in a can.',
    tint: '#8a9a4e',
  },
  yeast: {
    name: 'Star Yeast',
    blurb: 'It fizzes if you look at it too hard.',
    tint: '#e8c94e',
  },
  moonflower: {
    name: 'Moonflower',
    blurb: 'A petal that glows like a held moonbeam.',
    tint: '#ffe9a8',
  },
  dough: {
    name: 'Moon Dough',
    blurb: 'Soft, speckled, faintly glowing. Ready for the oven.',
    tint: '#f2ddb0',
  },
  milk: {
    name: 'Warm Milk',
    blurb: 'A saucer of warm milk. A peace offering.',
    tint: '#fbf7ee',
  },
  loaf: {
    name: 'The Midnight Loaf',
    blurb: 'It smells of moonlight and fresh bread.',
    tint: '#c98a3e',
  },
};

// The recipe card on the bakery wall: four steps, each with the flag that
// marks it done. The card is the player's to-do list.
export const RECIPE_STEPS = [
  { flag: 'flourTaken', text: 'Moon Flour — free it from the cat' },
  { flag: 'ovenLit', text: 'Light the oven — wood, then a match' },
  { flag: 'moonflowerTaken', text: 'Pick a moonflower in moonlight' },
  { flag: 'loafBaked', text: 'Bake the Midnight Loaf before dawn' },
];

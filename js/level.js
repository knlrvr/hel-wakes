// The level as data. The route is a line of points; everything else is placed along it
// by [point index, fraction to the next point] and a sideways offset in metres.
//              x     z    height  half-width
export const PATH = [
  [  0,   12,  4.0, 16], [  0,  -30,  4.0, 22], [ 14,  -75,  5.0, 24], [ 30, -112,  4.0,  9],
  [ 24, -145, -0.3, 20], [ -6, -190, -0.6, 29], [-22, -230, -0.5, 11], [-16, -262, -0.5, 19],
  [ -4, -290, -0.2, 13], [ 16, -315,  4.0,  9], [ 34, -350, 11.0, 18], [ 18, -385, 16.0, 13],
  [ -6, -402, 16.0, 13], [-28, -428, 22.0, 22], [-22, -470, 32.0,  9], [  0, -505, 42.0,  9],
  [  0, -535, 50.0, 13], [  0, -562, 42.5,  6],
];
export const CRATER = { x: 0, z: -655, r: 74, floor: 7 };
export const REGIONS = [
  { name: 'The Meadow', at: [0, 0] }, { name: 'The Drowned Ruins', at: [3, 0.35] },
  { name: 'The Ember Climb', at: [9, 0.1] }, { name: 'The Ridge', at: [15, 0.55] },
];
export const TRENCHES = [
  { at: [7, 0.55], width: 10, depth: 5, kind: 'water' },
  { at: [11, 0.5], width: 10, depth: 5, kind: 'lava' },
];
export const BARRIERS = [
  { id: 'bones',  at: [3, 0.0],  opens: 'meadow' },
  { id: 'rubble', at: [6, 0.1],  opens: 'push' },
  { id: 'doors',  at: [14, 0.0], opens: 'braziers' },
];
export const CHECKPOINTS = [
  { at: [0, 0.25], off: -5 }, { at: [3, 0.45], off: 5 }, { at: [6, 0.45], off: -6 },
  { at: [9, 0.35], off: 4 }, { at: [12, 0.2], off: -6 }, { at: [14, 0.4], off: 4 },
];
export const SWORD = { at: [1, 0.1], off: 3 };
export const SPELL_SHRINES = [
  { spell: 'push', at: [5, 0.2], off: 9 }, { spell: 'dash', at: [7, 0.12], off: 0 }, { spell: 'fire', at: [10, 0.3], off: 0 },
];
export const BRAZIERS = [ { at: [12, 0.75], off: 21 }, { at: [13, 0.25], off: -23 }, { at: [13, 0.5], off: 18 } ];
// group: enemies wake together. 'meadow' must be cleared to open the first gate.
export const SPAWNS = [
  ['skeleton', 1, .48, -3, 'a', 'meadow'], ['skeleton', 1, .54, 4, 'a', 'meadow'], ['skeleton', 1, .60, -1, 'a', 'meadow'],
  ['imp', 2, .05, -8, 'b', 'meadow'], ['imp', 2, .10, 8, 'b', 'meadow'], ['imp', 2, .25, 0, 'b', 'meadow'], ['imp', 2, .32, -5, 'b', 'meadow'],
  ['draugr', 4, .35, 0, 'c'],
  ['draugr', 5, .08, 4, 'd'], ['draugr', 5, .30, 13, 'd'],
  ['imp', 5, .62, -5, 'e'], ['imp', 5, .66, 5, 'e'], ['imp', 5, .72, 0, 'e'],
  ['draugr', 6, .72, -8, 'f'], ['draugr', 6, .80, 8, 'f'], ['imp', 6, .85, 0, 'f'],
  ['draugr', 8, .15, 4, 'g'], ['imp', 8, .25, -4, 'g'], ['imp', 8, .30, 0, 'g'],
  ['ghost', 9, .75, 5, 'h'], ['ghost', 10, .05, -8, 'h'],
  ['ghost', 11, .05, -7, 'i'], ['imp', 10, .80, 0, 'i'], ['imp', 10, .85, 5, 'i'],
  ['ghost', 11, .95, 6, 'j'],
  ['draugr', 12, .85, 0, 'k'], ['ghost', 13, .10, 13, 'k'], ['ghost', 13, .15, -13, 'k'], ['imp', 13, .0, -7, 'k'], ['imp', 13, .0, 7, 'k'], ['draugr', 13, .35, 0, 'k'],
  // second ranks
  ['imp', 1, .85, -10, 'a2', 'meadow'], ['imp', 1, .88, 9, 'a2', 'meadow'], ['imp', 1, .92, 0, 'a2', 'meadow'],
  ['imp', 2, .60, 7, 'b2', 'meadow'], ['imp', 2, .64, -7, 'b2', 'meadow'],
  ['skeleton', 2, .58, 0, 'b2', 'meadow'], ['skeleton', 2, .68, 3, 'b2', 'meadow'], ['skeleton', 2, .70, -3, 'b2', 'meadow'],
  ['skeleton', 4, .42, 7, 'c'], ['skeleton', 4, .44, -7, 'c'], ['skeleton', 7, .80, -4, 'g0'], ['skeleton', 7, .84, 4, 'g0'], ['skeleton', 7, .90, 0, 'g0'],
  ['skeleton', 10, .0, 3, 'h'], ['skeleton', 10, .04, -3, 'h'], ['skeleton', 12, .55, -6, 'k0'], ['skeleton', 12, .58, 5, 'k0'], ['skeleton', 12, .62, 0, 'k0'],
  ['wanderer', 15, .38, 0, 'w'], // the one you can't avoid
  ['draugr', 4, .70, -8, 'c2'], ['imp', 4, .74, 4, 'c2'], ['imp', 4, .78, -2, 'c2'], ['imp', 4, .80, 8, 'c2'],
  ['draugr', 7, .02, 12, 'f2'], ['draugr', 6, .95, -13, 'f2'],
  ['ghost', 9, .35, -7, 'h0'], ['imp', 9, .30, 2, 'h0'], ['imp', 9, .32, 6, 'h0'],
  ['draugr', 10, .72, -5, 'i'], ['draugr', 12, .35, 5, 'j2'], ['imp', 12, .38, -5, 'j2'], ['imp', 12, .40, 0, 'j2'],
  ['draugr', 13, .62, -7, 'l'], ['draugr', 13, .62, 7, 'l'], ['ghost', 13, .70, 0, 'l'],
];
export const INSCRIPTIONS = [ // one per region
  { at: [1, .30], off: -9, text: 'Don’t pick the flowers.' },
  { at: [4, .12], off: -8, text: 'My brother sat down to rest. Don’t sit down.' },
  { at: [12, .50], off: -9, text: 'Light all three. Door sticks.' },
  { at: [16, .05], off: 8, text: 'Watched it two days. It never once looks at the door.' },
];
export const MURALS = [ // pictures only
  { at: [2, .42], off: -15, art: 'procession' }, { at: [5, .85], off: 11, art: 'sinking' },
  { at: [10, .55], off: 12, art: 'beast' }, { at: [15, .2], off: 6.5, art: 'self' },
];

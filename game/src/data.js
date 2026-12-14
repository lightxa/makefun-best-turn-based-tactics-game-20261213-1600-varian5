// data.js — the reef, its keepers, its storm-things, and the three missions of one long night.
// Terrain legend: '.' shallow water, '~' deep channel (costs 2), '#' reef rock (blocks),
// 'W' wreckage (cover), 'S' wet sand, 'L' the lamp tower itself.
export const COLS = 10, ROWS = 8;

export const KEEPERS = [
  { kind: 'keeper', name: 'Mara Vane', role: 'Head Keeper', glyph: '♜', hp: 16, move: 3, range: 3, dmg: 6,
    weapon: 'Beam Lance', special: 'Flare Burst', specialText: 'Flare Burst: 4 damage to every foe within 2 tiles, no miss.',
    color: '#ffd98a', trim: '#8a5a17' },
  { kind: 'coxswain', name: 'Ivo Tarn', role: 'Coxswain', glyph: '⚓', hp: 18, move: 4, range: 2, dmg: 5,
    weapon: 'Rope Hook', special: 'Haul In', specialText: 'Haul In: drag a foe within 3 tiles beside Ivo and deal 3.',
    color: '#7fd4c1', trim: '#17556b' },
  { kind: 'engineer', name: 'Pell Ost', role: 'Lamp Engineer', glyph: '⚙', hp: 13, move: 3, range: 3, dmg: 4,
    weapon: 'Spark Riveter', special: 'Mend & Trim', specialText: 'Mend & Trim: heal the weakest ally (or the lamp) for 7.',
    color: '#f2a65a', trim: '#7a3b12' },
  { kind: 'diver', name: 'Sanna Rue', role: 'Reef Diver', glyph: '♞', hp: 15, move: 5, range: 1, dmg: 8,
    weapon: 'Harpoon', special: 'Undertow', specialText: 'Undertow: swap places with a foe within 3 tiles, deal 4.',
    color: '#9db8ff', trim: '#2c3e70' },
];

export const FOES = {
  raider: { name: 'Wreck Raider', glyph: '☠', hp: 11, move: 4, range: 1, dmg: 5, color: '#e06c75', trim: '#5c1a24',
            weapon: 'Boarding Axe', blurb: 'Loots wrecks; hates a lit lamp.' },
  sprite: { name: 'Storm Sprite', glyph: 'ϟ', hp: 8, move: 5, range: 3, dmg: 4, color: '#c792ea', trim: '#45215e',
            weapon: 'Static Dart', blurb: 'Fast, fragile, snipes from the squall.' },
  brute:  { name: 'Reef Brute', glyph: '♟', hp: 22, move: 2, range: 1, dmg: 8, color: '#a3b18a', trim: '#33411f',
            weapon: 'Anchor Fist', blurb: 'Slow wall of barnacle and spite.' },
  gull:   { name: 'Gloom Gull', glyph: '🕊', hp: 7, move: 6, range: 1, dmg: 3, color: '#d7dde8', trim: '#4a5568',
            weapon: 'Peck & Snatch', blurb: 'Dives at whoever stands alone.' },
  warden: { name: 'The Storm Warden', glyph: '♚', hp: 34, move: 3, range: 3, dmg: 7, color: '#ff9e64', trim: '#5e2b0e',
            weapon: 'Squall Crown', blurb: 'It wants the light out, forever.' },
};

export const MISSIONS = [
  {
    title: 'Mission 1 · First Squall',
    brief: 'Wreck raiders climb the reef. Drive every storm-thing off the rocks.',
    objective: 'Defeat all foes', lampHp: 0,
    map: [
      '~~..#...~~',
      '~..SS.W..~',
      '..S..#..W.',
      '.W.SL.S...',
      '...SS..#..',
      '~..#..WW.~',
      '~~..SS..~~',
      '.~~....~~.',
    ],
    keepers: [[3, 3], [3, 4], [5, 3], [4, 5]],
    foes: [['raider', 8, 2], ['raider', 1, 1], ['sprite', 8, 5], ['gull', 2, 6]],
  },
  {
    title: 'Mission 2 · They Come for the Lamp',
    brief: 'The storm has learned where the light lives. Keep the lamp burning.',
    objective: 'Defeat all foes · lamp must survive', lampHp: 20,
    map: [
      '.~~.#..~~.',
      '~..W...W.~',
      '..#..S..#.',
      '.W.SL.S.W.',
      '...SS..#..',
      '~#..WW...~',
      '~~..#..S~~',
      '.~~....~~.',
    ],
    keepers: [[3, 3], [5, 4], [5, 3], [3, 5]],
    foes: [['raider', 9, 3], ['brute', 0, 4], ['sprite', 8, 1], ['sprite', 1, 6], ['gull', 9, 6]],
  },
  {
    title: 'Mission 3 · The Storm Warden',
    brief: 'Dawn is one hour off. Break the Warden on the reef and the light wins.',
    objective: 'Defeat the Storm Warden and its court', lampHp: 24,
    map: [
      '~~..#W..~~',
      '~.W....#.~',
      '..S.##.S..',
      '.W.SL.S.W.',
      '..#SS..#..',
      '~..WW..W.~',
      '~~.#..#.~~',
      '.~~.SS.~~.',
    ],
    keepers: [[3, 3], [3, 4], [5, 3], [4, 5]],
    foes: [['warden', 8, 3], ['brute', 1, 3], ['sprite', 8, 6], ['gull', 1, 1], ['raider', 6, 0]],
  },
];

export const TERRAIN = {
  '.': { name: 'Shallow water', cost: 1, cover: 0 },
  '~': { name: 'Deep channel', cost: 2, cover: 0 },
  '#': { name: 'Reef rock', cost: 99, cover: 0 },
  'W': { name: 'Wreckage cover', cost: 1, cover: 25 },
  'S': { name: 'Wet sand', cost: 1, cover: 0 },
  'L': { name: 'The lamp tower', cost: 99, cover: 0 },
};

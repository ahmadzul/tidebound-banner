// Tidebound Banner — board geometry, terrain and unit classes.
export const COLS = 12;
export const ROWS = 9;
export const TILE = 64;
export const BOARD_X = 28;
export const BOARD_Y = 104;
export const W = 1280;
export const H = 720;

// Terrain legend for the hand-drawn island map.
// . sand   g grass   f mangrove cover   h high ground   w water   r reef   s shrine
export const MAP = [
  'ww..ggff..ww',
  'w..gg..hh..w',
  '..gf..ss..h.',
  '.gg..ff..gg.',
  'r..g.ww.g..r',
  '.gg..ff..gg.',
  '..hf..ss..f.',
  'w..hh..gg..w',
  'ww..ffgg..ww',
];

export const TERRAIN = {
  '.': { name: 'Sand', cost: 1, cover: 0, color: '#e8d29a', dark: '#d9bd7c' },
  g: { name: 'Grass', cost: 1, cover: 0, color: '#7fb069', dark: '#6da05a' },
  f: { name: 'Mangrove', cost: 2, cover: 25, color: '#3e7d4e', dark: '#32663f' },
  h: { name: 'High ground', cost: 2, cover: 10, color: '#c9a86a', dark: '#b08d4f', rangeBonus: 1 },
  w: { name: 'Water', cost: 99, cover: 0, color: '#2e7fa8', dark: '#256b8f', blocked: true },
  r: { name: 'Reef', cost: 2, cover: 15, color: '#5aa7a0', dark: '#478a84' },
  s: { name: 'Tide shrine', cost: 1, cover: 10, color: '#e6c87a', dark: '#cfa855', shrine: true },
};

export const CLASSES = {
  lancer: {
    name: 'Lancer', hp: 28, move: 4, range: [1, 1], dmg: 9, hit: 90, speed: 7,
    ability: 'Piercing Tide', abilityText: 'Strike through a line: hit the target and the foe behind it.',
    cooldown: 3, color: '#f2c14e', accent: '#8a5a12', glyph: 'L',
  },
  archer: {
    name: 'Archer', hp: 20, move: 4, range: [2, 3], dmg: 8, hit: 85, speed: 8,
    ability: 'Shell Volley', abilityText: 'Rain shells on a 3x3 area. No friendly fire.',
    cooldown: 3, color: '#7fd1a8', accent: '#1f5c3d', glyph: 'A',
  },
  tidecaller: {
    name: 'Tidecaller', hp: 21, move: 4, range: [1, 2], dmg: 6, hit: 88, speed: 6,
    ability: 'Mending Surge', abilityText: 'Heal an ally for 10 and cleanse their guard break.',
    cooldown: 2, color: '#6ec6e8', accent: '#175a7a', glyph: 'T',
  },
  bulwark: {
    name: 'Bulwark', hp: 40, move: 3, range: [1, 1], dmg: 7, hit: 88, speed: 4,
    ability: 'Banner Guard', abilityText: 'Raise the banner: adjacent allies take 40% less damage until your next turn.',
    cooldown: 3, color: '#e88ca0', accent: '#7a2440', glyph: 'B',
  },
  skirmisher: {
    name: 'Skirmisher', hp: 23, move: 6, range: [1, 1], dmg: 8, hit: 92, speed: 10,
    ability: 'Riposte Dash', abilityText: 'Dash up to 3 extra tiles, then strike with +4 damage from the flank.',
    cooldown: 2, color: '#c39be8', accent: '#4b2a7a', glyph: 'S',
  },
  raider: {
    name: 'Raider', hp: 17, move: 5, range: [1, 1], dmg: 6, hit: 86, speed: 8,
    ability: 'Hook', abilityText: 'Drags a foe one tile closer.', cooldown: 3,
    color: '#e07a5f', accent: '#6e2a1a', glyph: 'R',
  },
  hexer: {
    name: 'Hexer', hp: 15, move: 4, range: [2, 3], dmg: 7, hit: 82, speed: 6,
    ability: 'Salt Hex', abilityText: 'Curse: -25 hit until cleansed.', cooldown: 3,
    color: '#9b5de5', accent: '#3d1a6e', glyph: 'H',
  },
  brute: {
    name: 'Brute', hp: 30, move: 3, range: [1, 1], dmg: 8, hit: 82, speed: 3,
    ability: 'Slam', abilityText: 'Heavy blow that breaks guard.', cooldown: 3,
    color: '#bc6c25', accent: '#5c340d', glyph: 'U',
  },
};

export const PLAYER_SQUAD = [
  ['bulwark', 'Bram', 2, 4],
  ['lancer', 'Sela', 2, 2],
  ['skirmisher', 'Kito', 2, 6],
  ['archer', 'Mira', 1, 3],
  ['tidecaller', 'Ondine', 1, 5],
];

export const ENEMY_FORCE = [
  ['brute', 'Ghor', 9, 4],
  ['raider', 'Vex', 9, 2],
  ['raider', 'Rill', 9, 6],
  ['hexer', 'Mora', 10, 3],
  ['hexer', 'Sable', 10, 5],
  ['raider', 'Tarn', 8, 4],
  ['brute', 'Ula', 10, 4],
];

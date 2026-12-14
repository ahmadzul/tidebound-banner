// Game state: units, initiative turn order, phases and the event log.
import { CLASSES, PLAYER_SQUAD, ENEMY_FORCE } from './config.js';

let nextId = 1;

export function makeUnit(cls, name, side, x, y) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, name, side, x, y,
    hp: c.hp, maxHp: c.hp, move: c.move, range: c.range, dmg: c.dmg,
    hit: c.hit, speed: c.speed, cooldown: 0, guarding: false,
    hexed: false, alive: true, acted: false, px: x, py: y, flash: 0, bob: Math.random() * 6.28,
  };
}

export function newGame(seed = 1) {
  nextId = 1;
  const units = [
    ...PLAYER_SQUAD.map(([cls, name, x, y]) => makeUnit(cls, name, 'player', x, y)),
    ...ENEMY_FORCE.map(([cls, name, x, y]) => makeUnit(cls, name, 'enemy', x, y)),
  ];
  const state = {
    seed, rngState: seed * 2654435761 % 4294967296,
    units, round: 1, phase: 'menu', // menu | move | target | ability | enemy | over
    order: [], turnIndex: 0, activeId: null,
    selectedTile: null, hoverTile: null, reachable: new Map(), targets: [],
    log: ['The tide banner is raised. Hold the shrine, break the raiders.'],
    floaters: [], particles: [], banner: null, bannerT: 0,
    shrineHold: 0, winner: null, kills: 0, shotsFired: 0, shotsHit: 0,
    preview: null, abilityMode: false, time: 0, muted: false,
  };
  buildOrder(state);
  return state;
}

// Deterministic RNG so staged screenshots and replays agree.
export function rand(state) {
  state.rngState = (state.rngState * 1664525 + 1013904223) % 4294967296;
  return state.rngState / 4294967296;
}

export function buildOrder(state) {
  state.order = state.units.filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || a.id - b.id)
    .map((u) => u.id);
  state.turnIndex = 0;
}

export function unitById(state, id) {
  return state.units.find((u) => u.id === id) || null;
}

export function activeUnit(state) {
  return unitById(state, state.activeId);
}

export function unitAt(state, x, y) {
  return state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

export function aliveSide(state, side) {
  return state.units.filter((u) => u.alive && u.side === side);
}

export function pushLog(state, line) {
  state.log.unshift(line);
  if (state.log.length > 7) state.log.pop();
}

export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, t: 0 });
}

export function burst(state, x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283;
    const v = 30 + Math.random() * 90;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      t: 0, life: 0.45 + Math.random() * 0.4, color, r: 2 + Math.random() * 3,
    });
  }
}

export function showBanner(state, text, sub = '') {
  state.banner = { text, sub };
  state.bannerT = 0;
}

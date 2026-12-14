// Staged scenes for screenshots: the game's own state, posed mid-battle.
import { newGame, unitById } from './state.js';
import { reachableTiles, targetsInRange, attackPreview } from './rules.js';

function pose(state, moves) {
  for (const [name, x, y, hp] of moves) {
    const unit = state.units.find((u) => u.name === name);
    if (!unit) continue;
    unit.x = x; unit.y = y; unit.px = x; unit.py = y;
    if (hp !== undefined) unit.hp = hp;
    if (hp === 0) unit.alive = false;
  }
}

export function stageShot(name) {
  const state = newGame(7);
  state.time = 2.4;
  if (name === 'menu') {
    state.phase = 'menu';
    return state;
  }
  if (name === 'cover') {
    // Mid-battle: banner squad pressing the shrine, Sela about to strike.
    pose(state, [
      ['Bram', 4, 4, 30], ['Sela', 5, 3, 24], ['Kito', 5, 5, 17],
      ['Mira', 3, 2, 18], ['Ondine', 3, 6, 15],
      ['Ghor', 7, 4, 24], ['Vex', 6, 3, 14], ['Rill', 6, 6, 17],
      ['Mora', 8, 2, 15], ['Sable', 8, 6, 12], ['Tarn', 7, 5, 9], ['Ula', 9, 4, 30],
    ]);
    state.round = 3;
    state.shrineHold = 1;
    const sela = state.units.find((u) => u.name === 'Sela');
    state.activeId = sela.id;
    state.phase = 'target';
    state.targets = targetsInRange(state, sela);
    const vex = state.units.find((u) => u.name === 'Vex');
    state.preview = { ...attackPreview(state, sela, vex), targetName: 'Vex' };
    state.hoverTile = { x: vex.x, y: vex.y };
    state.log = [
      'Mira hits Sable for 7 from the high ground.',
      'The banner holds the tide shrine (1/2 rounds).',
      'Kito flanks Tarn for 10.',
    ];
    return state;
  }
  if (name === 'move') {
    pose(state, [
      ['Bram', 4, 4, 36], ['Sela', 3, 3, 26], ['Kito', 4, 6, 23],
      ['Mira', 2, 2, 18], ['Ondine', 2, 6, 21],
      ['Ghor', 8, 4, 30], ['Vex', 8, 2, 17], ['Rill', 8, 6, 18],
      ['Mora', 9, 3, 15], ['Sable', 9, 5, 15], ['Tarn', 7, 4, 17], ['Ula', 10, 4, 28],
    ]);
    state.round = 2;
    const kito = state.units.find((u) => u.name === 'Kito');
    state.activeId = kito.id;
    state.phase = 'move';
    state.reachable = reachableTiles(state, kito);
    state.hoverTile = { x: 6, y: 5 };
    state.log = [
      'Ondine mends Bram for 8.',
      'Vex misses Mira in the mangroves (rolled 71 vs 61%).',
      'Round 2 — Kito to move.',
    ];
    return state;
  }
  if (name === 'victory') {
    pose(state, [
      ['Bram', 5, 4, 22], ['Sela', 6, 2, 18], ['Kito', 6, 6, 11],
      ['Mira', 4, 3, 14], ['Ondine', 5, 5, 19],
      ['Ghor', 8, 4, 0], ['Vex', 7, 3, 0], ['Rill', 7, 6, 0],
      ['Mora', 9, 2, 0], ['Sable', 9, 6, 0], ['Tarn', 7, 5, 0], ['Ula', 9, 4, 0],
    ]);
    state.round = 6;
    state.shrineHold = 2;
    state.kills = 7;
    state.shotsFired = 21;
    state.shotsHit = 17;
    state.winner = 'player';
    state.phase = 'over';
    state.activeId = state.units.find((u) => u.name === 'Bram').id;
    state.log = ['The banner holds the tide shrine (2/2 rounds).'];
    return state;
  }
  return state;
}

export { unitById };

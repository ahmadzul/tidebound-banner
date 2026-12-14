// Rules: terrain, movement reach, line of sight, combat maths and abilities.
import { COLS, ROWS, MAP, TERRAIN } from './config.js';
import { unitAt, aliveSide, rand, pushLog, addFloater, burst } from './state.js';

export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const terrainAt = (x, y) => TERRAIN[MAP[y][x]];
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Dijkstra reach: tile key "x,y" -> movement points spent.
export function reachableTiles(state, unit, bonus = 0) {
  const budget = unit.move + bonus;
  const best = new Map([[`${unit.x},${unit.y}`, 0]]);
  const queue = [[unit.x, unit.y, 0]];
  while (queue.length) {
    queue.sort((a, b) => a[2] - b[2]);
    const [x, y, spent] = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inBounds(nx, ny)) continue;
      const t = terrainAt(nx, ny);
      if (t.blocked) continue;
      const occupant = unitAt(state, nx, ny);
      if (occupant && occupant.side !== unit.side) continue; // cannot pass foes
      const cost = spent + t.cost;
      if (cost > budget) continue;
      const key = `${nx},${ny}`;
      if (best.has(key) && best.get(key) <= cost) continue;
      best.set(key, cost);
      queue.push([nx, ny, cost]);
    }
  }
  // Standing tiles of allies are pass-through only, never a destination.
  for (const key of [...best.keys()]) {
    const [x, y] = key.split(',').map(Number);
    const occupant = unitAt(state, x, y);
    if (occupant && occupant.id !== unit.id) best.delete(key);
  }
  return best;
}

export function effectiveRange(unit) {
  const bonus = terrainAt(unit.x, unit.y).rangeBonus || 0;
  return [unit.range[0], unit.range[1] + (unit.range[1] > 1 ? bonus : 0)];
}

// Mangroves block shots: sample the line between tile centres.
export function hasLineOfSight(state, from, to) {
  const steps = 24;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(from.x + (to.x - from.x) * i / steps);
    const y = Math.round(from.y + (to.y - from.y) * i / steps);
    if ((x === from.x && y === from.y) || (x === to.x && y === to.y)) continue;
    if (MAP[y][x] === 'f') return false;
  }
  return true;
}

export function flanked(state, attacker, defender) {
  // An ally of the attacker on the opposite side of the defender = flank.
  const dx = Math.sign(defender.x - attacker.x);
  const dy = Math.sign(defender.y - attacker.y);
  const behind = unitAt(state, defender.x + dx, defender.y + dy);
  return Boolean(behind && behind.side === attacker.side && behind.id !== attacker.id);
}

export function guardedByBanner(state, defender) {
  return aliveSide(state, defender.side).some(
    (u) => u.cls === 'bulwark' && u.guarding && dist(u, defender) <= 1,
  );
}

// The full preview the player sees before committing: hit chance and why.
export function attackPreview(state, attacker, defender, bonusDmg = 0) {
  const cover = terrainAt(defender.x, defender.y).cover;
  const flank = flanked(state, attacker, defender);
  let hit = attacker.hit - cover + (flank ? 15 : 0) - (defender.hexed ? 0 : 0) - (attacker.hexed ? 25 : 0);
  hit = Math.max(5, Math.min(100, hit));
  let dmg = attacker.dmg + bonusDmg + (flank ? 2 : 0);
  if (guardedByBanner(state, defender)) dmg = Math.ceil(dmg * 0.6);
  const reasons = [];
  if (cover) reasons.push(`${terrainAt(defender.x, defender.y).name} cover -${cover} hit`);
  if (flank) reasons.push('Flanked +15 hit, +2 dmg');
  if (attacker.hexed) reasons.push('Salt hex -25 hit');
  if (guardedByBanner(state, defender)) reasons.push('Banner Guard -40% dmg');
  if (!reasons.length) reasons.push('Clean shot');
  return { hit, dmg, flank, reasons, lethal: dmg >= defender.hp };
}

export function targetsInRange(state, unit) {
  const [lo, hi] = effectiveRange(unit);
  return aliveSide(state, unit.side === 'player' ? 'enemy' : 'player')
    .filter((foe) => {
      const d = dist(unit, foe);
      return d >= lo && d <= hi && (hi <= 1 || hasLineOfSight(state, unit, foe));
    });
}

function hurt(state, unit, dmg, source) {
  unit.hp -= dmg;
  unit.flash = 1;
  addFloater(state, unit.x, unit.y, `-${dmg}`, unit.side === 'player' ? '#ff9d9d' : '#ffe08a');
  burst(state, unit.x, unit.y, unit.side === 'player' ? '#e88ca0' : '#f2c14e', 10);
  if (unit.hp <= 0 && unit.alive) {
    unit.alive = false;
    unit.hp = 0;
    pushLog(state, `${unit.name} the ${unit.cls} falls${source ? ` to ${source}` : ''}.`);
    burst(state, unit.x, unit.y, '#ffffff', 26);
    if (unit.side === 'enemy') state.kills++;
  }
}

// Resolve one attack; returns a result the UI and AI both narrate.
export function resolveAttack(state, attacker, defender, bonusDmg = 0) {
  const preview = attackPreview(state, attacker, defender, bonusDmg);
  state.shotsFired++;
  const roll = Math.floor(rand(state) * 100) + 1;
  if (roll > preview.hit) {
    addFloater(state, defender.x, defender.y, 'MISS', '#cfe8ff');
    pushLog(state, `${attacker.name} misses ${defender.name} (rolled ${roll} vs ${preview.hit}%).`);
    return { hit: false, roll, preview };
  }
  state.shotsHit++;
  hurt(state, defender, preview.dmg, attacker.name);
  pushLog(state, `${attacker.name} hits ${defender.name} for ${preview.dmg}${preview.flank ? ' (flank!)' : ''}.`);
  // Melee defenders answer back once if they survive and can reach.
  let counter = null;
  if (defender.alive && dist(attacker, defender) === 1 && defender.range[0] === 1) {
    const cp = attackPreview(state, defender, attacker);
    const croll = Math.floor(rand(state) * 100) + 1;
    if (croll <= cp.hit) {
      const cdmg = Math.ceil(cp.dmg / 2);
      hurt(state, attacker, cdmg, defender.name);
      pushLog(state, `${defender.name} counters for ${cdmg}.`);
      counter = { hit: true, dmg: cdmg };
    } else {
      addFloater(state, attacker.x, attacker.y, 'MISS', '#cfe8ff');
      counter = { hit: false };
    }
  }
  return { hit: true, dmg: preview.dmg, roll, preview, counter };
}

export function applyAbility(state, unit, target) {
  unit.cooldown = { lancer: 3, archer: 3, tidecaller: 2, bulwark: 3, skirmisher: 2, raider: 3, hexer: 3, brute: 3 }[unit.cls];
  switch (unit.cls) {
    case 'lancer': {
      const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
      const behind = unitAt(state, target.x + dx, target.y + dy);
      const first = resolveAttack(state, unit, target, 2);
      if (behind && behind.side !== unit.side && behind.alive) {
        hurt(state, behind, 5, unit.name);
        pushLog(state, `Piercing Tide skewers ${behind.name} behind for 5.`);
      }
      return first;
    }
    case 'archer': {
      let hits = 0;
      for (const foe of aliveSide(state, 'enemy')) {
        if (Math.abs(foe.x - target.x) <= 1 && Math.abs(foe.y - target.y) <= 1) {
          hurt(state, foe, 5, unit.name); hits++;
        }
      }
      burst(state, target.x, target.y, '#7fd1a8', 30);
      pushLog(state, `Shell Volley rains on ${hits} raider${hits === 1 ? '' : 's'} for 5 each.`);
      return { hit: hits > 0 };
    }
    case 'tidecaller': {
      const healed = Math.min(10, target.maxHp - target.hp);
      target.hp += healed;
      target.hexed = false;
      addFloater(state, target.x, target.y, `+${healed}`, '#9dffb0');
      burst(state, target.x, target.y, '#6ec6e8', 18);
      pushLog(state, `Mending Surge restores ${healed} HP to ${target.name}.`);
      return { hit: true, healed };
    }
    case 'bulwark':
      unit.guarding = true;
      pushLog(state, `${unit.name} raises the banner. Adjacent allies take 40% less damage.`);
      return { hit: true };
    case 'skirmisher':
      return resolveAttack(state, unit, target, 4);
    case 'hexer':
      target.hexed = true;
      addFloater(state, target.x, target.y, 'HEXED', '#d0a2ff');
      pushLog(state, `${unit.name} salts ${target.name}: -25 hit until cleansed.`);
      return { hit: true };
    case 'brute': {
      const r = resolveAttack(state, unit, target, 3);
      if (r.hit) target.guarding = false;
      return r;
    }
    default:
      return resolveAttack(state, unit, target);
  }
}

export function checkEnd(state) {
  if (!aliveSide(state, 'enemy').length) state.winner = 'player';
  else if (!aliveSide(state, 'player').length) state.winner = 'enemy';
  else if (state.shrineHold >= 2) state.winner = 'player';
  if (state.winner) state.phase = 'over';
  return state.winner;
}

// End of a full round: shrine holding is scored, cooldowns tick.
export function endRound(state) {
  const onShrine = aliveSide(state, 'player').some((u) => terrainAt(u.x, u.y).shrine);
  const foeOnShrine = aliveSide(state, 'enemy').some((u) => terrainAt(u.x, u.y).shrine);
  if (onShrine && !foeOnShrine) {
    state.shrineHold++;
    pushLog(state, `The banner holds the tide shrine (${state.shrineHold}/2 rounds).`);
  } else if (state.shrineHold > 0 && !onShrine) {
    state.shrineHold = 0;
    pushLog(state, 'The shrine stands empty; the hold is broken.');
  }
  for (const u of state.units) {
    if (u.cooldown > 0) u.cooldown--;
    u.guarding = false;
  }
  state.round++;
}

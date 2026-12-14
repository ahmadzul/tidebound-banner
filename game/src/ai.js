// Enemy AI: scores every reachable tile + target pair, prefers kills,
// focus fire on the wounded, cover, and contesting the tide shrine.
import { reachableTiles, targetsInRange, attackPreview, applyAbility, resolveAttack, terrainAt, dist } from './rules.js';
import { aliveSide, pushLog } from './state.js';

// Plan one enemy activation. Returns { moveTo, action, targetId }.
export function planEnemyTurn(state, unit) {
  const reach = reachableTiles(state, unit);
  let best = null;
  const foes = aliveSide(state, 'player');

  for (const key of reach.keys()) {
    const [x, y] = key.split(',').map(Number);
    const ghost = { ...unit, x, y };
    const tile = terrainAt(x, y);
    let score = tile.cover * 0.06 + (tile.shrine ? 6 : 0) + (tile.rangeBonus ? 2 : 0);
    // Drift toward the nearest foe and the shrine so the fight closes.
    const nearest = Math.min(...foes.map((f) => dist(ghost, f)));
    score -= nearest * 0.7;

    const saved = { x: unit.x, y: unit.y };
    unit.x = x; unit.y = y;
    const targets = targetsInRange(state, unit);
    unit.x = saved.x; unit.y = saved.y;

    for (const target of targets) {
      const p = attackPreview(state, ghost, target);
      let value = p.dmg * (p.hit / 100) * 2;
      if (p.lethal) value += 30;                       // secure the kill
      value += (1 - target.hp / target.maxHp) * 8;     // focus the wounded
      if (target.cls === 'tidecaller') value += 5;     // kill the healer
      if (target.cls === 'archer') value += 3;
      const total = score + value;
      if (!best || total > best.score) {
        best = { score: total, moveTo: { x, y }, action: 'attack', targetId: target.id };
      }
    }
    if (!best || score > best.score) {
      best = { score, moveTo: { x, y }, action: 'wait', targetId: null };
    }
  }

  // Abilities when they clearly beat a plain attack.
  if (unit.cooldown === 0 && best && best.action === 'attack') {
    if (unit.cls === 'hexer') best.action = 'ability';
    if (unit.cls === 'brute') best.action = 'ability';
  }
  return best;
}

export function executeEnemyTurn(state, unit, plan) {
  unit.x = plan.moveTo.x;
  unit.y = plan.moveTo.y;
  const target = state.units.find((u) => u.id === plan.targetId);
  if (target && target.alive && plan.action === 'ability') return applyAbility(state, unit, target);
  if (target && target.alive && plan.action === 'attack') return resolveAttack(state, unit, target);
  pushLog(state, `${unit.name} advances and holds position.`);
  return { hit: false, waited: true };
}

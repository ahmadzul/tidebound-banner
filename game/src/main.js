// Tidebound Banner — main loop and turn flow.
// Five banner-bearers hold a drowning shrine against seven raiders:
// initiative turns, terrain cover, flanks, abilities and damage previews.
import { W, H, CLASSES } from './config.js';
import {
  newGame, buildOrder, activeUnit, unitById, unitAt, aliveSide,
  pushLog, showBanner,
} from './state.js';
import {
  reachableTiles, targetsInRange, attackPreview, resolveAttack,
  applyAbility, checkEnd, endRound, dist, terrainAt,
} from './rules.js';
import { planEnemyTurn, executeEnemyTurn } from './ai.js';
import { paintBoard } from './paint.js';
import {
  paintBackground, paintTopBar, paintTurnOrder, paintSidePanel,
  paintBanner, paintMenu, paintGameOver,
} from './ui.js';
import { tileFromPoint, buttonFromPoint, canvasPoint } from './input.js';
import { sfx, ensureAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = shot ? stageShot(shot) : newGame(1);
let enemyTimer = 0;
let moveAnim = null;

function play(name) {
  if (!state.muted && sfx[name]) sfx[name]();
}

function startBattle() {
  const muted = state.muted;
  state = newGame(1 + Math.floor(Math.random() * 100000));
  state.muted = muted;
  showBanner(state, 'ROUND 1', 'Hold the shrine for 2 rounds — or break the raiders');
  nextTurn();
}

function beginPlayerTurn(unit) {
  state.phase = 'move';
  state.abilityMode = false;
  state.preview = null;
  state.reachable = reachableTiles(state, unit);
  state.targets = targetsInRange(state, unit);
  pushLog(state, `${unit.name} the ${CLASSES[unit.cls].name} to move.`);
  play('turn');
}

function nextTurn() {
  if (checkEnd(state)) { finish(); return; }
  // Advance through the initiative order, skipping the fallen.
  while (state.turnIndex < state.order.length) {
    const unit = unitById(state, state.order[state.turnIndex]);
    state.turnIndex++;
    if (!unit || !unit.alive) continue;
    state.activeId = unit.id;
    if (unit.side === 'player') beginPlayerTurn(unit);
    else {
      state.phase = 'enemy';
      state.preview = null;
      enemyTimer = 0.75;
    }
    return;
  }
  // Everyone has acted: score the shrine, tick cooldowns, new round.
  endRound(state);
  if (checkEnd(state)) { finish(); return; }
  buildOrder(state);
  showBanner(state, `ROUND ${state.round}`,
    state.shrineHold ? `Shrine hold ${state.shrineHold}/2 — one more round!` : 'The tide turns again');
  nextTurn();
}

function finish() {
  state.phase = 'over';
  play(state.winner === 'player' ? 'victory' : 'defeat');
}

function afterAction(result) {
  if (result && result.hit) play('hit');
  else if (result && !result.waited) play('miss');
  state.preview = null;
  state.targets = [];
  if (checkEnd(state)) { finish(); return; }
  setTimeout(nextTurn, 420);
}

function animateMove(unit, to, done) {
  moveAnim = { unit, fromX: unit.px, fromY: unit.py, toX: to.x, toY: to.y, t: 0, done };
  unit.x = to.x;
  unit.y = to.y;
  play('move');
}

function onTileClick(tile, rightClick) {
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'player') return;

  if (state.phase === 'move') {
    const foe = unitAt(state, tile.x, tile.y);
    if (foe && foe.side === 'enemy' && state.targets.some((t) => t.id === foe.id)) {
      state.phase = 'target';
      state.preview = { ...attackPreview(state, unit, foe), targetName: foe.name };
      play('select');
      return;
    }
    if (state.reachable.has(`${tile.x},${tile.y}`)) {
      animateMove(unit, tile, () => {
        state.targets = targetsInRange(state, unit);
        if (state.targets.length) {
          state.phase = 'target';
          const first = state.targets[0];
          state.preview = { ...attackPreview(state, unit, first), targetName: first.name };
        } else {
          pushLog(state, `${unit.name} moves to the ${terrainAt(tile.x, tile.y).name.toLowerCase()}.`);
          afterAction({ waited: true });
        }
      });
    }
    return;
  }

  if (state.phase === 'target') {
    if (rightClick) { beginPlayerTurn(unit); return; }
    const foe = unitAt(state, tile.x, tile.y);
    if (foe && state.targets.some((t) => t.id === foe.id)) {
      afterAction(resolveAttack(state, unit, foe));
    }
    return;
  }

  if (state.phase === 'ability') {
    if (rightClick) { beginPlayerTurn(unit); return; }
    const target = unitAt(state, tile.x, tile.y);
    if (unit.cls === 'archer') {
      play('ability');
      afterAction(applyAbility(state, unit, tile));
    } else if (target && state.targets.some((t) => t.id === target.id)) {
      play(unit.cls === 'tidecaller' ? 'heal' : 'ability');
      afterAction(applyAbility(state, unit, target));
    }
  }
}

function armAbility() {
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'player' || unit.cooldown > 0) return;
  if (unit.cls === 'bulwark') {
    play('ability');
    afterAction(applyAbility(state, unit, unit));
    return;
  }
  state.abilityMode = true;
  state.phase = 'ability';
  if (unit.cls === 'tidecaller') {
    state.targets = aliveSide(state, 'player').filter((ally) => dist(unit, ally) <= 3);
  } else if (unit.cls === 'archer') {
    state.targets = aliveSide(state, 'enemy').filter((foe) => dist(unit, foe) <= 4);
  } else {
    state.targets = targetsInRange(state, unit);
  }
  state.preview = null;
  pushLog(state, `${unit.name} prepares ${CLASSES[unit.cls].ability} — choose a target.`);
  play('select');
}

function onButton(id) {
  ensureAudio();
  if (id === 'mute') { state.muted = !state.muted; return; }
  if (id === 'restart') { startBattle(); return; }
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'player') return;
  if (id === 'wait' && (state.phase === 'move' || state.phase === 'target')) {
    pushLog(state, `${unit.name} waits, banner held high.`);
    afterAction({ waited: true });
  }
  if (id === 'ability') armAbility();
}

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(canvas, event);
  state.hoverTile = tileFromPoint(p.x, p.y);
  const unit = activeUnit(state);
  if (state.phase === 'target' && unit && state.hoverTile) {
    const foe = unitAt(state, state.hoverTile.x, state.hoverTile.y);
    if (foe && state.targets.some((t) => t.id === foe.id)) {
      state.preview = { ...attackPreview(state, unit, foe), targetName: foe.name };
    }
  }
});

canvas.addEventListener('click', (event) => {
  ensureAudio();
  const p = canvasPoint(canvas, event);
  if (state.phase === 'menu' || state.phase === 'over') { startBattle(); return; }
  const button = buttonFromPoint(p.x, p.y);
  if (button) { onButton(button.id); return; }
  const tile = tileFromPoint(p.x, p.y);
  if (tile) onTileClick(tile, false);
});

canvas.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  const p = canvasPoint(canvas, event);
  const tile = tileFromPoint(p.x, p.y);
  if (tile) onTileClick(tile, true);
});

window.addEventListener('keydown', (event) => {
  ensureAudio();
  const key = event.key.toLowerCase();
  if (state.phase === 'menu' || state.phase === 'over') {
    if (key === 'enter' || key === ' ') startBattle();
    return;
  }
  if (key === ' ') { event.preventDefault(); onButton('wait'); }
  if (key === 'a') onButton('ability');
  if (key === 'r') onButton('restart');
  if (key === 'm') onButton('mute');
  if (key === 'escape') {
    const unit = activeUnit(state);
    if (unit && unit.side === 'player') beginPlayerTurn(unit);
  }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  state.bannerT += dt;

  if (moveAnim) {
    moveAnim.t += dt * 3.2;
    const t = Math.min(1, moveAnim.t);
    const ease = 1 - (1 - t) * (1 - t);
    moveAnim.unit.px = moveAnim.fromX + (moveAnim.toX - moveAnim.fromX) * ease;
    moveAnim.unit.py = moveAnim.fromY + (moveAnim.toY - moveAnim.fromY) * ease;
    if (t >= 1) {
      const done = moveAnim.done;
      moveAnim = null;
      if (done) done();
    }
  } else {
    for (const unit of state.units) {
      unit.px += (unit.x - unit.px) * Math.min(1, dt * 7);
      unit.py += (unit.y - unit.py) * Math.min(1, dt * 7);
      if (unit.flash > 0) unit.flash = Math.max(0, unit.flash - dt * 3);
    }
  }

  if (state.phase === 'enemy' && !moveAnim) {
    enemyTimer -= dt;
    if (enemyTimer <= 0) {
      const unit = activeUnit(state);
      const plan = planEnemyTurn(state, unit);
      animateMove(unit, plan.moveTo, () => {
        const result = executeEnemyTurn(state, unit, plan);
        afterAction(result);
      });
      state.phase = 'enemy-acting';
    }
  }

  for (const f of state.floaters) f.t += dt;
  state.floaters = state.floaters.filter((f) => f.t < 1.1);
  for (const p of state.particles) p.t += dt;
  state.particles = state.particles.filter((p) => p.t < p.life);

  paintBackground(ctx, state);
  paintBoard(ctx, state);
  paintTopBar(ctx, state);
  paintSidePanel(ctx, state);
  paintTurnOrder(ctx, state);
  paintBanner(ctx, state);
  if (state.phase === 'menu') paintMenu(ctx, state);
  if (state.phase === 'over') paintGameOver(ctx, state);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

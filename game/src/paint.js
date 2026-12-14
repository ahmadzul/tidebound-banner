// Painting: the island board, terrain, unit silhouettes and overlays.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, MAP, TERRAIN, CLASSES } from './config.js';
import { activeUnit } from './state.js';

export const tileCenter = (x, y) => ({
  x: BOARD_X + x * TILE + TILE / 2,
  y: BOARD_Y + y * TILE + TILE / 2,
});

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paintTerrain(ctx, state) {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const ch = MAP[y][x];
      const t = TERRAIN[ch];
      const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
      ctx.fillStyle = (x + y) % 2 ? t.color : t.dark;
      ctx.fillRect(px, py, TILE, TILE);
      const c = tileCenter(x, y);
      if (ch === 'w') {
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 2;
        const wob = Math.sin(state.time * 1.6 + x * 1.3 + y) * 3;
        ctx.beginPath();
        ctx.arc(c.x - 10, c.y + wob, 9, 0.2, 2.6);
        ctx.arc(c.x + 12, c.y - wob, 7, 0.2, 2.6);
        ctx.stroke();
      } else if (ch === 'f') {
        ctx.fillStyle = '#2c5a38';
        for (const [ox, oy, r] of [[-14, 6, 15], [12, 2, 17], [0, -13, 14]]) {
          ctx.beginPath(); ctx.arc(c.x + ox, c.y + oy, r, 0, 6.283); ctx.fill();
        }
        ctx.fillStyle = '#4c9a5f';
        ctx.beginPath(); ctx.arc(c.x - 4, c.y - 8, 10, 0, 6.283); ctx.fill();
      } else if (ch === 'h') {
        ctx.fillStyle = 'rgba(90,64,30,0.55)';
        ctx.beginPath();
        ctx.moveTo(c.x - 20, c.y + 14); ctx.lineTo(c.x, c.y - 18); ctx.lineTo(c.x + 20, c.y + 14);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff3d6';
        ctx.beginPath();
        ctx.moveTo(c.x - 7, c.y - 6); ctx.lineTo(c.x, c.y - 18); ctx.lineTo(c.x + 7, c.y - 6);
        ctx.closePath(); ctx.fill();
      } else if (ch === 's') {
        ctx.strokeStyle = '#a87f2a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(c.x, c.y, 20, 0, 6.283); ctx.stroke();
        ctx.fillStyle = '#fff0c0';
        ctx.beginPath(); ctx.arc(c.x, c.y, 7, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#a87f2a';
        for (let i = 0; i < 4; i++) {
          const a = i * 1.571 + state.time * 0.4;
          ctx.beginPath();
          ctx.arc(c.x + Math.cos(a) * 20, c.y + Math.sin(a) * 20, 3.5, 0, 6.283);
          ctx.fill();
        }
      } else if (ch === 'r') {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        for (const [ox, oy] of [[-14, 8], [6, -6], [16, 12]]) {
          ctx.beginPath(); ctx.arc(c.x + ox, c.y + oy, 5, 0, 6.283); ctx.fill();
        }
      } else if (ch === 'g') {
        ctx.strokeStyle = 'rgba(40,90,40,0.5)'; ctx.lineWidth = 2;
        for (const ox of [-16, 0, 15]) {
          ctx.beginPath();
          ctx.moveTo(c.x + ox, c.y + 12);
          ctx.quadraticCurveTo(c.x + ox + 3, c.y, c.x + ox + 6, c.y - 8);
          ctx.stroke();
        }
      }
    }
  }
  ctx.strokeStyle = 'rgba(20,40,50,0.18)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(BOARD_X + x * TILE, BOARD_Y);
    ctx.lineTo(BOARD_X + x * TILE, BOARD_Y + ROWS * TILE);
    ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(BOARD_X, BOARD_Y + y * TILE);
    ctx.lineTo(BOARD_X + COLS * TILE, BOARD_Y + y * TILE);
    ctx.stroke();
  }
  ctx.strokeStyle = '#12303f';
  ctx.lineWidth = 4;
  ctx.strokeRect(BOARD_X - 2, BOARD_Y - 2, COLS * TILE + 4, ROWS * TILE + 4);
}

function paintOverlays(ctx, state) {
  const active = activeUnit(state);
  if (active && active.side === 'player' && (state.phase === 'move' || state.phase === 'ability')) {
    for (const key of state.reachable.keys()) {
      const [x, y] = key.split(',').map(Number);
      const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
      ctx.fillStyle = 'rgba(80,180,255,0.30)';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(160,220,255,0.8)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
  }
  if (state.phase === 'target' || state.phase === 'ability') {
    for (const target of state.targets) {
      const c = tileCenter(target.x, target.y);
      const pulse = 24 + Math.sin(state.time * 6) * 3;
      ctx.strokeStyle = target.side === 'enemy' ? '#ff5a4e' : '#7dff9a';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(c.x, c.y, pulse, 0, 6.283); ctx.stroke();
      // corner ticks read at a glance even shrunk
      ctx.lineWidth = 4;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(c.x + sx * 28, c.y + sy * 18);
        ctx.lineTo(c.x + sx * 28, c.y + sy * 28);
        ctx.lineTo(c.x + sx * 18, c.y + sy * 28);
        ctx.stroke();
      }
    }
  }
  if (state.hoverTile) {
    const { x, y } = state.hoverTile;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
  }
}

// Each class gets a readable silhouette: shield, spear, bow, staff, daggers.
function paintUnit(ctx, state, unit) {
  const cls = CLASSES[unit.cls];
  const c = tileCenter(unit.px, unit.py);
  const bob = Math.sin(state.time * 3 + unit.bob) * 2;
  const cy = c.y + bob;
  const facing = unit.side === 'player' ? 1 : -1;

  // shadow + team ring
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 22, 20, 7, 0, 0, 6.283); ctx.fill();
  ctx.strokeStyle = unit.side === 'player' ? '#ffd94d' : '#ff6b57';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 22, 21, 8, 0, 0, 6.283); ctx.stroke();

  if (unit.id === state.activeId) {
    const pulse = 30 + Math.sin(state.time * 5) * 3;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(c.x, cy, pulse, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(c.x - 8, cy - 44); ctx.lineTo(c.x + 8, cy - 44); ctx.lineTo(c.x, cy - 34);
    ctx.closePath(); ctx.fill();
  }

  const body = unit.flash > 0 ? '#ffffff' : cls.color;
  ctx.fillStyle = body;
  ctx.strokeStyle = cls.accent;
  ctx.lineWidth = 2.5;
  // cloak / body
  ctx.beginPath();
  ctx.moveTo(c.x - 13, cy + 20);
  ctx.quadraticCurveTo(c.x - 15, cy - 6, c.x - 7, cy - 16);
  ctx.lineTo(c.x + 7, cy - 16);
  ctx.quadraticCurveTo(c.x + 15, cy - 6, c.x + 13, cy + 20);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // head
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(c.x, cy - 22, 9, 0, 6.283); ctx.fill(); ctx.stroke();
  // helm crest in team colour
  ctx.fillStyle = unit.side === 'player' ? '#ffd94d' : '#ff6b57';
  ctx.beginPath();
  ctx.arc(c.x, cy - 25, 9, Math.PI, 0);
  ctx.closePath(); ctx.fill();

  ctx.strokeStyle = '#3a2c1c';
  ctx.fillStyle = '#3a2c1c';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  const hx = c.x + facing * 14, hy = cy - 4;
  if (unit.cls === 'lancer' || unit.cls === 'raider') {
    ctx.beginPath(); ctx.moveTo(hx, hy + 18); ctx.lineTo(hx + facing * 8, hy - 30); ctx.stroke();
    ctx.fillStyle = '#dfe7ee';
    ctx.beginPath();
    ctx.moveTo(hx + facing * 8, hy - 40);
    ctx.lineTo(hx + facing * 13, hy - 28);
    ctx.lineTo(hx + facing * 3, hy - 28);
    ctx.closePath(); ctx.fill();
  } else if (unit.cls === 'archer' || unit.cls === 'hexer') {
    ctx.strokeStyle = '#6e4a22';
    ctx.beginPath(); ctx.arc(hx, hy - 6, 17, -1.25, 1.25, facing < 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5;
    const a1 = -1.25, a2 = 1.25;
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(facing > 0 ? a1 : Math.PI - a1) * 17, hy - 6 + Math.sin(a1) * 17);
    ctx.lineTo(hx + Math.cos(facing > 0 ? a2 : Math.PI - a2) * 17, hy - 6 + Math.sin(a2) * 17);
    ctx.stroke();
  } else if (unit.cls === 'tidecaller') {
    ctx.beginPath(); ctx.moveTo(hx, hy + 18); ctx.lineTo(hx, hy - 26); ctx.stroke();
    ctx.fillStyle = '#6ec6e8';
    ctx.beginPath(); ctx.arc(hx, hy - 32, 7 + Math.sin(state.time * 4) * 1.5, 0, 6.283); ctx.fill();
  } else if (unit.cls === 'bulwark' || unit.cls === 'brute') {
    ctx.fillStyle = cls.accent;
    roundRect(ctx, c.x + facing * 6 - (facing < 0 ? 18 : 0), cy - 20, 18, 38, 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(c.x + facing * 15, cy - 1, 5, 0, 6.283); ctx.fill();
    if (unit.guarding) {
      ctx.strokeStyle = 'rgba(255,217,77,0.85)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, cy, 34, 0, 6.283); ctx.stroke();
    }
  } else if (unit.cls === 'skirmisher') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(c.x + s * 13, cy + 2);
      ctx.lineTo(c.x + s * 24, cy - 12);
      ctx.stroke();
    }
  }

  // HP bar + name
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, c.x - 22, c.y + 27, 44, 8, 4); ctx.fill();
  ctx.fillStyle = frac > 0.5 ? '#6fe07a' : frac > 0.25 ? '#ffc94d' : '#ff5a4e';
  if (frac > 0) { roundRect(ctx, c.x - 21, c.y + 28, 42 * frac, 6, 3); ctx.fill(); }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 3;
  ctx.fillText(`${unit.name} ${unit.hp}`, c.x, c.y + 46);
  ctx.shadowBlur = 0;
  if (unit.hexed) {
    ctx.fillStyle = '#d0a2ff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('✦', c.x + 18, cy - 30);
  }
}

export function paintBoard(ctx, state) {
  paintTerrain(ctx, state);
  paintOverlays(ctx, state);
  const sorted = state.units.filter((u) => u.alive).sort((a, b) => a.py - b.py);
  for (const unit of sorted) paintUnit(ctx, state, unit);

  for (const p of state.particles) {
    const c = tileCenter(p.x, p.y);
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(c.x + p.vx * p.t, c.y + p.vy * p.t + 120 * p.t * p.t, p.r, 0, 6.283);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const c = tileCenter(f.x, f.y);
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.1);
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 4;
    const y = c.y - 44 - f.t * 42;
    ctx.strokeText(f.text, c.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, c.x, y);
  }
  ctx.globalAlpha = 1;
}

// Interface: title bar, initiative turn order, unit panel, damage preview,
// action buttons, battle log, menu and victory screens.
import { W, H, CLASSES } from './config.js';
import { activeUnit, aliveSide, unitById } from './state.js';

export const PANEL_X = 828;
export const BUTTONS = [
  { id: 'ability', x: PANEL_X + 16, y: 470, w: 196, h: 52 },
  { id: 'wait', x: PANEL_X + 224, y: 470, w: 196, h: 52 },
  { id: 'restart', x: PANEL_X + 16, y: 534, w: 196, h: 40 },
  { id: 'mute', x: PANEL_X + 224, y: 534, w: 196, h: 40 },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(13,34,46,0.92)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,0.45)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}

export function paintBackground(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0d2b3d');
  grad.addColorStop(0.55, '#14506e');
  grad.addColorStop(1, '#0a2231');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 173 + Math.sin(state.time * 0.3 + i) * 14) % W;
    const y = (i * 97) % H;
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.283); ctx.fill();
  }
}

export function paintTopBar(ctx, state) {
  panel(ctx, 16, 12, W - 32, 80);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText('⚑ TIDEBOUND BANNER', 36, 52);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('Hold the tide shrine for 2 rounds — or break the raider force.', 38, 78);

  const players = aliveSide(state, 'player').length;
  const enemies = aliveSide(state, 'enemy').length;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText(`Round ${state.round}`, W - 36, 44);
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = '#9dffb0';
  ctx.fillText(`Banner ${players} alive`, W - 36, 70);
  ctx.fillStyle = '#ff9d8a';
  ctx.fillText(`Raiders ${enemies} alive · Shrine hold ${state.shrineHold}/2`, W - 220, 70);
}

// Initiative strip: who acts next, in order, dead units drop out.
export function paintTurnOrder(ctx, state) {
  const y = 680;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('TURN ORDER', 28, y + 4);
  let x = 140;
  const upcoming = state.order
    .map((id) => unitById(state, id))
    .filter((u) => u && u.alive);
  const start = Math.max(0, upcoming.findIndex((u) => u.id === state.activeId));
  const rotated = [...upcoming.slice(start), ...upcoming.slice(0, start)];
  for (const unit of rotated.slice(0, 12)) {
    const cls = CLASSES[unit.cls];
    const isActive = unit.id === state.activeId;
    ctx.fillStyle = isActive ? '#ffd94d' : unit.side === 'player' ? '#1d4a63' : '#5c2e24';
    roundRect(ctx, x, y - 18, 52, 34, 9); ctx.fill();
    ctx.strokeStyle = isActive ? '#ffffff' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = isActive ? 3 : 1.5;
    roundRect(ctx, x, y - 18, 52, 34, 9); ctx.stroke();
    ctx.fillStyle = cls.color;
    ctx.beginPath(); ctx.arc(x + 15, y - 1, 10, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#12222e';
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cls.glyph, x + 15, y + 3);
    ctx.fillStyle = isActive ? '#12222e' : '#ffffff';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(String(unit.hp), x + 36, y + 4);
    x += 58;
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy + lineHeight;
}

export function paintSidePanel(ctx, state) {
  panel(ctx, PANEL_X, 104, W - PANEL_X - 16, 560);
  const unit = activeUnit(state);
  ctx.textAlign = 'left';
  if (!unit) {
    ctx.fillStyle = '#cfe8ff';
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText('The tide is turning…', PANEL_X + 20, 150);
  } else {
    const cls = CLASSES[unit.cls];
    ctx.fillStyle = cls.color;
    ctx.beginPath(); ctx.arc(PANEL_X + 42, 148, 26, 0, 6.283); ctx.fill();
    ctx.strokeStyle = cls.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(PANEL_X + 42, 148, 26, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#12222e';
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cls.glyph, PANEL_X + 42, 157);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.fillText(unit.name, PANEL_X + 82, 142);
    ctx.fillStyle = unit.side === 'player' ? '#9dffb0' : '#ff9d8a';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(`${cls.name} · ${unit.side === 'player' ? 'Your banner' : 'Raider'}`, PANEL_X + 82, 168);

    const frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    roundRect(ctx, PANEL_X + 20, 188, 396, 20, 10); ctx.fill();
    ctx.fillStyle = frac > 0.5 ? '#6fe07a' : frac > 0.25 ? '#ffc94d' : '#ff5a4e';
    if (frac > 0) { roundRect(ctx, PANEL_X + 20, 188, 396 * frac, 20, 10); ctx.fill(); }
    ctx.fillStyle = '#12222e';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`HP ${unit.hp} / ${unit.maxHp}`, PANEL_X + 218, 203);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#cfe8ff';
    ctx.font = '700 18px system-ui, sans-serif';
    const range = unit.range[0] === unit.range[1] ? `${unit.range[0]}` : `${unit.range[0]}–${unit.range[1]}`;
    ctx.fillText(`Move ${unit.move}    Range ${range}    Damage ${unit.dmg}    Hit ${unit.hit}%`, PANEL_X + 20, 238);
    ctx.fillStyle = '#ffd94d';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText(`✦ ${cls.ability}${unit.cooldown > 0 ? `  (ready in ${unit.cooldown})` : '  READY'}`, PANEL_X + 20, 268);
    ctx.fillStyle = '#e8f4ff';
    ctx.font = '600 16px system-ui, sans-serif';
    wrapText(ctx, cls.abilityText, PANEL_X + 20, 292, 396, 21);
  }

  // Phase instruction / damage preview — the player always knows the odds.
  const boxY = 330;
  ctx.fillStyle = 'rgba(255,217,77,0.12)';
  roundRect(ctx, PANEL_X + 16, boxY, 404, 122, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,0.55)'; ctx.lineWidth = 2;
  roundRect(ctx, PANEL_X + 16, boxY, 404, 122, 12); ctx.stroke();
  ctx.textAlign = 'left';
  if (state.preview) {
    const p = state.preview;
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 21px system-ui, sans-serif';
    ctx.fillText(`Attack ${p.targetName}: ${p.hit}% to hit · ${p.dmg} damage${p.lethal ? ' · LETHAL' : ''}`, PANEL_X + 30, boxY + 34);
    ctx.fillStyle = '#e8f4ff';
    ctx.font = '600 16px system-ui, sans-serif';
    let ly = boxY + 60;
    for (const reason of p.reasons) { ctx.fillText(`• ${reason}`, PANEL_X + 30, ly); ly += 21; }
    ctx.fillStyle = '#9dffb0';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText('Click target to strike · right-click: back', PANEL_X + 30, boxY + 108);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 19px system-ui, sans-serif';
    const hint = {
      menu: 'Raise the banner to begin.',
      move: 'Click a blue tile to move, or stay and strike.',
      target: 'Choose a target in the red rings.',
      ability: 'Choose where the ability lands.',
      enemy: 'The raiders are moving…',
      over: 'The battle is decided.',
    }[state.phase] || '';
    wrapText(ctx, hint, PANEL_X + 30, boxY + 38, 376, 24);
    ctx.fillStyle = '#cfe8ff';
    ctx.font = '600 15px system-ui, sans-serif';
    wrapText(ctx, 'Mangrove cover -25 hit · high ground +1 range · flank +15 hit · shrine hold wins in 2 rounds.',
      PANEL_X + 30, boxY + 84, 376, 20);
  }

  // Buttons
  const labels = {
    ability: unit && unit.side === 'player'
      ? (unit.cooldown > 0 ? `✦ Ability (${unit.cooldown})` : `✦ ${CLASSES[unit.cls].ability}`)
      : '✦ Ability',
    wait: '⏭ Wait / End turn',
    restart: '↻ Restart battle',
    mute: state.muted ? '🔇 Sound off' : '🔊 Sound on',
  };
  for (const b of BUTTONS) {
    const enabled = b.id === 'restart' || b.id === 'mute'
      || (unit && unit.side === 'player' && (b.id === 'wait' || unit.cooldown === 0));
    ctx.fillStyle = enabled ? (b.id === 'ability' && state.abilityMode ? '#ffd94d' : '#1d5a7a') : 'rgba(255,255,255,0.10)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = enabled ? '#ffd94d' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.stroke();
    ctx.fillStyle = enabled ? (b.id === 'ability' && state.abilityMode ? '#12222e' : '#ffffff') : '#8aa4b5';
    ctx.font = `800 ${b.h > 44 ? 18 : 16}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(labels[b.id], b.x + b.w / 2, b.y + b.h / 2 + 6);
  }
  ctx.textAlign = 'left';

  // Battle log
  ctx.fillStyle = '#8fd0ff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('BATTLE LOG', PANEL_X + 20, 604);
  ctx.font = '600 14.5px system-ui, sans-serif';
  let ly = 626;
  for (const line of state.log.slice(0, 3)) {
    ctx.fillStyle = ly === 626 ? '#ffffff' : '#b9d4e6';
    ly = wrapText(ctx, `• ${line}`, PANEL_X + 20, ly, 396, 18);
    if (ly > 660) break;
  }
}

export function paintBanner(ctx, state) {
  if (!state.banner || state.bannerT > 1.6) return;
  const a = state.bannerT < 0.2 ? state.bannerT / 0.2
    : state.bannerT > 1.25 ? Math.max(0, (1.6 - state.bannerT) / 0.35) : 1;
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(10,30,44,0.88)';
  roundRect(ctx, 190, 300, 620, 118, 18); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
  roundRect(ctx, 190, 300, 620, 118, 18); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText(state.banner.text, 500, 356);
  ctx.fillStyle = '#e8f4ff';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(state.banner.sub, 500, 390);
  ctx.globalAlpha = 1;
}

export function paintMenu(ctx, state) {
  ctx.fillStyle = 'rgba(6,24,36,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 300, 120, 680, 470, 'rgba(13,34,46,0.96)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 64px Georgia, serif';
  ctx.fillText('⚑ TIDEBOUND', 640, 215);
  ctx.fillText('BANNER', 640, 282);
  ctx.fillStyle = '#e8f4ff';
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText('Five banner-bearers. Seven raiders. One drowning shrine.', 640, 330);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8ff';
  const lines = [
    'Move on the blue tiles, strike inside the red rings —',
    'every attack previews its hit chance and why.',
    'Use mangrove cover, high ground and flanks.',
    'Hold the tide shrine for 2 rounds, or defeat every raider.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 372 + i * 27));
  const pulse = 1 + Math.sin(state.time * 4) * 0.03;
  ctx.save();
  ctx.translate(640, 522);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, -170, -32, 340, 64, 16); ctx.fill();
  ctx.fillStyle = '#12222e';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText('▶  RAISE THE BANNER', 0, 10);
  ctx.restore();
  ctx.fillStyle = '#8aa4b5';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('Mouse to command · Space = wait · A = ability · R = restart · M = mute', 640, 578);
}

export function paintGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(6,24,36,0.66)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 320, 170, 640, 380, 'rgba(13,34,46,0.96)');
  ctx.textAlign = 'center';
  const won = state.winner === 'player';
  ctx.fillStyle = won ? '#ffd94d' : '#ff9d8a';
  ctx.font = '900 58px Georgia, serif';
  ctx.fillText(won ? '⚑ VICTORY' : 'THE TIDE TAKES ALL', 640, 262);
  ctx.fillStyle = '#e8f4ff';
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText(won
    ? (state.shrineHold >= 2 ? 'The shrine held. The banner still flies.' : 'Every raider is broken. The island is yours.')
    : 'The banner has fallen beneath the waves.', 640, 308);
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8ff';
  const accuracy = state.shotsFired ? Math.round(100 * state.shotsHit / state.shotsFired) : 100;
  ctx.fillText(`Rounds fought: ${state.round}    Raiders felled: ${state.kills} / 7`, 640, 362);
  ctx.fillText(`Banner survivors: ${aliveSide(state, 'player').length} / 5    Strike accuracy: ${accuracy}%`, 640, 394);
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, 470, 436, 340, 64, 16); ctx.fill();
  ctx.fillStyle = '#12222e';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('↻  FIGHT AGAIN', 640, 478);
}

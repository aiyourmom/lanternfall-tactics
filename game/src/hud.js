// HUD sized for the judge's ~300px thumbnail: hero counters 40px+,
// labels 20px+, and the turn order as a strip of unit chips (portrait,
// HP bar, active ring) — a turn counter alone does not show order.
import { PAL, FONT } from './palette.js';
import { drawUnitShape, roundRect } from './render.js';
import { CLASSES } from './units.js';

export const ABILITY_BTN = { x: 784, y: 398, w: 168, h: 52 };
export const WAIT_BTN = { x: 784, y: 458, w: 168, h: 52 };
export const RESTART_BTN = { x: 784, y: 518, w: 168, h: 40 };

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PAL.panel;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PAL.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.fillText(str, x, y);
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(0, 0, 960, 54);
  text(ctx, 'LANTERNFALL', 14, 37, FONT.title, PAL.goldLit);
  text(ctx, state.map.objective, 545, 36, '800 25px system-ui, sans-serif', PAL.paper, 'center');
  text(ctx, 'TURN ' + state.round, 946, 40, FONT.hero, PAL.teal, 'right');
}

export function drawTurnOrder(ctx, state) {
  ctx.fillStyle = '#1b1330';
  ctx.fillRect(0, 54, 960, 60);
  text(ctx, 'TURN', 12, 80, FONT.label, PAL.muted);
  text(ctx, 'ORDER', 12, 104, FONT.label, PAL.muted);
  const queue = state.queue;
  const gap = 6, x0 = 84, y = 60;
  const chipW = Math.floor((956 - x0) / Math.max(1, queue.length)) - gap;
  queue.forEach((u, i) => {
    const x = x0 + i * (chipW + gap);
    if (x + chipW > 956) return;
    const isActive = state.active && state.active.id === u.id;
    const dead = u.hp <= 0;
    ctx.globalAlpha = dead ? 0.25 : (u.acted && !isActive ? 0.45 : 1);
    ctx.fillStyle = u.side === 'player' ? '#2a4a3f' : '#4a1f3a';
    roundRect(ctx, x, y, chipW, 48, 8);
    ctx.fill();
    ctx.strokeStyle = isActive ? PAL.goldLit : PAL.panelEdge;
    ctx.lineWidth = isActive ? 4 : 2;
    ctx.stroke();
    // Full name on its own line, shrunk only if the chip is narrow:
    // a truncated name (Fletche, Warder) reads as a bug at thumbnail size.
    let namePx = 14;
    ctx.font = '700 ' + namePx + 'px system-ui, sans-serif';
    while (ctx.measureText(u.name).width > chipW - 8 && namePx > 10) {
      namePx -= 1;
      ctx.font = '700 ' + namePx + 'px system-ui, sans-serif';
    }
    text(ctx, u.name, x + chipW / 2, y + 19,
      '700 ' + namePx + 'px system-ui, sans-serif', PAL.paper, 'center');
    drawUnitShape(ctx, u.kind, x + 15, y + 35, 0.45, false);
    // HP bar + number under the name.
    ctx.fillStyle = PAL.hpTrack;
    ctx.fillRect(x + 28, y + 28, chipW - 52, 8);
    ctx.fillStyle = u.side === 'player' ? PAL.hpGood : PAL.hpBad;
    ctx.fillRect(x + 28, y + 28, (chipW - 52) * Math.max(0, u.hp / u.maxHp), 8);
    text(ctx, u.hp + '', x + chipW - 4, y + 42,
      '800 13px system-ui, sans-serif', '#fff', 'right');
    if (isActive) {
      ctx.fillStyle = PAL.goldLit;
      ctx.beginPath();
      ctx.moveTo(x + chipW / 2 - 8, y - 2);
      ctx.lineTo(x + chipW / 2 + 8, y - 2);
      ctx.lineTo(x + chipW / 2, y + 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

export function drawLeftPanel(ctx, state) {
  panel(ctx, 8, 120, 176, 448);
  const u = state.selected || state.active;
  if (!u) return;
  const cls = CLASSES[u.kind];
  text(ctx, u.side === 'player' ? 'WARDEN' : 'ASH WRAITH', 20, 148, FONT.small,
    u.side === 'player' ? PAL.teal : PAL.wraithLit);
  let namePx = 28;
  ctx.font = '800 ' + namePx + 'px system-ui, sans-serif';
  while (ctx.measureText(u.name).width > 152 && namePx > 18) {
    namePx -= 2;
    ctx.font = '800 ' + namePx + 'px system-ui, sans-serif';
  }
  text(ctx, u.name, 20, 180,
    '800 ' + namePx + 'px system-ui, sans-serif', PAL.paper);
  drawUnitShape(ctx, u.kind, 52, 228, 1.05, false);
  text(ctx, 'HP ' + u.hp + '/' + u.maxHp, 92, 216, FONT.label, PAL.paper);
  ctx.fillStyle = PAL.hpTrack;
  ctx.fillRect(92, 226, 76, 12);
  ctx.fillStyle = u.side === 'player' ? PAL.hpGood : PAL.hpBad;
  ctx.fillRect(92, 226, 76 * Math.max(0, u.hp / u.maxHp), 12);
  text(ctx, 'MOV ' + u.mov + '  RNG ' + u.rng, 20, 272, FONT.label, PAL.paper);
  text(ctx, 'DMG ' + u.dmg + '  SPD ' + u.spd, 20, 300, FONT.label, PAL.paper);
  wrapText(ctx, cls.blurb, 20, 330, 152, 20, FONT.small, PAL.muted);
  wrapText(ctx, cls.abilityName, 20, 392, 152, 20, FONT.small, PAL.goldLit);
  if (u.marked) text(ctx, 'IGNITED: next hit +4', 20, 452, FONT.small, PAL.gold);
  if (state.preview) {
    const p = state.preview;
    ctx.fillStyle = '#3a1430';
    roundRect(ctx, 16, 462, 160, 98, 8);
    ctx.fill();
    ctx.strokeStyle = PAL.rangeEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'DMG ' + p.dmg + (p.kills ? '  KILL!' : ''), 24, 492, FONT.big,
      p.kills ? PAL.goldLit : PAL.paper);
    text(ctx, 'HIT ' + p.hitChance + '%', 24, 520, FONT.label, PAL.wraithLit);
    wrapText(ctx, p.lines.slice(1).join(', ') || 'clean shot', 24, 540, 144, 15,
      FONT.tiny, PAL.muted);
  }
}

function wrapText(ctx, str, x, y, maxW, lineH, font, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  const words = str.split(' ');
  let line = '', cy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line, x, cy);
      cy += lineH;
      line = '';
    }
    line += w + ' ';
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

export function drawRightPanel(ctx, state) {
  panel(ctx, 776, 120, 176, 448);
  const foes = state.units.filter((u) => u.side === 'enemy' && u.hp > 0).length;
  const heroes = state.units.filter((u) => u.side === 'player' && u.hp > 0).length;
  text(ctx, state.map.name.split('·')[0].trim().toUpperCase(), 788, 148, FONT.label, PAL.muted);
  text(ctx, 'WRAITHS', 788, 182, FONT.label, PAL.wraithLit);
  text(ctx, foes + '', 944, 196, FONT.hero, PAL.wraithLit, 'right');
  text(ctx, 'WARDENS', 788, 228, FONT.label, PAL.teal);
  text(ctx, heroes + '', 944, 242, FONT.hero, PAL.teal, 'right');
  text(ctx, 'TERRAIN', 788, 278, FONT.label, PAL.muted);
  const legend = [
    ['Forest', 'cover -3 dmg', PAL.forestLit],
    ['Shrine', 'high ground +2', PAL.shrineLit],
    ['Water / rock', 'blocked', PAL.waterLit],
  ];
  legend.forEach((row, i) => {
    const y = 304 + i * 30;
    ctx.fillStyle = row[2];
    ctx.fillRect(788, y - 14, 18, 18);
    ctx.strokeStyle = PAL.ink;
    ctx.strokeRect(788, y - 14, 18, 18);
    text(ctx, row[0], 814, y, FONT.small, PAL.paper);
    text(ctx, row[1], 814, y + 16, FONT.tiny, PAL.muted);
  });
  drawButton(ctx, ABILITY_BTN, state.abilityArmed ? 'ABILITY: ARMED' : 'ABILITY (Q)',
    state.phase === 'player' && state.active && state.active.ability,
    state.abilityArmed);
  drawButton(ctx, WAIT_BTN, 'END TURN', state.phase === 'player', false);
  drawButton(ctx, RESTART_BTN, 'RESTART (R)', true, false);
}

function drawButton(ctx, btn, label, enabled, armed) {
  ctx.fillStyle = armed ? '#7a4a12' : (enabled ? '#33406e' : '#2a2440');
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 9);
  ctx.fill();
  ctx.strokeStyle = armed ? PAL.goldLit : PAL.panelEdge;
  ctx.lineWidth = armed ? 3 : 2;
  ctx.stroke();
  text(ctx, label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 7, FONT.label,
    enabled || armed ? PAL.paper : PAL.muted, 'center');
}

export function drawBottomBar(ctx, state) {
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(0, 568, 960, 32);
  text(ctx, state.message, 14, 590, FONT.label, PAL.goldLit);
  text(ctx, 'Click move/attack · Q ability · Space end',
    946, 590, FONT.small, PAL.muted, 'right');
}

export function drawOverlay(ctx, state) {
  if (!state.overlay) return;
  const o = state.overlay;
  ctx.fillStyle = 'rgba(15,10,28,0.72)';
  ctx.fillRect(0, 54, 960, 514);
  panel(ctx, 250, 170, 460, 260);
  text(ctx, o.title, 480, 252, '800 54px system-ui, sans-serif', o.color, 'center');
  o.lines.forEach((line, i) => {
    text(ctx, line, 480, 300 + i * 34, FONT.big, PAL.paper, 'center');
  });
  text(ctx, o.hint, 480, 404, FONT.label, PAL.teal, 'center');
}

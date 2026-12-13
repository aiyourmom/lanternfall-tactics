// Board rendering: dusk shrine grid, readable terrain, move/range
// overlays that never hide the board, and one silhouette per unit class
// (shield, bow, pointed hat + lantern, hood + staff vs spiky wraiths).
import { PAL } from './palette.js';
import { MAP_W, MAP_H, terrainAt } from './maps.js';
import { reachableTiles, rangeTiles } from './rules.js';

export const BX = 192;
export const BY = 120;
export const CELL = 64;

export function tileCenter(x, y) {
  return { px: BX + x * CELL + CELL / 2, py: BY + y * CELL + CELL / 2 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

function drawTerrain(ctx, map, x, y, t) {
  const px = BX + x * CELL, py = BY + y * CELL;
  ctx.fillStyle = (x + y) % 2 ? PAL.tileA : PAL.tileB;
  ctx.fillRect(px, py, CELL, CELL);
  if (t === 'F') {
    ctx.fillStyle = 'rgba(31,107,74,0.55)';
    ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 4);
    for (const [ox, oy, s] of [[20, 38, 1], [38, 30, 1.25], [30, 46, 0.8]]) {
      ctx.fillStyle = PAL.forest;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - 22 * s);
      ctx.lineTo(px + ox - 11 * s, py + oy + 8 * s);
      ctx.lineTo(px + ox + 11 * s, py + oy + 8 * s);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = PAL.forestLit;
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - 22 * s);
      ctx.lineTo(px + ox - 6 * s, py + oy - 2 * s);
      ctx.lineTo(px + ox + 2 * s, py + oy - 2 * s);
      ctx.closePath(); ctx.fill();
    }
  } else if (t === '~') {
    ctx.fillStyle = PAL.water;
    ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 4);
    ctx.strokeStyle = PAL.waterLit;
    ctx.lineWidth = 3;
    for (const oy of [20, 34, 48]) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const wx = px + 8 + i * 12;
        const wy = py + oy + (i % 2 ? -3 : 3);
        if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }
  } else if (t === '#') {
    ctx.fillStyle = PAL.rock;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + 10, py + 52);
    ctx.lineTo(px + 18, py + 22);
    ctx.lineTo(px + 34, py + 12);
    ctx.lineTo(px + 50, py + 26);
    ctx.lineTo(px + 54, py + 52);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.rockLit;
    ctx.beginPath();
    ctx.moveTo(px + 34, py + 12);
    ctx.lineTo(px + 50, py + 26);
    ctx.lineTo(px + 36, py + 34);
    ctx.closePath(); ctx.fill();
  } else if (t === '^') {
    ctx.fillStyle = 'rgba(138,106,47,0.75)';
    ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 4);
    ctx.strokeStyle = PAL.shrineLit;
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 12, py + 38, 40, 14);
    ctx.strokeRect(px + 20, py + 26, 24, 12);
    ctx.fillStyle = PAL.goldLit;
    ctx.beginPath();
    ctx.arc(px + 32, py + 18, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(23,17,38,0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, CELL - 1, CELL - 1);
}

export function drawBoard(ctx, state) {
  const { map, units, active, selected, hover, phase, abilityArmed } = state;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(BX - 6, BY - 6, MAP_W * CELL + 12, MAP_H * CELL + 12);
  ctx.restore();
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) drawTerrain(ctx, map, x, y, terrainAt(map, x, y));
  }
  // Move + range overlays for the active player unit, shown together:
  // blue fill = can move there, red outline = attack range from here.
  if (active && active.side === 'player' && phase === 'player') {
    if (!state.moved) {
      for (const t of reachableTiles(map, units, active)) {
        if (t.x === active.x && t.y === active.y) continue;
        ctx.fillStyle = PAL.moveFill;
        ctx.fillRect(BX + t.x * CELL + 3, BY + t.y * CELL + 3, CELL - 6, CELL - 6);
        ctx.strokeStyle = PAL.moveEdge;
        ctx.lineWidth = 2;
        ctx.strokeRect(BX + t.x * CELL + 3, BY + t.y * CELL + 3, CELL - 6, CELL - 6);
      }
    }
    const healMode = abilityArmed && active.ability === 'mend';
    for (const t of rangeTiles(active, active.x, active.y)) {
      ctx.fillStyle = healMode ? PAL.healFill : PAL.rangeFill;
      ctx.fillRect(BX + t.x * CELL + 1, BY + t.y * CELL + 1, CELL - 2, CELL - 2);
      ctx.strokeStyle = healMode ? PAL.teal : PAL.rangeEdge;
      ctx.lineWidth = 3;
      ctx.strokeRect(BX + t.x * CELL + 2, BY + t.y * CELL + 2, CELL - 4, CELL - 4);
    }
    // Enemies the active unit can strike right now get a bold red ring.
    for (const u of units) {
      if (u.hp <= 0 || u.side === active.side) continue;
      const d = Math.abs(u.x - active.x) + Math.abs(u.y - active.y);
      if (d < 1 || d > active.rng) continue;
      const c = tileCenter(u.x, u.y);
      ctx.strokeStyle = PAL.rangeEdge;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(c.px, c.py, 29, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (hover) {
    ctx.strokeStyle = PAL.paper;
    ctx.lineWidth = 3;
    ctx.strokeRect(BX + hover.x * CELL + 2, BY + hover.y * CELL + 2, CELL - 4, CELL - 4);
  }
  const sorted = units.filter((u) => u.hp > 0).slice().sort((a, b) => a.drawY - b.drawY);
  for (const u of sorted) drawUnit(ctx, state, u);
  if (selected && selected.hp > 0) {
    const c = tileCenter(selected.drawX, selected.drawY);
    ctx.strokeStyle = PAL.goldLit;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(c.px, c.py + 16, 27, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function bodyPath(ctx, kind, s) {
  ctx.beginPath();
  if (kind === 'warden') {
    ctx.moveTo(-16 * s, -14 * s);
    ctx.lineTo(16 * s, -14 * s);
    ctx.lineTo(14 * s, 12 * s);
    ctx.lineTo(0, 24 * s);
    ctx.lineTo(-14 * s, 12 * s);
  } else if (kind === 'hulk') {
    ctx.moveTo(-24 * s, 22 * s);
    ctx.lineTo(-20 * s, -12 * s);
    ctx.lineTo(-8 * s, -22 * s);
    ctx.lineTo(8 * s, -22 * s);
    ctx.lineTo(20 * s, -12 * s);
    ctx.lineTo(24 * s, 22 * s);
  } else if (kind === 'ashling' || kind === 'spitter') {
    const spikes = kind === 'ashling' ? 9 : 7;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const r = (i % 2 ? 13 : 21) * s;
      const px = Math.cos(a) * r, py = Math.sin(a) * r * 1.08 + 2 * s;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
  } else {
    ctx.moveTo(-15 * s, 22 * s);
    ctx.quadraticCurveTo(-17 * s, -8 * s, 0, -16 * s);
    ctx.quadraticCurveTo(17 * s, -8 * s, 15 * s, 22 * s);
  }
  ctx.closePath();
}

const BODY_COLORS = {
  warden: ['#ffd166', '#b96a1b'],
  fletcher: ['#2fd4b6', '#127a68'],
  kindler: ['#ff9e54', '#b34a1b'],
  mender: ['#f7ecd2', '#c9a86a'],
  ashling: ['#e5488d', '#7c1d4e'],
  spitter: ['#c44ae0', '#6b1d8f'],
  hulk: ['#e5484d', '#7c1d2e'],
};

export function drawUnitShape(ctx, kind, cx, cy, s, flash) {
  const [base, dark] = BODY_COLORS[kind];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 24 * s, 20 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  bodyPath(ctx, kind, s);
  ctx.fillStyle = flash ? '#ffffff' : base;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PAL.ink;
  ctx.stroke();
  ctx.save();
  bodyPath(ctx, kind, s);
  ctx.clip();
  ctx.fillStyle = flash ? '#ffffff' : dark;
  ctx.fillRect(4 * s, -26 * s, 26 * s, 52 * s);
  ctx.restore();
  // Face / signature accessory per class.
  ctx.fillStyle = PAL.ink;
  if (kind === 'warden') {
    ctx.fillRect(-13 * s, -26 * s, 26 * s, 8 * s);
    ctx.fillStyle = '#e5484d';
    ctx.fillRect(-3 * s, -34 * s, 6 * s, 10 * s);
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(-8 * s, -10 * s, 16 * s, 4 * s);
    ctx.strokeStyle = PAL.paper;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(18 * s, 16 * s);
    ctx.lineTo(28 * s, -14 * s);
    ctx.stroke();
  } else if (kind === 'fletcher') {
    ctx.beginPath();
    ctx.moveTo(0, -30 * s);
    ctx.lineTo(-13 * s, -12 * s);
    ctx.lineTo(13 * s, -12 * s);
    ctx.closePath();
    ctx.fillStyle = flash ? '#fff' : '#127a68';
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 3.5 * s;
    ctx.beginPath();
    ctx.arc(20 * s, 2 * s, 17 * s, -1.25, 1.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(20 * s + Math.cos(-1.25) * 17 * s, 2 * s + Math.sin(-1.25) * 17 * s);
    ctx.lineTo(20 * s + Math.cos(1.25) * 17 * s, 2 * s + Math.sin(1.25) * 17 * s);
    ctx.lineWidth = 1.6 * s;
    ctx.stroke();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath(); ctx.arc(-4 * s, -4 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5 * s, -4 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'kindler') {
    ctx.beginPath();
    ctx.moveTo(2 * s, -38 * s);
    ctx.lineTo(-14 * s, -14 * s);
    ctx.lineTo(16 * s, -14 * s);
    ctx.closePath();
    ctx.fillStyle = flash ? '#fff' : '#5b2a86';
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.goldLit;
    ctx.beginPath(); ctx.arc(24 * s, 10 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.5 * s; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14 * s, -2 * s); ctx.lineTo(24 * s, 2 * s); ctx.stroke();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath(); ctx.arc(-4 * s, -4 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5 * s, -4 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'mender') {
    ctx.beginPath();
    ctx.arc(0, -8 * s, 13 * s, Math.PI, 0);
    ctx.lineTo(13 * s, 4 * s);
    ctx.lineTo(-13 * s, 4 * s);
    ctx.closePath();
    ctx.fillStyle = flash ? '#fff' : '#fff8e6';
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#b96a1b';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(20 * s, 20 * s); ctx.lineTo(20 * s, -22 * s);
    ctx.moveTo(12 * s, -14 * s); ctx.lineTo(28 * s, -14 * s);
    ctx.stroke();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath(); ctx.arc(-4 * s, -4 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5 * s, -4 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  } else {
    // Wraith eyes: two angry slits.
    ctx.fillStyle = PAL.goldLit;
    ctx.save();
    ctx.rotate(0.35);
    ctx.fillRect(-11 * s, -8 * s, 8 * s, 3.4 * s);
    ctx.restore();
    ctx.save();
    ctx.rotate(-0.35);
    ctx.fillRect(3 * s, -8 * s, 8 * s, 3.4 * s);
    ctx.restore();
    if (kind === 'spitter') {
      ctx.fillStyle = flash ? '#fff' : '#6b1d8f';
      ctx.beginPath();
      ctx.ellipse(0, 10 * s, 7 * s, 5 * s, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    if (kind === 'hulk') {
      ctx.strokeStyle = PAL.paper;
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(-16 * s, -18 * s); ctx.quadraticCurveTo(-28 * s, -30 * s, -20 * s, -38 * s);
      ctx.moveTo(16 * s, -18 * s); ctx.quadraticCurveTo(28 * s, -30 * s, 20 * s, -38 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawUnit(ctx, state, u) {
  const c = tileCenter(u.drawX, u.drawY);
  const bob = Math.sin(state.time * 2.4 + u.id * 1.7) * 1.6;
  const squash = u.squashT > 0 ? 1 + Math.sin(u.squashT * 18) * 0.12 * u.squashT : 1;
  ctx.save();
  ctx.translate(c.px, c.py + bob);
  ctx.scale(2 - squash > 1.12 ? 1.12 : 1 / squash, squash);
  ctx.translate(-c.px, -(c.py + bob));
  drawUnitShape(ctx, u.kind, c.px, c.py + bob, u.kind === 'hulk' ? 1.18 : 1, u.flashT > 0);
  ctx.restore();
  if (u.marked) {
    ctx.fillStyle = PAL.gold;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c.px + 22, c.py - 30, 10, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.ink;
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', c.px + 22, c.py - 25);
  }
  // Chunky HP bar that survives the 300px thumbnail.
  const w = 50, h = 9, x = c.px - w / 2, y = c.py + 24;
  ctx.fillStyle = PAL.hpTrack;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = u.side === 'player' ? PAL.hpGood : PAL.hpBad;
  ctx.fillRect(x, y, w * frac, h);
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = PAL.ink;
  ctx.strokeText(u.hp + '', c.px, y + 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(u.hp + '', c.px, y + 8);
  if (state.active && state.active.id === u.id) {
    ctx.fillStyle = PAL.goldLit;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    const ay = c.py - 44 + Math.sin(state.time * 5) * 3;
    ctx.beginPath();
    ctx.moveTo(c.px - 10, ay);
    ctx.lineTo(c.px + 10, ay);
    ctx.lineTo(c.px, ay + 13);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
}

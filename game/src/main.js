// Lanternfall Tactics — a complete turn-based tactics game: initiative
// turn order, move/range overlays, terrain cover and high ground,
// combining abilities (Ignite mark, Guard aura, Mend, Piercing Shot),
// damage preview before every attack, ash-wraith AI, three maps that end
// in victory or defeat. Mouse + keyboard, seeded RNG, no network.
import { PAL } from './palette.js';
import { MAPS } from './maps.js';
import { makeUnit, resetUnitIds } from './units.js';
import {
  mulberry32, reachableTiles, targetsInRange, previewAttack,
  initiativeOrder, manhattan, unitAt,
} from './rules.js';
import { planEnemyTurn } from './ai.js';
import { drawBoard, tileCenter, BX, BY, CELL } from './render.js';
import {
  drawTopBar, drawTurnOrder, drawLeftPanel, drawRightPanel,
  drawBottomBar, drawOverlay, ABILITY_BTN, WAIT_BTN, RESTART_BTN,
} from './hud.js';
import { burst, floatText, tickJuice, drawJuice, addTrauma, hitStop, consumeFreeze, shakeOffset } from './juice.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const state = {
  mapIndex: 0, map: MAPS[0], units: [], queue: [], turnIdx: 0,
  active: null, selected: null, hover: null, preview: null,
  phase: 'player', moved: false, abilityArmed: false,
  round: 1, message: '', overlay: null, time: 0, frozen: !!shot,
  stats: { damage: 0, kills: 0, turns: 0, rounds: 0 },
  rng: mulberry32(seed), anim: null, cursor: { x: 2, y: 6 },
};

function startMap(index, keepStats) {
  state.mapIndex = index;
  state.map = MAPS[index];
  resetUnitIds();
  state.units = [
    ...state.map.players.map(([k, x, y]) => makeUnit(k, x, y)),
    ...state.map.enemies.map(([k, x, y]) => makeUnit(k, x, y)),
  ];
  state.round = 1;
  state.overlay = null;
  if (!keepStats) state.stats = { damage: 0, kills: 0, turns: 0, rounds: 0 };
  beginRound();
  state.message = state.map.name + ' — ' + state.map.objective.toLowerCase();
}

function beginRound() {
  state.stats.rounds++;
  for (const u of state.units) u.acted = false;
  state.queue = initiativeOrder(state.units);
  state.turnIdx = 0;
  startTurn();
}

function startTurn() {
  while (state.turnIdx < state.queue.length && state.queue[state.turnIdx].hp <= 0) {
    state.turnIdx++;
  }
  if (state.turnIdx >= state.queue.length) {
    state.round++;
    beginRound();
    return;
  }
  state.active = state.queue[state.turnIdx];
  state.selected = state.active;
  state.moved = false;
  state.abilityArmed = false;
  state.preview = null;
  state.cursor = { x: state.active.x, y: state.active.y };
  if (state.active.side === 'player') {
    state.phase = 'player';
    state.message = state.active.name + "'s turn — blue: move, red: attack range";
  } else {
    state.phase = 'anim';
    state.message = state.active.name + ' stirs in the ash...';
    state.anim = { kind: 'enemyWait', t: 0.55 };
  }
}

function endTurn() {
  if (state.active) state.active.acted = true;
  state.stats.turns++;
  state.abilityArmed = false;
  state.preview = null;
  if (checkMapEnd()) return;
  state.turnIdx++;
  startTurn();
}

function checkMapEnd() {
  const foes = state.units.filter((u) => u.side === 'enemy' && u.hp > 0).length;
  const heroes = state.units.filter((u) => u.side === 'player' && u.hp > 0).length;
  if (heroes === 0) {
    state.phase = 'over';
    state.overlay = {
      title: 'THE LANTERN FALLS', color: PAL.wraithLit,
      lines: ['All wardens are ash.', 'You reached ' + state.map.name],
      hint: 'Press R or click RESTART to try again',
    };
    return true;
  }
  if (foes === 0) {
    state.phase = 'over';
    if (state.mapIndex >= MAPS.length - 1) {
      state.overlay = {
        title: 'VICTORY!', color: PAL.goldLit,
        lines: [
          'The last lantern still burns.',
          heroes + ' wardens standing · ' + state.stats.kills + ' wraiths felled',
          state.stats.damage + ' damage dealt · ' + state.stats.rounds + ' rounds fought',
        ],
        hint: 'Press R to play again',
      };
    } else {
      state.overlay = {
        title: 'MAP CLEARED!', color: PAL.teal,
        lines: [state.map.name + ' is safe.', heroes + ' wardens standing'],
        hint: 'Click or press Enter for the next map',
      };
    }
    burst(480, 300, 60, PAL.gold, 1.6);
    burst(380, 320, 40, PAL.teal, 1.3);
    burst(580, 320, 40, PAL.goldLit, 1.3);
    return true;
  }
  return false;
}

function moveUnitTo(unit, x, y, done) {
  state.anim = {
    kind: 'move', unit, fromX: unit.drawX, fromY: unit.drawY,
    toX: x, toY: y, t: 0, dur: 0.38, done,
  };
  unit.x = x;
  unit.y = y;
}

function resolveAttack(attacker, target, opts) {
  const piercing = !!(opts && opts.piercing);
  const prev = previewAttack(state.map, state.units, attacker, target, { piercing });
  const c = tileCenter(target.x, target.y);
  const roll = state.rng() * 100;
  attacker.squashT = 0.35;
  if (roll >= prev.hitChance) {
    const why = prev.lines.some((l) => l.includes('cover')) ? 'MISS — forest cover!' : 'MISS!';
    floatText(c.px, c.py - 34, why, PAL.wraithLit, 28);
    state.message = attacker.name + ' misses ' + target.name +
      (prev.hitChance < 95 ? ' — the forest cover saved it (' + prev.hitChance + '% to hit)' : '');
    return;
  }
  target.hp -= prev.dmg;
  target.flashT = 0.22;
  target.squashT = 0.4;
  if (target.marked) target.marked = false;
  if (attacker.side === 'player') state.stats.damage += prev.dmg;
  floatText(c.px, c.py - 34, '-' + prev.dmg, prev.kills ? PAL.goldLit : '#ffffff', prev.kills ? 40 : 32);
  burst(c.px, c.py, prev.kills ? 34 : 16,
    target.side === 'enemy' ? PAL.wraith : PAL.gold, prev.kills ? 1.5 : 1);
  addTrauma(prev.kills ? 0.55 : 0.3);
  hitStop(prev.kills ? 0.1 : 0.045);
  if (target.hp <= 0) {
    if (attacker.side === 'player') state.stats.kills++;
    floatText(c.px, c.py - 66, target.name + ' felled!', PAL.goldLit, 24);
    state.message = attacker.name + ' fells the ' + target.name + '!';
  } else {
    state.message = attacker.name + ' hits ' + target.name + ' for ' + prev.dmg +
      ' (' + prev.lines.join(', ') + ')';
  }
}

function playerAttack(target) {
  const a = state.active;
  const piercing = state.abilityArmed && a.ability === 'pierce';
  resolveAttack(a, target, { piercing });
  endTurn();
}

function playerAbility(target) {
  const a = state.active;
  const c = tileCenter(target.x, target.y);
  if (a.ability === 'ignite') {
    target.marked = true;
    burst(c.px, c.py, 22, PAL.gold, 1.1);
    floatText(c.px, c.py - 34, 'IGNITED +4', PAL.gold, 28);
    state.message = 'Kindler ignites the ' + target.name + ' — next hit deals +4';
    endTurn();
  } else if (a.ability === 'mend') {
    const healed = Math.min(11, target.maxHp - target.hp);
    target.hp += healed;
    burst(c.px, c.py, 22, PAL.teal, 1);
    floatText(c.px, c.py - 34, '+' + healed + ' HP', PAL.teal, 30);
    state.message = 'Mender restores ' + healed + ' HP to ' + target.name;
    endTurn();
  } else if (a.ability === 'pierce') {
    playerAttack(target);
  }
}

function clickTile(x, y) {
  if (state.phase === 'over') {
    if (state.overlay && state.overlay.title === 'MAP CLEARED!') {
      startMap(state.mapIndex + 1, true);
    }
    return;
  }
  if (state.phase !== 'player') return;
  const a = state.active;
  const clicked = unitAt(state.units, x, y);
  if (clicked) state.selected = clicked;
  if (state.abilityArmed && clicked) {
    const inRange = manhattan(a.x, a.y, x, y) <= a.rng && manhattan(a.x, a.y, x, y) >= 1;
    if (a.ability === 'mend' && clicked.side === 'player' && inRange) return playerAbility(clicked);
    if (a.ability === 'ignite' && clicked.side === 'enemy' && inRange) return playerAbility(clicked);
    if (a.ability === 'pierce' && clicked.side === 'enemy' && inRange) return playerAbility(clicked);
  }
  if (clicked && clicked.side === 'enemy' &&
      manhattan(a.x, a.y, x, y) <= a.rng && manhattan(a.x, a.y, x, y) >= 1) {
    return playerAttack(clicked);
  }
  if (!state.moved) {
    const tile = reachableTiles(state.map, state.units, a)
      .find((t) => t.x === x && t.y === y);
    if (tile && !(x === a.x && y === a.y)) {
      state.moved = true;
      state.phase = 'anim';
      moveUnitTo(a, x, y, () => {
        state.phase = 'player';
        const foes = targetsInRange(state.units, a, a.x, a.y, 'enemy');
        state.message = foes.length
          ? a.name + ' can strike — click a wraith in the red range'
          : a.name + ' moved — Space to end turn';
      });
      return;
    }
  }
}

function updatePreview() {
  state.preview = null;
  if (state.phase !== 'player' || !state.hover) return;
  const target = unitAt(state.units, state.hover.x, state.hover.y);
  const a = state.active;
  if (target && target.side === 'enemy' &&
      manhattan(a.x, a.y, target.x, target.y) <= a.rng &&
      manhattan(a.x, a.y, target.x, target.y) >= 1) {
    state.preview = previewAttack(state.map, state.units, a, target, {
      piercing: state.abilityArmed && a.ability === 'pierce',
    });
    state.selected = target;
  }
}

function enemyAct() {
  const unit = state.active;
  const plan = planEnemyTurn(state, unit);
  const finish = () => {
    if (plan.targetId) {
      const target = state.units.find((u) => u.id === plan.targetId);
      if (target && target.hp > 0) resolveAttack(unit, target, {});
    } else {
      state.message = unit.name + ' advances through the ash';
    }
    state.anim = { kind: 'enemyWait', t: 0.4, thenEnd: true };
  };
  if (plan.moveTo.x !== unit.x || plan.moveTo.y !== unit.y) {
    moveUnitTo(unit, plan.moveTo.x, plan.moveTo.y, finish);
  } else {
    finish();
  }
}

// Greedy auto-player: demo mode and the play-test driver. Uses the same
// rules as a human click: mend the hurt, ignite the brute, strike the
// weakest wraith in reach, otherwise advance.
function autoStep() {
  if (state.phase === 'over') {
    if (state.overlay && state.overlay.title === 'MAP CLEARED!') {
      startMap(state.mapIndex + 1, true);
      return 'next-map';
    }
    return 'over';
  }
  if (state.phase !== 'player') return 'waiting';
  const a = state.active;
  if (a.ability === 'mend') {
    const hurt = state.units
      .filter((u) => u.side === 'player' && u.hp > 0 && u.hp <= u.maxHp - 6 &&
        manhattan(a.x, a.y, u.x, u.y) >= 1 && manhattan(a.x, a.y, u.x, u.y) <= a.rng)
      .sort((p, q) => p.hp - q.hp)[0];
    if (hurt) { state.abilityArmed = true; playerAbility(hurt); return 'mend'; }
    const hurtFar = state.units
      .filter((u) => u.side === 'player' && u.hp > 0 && u.hp <= u.maxHp - 6)
      .sort((p, q) => p.hp - q.hp)[0];
    if (hurtFar) {
      const tiles = reachableTiles(state.map, state.units, a);
      let bestTile = null, bestScore = -Infinity;
      for (const tile of tiles) {
        const d = manhattan(tile.x, tile.y, hurtFar.x, hurtFar.y);
        const score = (d >= 1 && d <= a.rng ? 100 : 0) - d * 3;
        if (score > bestScore) { bestScore = score; bestTile = tile; }
      }
      if (bestTile) {
        a.x = bestTile.x; a.y = bestTile.y;
        a.drawX = bestTile.x; a.drawY = bestTile.y;
        state.moved = true;
        const d = manhattan(a.x, a.y, hurtFar.x, hurtFar.y);
        if (d >= 1 && d <= a.rng) {
          state.abilityArmed = true;
          playerAbility(hurtFar);
          return 'move-mend';
        }
        endTurn();
        return 'move-to-hurt';
      }
    }
  }
  const strike = (fromX, fromY) => targetsInRange(state.units, a, fromX, fromY, 'enemy')
    .sort((p, q) => p.hp - q.hp)[0];
  let target = strike(a.x, a.y);
  if (target && a.ability === 'ignite' && !target.marked && target.hp > 12) {
    state.abilityArmed = true;
    playerAbility(target);
    return 'ignite';
  }
  if (target && a.ability === 'pierce' &&
      state.map.rows[target.y][target.x] === 'F') {
    state.abilityArmed = true;
    playerAbility(target);
    return 'pierce';
  }
  if (target) { playerAttack(target); return 'attack'; }
  if (a.ability === 'guard' && a.hp <= 12) { armAbility(); return 'brace'; }
  const tiles = reachableTiles(state.map, state.units, a);
  let best = null;
  for (const tile of tiles) {
    const t = strike(tile.x, tile.y);
    const foes = state.units.filter((u) => u.side === 'enemy' && u.hp > 0);
    const nearest = Math.min(...foes.map((f) => manhattan(tile.x, tile.y, f.x, f.y)));
    const exposed = foes.filter((f) => manhattan(tile.x, tile.y, f.x, f.y) <= f.mov + f.rng).length;
    const score = (t ? 100 - t.hp : 0) - nearest * 3 - exposed * 4 +
      (state.map.rows[tile.y][tile.x] === 'F' ? 6 : 0);
    if (!best || score > best.score) best = { score, tile, target: t };
  }
  if (best && (best.tile.x !== a.x || best.tile.y !== a.y)) {
    state.moved = true;
    a.x = best.tile.x; a.y = best.tile.y;
    a.drawX = best.tile.x; a.drawY = best.tile.y;
    target = strike(a.x, a.y);
    if (target) { playerAttack(target); return 'move-attack'; }
    endTurn();
    return 'move';
  }
  endTurn();
  return 'wait';
}

function tick(dt) {
  if (!state.frozen) state.time += dt;
  for (const u of state.units) {
    if (u.flashT > 0) u.flashT -= dt;
    if (u.squashT > 0) u.squashT -= dt;
  }
  if (!state.frozen) tickJuice(dt);
  if (state.anim && !state.frozen) {
    const anim = state.anim;
    if (anim.kind === 'move') {
      anim.t += dt;
      const k = Math.min(1, anim.t / anim.dur);
      const e = 1 - Math.pow(1 - k, 3);
      anim.unit.drawX = anim.fromX + (anim.toX - anim.fromX) * e;
      anim.unit.drawY = anim.fromY + (anim.toY - anim.fromY) * e;
      if (k >= 1) {
        state.anim = null;
        if (anim.done) anim.done();
      }
    } else if (anim.kind === 'enemyWait') {
      anim.t -= dt;
      if (anim.t <= 0) {
        state.anim = null;
        if (anim.thenEnd) endTurn();
        else enemyAct();
      }
    }
  }
}

function draw(nowMs) {
  ctx.fillStyle = '#14101f';
  ctx.fillRect(0, 0, 960, 600);
  const grad = ctx.createLinearGradient(0, 54, 0, 600);
  grad.addColorStop(0, '#2a1e47');
  grad.addColorStop(1, '#191129');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 54, 960, 514);
  drawTopBar(ctx, state);
  drawTurnOrder(ctx, state);
  ctx.save();
  const sh = shakeOffset(nowMs);
  ctx.translate(sh.x, sh.y);
  drawBoard(ctx, state);
  drawJuice(ctx);
  ctx.restore();
  drawLeftPanel(ctx, state);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state);
  drawOverlay(ctx, state);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!consumeFreeze(dt)) tick(dt);
  draw(now);
  requestAnimationFrame(frame);
}

// ---- input: mouse + keyboard ----
function tileFromEvent(ev) {
  const rect = canvas.getBoundingClientRect();
  const mx = (ev.clientX - rect.left) * (960 / rect.width);
  const my = (ev.clientY - rect.top) * (600 / rect.height);
  return { mx, my, x: Math.floor((mx - BX) / CELL), y: Math.floor((my - BY) / CELL) };
}

function inBtn(btn, mx, my) {
  return mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h;
}

canvas.addEventListener('mousemove', (ev) => {
  const t = tileFromEvent(ev);
  if (t.x >= 0 && t.x < 9 && t.y >= 0 && t.y < 7) {
    state.hover = { x: t.x, y: t.y };
    state.cursor = { x: t.x, y: t.y };
  } else {
    state.hover = null;
  }
  updatePreview();
});

canvas.addEventListener('click', (ev) => {
  const t = tileFromEvent(ev);
  if (inBtn(RESTART_BTN, t.mx, t.my)) { state.rng = mulberry32(seed); startMap(0, false); return; }
  if (inBtn(WAIT_BTN, t.mx, t.my) && state.phase === 'player') { endTurn(); return; }
  if (inBtn(ABILITY_BTN, t.mx, t.my) && state.phase === 'player') { armAbility(); return; }
  if (t.x >= 0 && t.x < 9 && t.y >= 0 && t.y < 7) clickTile(t.x, t.y);
  else if (state.phase === 'over') clickTile(0, 0);
});

function armAbility() {
  const a = state.active;
  if (!a || !a.ability) return;
  if (a.ability === 'guard') {
    const healed = Math.min(5, a.maxHp - a.hp);
    a.hp += healed;
    const c = tileCenter(a.x, a.y);
    burst(c.px, c.py, 18, PAL.gold, 0.9);
    floatText(c.px, c.py - 34, 'BRACE +' + healed, PAL.goldLit, 26);
    state.message = 'Warden braces behind the shield (+' + healed + ' HP); Guard aura holds';
    endTurn();
    return;
  }
  state.abilityArmed = !state.abilityArmed;
  state.message = state.abilityArmed
    ? 'Ability armed — click a target in the red range'
    : a.name + "'s turn — blue: move, red: attack range";
  updatePreview();
}

window.addEventListener('keydown', (ev) => {
  const k = ev.key;
  if (k === 'r' || k === 'R') { state.rng = mulberry32(seed); startMap(0, false); return; }
  if (state.phase === 'over' && (k === 'Enter' || k === ' ')) { clickTile(0, 0); return; }
  if (state.phase !== 'player') return;
  if (k === ' ') { ev.preventDefault(); endTurn(); return; }
  if (k === 'q' || k === 'Q') { armAbility(); return; }
  const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (dirs[k]) {
    ev.preventDefault();
    state.cursor.x = Math.max(0, Math.min(8, state.cursor.x + dirs[k][0]));
    state.cursor.y = Math.max(0, Math.min(6, state.cursor.y + dirs[k][1]));
    state.hover = { ...state.cursor };
    updatePreview();
  }
  if (k === 'Enter') clickTile(state.cursor.x, state.cursor.y);
  if (k === 'Escape') { state.abilityArmed = false; updatePreview(); }
});

// ---- screenshot staging: legal seeded states, frozen at effect peaks ----
function place(kind, x, y, hp) {
  const unit = state.units.find((w) => w.kind === kind && !w.staged);
  unit.x = x; unit.y = y; unit.drawX = x; unit.drawY = y;
  if (hp) unit.hp = hp;
  unit.staged = true;
  return unit;
}

function stageShot(name) {
  state.time = 1.25;
  if (name === 'cover') {
    // Map 1, round 2, mid-fight: the Hulk just slammed the Warden (-7
    // still in the air), Kindler's Ignite mark is on it, and Fletcher
    // (fastest, first in the queue) has a Piercing Shot previewed for
    // exactly lethal 14. Move + range overlays, turn order, objective
    // and damage preview all read in one frame.
    state.round = 2;
    const warden = place('warden', 3, 2, 27);
    const fletcher = place('fletcher', 3, 4, 24);
    place('kindler', 5, 3, 15);
    place('mender', 6, 4, 21);
    place('ashling', 1, 2, 13);
    place('ashling', 7, 2, 9);
    place('spitter', 4, 0, 12);
    place('ashling', 7, 3, 13);
    const hulk = place('hulk', 4, 2, 14);
    hulk.marked = true;
    warden.flashT = 0.22;
    warden.squashT = 0.4;
    state.queue = initiativeOrder(state.units);
    state.active = fletcher;
    state.selected = hulk;
    state.phase = 'player';
    state.moved = false;
    state.abilityArmed = true;
    state.hover = { x: 4, y: 2 };
    state.preview = previewAttack(state.map, state.units, fletcher, hulk,
      { piercing: true });
    const c = tileCenter(3, 2);
    burst(c.px, c.py, 26, PAL.gold, 1.2);
    burst(c.px, c.py, 14, PAL.wraith, 1);
    floatText(c.px, c.py - 34, '-7', '#ffffff', 42);
    tickJuice(0.15);
    state.message = "Fletcher's turn — piercing shot on the ignited Hulk ends it";
  } else if (name === 'battle') {
    // Map 2, Ember Causeway: the river splits the board, Warden holds
    // the shrine step (high ground +2) over an ignited Ashling, and an
    // Ashling claw (-5) just landed on him. Preview reads 16 KILL.
    startMap(1, true);
    state.round = 3;
    const warden = place('warden', 3, 3, 24);
    place('fletcher', 1, 3, 19);
    place('kindler', 5, 4, 20);
    place('mender', 6, 3, 16);
    const ash = place('ashling', 2, 3, 6);
    place('ashling', 7, 1, 13);
    place('spitter', 2, 0, 12);
    place('spitter', 6, 0, 7);
    place('ashling', 4, 2, 8);
    place('hulk', 3, 5, 18);
    ash.marked = true;
    warden.flashT = 0.22;
    warden.squashT = 0.4;
    for (const u of state.units) {
      if (u.spd > warden.spd || (u.spd === warden.spd && u.id < warden.id)) {
        u.acted = true;
      }
    }
    state.queue = initiativeOrder(state.units);
    state.active = warden;
    state.selected = ash;
    state.phase = 'player';
    state.moved = false;
    state.hover = { x: 2, y: 3 };
    state.preview = previewAttack(state.map, state.units, warden, ash, {});
    const c = tileCenter(3, 3);
    burst(c.px, c.py, 24, PAL.gold, 1.15);
    burst(c.px, c.py, 12, PAL.wraith, 1);
    floatText(c.px, c.py - 34, '-5', '#ffffff', 40);
    tickJuice(0.15);
    state.message = "Warden's turn — shrine high ground + ignite: 16 damage";
  } else if (name === 'late') {
    startMap(2, true);
    state.round = 6;
    state.stats = { damage: 164, kills: 14, turns: 108, rounds: 13 };
    place('warden', 3, 4, 15);
    place('fletcher', 2, 5, 10);
    place('kindler', 4, 5, 20);
    place('mender', 5, 5, 12);
    const hulk = place('hulk', 4, 3, 8);
    for (const u of state.units) {
      if (u.side === 'enemy' && u !== hulk) u.hp = 0;
    }
    hulk.marked = true;
    state.queue = initiativeOrder(state.units);
    state.active = state.units.find((u) => u.kind === 'kindler');
    state.selected = hulk;
    state.phase = 'player';
    state.moved = false;
    state.hover = { x: 4, y: 3 };
    state.preview = previewAttack(state.map, state.units, state.active, hulk, {});
    state.message = "Kindler's turn — one wraith left, ignited: finish it";
  } else if (name === 'win') {
    startMap(2, true);
    state.round = 7;
    state.stats = { damage: 218, kills: 17, turns: 132, rounds: 16 };
    place('warden', 3, 3, 19);
    place('fletcher', 2, 4, 13);
    place('kindler', 5, 4, 20);
    place('mender', 6, 3, 16);
    for (const u of state.units) if (u.side === 'enemy') u.hp = 0;
    state.queue = initiativeOrder(state.units);
    state.active = state.units.find((u) => u.kind === 'warden');
    state.selected = state.active;
    checkMapEnd();
  }
}

startMap(0, false);
if (shot) stageShot(shot);
window.__lantern = { state, clickTile, autoStep, endTurn, startMap };
requestAnimationFrame(frame);

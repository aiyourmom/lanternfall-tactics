// Pure tactics rules: seeded RNG, movement reach (BFS over terrain),
// attack range diamonds, damage preview math, initiative turn order.
// No rendering, no wall clock: same seed + same moves = same battle.
import { MAP_W, MAP_H, isPassable, coverBonus, highGroundBonus } from './maps.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

export function unitAt(units, x, y) {
  return units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Every tile the unit can end its move on, with step cost. Enemies block
// passage; allies can be passed through but not stopped on.
export function reachableTiles(map, units, unit) {
  const seen = new Map();
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  seen.set(unit.x + ',' + unit.y, 0);
  while (queue.length) {
    const cur = queue.shift();
    if (cur.cost >= unit.mov) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
      if (!isPassable(map, nx, ny)) continue;
      const occ = unitAt(units, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const key = nx + ',' + ny;
      if (seen.has(key) && seen.get(key) <= cur.cost + 1) continue;
      seen.set(key, cur.cost + 1);
      queue.push({ x: nx, y: ny, cost: cur.cost + 1 });
    }
  }
  const out = [];
  for (const [key, cost] of seen) {
    const [x, y] = key.split(',').map(Number);
    if (unitAt(units, x, y) && !(x === unit.x && y === unit.y)) continue;
    out.push({ x, y, cost });
  }
  return out;
}

// Tiles inside the unit's attack range from a given position (diamond).
export function rangeTiles(unit, fromX, fromY) {
  const out = [];
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const d = manhattan(fromX, fromY, x, y);
      if (d >= 1 && d <= unit.rng) out.push({ x, y });
    }
  }
  return out;
}

export function targetsInRange(units, unit, fromX, fromY, side) {
  return units.filter((u) => u.hp > 0 && u.side === side &&
    manhattan(fromX, fromY, u.x, u.y) >= 1 &&
    manhattan(fromX, fromY, u.x, u.y) <= unit.rng);
}

// Damage preview: what the panel shows before you commit, and exactly
// what resolveAttack applies. Cover, high ground, Ignite mark and the
// Warden's Guard aura each show as their own line so a miss or a reduced
// hit always has a visible reason.
export function previewAttack(map, units, attacker, target, opts) {
  const piercing = !!(opts && opts.piercing);
  const lines = [];
  let dmg = attacker.dmg;
  lines.push(attacker.name + ' base ' + dmg);
  const high = highGroundBonus(map, attacker.x, attacker.y);
  if (high) { dmg += high; lines.push('high ground +' + high); }
  if (piercing) { dmg += 2; lines.push('piercing +2'); }
  if (target.marked) { dmg += 4; lines.push('Ignite mark +4'); }
  const cover = piercing ? 0 : coverBonus(map, target.x, target.y);
  if (cover) { dmg -= cover; lines.push('forest cover -' + cover); }
  else if (piercing && coverBonus(map, target.x, target.y)) lines.push('cover ignored');
  const guard = units.find((u) => u.hp > 0 && u.kind === 'warden' &&
    u.side === target.side && u.id !== target.id &&
    manhattan(u.x, u.y, target.x, target.y) === 1);
  if (guard) { dmg -= 3; lines.push('Warden Guard -3'); }
  dmg = Math.max(1, dmg);
  const hitChance = cover ? 75 : 95;
  return { dmg, hitChance, lines, kills: dmg >= target.hp };
}

// Initiative: fastest first, ties broken by id so the queue is stable.
// The turn order strip draws exactly this list.
export function initiativeOrder(units) {
  return units.filter((u) => u.hp > 0)
    .slice()
    .sort((a, b) => (b.spd - a.spd) || (a.id - b.id));
}

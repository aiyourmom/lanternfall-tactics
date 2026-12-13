// Ash-wraith AI: each wraith picks the move+target pair that hurts most.
// Melee wraiths rush the weakest reachable warden; spitters keep range 3
// and prefer forest cover; the hulk walks at the nearest warden. The AI
// uses the same reachableTiles/previewAttack rules as the player.
import { reachableTiles, targetsInRange, previewAttack, manhattan } from './rules.js';
import { coverBonus } from './maps.js';

export function planEnemyTurn(state, unit) {
  const { map, units } = state;
  const tiles = reachableTiles(map, units, unit);
  let best = null;
  for (const tile of tiles) {
    const targets = targetsInRange(units, unit, tile.x, tile.y, 'player');
    for (const target of targets) {
      const ghost = { ...unit, x: tile.x, y: tile.y };
      const prev = previewAttack(map, units, ghost, target, {});
      let score = prev.dmg * (prev.hitChance / 100);
      if (prev.kills) score += 30;
      score += (target.maxHp - target.hp) * 0.15;
      if (target.kind === 'mender') score += 2;
      if (!best || score > best.score) {
        best = { score, moveTo: tile, targetId: target.id };
      }
    }
  }
  if (best) return best;
  // Nobody in reach: advance toward the nearest warden, preferring cover.
  const players = units.filter((u) => u.hp > 0 && u.side === 'player');
  let bestTile = { x: unit.x, y: unit.y };
  let bestScore = -Infinity;
  for (const tile of tiles) {
    const nearest = Math.min(...players.map((p) => manhattan(tile.x, tile.y, p.x, p.y)));
    let score = -nearest * 2 + coverBonus(map, tile.x, tile.y);
    if (unit.rng > 1 && nearest < 2) score -= 6;
    if (score > bestScore) { bestScore = score; bestTile = tile; }
  }
  return { score: 0, moveTo: bestTile, targetId: null };
}

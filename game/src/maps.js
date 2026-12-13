// Three shrine maps in sequence. Terrain changes the plan on each:
// forest = cover (-3 damage taken, harder to hit), shrine = high ground
// (+2 damage dealt), water and rock block movement. '.' plain, 'F' forest,
// '~' water, '#' rock, '^' shrine step.
export const MAP_W = 9;
export const MAP_H = 7;

export const MAPS = [
  {
    name: 'Map 1 · Flooded Shrine Steps',
    objective: 'DEFEAT ALL 5 ASH WRAITHS',
    rows: [
      '..F...F..',
      '.~~...~~.',
      '..F.^....',
      '....#....',
      '.F.....F.',
      '...~~....',
      '..F...F..',
    ],
    players: [
      ['warden', 2, 5], ['fletcher', 2, 6], ['kindler', 5, 6], ['mender', 6, 5],
    ],
    enemies: [
      ['ashling', 1, 2], ['ashling', 7, 2], ['spitter', 4, 0],
      ['ashling', 7, 3], ['hulk', 4, 2],
    ],
  },
  {
    name: 'Map 2 · Ember Causeway',
    objective: 'DEFEAT ALL 6 ASH WRAITHS',
    rows: [
      '.F..~..F.',
      '....~....',
      '..#...#..',
      '.F.^~^...',
      '....~..F.',
      '..F...F..',
      '....#....',
    ],
    players: [
      ['warden', 3, 6], ['fletcher', 1, 5], ['kindler', 6, 6], ['mender', 7, 5],
    ],
    enemies: [
      ['ashling', 1, 1], ['ashling', 7, 1], ['spitter', 2, 0],
      ['spitter', 6, 0], ['ashling', 4, 2], ['hulk', 3, 4],
    ],
  },
  {
    name: 'Map 3 · The Last Lantern',
    objective: 'DEFEAT ALL 6 — HOLD THE LANTERN',
    rows: [
      'F...^...F',
      '..#...#..',
      '.~~.F.~~.',
      '...#^#...',
      '.F.....F.',
      '..~~.~~..',
      '.F.....F.',
    ],
    players: [
      ['warden', 4, 5], ['fletcher', 2, 6], ['kindler', 6, 6], ['mender', 4, 6],
    ],
    enemies: [
      ['ashling', 0, 2], ['ashling', 8, 2], ['spitter', 4, 0],
      ['hulk', 1, 1], ['ashling', 7, 1], ['ashling', 4, 3],
    ],
  },
];

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return '#';
  return map.rows[y][x];
}

export function isPassable(map, x, y) {
  const t = terrainAt(map, x, y);
  return t !== '~' && t !== '#';
}

export function coverBonus(map, x, y) {
  return terrainAt(map, x, y) === 'F' ? 3 : 0;
}

export function highGroundBonus(map, x, y) {
  return terrainAt(map, x, y) === '^' ? 2 : 0;
}

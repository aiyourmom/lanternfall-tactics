// Unit classes: four lantern wardens with distinct silhouettes and roles
// (melee guard, longbow, lantern mage, mender) against three ash-wraith
// kinds. Abilities are designed to combine: Ignite marks a target for
// bonus damage, Guard shields neighbours, Mend keeps the line alive.
export const CLASSES = {
  warden: {
    name: 'Warden', side: 'player', glyph: 'W', hp: 34, mov: 4, rng: 1,
    dmg: 10, spd: 6, ability: 'guard',
    abilityName: 'Guard aura: adjacent allies -3 dmg. Q: Brace +5 HP',
    blurb: 'Melee shield of the lantern line',
  },
  fletcher: {
    name: 'Fletcher', side: 'player', glyph: 'F', hp: 24, mov: 3, rng: 3,
    dmg: 8, spd: 9, ability: 'pierce',
    abilityName: 'Piercing Shot: ignores cover, +2 damage',
    blurb: 'Longbow, range 3, strikes first',
  },
  kindler: {
    name: 'Kindler', side: 'player', glyph: 'K', hp: 20, mov: 3, rng: 2,
    dmg: 7, spd: 7, ability: 'ignite',
    abilityName: 'Ignite: mark a wraith, next hit +4 damage',
    blurb: 'Lantern mage, marks targets to burn',
  },
  mender: {
    name: 'Mender', side: 'player', glyph: 'M', hp: 21, mov: 4, rng: 2,
    dmg: 4, spd: 7, ability: 'mend',
    abilityName: 'Mend: heal an ally for 11 HP',
    blurb: 'Healer, keeps wardens standing',
  },
  ashling: {
    name: 'Ashling', side: 'enemy', glyph: 'a', hp: 13, mov: 4, rng: 1,
    dmg: 5, spd: 7, ability: null,
    abilityName: 'Claws: rushes the nearest warden',
    blurb: 'Fast ash wraith, melee',
  },
  spitter: {
    name: 'Spitter', side: 'enemy', glyph: 's', hp: 12, mov: 3, rng: 3,
    dmg: 5, spd: 6, ability: null,
    abilityName: 'Ember spit: range 3, keeps its distance',
    blurb: 'Ranged ash wraith',
  },
  hulk: {
    name: 'Cinder Hulk', side: 'enemy', glyph: 'H', hp: 24, mov: 3, rng: 1,
    dmg: 7, spd: 4, ability: null,
    abilityName: 'Slam: slow, huge, hits like a falling bell',
    blurb: 'Brute ash wraith, 24 HP',
  },
};

let nextId = 1;
export function makeUnit(kind, x, y) {
  const c = CLASSES[kind];
  return {
    id: nextId++, kind, name: c.name, side: c.side, glyph: c.glyph,
    x, y, hp: c.hp, maxHp: c.hp, mov: c.mov, rng: c.rng, dmg: c.dmg,
    spd: c.spd, ability: c.ability, marked: false, acted: false,
    flashT: 0, squashT: 0, drawX: x, drawY: y,
  };
}

export function resetUnitIds() { nextId = 1; }

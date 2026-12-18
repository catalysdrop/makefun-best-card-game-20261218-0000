// Lanternfall — table constants and the card pool.
// Four suits, each with its own temper: Ember burns, Tide guards, Grove mends,
// Gale slips through. Playing two cards of one suit in a turn kindles that
// suit's Resonance, a bonus printed on the table so the plan is always visible.

export const W = 1280;
export const H = 720;
export const START_LIFE = 32;
export const MAX_SHIELD = 18;
export const MAX_HAND = 7;
export const MAX_WARDENS = 3;
export const ENERGY_START = 3;
export const ENERGY_MAX = 6;

export const SUITS = {
  ember: { name: 'Ember', color: '#ff7a3c', deep: '#7c2d12', pale: '#ffe3cf', resonance: 'Resonance: 3 damage' },
  tide:  { name: 'Tide',  color: '#38b6d9', deep: '#0c4a63', pale: '#d8f3fb', resonance: 'Resonance: +4 shield' },
  grove: { name: 'Grove', color: '#7fc75a', deep: '#2c5518', pale: '#e6f5d8', resonance: 'Resonance: heal 3' },
  gale:  { name: 'Gale',  color: '#c9a7eb', deep: '#4b2a72', pale: '#f1e8fc', resonance: 'Resonance: draw 1' },
};

// kind: strike (damage to the foe), guard (shield), mend (heal), surge (draw /
// energy), warden (a creature that stays on the table and strikes each turn),
// sweep (damage to every enemy warden). `power` is the big readable number.
export const CARDS = [
  { id: 'spark-jab',    name: 'Spark Jab',    suit: 'ember', cost: 1, kind: 'strike', power: 3, text: 'Deal 3 damage.' },
  { id: 'cinder-arc',   name: 'Cinder Arc',   suit: 'ember', cost: 2, kind: 'strike', power: 5, text: 'Deal 5 damage.' },
  { id: 'pyre-lance',   name: 'Pyre Lance',   suit: 'ember', cost: 3, kind: 'strike', power: 8, text: 'Deal 8 damage.' },
  { id: 'kindling',     name: 'Kindling',     suit: 'ember', cost: 0, kind: 'strike', power: 1, draw: 1, text: 'Deal 1 damage. Draw 1.' },
  { id: 'ash-sweep',    name: 'Ash Sweep',    suit: 'ember', cost: 2, kind: 'sweep',  power: 3, text: 'Deal 3 to every enemy warden.' },
  { id: 'aegis-wave',   name: 'Aegis Wave',   suit: 'tide',  cost: 1, kind: 'guard',  power: 5, text: 'Gain 5 shield.' },
  { id: 'deep-current', name: 'Deep Current', suit: 'tide',  cost: 2, kind: 'guard',  power: 7, draw: 1, text: 'Gain 7 shield. Draw 1.' },
  { id: 'mirror-pool',  name: 'Mirror Pool',  suit: 'tide',  cost: 2, kind: 'guard',  power: 4, heal: 2, text: 'Gain 4 shield. Heal 2.' },
  { id: 'riptide',      name: 'Riptide',      suit: 'tide',  cost: 3, kind: 'strike', power: 4, shield: 4, text: 'Deal 4 damage. Gain 4 shield.' },
  { id: 'moss-mend',    name: 'Moss Mend',    suit: 'grove', cost: 1, kind: 'mend',   power: 4, text: 'Heal 4 life.' },
  { id: 'bloom-guard',  name: 'Bloom Guard',  suit: 'grove', cost: 2, kind: 'mend',   power: 3, shield: 4, text: 'Heal 3. Gain 4 shield.' },
  { id: 'elder-root',   name: 'Elder Root',   suit: 'grove', cost: 3, kind: 'mend',   power: 8, text: 'Heal 8 life.' },
  { id: 'sprout-warden', name: 'Sprout Warden', suit: 'grove', cost: 2, kind: 'warden', power: 2, health: 5, text: 'Warden 2/5. Strikes each turn.' },
  { id: 'zephyr-cut',   name: 'Zephyr Cut',   suit: 'gale',  cost: 1, kind: 'strike', power: 2, draw: 1, text: 'Deal 2 damage. Draw 1.' },
  { id: 'crosswind',    name: 'Crosswind',    suit: 'gale',  cost: 2, kind: 'strike', power: 4, text: 'Deal 4 damage.' },
  { id: 'tailwind',     name: 'Tailwind',     suit: 'gale',  cost: 0, kind: 'surge',  power: 1, text: 'Gain 1 energy this turn.' },
  { id: 'storm-herald', name: 'Storm Herald', suit: 'gale',  cost: 3, kind: 'warden', power: 3, health: 4, text: 'Warden 3/4. Strikes each turn.' },
  { id: 'lantern-fox',  name: 'Lantern Fox',  suit: 'ember', cost: 2, kind: 'warden', power: 3, health: 3, text: 'Warden 3/3. Strikes each turn.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// One duel deck: two copies of every design plus a second Pyre Lance and
// Elder Root for late-game weight — 38 cards, the same list for both duelists.
export function deckList() {
  const ids = [];
  for (const c of CARDS) ids.push(c.id, c.id);
  ids.push('pyre-lance', 'elder-root');
  return ids;
}

export const PLAYER_NAME = 'You · Lanternbearer';
export const FOE_NAME = 'Keeper of the Ninth Lantern';

// Lanternfall rules: dealing, energy, playing a card, Resonance, wardens,
// fatigue, and the Keeper's own card choices. Pure state — render.js paints
// it, main.js paces the Keeper's turn so each play can be watched.
import {
  CARD_BY_ID, ENERGY_MAX, ENERGY_START, MAX_HAND, MAX_SHIELD, MAX_WARDENS,
  START_LIFE, deckList,
} from './config.js';
import { makeRng, shuffled } from './random.js';

let uid = 1;
const instance = (id) => ({ uid: uid++, id, def: CARD_BY_ID[id] });

function duelist(deck) {
  return {
    life: START_LIFE, shield: 0, energy: 0, maxEnergy: ENERGY_START,
    deck, hand: [], discard: [], wardens: [], fatigue: 0,
    suitsThisTurn: {}, resonanceDone: false,
  };
}

export function newDuel(seed) {
  const rng = makeRng(seed);
  const me = duelist(shuffled(deckList(), rng).map(instance));
  const foe = duelist(shuffled(deckList(), rng).map(instance));
  const state = {
    screen: 'title', // title | play | over
    turn: 'me', round: 1, me, foe, rng,
    selected: 0, hover: -1, message: '', banner: '', bannerT: 0,
    lastPlayed: null, lastPlayedBy: null, lastPlayedT: 0,
    floats: [], particles: [], shake: 0, winner: null, paused: false,
    log: [],
  };
  drawCards(state, me, 5);
  drawCards(state, foe, 5);
  return state;
}

export function startDuel(state) {
  state.screen = 'play';
  beginTurn(state, 'me', true);
  say(state, 'Your turn — play cards, then End Turn (E).');
}

function say(state, text) {
  state.message = text;
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function banner(state, text) {
  state.banner = text;
  state.bannerT = 1.6;
}

function floatText(state, side, text, color) {
  state.floats.push({
    x: side === 'me' ? 210 : 1070, y: side === 'me' ? 470 : 150,
    text, color, t: 0,
  });
}

function burst(state, side, color, n = 16) {
  const cx = side === 'me' ? 210 : 1070;
  const cy = side === 'me' ? 500 : 130;
  for (let i = 0; i < n; i += 1) {
    const a = state.rng() * Math.PI * 2;
    const v = 40 + state.rng() * 130;
    state.particles.push({
      x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      t: 0, life: 0.55 + state.rng() * 0.5, color, r: 2 + state.rng() * 3,
    });
  }
}

// Drawing past the end of the deck burns: fatigue grows 1, 2, 3... so a duel
// always ends even if both sides only guard and mend.
export function drawCards(state, who, n) {
  for (let i = 0; i < n; i += 1) {
    if (who.deck.length === 0) {
      who.fatigue += 1;
      hurt(state, who === state.me ? 'me' : 'foe', who.fatigue, 'Fatigue');
      continue;
    }
    const card = who.deck.pop();
    if (who.hand.length >= MAX_HAND) who.discard.push(card);
    else who.hand.push(card);
  }
}

export function hurt(state, side, amount, why = '') {
  const who = side === 'me' ? state.me : state.foe;
  let left = amount;
  const soaked = Math.min(who.shield, left);
  who.shield -= soaked;
  left -= soaked;
  who.life -= left;
  floatText(state, side, `-${amount}${soaked ? ` (${soaked} shield)` : ''}`, '#ff8a7a');
  burst(state, side, '#ff7a3c', 12);
  state.shake = Math.max(state.shake, 0.22);
  if (why) say(state, `${why}: ${side === 'me' ? 'you take' : 'the Keeper takes'} ${amount}.`);
  checkEnd(state);
}

function heal(state, side, amount) {
  const who = side === 'me' ? state.me : state.foe;
  const real = Math.min(amount, START_LIFE - who.life);
  who.life += real;
  if (real > 0) { floatText(state, side, `+${real} life`, '#9fe870'); burst(state, side, '#7fc75a', 10); }
  return real;
}

function gainShield(state, side, amount) {
  const who = side === 'me' ? state.me : state.foe;
  who.shield = Math.min(MAX_SHIELD, who.shield + amount);
  floatText(state, side, `+${amount} shield`, '#8fd8f2');
  burst(state, side, '#38b6d9', 10);
}

function checkEnd(state) {
  if (state.screen !== 'play') return;
  if (state.foe.life <= 0 && state.me.life > 0) finish(state, 'me');
  else if (state.me.life <= 0) finish(state, 'foe');
}

function finish(state, winner) {
  state.screen = 'over';
  state.winner = winner;
  banner(state, winner === 'me' ? 'THE NINTH LANTERN IS YOURS' : 'YOUR LANTERN GOES DARK');
  say(state, winner === 'me' ? 'You win the duel.' : 'The Keeper wins the duel.');
}

export function canPlay(state, side, card) {
  const who = side === 'me' ? state.me : state.foe;
  if (card.def.cost > who.energy) return false;
  if (card.def.kind === 'warden' && who.wardens.length >= MAX_WARDENS) return false;
  return true;
}

// Play hand[index] for `side`. Returns true when the card was played.
export function playCard(state, side, index) {
  const who = side === 'me' ? state.me : state.foe;
  const other = side === 'me' ? 'foe' : 'me';
  const card = who.hand[index];
  if (!card || !canPlay(state, side, card)) return false;
  who.hand.splice(index, 1);
  who.energy -= card.def.cost;
  who.discard.push(card);
  state.lastPlayed = card;
  state.lastPlayedBy = side;
  state.lastPlayedT = 1.15;
  const d = card.def;
  const actor = side === 'me' ? 'You play' : 'Keeper plays';
  say(state, `${actor} ${d.name}.`);

  if (d.kind === 'strike') hurt(state, other, d.power);
  if (d.kind === 'guard') gainShield(state, side, d.power);
  if (d.kind === 'mend') heal(state, side, d.power);
  if (d.kind === 'surge') { who.energy += d.power; floatText(state, side, `+${d.power} energy`, '#e3c8ff'); }
  if (d.kind === 'sweep') {
    const foe = other === 'me' ? state.me : state.foe;
    for (const w of foe.wardens) w.health -= d.power;
    foe.wardens = foe.wardens.filter((w) => w.health > 0);
    floatText(state, other, `wardens -${d.power}`, '#ffb59a');
    burst(state, other, '#ff7a3c', 14);
  }
  if (d.kind === 'warden') {
    who.wardens.push({ uid: card.uid, id: d.id, def: d, attack: d.power, health: d.health, maxHealth: d.health });
    floatText(state, side, `${d.name} stands`, '#ffe9a8');
    burst(state, side, '#ffd166', 12);
  }
  if (d.shield) gainShield(state, side, d.shield);
  if (d.heal) heal(state, side, d.heal);
  if (d.draw) drawCards(state, who, d.draw);

  // Resonance: the second card of a suit in one turn kindles its bonus, once.
  who.suitsThisTurn[d.suit] = (who.suitsThisTurn[d.suit] || 0) + 1;
  if (state.screen === 'play' && who.suitsThisTurn[d.suit] === 2 && !who.resonanceDone) {
    who.resonanceDone = true;
    banner(state, `${d.suit.toUpperCase()} RESONANCE`);
    if (d.suit === 'ember') hurt(state, other, 3);
    if (d.suit === 'tide') gainShield(state, side, 4);
    if (d.suit === 'grove') heal(state, side, 3);
    if (d.suit === 'gale') drawCards(state, who, 1);
  }
  if (side === 'me') state.selected = Math.min(state.selected, Math.max(0, who.hand.length - 1));
  checkEnd(state);
  return true;
}

function wardensStrike(state, side) {
  const who = side === 'me' ? state.me : state.foe;
  const other = side === 'me' ? 'foe' : 'me';
  const total = who.wardens.reduce((s, w) => s + w.attack, 0);
  if (total > 0 && state.screen === 'play') {
    say(state, `${side === 'me' ? 'Your' : "The Keeper's"} wardens strike for ${total}.`);
    hurt(state, other, total);
  }
}

export function beginTurn(state, side, first = false) {
  const who = side === 'me' ? state.me : state.foe;
  state.turn = side;
  who.suitsThisTurn = {};
  who.resonanceDone = false;
  if (!first) {
    who.maxEnergy = Math.min(ENERGY_MAX, who.maxEnergy + 1);
    drawCards(state, who, 2);
  }
  who.energy = who.maxEnergy;
  if (side === 'me') state.selected = 0;
}

export function endTurn(state) {
  if (state.screen !== 'play') return;
  wardensStrike(state, state.turn);
  if (state.screen !== 'play') return;
  if (state.turn === 'me') {
    beginTurn(state, 'foe');
    say(state, "The Keeper's turn…");
  } else {
    state.round += 1;
    beginTurn(state, 'me');
    say(state, `Round ${state.round} — your turn.`);
  }
}

// The Keeper's judgement, one card per call so main.js can pace the plays:
// finish a lethal line first, mend when hurt, raise wardens early, guard
// against a strong board, otherwise spend energy on the biggest effect.
export function keeperChoose(state) {
  const foe = state.foe;
  const playable = foe.hand
    .map((card, index) => ({ card, index }))
    .filter(({ card }) => canPlay(state, 'foe', card));
  if (playable.length === 0) return -1;
  const score = ({ card }) => {
    const d = card.def;
    let s = d.cost * 2 + state.rng() * 1.5;
    if (d.kind === 'strike') {
      s += d.power * 2.2;
      if (d.power >= state.me.life + state.me.shield) s += 100; // lethal
    }
    if (d.kind === 'warden') s += 9 + d.power;
    if (d.kind === 'guard') s += foe.shield < 5 ? 7 : 2;
    if (d.kind === 'mend') s += foe.life <= 14 ? 13 : foe.life <= 22 ? 6 : -4;
    if (d.kind === 'sweep') s += state.me.wardens.length * 7;
    if (d.kind === 'surge') s += 5;
    if (d.draw) s += 3;
    if ((foe.suitsThisTurn[d.suit] || 0) === 1 && !foe.resonanceDone) s += 6; // chase Resonance
    return s;
  };
  playable.sort((a, b) => score(b) - score(a));
  // Hold a mend at full life rather than waste it, unless nothing else plays.
  const best = playable[0];
  if (best.card.def.kind === 'mend' && foe.life >= START_LIFE - 1 && playable.length > 1) {
    return playable[1].index;
  }
  return best.index;
}

export function tickFx(state, dt) {
  state.bannerT = Math.max(0, state.bannerT - dt);
  state.lastPlayedT = Math.max(0, state.lastPlayedT - dt);
  state.shake = Math.max(0, state.shake - dt);
  for (const f of state.floats) { f.t += dt; f.y -= 34 * dt; }
  state.floats = state.floats.filter((f) => f.t < 1.5);
  for (const p of state.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt;
  }
  state.particles = state.particles.filter((p) => p.t < p.life);
}

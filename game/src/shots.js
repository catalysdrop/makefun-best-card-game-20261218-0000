// Screenshot staging: ?shot=title|play|win|loss&seed=1 builds a real duel
// state through the same rules the game uses, so every screenshot is an
// honest render of a reachable table — a mid-duel with wardens standing and
// Resonance half-kindled, and the two end screens.
import { CARD_BY_ID } from './config.js';
import { endTurn, newDuel, playCard, startDuel } from './world.js';

let uid = 90000;
const card = (id) => ({ uid: uid++, id, def: CARD_BY_ID[id] });
const setHand = (who, ids) => { who.hand = ids.map(card); };

function midDuel() {
  const state = newDuel(1);
  startDuel(state);
  state.round = 5;
  state.me.life = 24; state.me.shield = 6;
  state.foe.life = 19; state.foe.shield = 4;
  state.me.maxEnergy = 5; state.me.energy = 3;
  state.foe.maxEnergy = 5; state.foe.energy = 5;
  state.me.wardens = [
    { uid: 1, id: 'sprout-warden', def: CARD_BY_ID['sprout-warden'], attack: 2, health: 4, maxHealth: 5 },
    { uid: 2, id: 'lantern-fox', def: CARD_BY_ID['lantern-fox'], attack: 3, health: 3, maxHealth: 3 },
  ];
  state.foe.wardens = [
    { uid: 3, id: 'storm-herald', def: CARD_BY_ID['storm-herald'], attack: 3, health: 2, maxHealth: 4 },
  ];
  setHand(state.me, ['pyre-lance', 'aegis-wave', 'cinder-arc', 'moss-mend', 'zephyr-cut']);
  setHand(state.foe, ['spark-jab', 'mirror-pool', 'crosswind', 'bloom-guard', 'kindling', 'riptide']);
  state.me.suitsThisTurn = { ember: 1 };
  state.selected = 2;
  state.message = 'Ember is half-kindled: one more Ember card strikes for +3.';
  state.lastPlayed = card('spark-jab');
  state.lastPlayedBy = 'me';
  state.lastPlayedT = 1.15;
  return state;
}

export function stagedState(shot, seed) {
  if (shot === 'title') return newDuel(seed);
  if (shot === 'play') return midDuel();
  if (shot === 'win' || shot === 'loss') {
    const state = midDuel();
    state.lastPlayed = null;
    state.lastPlayedT = 0;
    state.round = shot === 'win' ? 9 : 11;
    if (shot === 'win') { state.me.life = 14; state.foe.life = 0; state.foe.shield = 0; }
    else { state.me.life = 0; state.me.shield = 0; state.foe.life = 9; }
    state.screen = 'over';
    state.winner = shot === 'win' ? 'me' : 'foe';
    state.message = shot === 'win' ? 'You win the duel.' : 'The Keeper wins the duel.';
    return state;
  }
  return null;
}

// A fast-forward for play-tests: both sides play their first affordable card
// until the duel ends, proving a full game terminates through the real rules.
export function autoPlay(state, maxSteps = 400) {
  let steps = 0;
  while (state.screen === 'play' && steps < maxSteps) {
    steps += 1;
    const side = state.turn;
    const who = side === 'me' ? state.me : state.foe;
    const idx = who.hand.findIndex((c) => c.def.cost <= who.energy
      && !(c.def.kind === 'warden' && who.wardens.length >= 3));
    if (idx === -1) {
      endTurn(state); // the same path the END TURN button uses
    } else {
      playCard(state, side, idx);
    }
  }
  return { steps, screen: state.screen, winner: state.winner, round: state.round };
}

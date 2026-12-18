// Lanternfall boot: canvas sizing, the frame loop, pacing the Keeper's plays
// so each card lands visibly, and wiring input actions to the rules.
import { ensureAudio, isMuted, sfx, toggleMute } from './audio.js';
import { H, W } from './config.js';
import { attachInput } from './input.js';
import { draw, hitEndTurn, hitHand } from './render.js';
import { autoPlay, stagedState } from './shots.js';
import { endTurn, keeperChoose, newDuel, playCard, startDuel, tickFx } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
const shot = params.get('shot');
let state = stagedState(shot, seed) || newDuel(seed);
let keeperTimer = 0;
let announced = '';

function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = Math.round(W * scale * devicePixelRatio);
  canvas.height = Math.round(H * scale * devicePixelRatio);
  canvas.style.width = `${Math.round(W * scale)}px`;
  canvas.style.height = `${Math.round(H * scale)}px`;
  canvas.style.left = `${Math.round((innerWidth - W * scale) / 2)}px`;
  canvas.style.top = `${Math.round((innerHeight - H * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', resize);
resize();

function soundFor(card) {
  if (!card) return;
  const kind = card.def.kind;
  if (kind === 'strike' || kind === 'sweep') sfx.strike();
  else if (kind === 'guard') sfx.guard();
  else if (kind === 'mend') sfx.mend();
  else sfx.play();
}

function afterPlay(wasResonance) {
  if (wasResonance) sfx.resonance();
  if (state.screen === 'over') {
    if (state.winner === 'me') sfx.win(); else sfx.lose();
  }
}

function tryPlay(index) {
  if (state.screen !== 'play' || state.turn !== 'me' || state.paused) return false;
  const card = state.me.hand[index];
  if (!card) return false;
  const before = state.me.resonanceDone;
  if (!playCard(state, 'me', index)) { sfx.denied(); return false; }
  soundFor(card);
  afterPlay(!before && state.me.resonanceDone);
  return true;
}

function doEndTurn() {
  if (state.screen !== 'play' || state.turn !== 'me' || state.paused) return;
  endTurn(state);
  sfx.turn();
  keeperTimer = 0.85;
  afterPlay(false);
}

function restart() {
  state = newDuel(Math.floor(Math.random() * 1e9));
  startDuel(state);
  sfx.turn();
}

const actions = {
  hover(x, y) {
    state.hover = state.screen === 'play' ? hitHand(state, x, y) : -1;
    if (state.hover >= 0) state.selected = state.hover;
  },
  click(x, y) {
    ensureAudio();
    if (state.screen === 'title') { startDuel(state); sfx.turn(); return; }
    if (state.screen === 'over') { restart(); return; }
    if (state.paused) { state.paused = false; return; }
    if (hitEndTurn(x, y)) { doEndTurn(); return; }
    const idx = hitHand(state, x, y);
    if (idx >= 0) { state.selected = idx; tryPlay(idx); }
  },
  move(dir) {
    ensureAudio();
    if (state.screen !== 'play' || state.me.hand.length === 0) return;
    state.selected = (state.selected + dir + state.me.hand.length) % state.me.hand.length;
    sfx.flick();
  },
  confirm() {
    ensureAudio();
    if (state.screen === 'title') { startDuel(state); sfx.turn(); return; }
    if (state.screen === 'over') { restart(); return; }
    tryPlay(state.selected);
  },
  pick(index) {
    ensureAudio();
    if (state.screen === 'play' && index < state.me.hand.length) {
      state.selected = index;
      tryPlay(index);
    }
  },
  endTurn() { ensureAudio(); doEndTurn(); },
  restart() { ensureAudio(); restart(); },
  mute() { ensureAudio(); toggleMute(); },
  pause() {
    if (state.screen === 'play') state.paused = !state.paused;
  },
};
attachInput(canvas, actions);

// The Keeper plays one card every ~0.9 s so the player can follow the turn.
function stepKeeper(dt) {
  if (state.screen !== 'play' || state.turn !== 'foe' || state.paused) return;
  keeperTimer -= dt;
  if (keeperTimer > 0) return;
  const idx = keeperChoose(state);
  if (idx === -1) {
    endTurn(state);
    sfx.turn();
    afterPlay(false);
    return;
  }
  const card = state.foe.hand[idx];
  const before = state.foe.resonanceDone;
  playCard(state, 'foe', idx);
  soundFor(card);
  afterPlay(!before && state.foe.resonanceDone);
  keeperTimer = 0.9;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.paused) {
    tickFx(state, dt);
    stepKeeper(dt);
  }
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  draw(state, ctx, now / 1000);
  if (state.message !== announced) {
    announced = state.message;
    status.textContent = announced;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hooks for headless play-tests and screenshot capture.
window.__lantern = {
  state: () => ({
    screen: state.screen, turn: state.turn, round: state.round,
    myLife: state.me.life, foeLife: state.foe.life,
    myShield: state.me.shield, foeShield: state.foe.shield,
    myEnergy: state.me.energy, myHand: state.me.hand.map((c) => c.id),
    foeHand: state.foe.hand.length,
    myWardens: state.me.wardens.length, foeWardens: state.foe.wardens.length,
    winner: state.winner, muted: isMuted(),
  }),
  autoPlay: () => autoPlay(state),
  play: (i) => tryPlay(i),
  endTurn: () => doEndTurn(),
};
if (shot) {
  // Let fonts/layout settle, then flag the staged frame as ready to capture.
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__shotReady = true; }));
}

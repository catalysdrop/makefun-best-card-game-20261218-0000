// Lanternfall painting: a night-market table under hanging lanterns, both
// hands, both life totals, wardens standing on the felt, and every card face
// drawn from its definition — cost gem, suit mark, name, big power number and
// rules text, readable at a glance and when shrunk.
import { CARD_BY_ID, FOE_NAME, H, PLAYER_NAME, START_LIFE, SUITS, W } from './config.js';

export const CARD_W = 126;
export const CARD_H = 178;
export const END_TURN = { x: 1046, y: 566, w: 208, h: 66 };

export function handRects(state) {
  const n = state.me.hand.length;
  const step = n <= 5 ? 136 : 112;
  const total = step * (n - 1) + CARD_W;
  const x0 = (W - total) / 2;
  return state.me.hand.map((card, i) => ({
    card, x: x0 + i * step, y: H - CARD_H - 14, w: CARD_W, h: CARD_H,
  }));
}

export function hitHand(state, x, y) {
  const rects = handRects(state);
  for (let i = rects.length - 1; i >= 0; i -= 1) {
    const r = rects[i];
    const lift = i === state.hover || i === state.selected ? 24 : 0;
    if (x >= r.x && x <= r.x + r.w && y >= r.y - lift && y <= r.y + r.h) return i;
  }
  return -1;
}

export const hitEndTurn = (x, y) =>
  x >= END_TURN.x && x <= END_TURN.x + END_TURN.w && y >= END_TURN.y && y <= END_TURN.y + END_TURN.h;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxW, lineH, size, color) {
  ctx.font = `${size}px Georgia, serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
  return lines.length;
}

// Suit marks, drawn as simple bold silhouettes: flame, droplet, leaf, gust.
function suitMark(ctx, suit, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (suit === 'ember') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.75, -s * 0.25, s * 0.55, s * 0.55, 0, s * 0.9);
    ctx.bezierCurveTo(-s * 0.55, s * 0.55, -s * 0.75, -s * 0.25, 0, -s);
    ctx.fill();
  } else if (suit === 'tide') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.7, -s * 0.1, s * 0.62, s * 0.45, 0, s * 0.85);
    ctx.bezierCurveTo(-s * 0.62, s * 0.45, -s * 0.7, -s * 0.1, 0, -s);
    ctx.fill();
  } else if (suit === 'grove') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, s * 0.8);
    ctx.quadraticCurveTo(-s * 0.75, -s * 0.7, s * 0.75, -s * 0.85);
    ctx.quadraticCurveTo(s * 0.7, s * 0.65, -s * 0.7, s * 0.8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = Math.max(1.5, s * 0.12);
    ctx.beginPath();
    ctx.moveTo(-s * 0.6, s * 0.7);
    ctx.quadraticCurveTo(0, 0, s * 0.6, -s * 0.7);
    ctx.stroke();
  } else {
    ctx.lineWidth = Math.max(2, s * 0.24);
    ctx.lineCap = 'round';
    for (const [dy, len] of [[-0.45, 0.85], [0, 1], [0.45, 0.7]]) {
      ctx.beginPath();
      ctx.moveTo(-s * len, s * dy);
      ctx.quadraticCurveTo(s * 0.35, s * dy - s * 0.3, s * len, s * dy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawCardFace(ctx, def, x, y, w, h, opts = {}) {
  const suit = SUITS[def.suit];
  const scale = w / CARD_W;
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14 * scale;
  ctx.shadowOffsetY = 6 * scale;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, suit.pale);
  grad.addColorStop(0.42, '#fff8ea');
  grad.addColorStop(1, '#f3e3c2');
  rr(ctx, x, y, w, h, 12 * scale);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = (opts.selected ? 4.5 : 2.5) * scale;
  ctx.strokeStyle = opts.selected ? '#ffd166' : suit.deep;
  ctx.stroke();
  // suit band across the top
  rr(ctx, x + 5 * scale, y + 5 * scale, w - 10 * scale, 30 * scale, 8 * scale);
  ctx.fillStyle = suit.deep;
  ctx.fill();
  suitMark(ctx, def.suit, x + w - 18 * scale, y + 20 * scale, 9 * scale, suit.color);
  text(ctx, def.name, x + 24 * scale, y + 20 * scale, 14 * scale, '#fff8ea');
  // art window: a lantern glow behind the suit mark
  const ax = x + 10 * scale, ay = y + 42 * scale, aw = w - 20 * scale, ah = 58 * scale;
  const glow = ctx.createRadialGradient(x + w / 2, ay + ah / 2, 4, x + w / 2, ay + ah / 2, aw * 0.62);
  glow.addColorStop(0, suit.color);
  glow.addColorStop(1, suit.deep);
  rr(ctx, ax, ay, aw, ah, 8 * scale);
  ctx.fillStyle = glow;
  ctx.fill();
  suitMark(ctx, def.suit, x + w / 2, ay + ah / 2, 24 * scale, 'rgba(255,248,234,0.95)');
  // kind + big power number
  text(ctx, def.kind.toUpperCase(), x + w / 2, y + 112 * scale, 11.5 * scale, suit.deep, 'center');
  const big = def.kind === 'warden' ? `${def.power}/${def.health}` : String(def.power);
  text(ctx, big, x + w / 2, y + 132 * scale, 30 * scale, '#2b1c10', 'center');
  wrap(ctx, def.text, x + w / 2, y + 156 * scale, w - 16 * scale, 13 * scale, 11.5 * scale, '#4a3620');
  // cost gem, top-left, overlapping the corner
  ctx.beginPath();
  ctx.arc(x + 4 * scale, y + 4 * scale, 17 * scale, 0, Math.PI * 2);
  ctx.fillStyle = opts.affordable === false ? '#8a8a8a' : '#ffb703';
  ctx.fill();
  ctx.lineWidth = 2.5 * scale;
  ctx.strokeStyle = '#7c4a03';
  ctx.stroke();
  text(ctx, String(def.cost), x + 4 * scale, y + 5 * scale, 19 * scale, '#3a2403', 'center');
  if (opts.affordable === false) {
    rr(ctx, x, y, w, h, 12 * scale);
    ctx.fillStyle = 'rgba(20,24,32,0.38)';
    ctx.fill();
  }
  ctx.restore();
}

function drawCardBack(ctx, x, y, w, h, angle) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  rr(ctx, -w / 2, -h / 2, w, h, 9);
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, '#274b63');
  grad.addColorStop(1, '#122c3d');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#d9a441';
  ctx.stroke();
  rr(ctx, -w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 6);
  ctx.strokeStyle = 'rgba(217,164,65,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // a lit lantern on the back
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = '#ffb703';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.13, 0, Math.PI * 2);
  ctx.fillStyle = '#ff7a3c';
  ctx.fill();
  ctx.restore();
}

function lantern(ctx, x, y, r, t, hue) {
  const flicker = 0.9 + 0.1 * Math.sin(t * 7 + x * 0.05);
  const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 4.2 * flicker);
  glow.addColorStop(0, `rgba(255,${hue},90,0.5)`);
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 4.2 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, y - r);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.78, r, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ffb703';
  ctx.fill();
  ctx.strokeStyle = '#9a5b06';
  ctx.lineWidth = 1.6;
  for (const k of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(r * 0.78 * (1 - Math.abs(k))) + 1, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(x - r * 0.4, y - r - 5, r * 0.8, 6);
  ctx.fillRect(x - r * 0.4, y + r - 1, r * 0.8, 6);
}

function table(ctx, t) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0d2436');
  bg.addColorStop(0.55, '#123a3a');
  bg.addColorStop(1, '#0a1f24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // distant market rooftops
  ctx.fillStyle = 'rgba(6,18,28,0.85)';
  for (let i = 0; i < 9; i += 1) {
    const x = i * 155 - 30;
    const hgt = 52 + ((i * 37) % 40);
    ctx.beginPath();
    ctx.moveTo(x, 118);
    ctx.lineTo(x + 62, 118 - hgt);
    ctx.lineTo(x + 140, 118);
    ctx.closePath();
    ctx.fill();
  }
  // the felt
  ctx.beginPath();
  ctx.ellipse(W / 2, 392, 560, 252, 0, 0, Math.PI * 2);
  const felt = ctx.createRadialGradient(W / 2, 380, 60, W / 2, 392, 560);
  felt.addColorStop(0, '#1d6a5c');
  felt.addColorStop(0.75, '#14503f');
  felt.addColorStop(1, '#0d3a2e');
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#5d3a1a';
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(217,164,65,0.7)';
  ctx.beginPath();
  ctx.ellipse(W / 2, 392, 545, 238, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(W / 2, 392, 120, 62, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,248,234,0.16)';
  ctx.stroke();
  lantern(ctx, 120, 92, 26, t, 176);
  lantern(ctx, 1160, 92, 26, t + 2, 150);
  lantern(ctx, 300, 56, 17, t + 4, 190);
  lantern(ctx, 980, 56, 17, t + 1, 165);
}

function lifePanel(ctx, x, y, name, who, active, alignRight = false) {
  rr(ctx, x, y, 302, 104, 14);
  ctx.fillStyle = 'rgba(8,22,32,0.88)';
  ctx.fill();
  ctx.lineWidth = active ? 3.5 : 2;
  ctx.strokeStyle = active ? '#ffd166' : 'rgba(217,164,65,0.55)';
  ctx.stroke();
  const tx = alignRight ? x + 300 : x + 18;
  text(ctx, name, tx, y + 24, 19, '#ffe9a8', alignRight ? 'right' : 'left');
  // life bar
  const bx = x + 18, bw = 196;
  rr(ctx, bx, y + 42, bw, 20, 9);
  ctx.fillStyle = '#3a1414';
  ctx.fill();
  const frac = Math.max(0, who.life) / START_LIFE;
  if (frac > 0) {
    rr(ctx, bx, y + 42, Math.max(18, bw * frac), 20, 9);
    ctx.fillStyle = frac > 0.35 ? '#e8452c' : '#ff2e2e';
    ctx.fill();
  }
  text(ctx, `${Math.max(0, who.life)} / ${START_LIFE}`, bx + bw / 2, y + 53, 15, '#ffffff', 'center');
  // shield + energy pips
  text(ctx, `Shield ${who.shield}`, x + 18, y + 84, 16, '#8fd8f2');
  for (let i = 0; i < who.maxEnergy; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 150 + i * 26, y + 84, 10, 0, Math.PI * 2);
    ctx.fillStyle = i < who.energy ? '#ffb703' : 'rgba(255,255,255,0.16)';
    ctx.fill();
    ctx.strokeStyle = '#7c4a03';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  text(ctx, `deck ${who.deck.length}`, x + 284, y + 46, 14, '#b9cdd6', 'right', 'normal');
  text(ctx, `discard ${who.discard.length}`, x + 284, y + 68, 14, '#b9cdd6', 'right', 'normal');
}

function wardenRow(ctx, wardens, cy, label) {
  text(ctx, label, W / 2, cy - 62, 13, 'rgba(255,248,234,0.65)', 'center');
  const w = 104, h = 92, step = 122;
  const x0 = W / 2 - ((wardens.length - 1) * step) / 2 - w / 2;
  wardens.forEach((wd, i) => {
    const x = x0 + i * step;
    const suit = SUITS[wd.def.suit];
    rr(ctx, x, cy - h / 2, w, h, 12);
    ctx.fillStyle = 'rgba(255,248,234,0.96)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = suit.deep;
    ctx.stroke();
    suitMark(ctx, wd.def.suit, x + w / 2, cy - 22, 17, suit.color);
    text(ctx, wd.def.name, x + w / 2, cy + 6, 13.5, '#2b1c10', 'center');
    text(ctx, `${wd.attack} ATK`, x + 10, cy + 30, 15, '#b23a1e');
    text(ctx, `${wd.health} HP`, x + w - 10, cy + 30, 15, '#1d6a3a', 'right');
  });
  if (wardens.length === 0) {
    text(ctx, '— no wardens standing —', W / 2, cy, 14, 'rgba(255,248,234,0.4)', 'center', 'normal');
  }
}

function resonanceTracker(ctx, state) {
  const who = state.turn === 'me' ? state.me : state.foe;
  const x0 = W / 2 - 196;
  rr(ctx, x0 - 14, 330, 420, 44, 12);
  ctx.fillStyle = 'rgba(8,22,32,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  Object.entries(SUITS).forEach(([key, suit], i) => {
    const x = x0 + i * 104;
    const count = who.suitsThisTurn[key] || 0;
    suitMark(ctx, key, x + 12, 352, 11, suit.color);
    text(ctx, `${suit.name} ${count}/2`, x + 28, 352, 14.5, count >= 2 ? '#ffd166' : '#e8ddc4');
  });
}

export function draw(state, ctx, t) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.sin(t * 90) * state.shake * 14), (Math.cos(t * 77) * state.shake * 9));
  }
  table(ctx, t);

  if (state.screen === 'title') { drawTitle(ctx, t); ctx.restore(); return; }

  // Keeper: panel, face-down hand, wardens
  lifePanel(ctx, 22, 18, FOE_NAME, state.foe, state.turn === 'foe');
  const foeN = state.foe.hand.length;
  for (let i = 0; i < foeN; i += 1) {
    const x = W / 2 + (i - (foeN - 1) / 2) * 66 - 37;
    drawCardBack(ctx, x, 14 + Math.abs(i - (foeN - 1) / 2) * 5, 74, 104, (i - (foeN - 1) / 2) * 0.06);
  }
  wardenRow(ctx, state.foe.wardens, 214, `KEEPER WARDENS · ${foeN} cards in hand`);
  resonanceTracker(ctx, state);
  wardenRow(ctx, state.me.wardens, 452, 'YOUR WARDENS');

  // round + message
  rr(ctx, W - 340, 18, 318, 104, 14);
  ctx.fillStyle = 'rgba(8,22,32,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `ROUND ${state.round}`, W - 181, 44, 21, '#ffe9a8', 'center');
  text(ctx, state.turn === 'me' ? 'YOUR TURN' : "KEEPER'S TURN", W - 181, 74, 16,
    state.turn === 'me' ? '#9fe870' : '#ff9d8a', 'center');
  wrap(ctx, state.message, W - 181, 100, 296, 15, 13.5, '#d8e6ec');

  // player panel + hand
  lifePanel(ctx, 22, H - 126, PLAYER_NAME, state.me, state.turn === 'me');
  const rects = handRects(state);
  rects.forEach((r, i) => {
    const lift = i === state.hover || i === state.selected ? 24 : 0;
    drawCardFace(ctx, r.card.def, r.x, r.y - lift, r.w, r.h, {
      selected: i === state.selected && state.turn === 'me',
      affordable: state.turn !== 'me' || r.card.def.cost <= state.me.energy,
    });
    text(ctx, String(i + 1), r.x + r.w / 2, H - 8, 12, 'rgba(255,248,234,0.75)', 'center');
  });

  // end turn button
  const mine = state.turn === 'me' && state.screen === 'play';
  rr(ctx, END_TURN.x, END_TURN.y, END_TURN.w, END_TURN.h, 16);
  ctx.fillStyle = mine ? '#e8452c' : 'rgba(90,90,90,0.75)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = mine ? '#ffd166' : 'rgba(255,255,255,0.3)';
  ctx.stroke();
  text(ctx, 'END TURN', END_TURN.x + END_TURN.w / 2, END_TURN.y + 24, 23, '#ffffff', 'center');
  text(ctx, 'press E', END_TURN.x + END_TURN.w / 2, END_TURN.y + 48, 13.5, 'rgba(255,255,255,0.85)', 'center', 'normal');
  text(ctx, '←/→ choose · Enter play · R restart · M mute', W - 26, H - 16, 13, 'rgba(255,248,234,0.7)', 'right', 'normal');

  // the card just played, shown large at centre
  if (state.lastPlayed && state.lastPlayedT > 0) {
    const a = Math.min(1, state.lastPlayedT / 0.35);
    ctx.globalAlpha = a;
    const x = state.lastPlayedBy === 'me' ? 128 : W - 128 - CARD_W;
    drawCardFace(ctx, state.lastPlayed.def, x, 252, CARD_W, CARD_H, { selected: true });
    ctx.globalAlpha = 1;
  }

  for (const p of state.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.5);
    text(ctx, f.text, f.x, f.y, 24, f.color, 'center');
  }
  ctx.globalAlpha = 1;

  if (state.bannerT > 0) {
    ctx.globalAlpha = Math.min(1, state.bannerT / 0.4);
    rr(ctx, W / 2 - 330, 292, 660, 58, 16);
    ctx.fillStyle = 'rgba(60,26,6,0.9)';
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    text(ctx, state.banner, W / 2, 322, 27, '#ffe9a8', 'center');
    ctx.globalAlpha = 1;
  }

  if (state.paused && state.screen === 'play') overlay(ctx, 'PAUSED', 'Press P to return to the table.');
  if (state.screen === 'over') drawEnd(ctx, state);
  ctx.restore();
}

function overlay(ctx, title, sub) {
  ctx.fillStyle = 'rgba(5,14,22,0.72)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, title, W / 2, H / 2 - 30, 54, '#ffe9a8', 'center');
  text(ctx, sub, W / 2, H / 2 + 26, 20, '#d8e6ec', 'center', 'normal');
}

function drawEnd(ctx, state) {
  const won = state.winner === 'me';
  ctx.fillStyle = won ? 'rgba(38,30,4,0.66)' : 'rgba(10,10,26,0.74)';
  ctx.fillRect(0, 0, W, H);
  rr(ctx, W / 2 - 360, 168, 720, 384, 22);
  ctx.fillStyle = 'rgba(10,26,38,0.96)';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = won ? '#ffd166' : '#5a6b7a';
  ctx.stroke();
  text(ctx, won ? 'VICTORY' : 'DEFEAT', W / 2, 240, 72, won ? '#ffd166' : '#aebfd0', 'center');
  text(ctx, won ? 'The Ninth Lantern burns for you now.' : 'Your lantern goes dark — the Keeper keeps the night.',
    W / 2, 296, 20, '#e8ddc4', 'center', 'normal');
  text(ctx, `Rounds played: ${state.round}`, W / 2, 348, 21, '#d8e6ec', 'center');
  text(ctx, `Your life: ${Math.max(0, state.me.life)} / ${START_LIFE}    ·    Keeper life: ${Math.max(0, state.foe.life)} / ${START_LIFE}`,
    W / 2, 386, 21, '#d8e6ec', 'center');
  text(ctx, `Cards left — you ${state.me.deck.length} · Keeper ${state.foe.deck.length}`,
    W / 2, 424, 18, '#b9cdd6', 'center', 'normal');
  rr(ctx, W / 2 - 170, 462, 340, 58, 16);
  ctx.fillStyle = '#e8452c';
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(ctx, 'DUEL AGAIN  (R)', W / 2, 492, 23, '#ffffff', 'center');
}

const TITLE_CARDS = ['pyre-lance', 'deep-current', 'sprout-warden', 'storm-herald'];

function drawTitle(ctx, t) {
  text(ctx, 'LANTERNFALL', W / 2, 118, 92, '#ffd166', 'center');
  text(ctx, 'a card duel of embers and tide', W / 2, 172, 26, '#ffe9a8', 'center', 'normal');
  TITLE_CARDS.forEach((id, i) => {
    const x = W / 2 + (i - 1.5) * 168 - CARD_W / 2;
    const bob = Math.sin(t * 1.6 + i * 1.3) * 5;
    drawCardFace(ctx, CARD_BY_ID[id], x, 212 + bob, CARD_W, CARD_H, { angle: (i - 1.5) * 0.07 });
  });
  rr(ctx, W / 2 - 430, 428, 860, 150, 18);
  ctx.fillStyle = 'rgba(8,22,32,0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const lines = [
    'Duel the Keeper of the Ninth Lantern: 32 life each, energy grows every round.',
    'Play Ember, Tide, Grove and Gale cards — strike, guard, mend, raise wardens.',
    'Two cards of one suit in a turn kindle its Resonance bonus. Wardens strike at turn end.',
    '←/→ or mouse to choose · Enter / click to play · E ends your turn',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 462 + i * 31, 18.5, i === 3 ? '#ffd166' : '#e8ddc4', 'center', i === 3 ? 'bold' : 'normal'));
  const pulse = 0.75 + 0.25 * Math.sin(t * 3.2);
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER OR CLICK TO DUEL', W / 2, 638, 30, '#ffffff', 'center');
  ctx.globalAlpha = 1;
}

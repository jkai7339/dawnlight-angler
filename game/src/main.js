// Dawnlight Angler — boot, input and the frame loop. Mouse aims and
// casts, SPACE does everything the mouse does, 1/2/3 change spot,
// Q changes bait, A/D steer against a running fish, M mutes.

import { initAudio, sfx, toggleMute } from './audio.js';
import {
  buyBait, buyUpgrade, createState, cycleBait, nextDay, releaseCast,
  say, sellAll, setSpot, startCharge, strike, update,
} from './game.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const state = createState(seed);
const shot = params.get('shot');
const startAt = performance.now() / 1000;
let buttons = [];
let last = startAt;
let pressedAt = 0;

if (shot) {
  stageShot(state, shot, 0);
  // Screenshot staging holds the scene still at its best instant.
  drawGame(ctx, state, 2.35);
} else {
  say(state, '🌅 First light. Aim, hold to charge, release to cast!', 0, 4.5);
  requestAnimationFrame(frame);
}

function now() {
  return performance.now() / 1000 - startAt;
}

function frame() {
  const t = now();
  const dt = Math.min(0.05, t - last);
  last = t;
  update(state, dt, t);
  buttons = drawGame(ctx, state, t);
  requestAnimationFrame(frame);
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

function press() {
  initAudio();
  const t = now();
  pressedAt = t;
  if (state.panel || state.phase === 'summary') return;
  if (state.phase === 'wait' || state.phase === 'bite') {
    strike(state, t);
    state.holding = true; // a strike flows straight into reeling
    return;
  }
  if (state.phase === 'fight') {
    state.holding = true;
    return;
  }
  startCharge(state);
}

function release() {
  const t = now();
  state.holding = false;
  if (state.phase === 'charge') releaseCast(state, t);
}

function activateButton(id) {
  initAudio();
  const t = now();
  if (id.startsWith('spot:')) setSpot(state, id.slice(5), t);
  else if (id === 'bait') cycleBait(state, t);
  else if (id === 'panel:log') { state.panel = state.panel === 'log' ? null : 'log'; sfx.ui(); }
  else if (id === 'panel:shop') { state.panel = state.panel === 'shop' ? null : 'shop'; sfx.ui(); }
  else if (id === 'panel:close') { state.panel = null; sfx.ui(); }
  else if (id === 'sell') sellAll(state, t);
  else if (id.startsWith('buy-bait:')) buyBait(state, id.slice(9), t);
  else if (id.startsWith('buy-up:')) buyUpgrade(state, id.slice(7), t);
  else if (id === 'next-day') nextDay(state, t);
}

canvas.addEventListener('pointermove', (event) => {
  const pos = canvasPos(event);
  state.aimX = pos.x;
  if (state.phase === 'fight') {
    state.steer = pos.x < 560 ? -1 : pos.x > 760 ? 1 : 0;
  }
});

canvas.addEventListener('pointerdown', (event) => {
  const pos = canvasPos(event);
  const hit = [...buttons].reverse().find(
    (b) => pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h,
  );
  if (hit) {
    activateButton(hit.id);
    return;
  }
  press();
});
window.addEventListener('pointerup', release);
canvas.addEventListener('pointerleave', () => { state.steer = 0; });

const keysDown = new Set();
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  keysDown.add(event.code);
  const t = now();
  if (event.code === 'Space') {
    event.preventDefault();
    press();
  } else if (event.code === 'Digit1') setSpot(state, 'reeds', t);
  else if (event.code === 'Digit2') setSpot(state, 'jetty', t);
  else if (event.code === 'Digit3') setSpot(state, 'deep', t);
  else if (event.code === 'KeyQ') cycleBait(state, t);
  else if (event.code === 'KeyL') activateButton('panel:log');
  else if (event.code === 'KeyB') activateButton('panel:shop');
  else if (event.code === 'Escape') state.panel = null;
  else if (event.code === 'KeyM') {
    initAudio();
    say(state, toggleMute() ? '🔇 Sound off' : '🔊 Sound on', t, 1.6);
  }
  state.steer = keysDown.has('KeyA') || keysDown.has('ArrowLeft') ? -1
    : keysDown.has('KeyD') || keysDown.has('ArrowRight') ? 1 : state.steer;
});
window.addEventListener('keyup', (event) => {
  keysDown.delete(event.code);
  if (event.code === 'Space') release();
  if (!keysDown.has('KeyA') && !keysDown.has('ArrowLeft')
    && !keysDown.has('KeyD') && !keysDown.has('ArrowRight')) {
    state.steer = 0;
  } else {
    state.steer = keysDown.has('KeyA') || keysDown.has('ArrowLeft') ? -1 : 1;
  }
});

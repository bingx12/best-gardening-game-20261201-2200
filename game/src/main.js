// VERDANT VALE — the game loop: fixed-step simulation, input wiring, the
// screens (title / play / pause / season over), the toolbar and shop clicks,
// and the deterministic ?shot= scenes used for the screenshots.

import { BEST_KEY, CROP_ORDER, CROPS, DAY_SECONDS, GOAL_COINS, STEP } from './config.js';
import { createSound } from './audio.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_SELL, createInput } from './input.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { actOnBed, bedIndexAt, buySeed, createWorld, sellHarvest, update, walkToBed } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const sound = createSound();

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '20261201') || 20261201;

let world = createWorld(seed);
try {
  const best = Number(localStorage.getItem(BEST_KEY) || '0');
  if (Number.isFinite(best)) world.best = best;
} catch { /* storage unavailable: best stays 0 */ }

if (shotName) applyShot(world, shotName, seed);

const input = createInput(canvas);
let last = performance.now();
let acc = 0;
let bootedAt = last;

function saveBest() {
  try {
    if (world.earned > world.best) {
      world.best = world.earned;
      localStorage.setItem(BEST_KEY, String(world.best));
    }
  } catch { /* ignore */ }
}

/** Announce state changes for screen readers. */
function announce(msg) {
  status.textContent = msg;
}

/** Restart from a fresh garden (same seed family, new random draw). */
function restart() {
  const best = world.best;
  world = createWorld((seed + Math.floor(Math.random() * 100000)) | 0);
  world.best = best;
  world.screen = 'play';
  announce('A new garden. Day 1 of Spring.');
}

function startGame() {
  sound.unlock();
  if (world.screen === 'title') {
    world.screen = 'play';
    sound.dawn();
    announce('Gardening! Plant seeds, water them, sell the harvest.');
  }
}

/** The tool/crop key the player just pressed. */
function handleToolKey(key) {
  if (key === null) return;
  sound.unlock();
  if (key === 'mute') {
    world.muted = sound.toggleMute();
    return;
  }
  if (key === 'can') { world.tool = 'can'; return; }
  if (key === 'hoe') { world.tool = 'hoe'; return; }
  if (key === 'basket') { world.tool = 'basket'; return; }
  if (/^[1-6]$/.test(key)) {
    world.crop = CROP_ORDER[Number(key) - 1];
    world.tool = 'seed';
  }
}

/** Act on the bed nearest the gardener (Space / Enter). */
function actNearest() {
  let bestIndex = -1;
  let bestDist = Infinity;
  for (let i = 0; i < world.beds.length; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const cx = 44 + col * 210 + 98;
    const cy = 108 + row * 174 + 79;
    const d = Math.hypot(world.gardener.x - cx, world.gardener.y - cy);
    if (d < bestDist) { bestDist = d; bestIndex = i; }
  }
  if (bestIndex >= 0 && bestDist < 260) {
    walkToBed(world, bestIndex);
    playBedEvent(actOnBed(world, bestIndex), bestIndex);
  }
}

function playBedEvent(event, index) {
  if (event === 'plant') { sound.plant(); }
  else if (event === 'water') { sound.water(); }
  else if (event === 'harvest') { sound.harvest(); }
  else if (event === 'pest') { sound.pest(); }
  else if (event === 'none') { sound.error(); }
}

/** A click on the canvas: toolbar, shop rows, sell button, or a bed. */
function handleClick(p) {
  sound.unlock();
  if (world.screen === 'title') { startGame(); return; }
  if (world.screen === 'over') return; // R restarts from here
  if (world.screen === 'pause') return;
  // Toolbar buttons.
  for (const r of world._toolRects || []) {
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
      if (r.id === 'seed') world.tool = 'seed';
      else world.tool = r.id;
      return;
    }
  }
  // Sell button in the side panel.
  const sell = world._sellRect;
  if (sell && p.x >= sell.x && p.x <= sell.x + sell.w && p.y >= sell.y && p.y <= sell.y + sell.h) {
    const gained = sellHarvest(world);
    if (gained > 0) {
      sound.coin();
      announce(`Sold the harvest for ${gained} coins.`);
    } else {
      sound.error();
    }
    return;
  }
  // Seed rows in the side panel: click buys one seed of that crop.
  // Rows start at y=111 (first row's highlight top) and are 28px tall.
  if (p.x >= 884 && p.x <= 1256 && p.y >= 111 && p.y <= 111 + CROP_ORDER.length * 28) {
    const row = Math.floor((p.y - 111) / 28);
    const cropId = CROP_ORDER[row];
    if (cropId) {
      if (buySeed(world, cropId)) {
        world.crop = cropId;
        world.tool = 'seed';
        sound.buy();
      } else {
        sound.error();
      }
    }
    return;
  }
  // A bed: walk there and act with the held tool.
  const index = bedIndexAt(p.x, p.y);
  if (index >= 0) {
    walkToBed(world, index);
    playBedEvent(actOnBed(world, index), index);
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const t = (now - bootedAt) / 1000;

  // Input, taken once a frame.
  const actions = input.takeActions();
  const toolKey = input.takeToolKey();
  const click = input.takeClick();
  const hover = input.hover();

  handleToolKey(toolKey);
  if (click) handleClick(click);

  // Pause toggle.
  if (actions & ACTION_PAUSE) {
    if (world.screen === 'play') { world.screen = 'pause'; announce('Paused.'); }
    else if (world.screen === 'pause') { world.screen = 'play'; announce('Gardening resumed.'); }
  }
  // Sell the harvest.
  if (actions & ACTION_SELL && world.screen === 'play') {
    const gained = sellHarvest(world);
    if (gained > 0) sound.coin();
    else sound.error();
  }
  // Confirm: start, restart, or act on the nearest bed.
  if (actions & ACTION_CONFIRM) {
    sound.unlock();
    if (world.screen === 'title') startGame();
    else if (world.screen === 'over') restart();
    else if (world.screen === 'play') actNearest();
  }
  // R restarts from the season-over screen (see the listener below).

  // Steering: WASD / arrows move the gardener.
  const steer = input.steer();
  if (world.screen === 'play' && (steer.x !== 0 || steer.y !== 0)) {
    const g = world.gardener;
    g.tx = Math.max(60, Math.min(860, g.x + steer.x * 300 * dt));
    g.ty = Math.max(130, Math.min(650, g.y + steer.y * 300 * dt));
  }

  // Fixed-step simulation.
  acc += dt;
  while (acc >= STEP) {
    update(world, STEP);
    acc -= STEP;
  }
  if (world.screen === 'over' && world._saved !== true) {
    world._saved = true;
    saveBest();
    if (world.won) sound.win();
  }

  render(ctx, world, t, hover);
  requestAnimationFrame(frame);
}

// R restarts after the season ends; M is handled by the input module.
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyR' && world.screen === 'over' && !event.repeat) restart();
});

// Fit the fixed 1280x720 canvas to the window, keeping its aspect.
function fit() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.width = 1280;
  canvas.height = 720;
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

// Screenshot scenes settle at once: mark ready on the next frame.
if (shotName) {
  requestAnimationFrame(() => {
    render(ctx, world, 0.5, { x: -1, y: -1 });
    window.__shotReady = true;
  });
}

requestAnimationFrame(frame);

// Test hooks (used by the maker's own playtest, never by the game itself).
Object.defineProperty(window, '__game', { get: () => world });
window.__goal = GOAL_COINS;
window.__daySeconds = DAY_SECONDS;

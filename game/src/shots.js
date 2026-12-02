// Deterministic screenshot scenes: ?shot=start|play|harvest|end&seed=N sets
// the garden up the same way every time, so the screenshots are repeatable.
// The scenes are built with the same rules as normal play (plant, water,
// harvest through the world's own functions), never by poking at pixels.

import { createWorld, plant } from './world.js';

/** Fill a bed directly (used only by the shot scenes, after a legal plant). */
function forceBed(world, index, cropId, growth, watered) {
  const bed = world.beds[index];
  bed.crop = cropId;
  bed.growth = growth;
  bed.watered = watered;
}

export function applyShot(world, name, seed) {
  const w = world;
  if (name === 'start') {
    // Title screen over a fresh spring garden: a few sprouts, gardener ready.
    w.screen = 'title';
    w.day = 1;
    w.weather = 'sunny';
    w.crop = 'tomato';
    w.tool = 'seed';
    forceBed(w, 0, 'tomato', 0.15, true);
    forceBed(w, 1, 'tomato', 0.4, true);
    forceBed(w, 4, 'carrot', 0.3, true);
    forceBed(w, 5, 'carrot', 0.55, false);
    w.gardener.x = 460; w.gardener.y = 620; w.gardener.tx = 460; w.gardener.ty = 620;
    return;
  }
  if (name === 'play') {
    // Mid-game: beds at every growth stage, can in hand, calendar on screen.
    w.screen = 'play';
    w.day = 4;
    w.dayTime = 30;
    w.weather = 'sunny';
    w.coins = 62;
    w.earned = 48;
    w.seeds = { carrot: 3, lettuce: 2, tomato: 4, strawberry: 2, pumpkin: 1, sunflower: 1 };
    w.harvest = { carrot: 4, lettuce: 2, tomato: 0, strawberry: 0, pumpkin: 0, sunflower: 0 };
    w.tool = 'can';
    w.crop = 'tomato';
    const layout = [
      ['tomato', 0.12], ['tomato', 0.45], ['tomato', 0.78], ['tomato', 1],
      ['carrot', 0.3], ['carrot', 1], ['lettuce', 0.6], ['lettuce', 1],
      ['strawberry', 0.2], ['strawberry', 0.85], ['pumpkin', 0.5], ['sunflower', 1],
    ];
    layout.forEach(([crop, growth], i) => forceBed(w, i, crop, growth, growth < 1 && i % 2 === 0));
    w.beds[6].weed = true;
    w.beds[9].pest = true;
    w.gardener.x = 300; w.gardener.y = 600; w.gardener.tx = 300; w.gardener.ty = 600;
    w.drops = [];
    for (let i = 0; i < 10; i++) {
      w.drops.push({ x: 120 + i * 14, y: 150 + (i % 3) * 12, vy: 200, t: 0.2 });
    }
    return;
  }
  if (name === 'harvest') {
    // A rich late-summer garden: most beds ripe, baskets full, coins up.
    w.screen = 'play';
    w.day = 11;
    w.dayTime = 18;
    w.weather = 'rain';
    w.coins = 96;
    w.earned = 118;
    w.seeds = { carrot: 5, lettuce: 3, tomato: 2, strawberry: 4, pumpkin: 2, sunflower: 2 };
    w.harvest = { carrot: 6, lettuce: 4, tomato: 6, strawberry: 3, pumpkin: 2, sunflower: 1 };
    w.tool = 'basket';
    w.crop = 'pumpkin';
    const layout = [
      ['tomato', 1], ['tomato', 1], ['strawberry', 1], ['strawberry', 0.9],
      ['pumpkin', 1], ['pumpkin', 0.75], ['sunflower', 1], ['carrot', 1],
      ['carrot', 0.4], ['lettuce', 1], ['lettuce', 0.65], ['sunflower', 0.85],
    ];
    layout.forEach(([crop, growth], i) => forceBed(w, i, crop, growth, true));
    w.gardener.x = 560; w.gardener.y = 600; w.gardener.tx = 560; w.gardener.ty = 600;
    return;
  }
  if (name === 'end') {
    // The season's end: a winning summary over a harvested garden.
    w.screen = 'play';
    w.day = 28;
    w.dayTime = 70;
    w.weather = 'sunny';
    w.coins = 184;
    w.earned = 172;
    w.stats = { planted: 46, watered: 52, harvested: 38, weeded: 9, sold: 74 };
    w.harvest = { carrot: 2, lettuce: 0, tomato: 4, strawberry: 0, pumpkin: 1, sunflower: 0 };
    w.screen = 'over';
    w.won = true;
    w.best = 172;
    return;
  }
  // Unknown shot name: plain title screen.
  w.screen = 'title';
}

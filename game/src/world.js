// VERDANT VALE — the garden simulation: beds, crops, water, weeds, pests,
// weather, the shop, the day/season clock and the win/lose goal.
// Pure state and rules; rendering lives in render.js.

import { BEDS, CROPS, CROP_ORDER, DAYS_PER_SEASON, DAY_SECONDS, GOAL_COINS, ODDS, SEASONS, START_COINS, TOTAL_DAYS, WEATHER } from './config.js';
import { createRandom, pick } from './random.js';

export function bedRect(col, row) {
  return {
    x: BEDS.x + col * (BEDS.w + BEDS.gapX),
    y: BEDS.y + row * (BEDS.h + BEDS.gapY),
    w: BEDS.w,
    h: BEDS.h,
  };
}

export function bedIndexAt(x, y) {
  for (let row = 0; row < BEDS.rows; row++) {
    for (let col = 0; col < BEDS.cols; col++) {
      const r = bedRect(col, row);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return row * BEDS.cols + col;
    }
  }
  return -1;
}

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonFactor(cropId, season) {
  const crop = CROPS[cropId];
  if (crop.fav === season) return 1.6;
  if (crop.hates === season) return 0.5;
  return 1;
}

/** A fresh bed: empty soil, dry, no weed, no pest. */
function emptyBed() {
  return { crop: null, growth: 0, watered: false, weed: false, pest: false };
}

export function createWorld(seed = 20261201) {
  const rng = createRandom(seed);
  const beds = [];
  for (let i = 0; i < BEDS.cols * BEDS.rows; i++) beds.push(emptyBed());
  return {
    screen: 'title',
    seed,
    rng,
    day: 1,
    dayTime: 0, // seconds into the current day
    weather: 'sunny',
    coins: START_COINS,
    earned: 0, // coins earned from selling, the season goal
    seeds: { carrot: 2, lettuce: 2, tomato: 1, strawberry: 0, pumpkin: 0, sunflower: 0 },
    harvest: { carrot: 0, lettuce: 0, tomato: 0, strawberry: 0, pumpkin: 0, sunflower: 0 },
    beds,
    gardener: { x: 460, y: 620, tx: 460, ty: 620, dir: 1, walking: false, canTilt: 0 },
    tool: 'seed',
    crop: 'carrot',
    stats: { planted: 0, watered: 0, harvested: 0, weeded: 0, sold: 0 },
    toasts: [], // { text, t } floating messages
    drops: [], // watering droplets { x, y, vy, t }
    won: false,
    muted: false,
    best: 0,
  };
}

/** Stage 0..3 from growth 0..1. */
export function stageOf(bed) {
  if (!bed.crop) return -1;
  return Math.min(3, Math.floor(bed.growth * 4));
}

export function isMature(bed) {
  return bed.crop !== null && bed.growth >= 1;
}

export function toast(world, text) {
  world.toasts.push({ text, t: 0 });
  if (world.toasts.length > 4) world.toasts.shift();
}

/** Plant the selected crop in an empty bed. Returns true on success. */
export function plant(world, index) {
  const bed = world.beds[index];
  if (!bed || bed.crop || bed.weed) return false;
  if (world.seeds[world.crop] <= 0) return false;
  world.seeds[world.crop]--;
  bed.crop = world.crop;
  bed.growth = 0;
  bed.watered = false;
  bed.pest = false;
  world.stats.planted++;
  return true;
}

/** Water a planted, not-yet-mature bed. Returns true on success. */
export function water(world, index) {
  const bed = world.beds[index];
  if (!bed || !bed.crop || isMature(bed) || bed.watered) return false;
  bed.watered = true;
  world.stats.watered++;
  const r = bedRect(index % BEDS.cols, Math.floor(index / BEDS.cols));
  for (let i = 0; i < 14; i++) {
    world.drops.push({
      x: r.x + 20 + world.rng() * (r.w - 40),
      y: r.y + 10 + world.rng() * 20,
      vy: 160 + world.rng() * 120,
      t: 0,
    });
  }
  return true;
}

/** Harvest a mature bed. Returns the units gained, or 0. */
export function harvest(world, index) {
  const bed = world.beds[index];
  if (!bed || !isMature(bed)) return 0;
  const crop = CROPS[bed.crop];
  const units = crop.yield;
  world.harvest[bed.crop] += units;
  world.stats.harvested++;
  world.beds[index] = emptyBed();
  return units;
}

/** Clear a weed (or shoo aphids) from a bed. Returns what was cleared. */
export function clearBed(world, index) {
  const bed = world.beds[index];
  if (!bed) return null;
  if (bed.pest) { bed.pest = false; world.stats.weeded++; return 'pest'; }
  if (bed.weed) { bed.weed = false; world.stats.weeded++; return 'weed'; }
  return null;
}

/** Buy one seed of a crop. Returns true on success. */
export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (world.coins < crop.seedCost) return false;
  world.coins -= crop.seedCost;
  world.seeds[cropId]++;
  return true;
}

/** Sell the whole harvest. Returns coins gained. */
export function sellHarvest(world) {
  let gained = 0;
  for (const id of CROP_ORDER) {
    const units = world.harvest[id];
    if (units > 0) {
      gained += units * CROPS[id].sell;
      world.harvest[id] = 0;
      world.stats.sold += units;
    }
  }
  world.coins += gained;
  world.earned += gained;
  return gained;
}

/** Roll the next day's weather with the seeded RNG. */
function rollWeather(world) {
  const r = world.rng();
  if (r < ODDS.storm) return 'storm';
  if (r < ODDS.storm + ODDS.rain) return 'rain';
  if (r < ODDS.storm + ODDS.rain + 0.25) return 'cloudy';
  return 'sunny';
}

/** What happens when one day ends and the next dawns. */
export function endDay(world) {
  // Rain waters every planted bed for free.
  if (WEATHER[world.weather].rain) {
    for (const bed of world.beds) if (bed.crop) bed.watered = true;
  }
  // Storms may flatten one planted bed.
  if (world.weather === 'storm' && world.rng() < ODDS.stormDamage) {
    const planted = world.beds.map((b, i) => (b.crop ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0) {
      const victim = pick(world.rng, planted);
      world.beds[victim] = emptyBed();
      toast(world, '⛈️ The storm flattened a crop!');
    }
  }
  world.day++;
  world.dayTime = 0;
  // Soil dries overnight; weeds and aphids may move in.
  for (const bed of world.beds) {
    bed.watered = false;
    if (bed.crop && !bed.weed && world.rng() < ODDS.weed) bed.weed = true;
    if (bed.crop && !bed.pest && world.rng() < ODDS.pest) bed.pest = true;
  }
  world.weather = rollWeather(world);
  if (world.day > TOTAL_DAYS) {
    world.screen = 'over';
    world.won = world.earned >= GOAL_COINS;
  }
}

/** Advance the simulation by dt seconds (only while playing). */
export function update(world, dt) {
  if (world.screen !== 'play') return;
  world.dayTime += dt;

  // Watered, healthy crops visibly grow during the day.
  const season = seasonOf(world.day);
  const growthRate = WEATHER[world.weather].growth;
  for (const bed of world.beds) {
    if (!bed.crop || !bed.watered || bed.weed || bed.pest || isMature(bed)) continue;
    const crop = CROPS[bed.crop];
    bed.growth = Math.min(1, bed.growth + (dt / DAY_SECONDS) * (1 / crop.days) * seasonFactor(bed.crop, season) * growthRate);
  }

  // Watering droplets fall and fade.
  for (const d of world.drops) {
    d.t += dt;
    d.y += d.vy * dt;
  }
  world.drops = world.drops.filter((d) => d.t < 0.6);

  // Toasts fade.
  for (const t of world.toasts) t.t += dt;
  world.toasts = world.toasts.filter((t) => t.t < 3);

  // The gardener strolls toward the last clicked bed.
  const g = world.gardener;
  const dx = g.tx - g.x;
  const dy = g.ty - g.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 4) {
    const speed = 260 * dt;
    g.x += (dx / dist) * Math.min(speed, dist);
    g.y += (dy / dist) * Math.min(speed, dist);
    g.dir = dx >= 0 ? 1 : -1;
    g.walking = true;
  } else {
    g.walking = false;
  }
  // The watering can tilts while the gardener walks.
  g.canTilt = g.walking ? Math.sin(world.dayTime * 10) * 0.12 : 0;

  if (world.dayTime >= DAY_SECONDS) endDay(world);
}

/** Act on a bed with the currently held tool. Returns a short event name. */
export function actOnBed(world, index) {
  const bed = world.beds[index];
  if (!bed) return 'none';
  // Pests and weeds come first: any click on them clears them.
  if (bed.pest || bed.weed) {
    const cleared = clearBed(world, index);
    return cleared === 'pest' ? 'pest' : 'weed';
  }
  if (isMature(bed)) {
    const units = harvest(world, index);
    return units > 0 ? 'harvest' : 'none';
  }
  if (world.tool === 'can') return water(world, index) ? 'water' : 'none';
  if (world.tool === 'hoe') return 'none'; // nothing to hoe here
  if (world.tool === 'basket') return 'none'; // nothing ripe to pick
  // seed tool: plant the selected crop
  return plant(world, index) ? 'plant' : 'none';
}

/** Point the gardener at a bed (visual stroll target). */
export function walkToBed(world, index) {
  const r = bedRect(index % BEDS.cols, Math.floor(index / BEDS.cols));
  world.gardener.tx = r.x + r.w / 2;
  world.gardener.ty = r.y + r.h + 26;
}

// VERDANT VALE — tuning, crops, seasons and palette in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** One in-game day lasts this many real seconds of play. */
export const DAY_SECONDS = 75;

/** A season is 7 days; the game runs Spring, Summer, Autumn, Winter = 28 days. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length;

/** Coins the player starts with, and the season goal that wins the game. */
export const START_COINS = 40;
export const GOAL_COINS = 150;

/** Garden beds: 4 columns by 3 rows. */
export const BEDS = { cols: 4, rows: 3, x: 44, y: 108, w: 196, h: 158, gapX: 14, gapY: 16 };

/**
 * Crops. `days` is how many watered days a seed needs to reach maturity.
 * `fav` is the season it loves (grows twice as fast); `hates` is the season
 * it sulks in (half speed). `yield` is how many units one harvest gives.
 */
export const CROPS = {
  carrot:    { name: 'Carrot',    key: '1', seedCost: 3,  sell: 6,  days: 1, yield: 2, fav: 'Spring', hates: 'Winter', color: '#ff7a3c', leaf: '#3f9e4d', emoji: '🥕' },
  lettuce:   { name: 'Lettuce',   key: '2', seedCost: 3,  sell: 5,  days: 1, yield: 2, fav: 'Spring', hates: 'Summer', color: '#7ed957', leaf: '#57ab4a', emoji: '🥬' },
  tomato:    { name: 'Tomato',    key: '3', seedCost: 6,  sell: 12, days: 2, yield: 2, fav: 'Summer', hates: 'Winter', color: '#e23b3b', leaf: '#2f7d3a', emoji: '🍅' },
  strawberry:{ name: 'Strawberry',key: '4', seedCost: 8,  sell: 15, days: 2, yield: 3, fav: 'Summer', hates: 'Autumn', color: '#ff4d6d', leaf: '#2f7d3a', emoji: '🍓' },
  pumpkin:   { name: 'Pumpkin',   key: '5', seedCost: 10, sell: 25, days: 3, yield: 1, fav: 'Autumn', hates: 'Spring', color: '#ff9f1c', leaf: '#3f7d2c', emoji: '🎃' },
  sunflower: { name: 'Sunflower', key: '6', seedCost: 12, sell: 30, days: 3, yield: 1, fav: 'Summer', hates: 'Winter', color: '#ffd23f', leaf: '#3f7d2c', emoji: '🌻' },
};
export const CROP_ORDER = ['carrot', 'lettuce', 'tomato', 'strawberry', 'pumpkin', 'sunflower'];

/** Growth stages: 0 seed, 1 sprout, 2 growing, 3 mature (ready to harvest). */
export const STAGES = ['Seed', 'Sprout', 'Growing', 'Mature'];

/** Tools the player can hold. */
export const TOOLS = {
  seed: 'seed',   // plant the selected crop (keys 1-6 pick the crop)
  can: 'can',     // watering can
  hoe: 'hoe',     // clear weeds
  basket: 'basket', // harvest
};

/** Weather for a day: rain waters every bed for free. */
export const WEATHER = {
  sunny:  { label: 'Sunny',  icon: '☀️', rain: false, growth: 1.0 },
  cloudy: { label: 'Cloudy', icon: '☁️', rain: false, growth: 1.0 },
  rain:   { label: 'Rainy',  icon: '🌧️', rain: true,  growth: 1.2 },
  storm:  { label: 'Storm',  icon: '⛈️', rain: true,  growth: 1.0 },
};

/** Daily chances, rolled with the seeded RNG at each dawn. */
export const ODDS = {
  weed: 0.22,        // chance a random empty-or-planted bed grows a weed at dawn
  pest: 0.16,        // chance a planted bed gets aphids at dawn
  rain: 0.22,        // chance the day is rainy
  storm: 0.08,       // chance the day is a storm (also rains)
  stormDamage: 0.5, // chance a storm flattens one random planted bed
};

export const PALETTE = {
  sky: '#aee3ff',
  skyDusk: '#ffd9a0',
  grass: '#7ec850',
  grassDark: '#63a83e',
  soil: '#6b4423',
  soilWet: '#4a2c14',
  soilDry: '#8a5a33',
  bedEdge: '#5a3a1e',
  hud: '#2c4a22',
  hudPanel: '#f7f3e3',
  panel: '#fff8e1',
  panelEdge: '#c9b458',
  text: '#2b2b1e',
  muted: '#6b6b52',
  gold: '#e9b949',
  water: '#4db2ff',
  danger: '#d64545',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** localStorage key for the best harvest between visits (this browser only). */
export const BEST_KEY = 'verdant-vale.best';

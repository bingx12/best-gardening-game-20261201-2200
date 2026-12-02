// VERDANT VALE — every pixel the game draws: sky, beds, crops at four
// growth stages, the gardener with the watering can in hand, the season
// calendar, the seed and harvest inventories, the shop, and the screens.
// All drawing is plain Canvas 2D in the fixed 1280x720 logical space.

import { BEDS, CROPS, CROP_ORDER, DAYS_PER_SEASON, DAY_SECONDS, GOAL_COINS, PALETTE, SEASONS, TOTAL_DAYS, WEATHER } from './config.js';
import { bedIndexAt, bedRect, dayInSeason, isMature, seasonOf, stageOf } from './world.js';

const W = 1280;
const H = 720;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

/** Draw one crop at a growth stage, centred at (cx, baseY) on its bed. */
function drawCrop(ctx, cropId, stage, cx, baseY, t) {
  const crop = CROPS[cropId];
  const sway = Math.sin(t * 1.6 + cx * 0.05) * 2;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (stage === 0) {
    // A fresh seed: a little mound with two green tips poking out.
    ctx.fillStyle = '#5a3a1e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-4, -2); ctx.lineTo(-7, -12);
    ctx.moveTo(4, -2); ctx.lineTo(7, -12);
    ctx.stroke();
  } else if (stage === 1) {
    // Sprout: a short stem with two round leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, -18);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-9, -16, 10, 6, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9, -16, 10, 6, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    // Growing: a bushy plant, fruit just forming.
    drawBush(ctx, crop, 0.65);
    ctx.fillStyle = crop.color;
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(-8, -26, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10, -30, 5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    // Mature: the full plant, heavy with produce, gently bobbing.
    drawBush(ctx, crop, 1);
    if (cropId === 'carrot') {
      ctx.fillStyle = crop.color;
      for (const [ox, oy] of [[-14, -8], [0, -4], [14, -8]]) {
        ctx.beginPath();
        ctx.moveTo(ox - 7, oy); ctx.lineTo(ox + 7, oy); ctx.lineTo(ox, oy + 16);
        ctx.closePath(); ctx.fill();
      }
    } else if (cropId === 'pumpkin') {
      ctx.fillStyle = crop.color;
      ctx.beginPath(); ctx.ellipse(0, -14, 26, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d97b0e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, -14, 14, 20, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#3f7d2c';
      ctx.fillRect(-2, -38, 4, 8);
    } else if (cropId === 'sunflower') {
      ctx.strokeStyle = '#3f7d2c'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -52); ctx.stroke();
      ctx.fillStyle = crop.color;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 18, -56 + Math.sin(a) * 18, 9, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6b4423';
      ctx.beginPath(); ctx.arc(0, -56, 12, 0, Math.PI * 2); ctx.fill();
    } else {
      // Tomato, strawberry, lettuce: clusters of round produce.
      ctx.fillStyle = crop.color;
      const spots = cropId === 'lettuce'
        ? [[-12, -18, 13], [10, -20, 13], [0, -28, 14]]
        : [[-14, -24, 9], [12, -28, 9], [0, -36, 10], [-2, -18, 8]];
      for (const [ox, oy, r] of spots) {
        ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.fill();
      }
      if (cropId === 'lettuce') {
        ctx.fillStyle = '#a8e063';
        ctx.beginPath(); ctx.arc(0, -26, 7, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawBush(ctx, crop, scale) {
  ctx.fillStyle = crop.leaf;
  ctx.beginPath(); ctx.ellipse(-14 * scale, -16 * scale, 18 * scale, 12 * scale, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(14 * scale, -16 * scale, 18 * scale, 12 * scale, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -26 * scale, 20 * scale, 13 * scale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * scale;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -20 * scale); ctx.stroke();
}

/** The gardener: straw hat, overalls, and the watering can in hand. */
function drawGardener(ctx, g, t) {
  const bob = g.walking ? Math.abs(Math.sin(t * 10)) * 3 : Math.sin(t * 2) * 1;
  ctx.save();
  ctx.translate(g.x, g.y - bob);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 34 + bob, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Legs (overalls).
  ctx.fillStyle = '#3a6ea5';
  ctx.fillRect(-11, 8, 9, 24);
  ctx.fillRect(2, 8, 9, 24);
  // Body.
  ctx.fillStyle = '#4a90d9';
  roundRect(ctx, -15, -14, 30, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#e8c33c';
  ctx.fillRect(-15, -2, 30, 4); // belt
  // Arm holding the watering can out to the facing side.
  const dir = g.dir;
  ctx.strokeStyle = '#f2c9a0';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(dir * 10, -6);
  ctx.lineTo(dir * 26, 2);
  ctx.stroke();
  // The watering can, tilted as it is carried.
  ctx.save();
  ctx.translate(dir * 34, 4);
  ctx.rotate(g.canTilt + (dir < 0 ? Math.PI : 0) * 0 + 0.15 * dir);
  ctx.fillStyle = '#7fb069';
  roundRect(ctx, -12, -10, 24, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#5d8a4a';
  ctx.fillRect(-16, -4, 6, 8); // spout base
  ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-30, -6); ctx.lineTo(-30, 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5d8a4a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(12, -8, 7, -1.2, 1.2); ctx.stroke(); // handle
  ctx.restore();
  // Head + straw hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -24, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e9b949';
  ctx.beginPath(); ctx.ellipse(0, -30, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a521';
  ctx.beginPath(); ctx.ellipse(0, -33, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawBed(ctx, world, index, t, hoverIndex) {
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  const r = bedRect(col, row);
  const bed = world.beds[index];
  const hovered = hoverIndex === index;

  // Wooden bed frame.
  ctx.fillStyle = PALETTE.bedEdge;
  roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10);
  ctx.fill();
  // Soil: darker when watered.
  ctx.fillStyle = bed.watered ? PALETTE.soilWet : PALETTE.soilDry;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 10, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  // Watered soil glistens.
  if (bed.watered) {
    ctx.fillStyle = 'rgba(77,178,255,0.25)';
    roundRect(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 6);
    ctx.fill();
  }
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 34;
  if (bed.crop) {
    drawCrop(ctx, bed.crop, stageOf(bed), cx, baseY, t);
    // Growth bar under the plant.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, cx - 34, r.y + r.h - 16, 68, 7, 3);
    ctx.fill();
    ctx.fillStyle = isMature(bed) ? '#ffd23f' : '#7ed957';
    roundRect(ctx, cx - 34, r.y + r.h - 16, 68 * bed.growth, 7, 3);
    ctx.fill();
    if (isMature(bed)) {
      // A ripe crop bounces a little "ready!" marker.
      const bounce = Math.abs(Math.sin(t * 4)) * 5;
      text(ctx, '✓ READY', cx, r.y + 16 - bounce, 13, '#ffe066', 'center', '800');
    }
  } else {
    text(ctx, 'empty bed', cx, r.y + r.h / 2, 13, 'rgba(255,255,255,0.45)', 'center');
  }
  // Weeds: scraggly tufts in the corners.
  if (bed.weed) {
    ctx.strokeStyle = '#4d7c0f';
    ctx.lineWidth = 3;
    for (const [wx, wy] of [[r.x + 22, r.y + 26], [r.x + r.w - 22, r.y + r.h - 30]]) {
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + i * 8, wy - 16);
        ctx.stroke();
      }
    }
    text(ctx, '🌿 WEEDS!', cx, r.y + 16, 12, '#d9f99d', 'center', '800');
  }
  // Aphids: crawling dots over the plant.
  if (bed.pest) {
    ctx.fillStyle = '#1f2937';
    for (let i = 0; i < 5; i++) {
      const px = cx - 24 + i * 12 + Math.sin(t * 3 + i) * 2;
      ctx.beginPath(); ctx.arc(px, baseY - 30 - (i % 2) * 10, 3, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, '🐛 APHIDS!', cx, r.y + 16, 12, '#fca5a5', 'center', '800');
  }
  // Hover outline.
  if (hovered) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10);
    ctx.stroke();
  }
}

function drawHud(ctx, world) {
  const season = seasonOf(world.day);
  const inSeason = dayInSeason(world.day);
  // Bar.
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 64, W, 2);
  text(ctx, '🌱 VERDANT VALE', 20, 33, 26, '#f7f3e3', 'left', '800');
  // Coins.
  text(ctx, `🪙 ${world.coins}`, 300, 33, 24, '#ffd23f', 'left', '800');
  // Season calendar: the 7 days of this season, today highlighted.
  const calX = 470;
  text(ctx, `${season} · Day ${world.day}/${TOTAL_DAYS}`, calX, 18, 14, '#cfe8b8', 'left', '700');
  for (let d = 0; d < DAYS_PER_SEASON; d++) {
    const x = calX + d * 30;
    const today = d + 1 === inSeason;
    ctx.fillStyle = today ? '#ffd23f' : 'rgba(255,255,255,0.18)';
    roundRect(ctx, x, 26, 26, 26, 5);
    ctx.fill();
    text(ctx, String(d + 1), x + 13, 40, 13, today ? '#2b2b1e' : '#eef1e0', 'center', '800');
  }
  // Weather.
  const w = WEATHER[world.weather];
  text(ctx, `${w.icon} ${w.label}`, 700, 33, 20, '#eef1e0', 'left', '700');
  // Day clock: how much of today is left.
  const frac = 1 - world.dayTime / DAY_SECONDS;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, 830, 22, 120, 16, 8);
  ctx.fill();
  ctx.fillStyle = frac > 0.25 ? '#7ed957' : '#ff9f1c';
  roundRect(ctx, 830, 22, 120 * Math.max(0, frac), 16, 8);
  ctx.fill();
  text(ctx, 'daylight', 890, 30, 11, '#eef1e0', 'center', '600');
  // Goal progress.
  const goalFrac = Math.min(1, world.earned / GOAL_COINS);
  text(ctx, `🎯 Goal ${world.earned}/${GOAL_COINS}g`, 980, 22, 14, '#ffe066', 'left', '700');
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, 980, 32, 220, 14, 7);
  ctx.fill();
  ctx.fillStyle = goalFrac >= 1 ? '#ffd23f' : '#7ed957';
  roundRect(ctx, 980, 32, 220 * goalFrac, 14, 7);
  ctx.fill();
  text(ctx, goalFrac >= 1 ? 'GOAL MET!' : 'sell harvest to earn', 1090, 54, 11, '#cfe8b8', 'center', '600');
}

function drawSidePanel(ctx, world, hover) {
  const x = 884;
  const y = 76;
  const w = 372;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, 628, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 628, 12);
  ctx.stroke();

  let cy = y + 22;
  text(ctx, '🌰 SEEDS — click to buy (1–6 to pick)', x + 16, cy, 15, PALETTE.text, 'left', '800');
  cy += 26;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const rowY = cy;
    const selected = world.crop === id && world.tool === 'seed';
    if (selected) {
      ctx.fillStyle = '#e8f5c8';
      roundRect(ctx, x + 8, rowY - 13, w - 16, 26, 6);
      ctx.fill();
    }
    const affordable = world.coins >= crop.seedCost;
    text(ctx, `${crop.emoji} ${crop.name}`, x + 16, rowY, 15, affordable ? PALETTE.text : PALETTE.muted, 'left', '700');
    text(ctx, `x${world.seeds[id]}`, x + 190, rowY, 15, PALETTE.text, 'left', '800');
    text(ctx, `${crop.seedCost}g · ${crop.days}d`, x + 240, rowY, 13, PALETTE.muted, 'left', '600');
    text(ctx, crop.fav === seasonOf(world.day) ? '★' : '', x + 344, rowY, 14, '#b8860b', 'left', '700');
    cy += 28;
  }

  cy += 10;
  text(ctx, '🧺 HARVEST — press X or Sell to cash in', x + 16, cy, 15, PALETTE.text, 'left', '800');
  cy += 26;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    text(ctx, `${crop.emoji} ${crop.name}`, x + 16, cy, 15, PALETTE.text, 'left', '700');
    text(ctx, `x${world.harvest[id]}`, x + 190, cy, 15, PALETTE.text, 'left', '800');
    text(ctx, `sells ${crop.sell}g each`, x + 240, cy, 13, PALETTE.muted, 'left', '600');
    cy += 26;
  }

  // Sell button.
  const sellY = cy + 8;
  const totalValue = CROP_ORDER.reduce((s, id) => s + world.harvest[id] * CROPS[id].sell, 0);
  const hasHarvest = totalValue > 0;
  ctx.fillStyle = hasHarvest ? '#e9b949' : '#c9c9b8';
  roundRect(ctx, x + 16, sellY, w - 32, 44, 8);
  ctx.fill();
  text(ctx, hasHarvest ? `💰 SELL ALL — +${totalValue}g` : '💰 SELL ALL — nothing to sell', x + w / 2, sellY + 22, 16, hasHarvest ? '#2b2b1e' : '#6b6b52', 'center', '800');
  world._sellRect = { x: x + 16, y: sellY, w: w - 32, h: 44 };

  // Season tip.
  const tipY = sellY + 66;
  text(ctx, '🌦️ TIP', x + 16, tipY, 14, PALETTE.text, 'left', '800');
  const season = seasonOf(world.day);
  const tip = season === 'Spring' ? 'Carrots & lettuce love Spring — they grow 60% faster.'
    : season === 'Summer' ? 'Tomatoes, strawberries & sunflowers love Summer.'
    : season === 'Autumn' ? 'Pumpkins love Autumn. Rain waters your beds free!'
    : 'Winter is slow: plant carrots, keep beds watered.';
  wrapText(ctx, tip, x + 16, tipY + 20, w - 32, 14, PALETTE.muted);
  text(ctx, 'Rain waters every bed for free. Weeds & aphids', x + 16, tipY + 62, 12, PALETTE.muted, 'left', '600');
  text(ctx, 'stop growth — click them with any tool to clear.', x + 16, tipY + 80, 12, PALETTE.muted, 'left', '600');
}

function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const words = s.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, ly);
      line = word;
      ly += size + 4;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, ly);
}

function drawToolbar(ctx, world) {
  const y = 664;
  ctx.fillStyle = 'rgba(44,74,34,0.92)';
  ctx.fillRect(0, y, W, 56);
  const tools = [
    { id: 'seed', label: `🌰 Plant ${CROPS[world.crop].name} (1–6)`, w: 210 },
    { id: 'can', label: '💧 Watering can (C)', w: 190 },
    { id: 'hoe', label: '🪓 Hoe weeds (H)', w: 160 },
    { id: 'basket', label: '🧺 Harvest (B)', w: 150 },
  ];
  let x = 24;
  world._toolRects = [];
  for (const tool of tools) {
    const active = world.tool === tool.id;
    ctx.fillStyle = active ? '#ffd23f' : 'rgba(255,255,255,0.16)';
    roundRect(ctx, x, y + 9, tool.w, 38, 8);
    ctx.fill();
    text(ctx, tool.label, x + tool.w / 2, y + 28, 14, active ? '#2b2b1e' : '#f7f3e3', 'center', '800');
    world._toolRects.push({ id: tool.id, x, y: y + 9, w: tool.w, h: 38 });
    x += tool.w + 12;
  }
  text(ctx, 'Move: WASD / arrows · Act: click a bed or Space · Pause: P · Mute: M', 760, y + 28, 13, '#cfe8b8', 'left', '600');
  // Toasts above the toolbar.
  let ty = y - 18;
  for (let i = world.toasts.length - 1; i >= 0; i--) {
    const toast = world.toasts[i];
    const alpha = toast.t > 2 ? Math.max(0, 3 - toast.t) : 1;
    ctx.globalAlpha = alpha;
    text(ctx, toast.text, W / 2, ty, 16, '#ffffff', 'center', '800');
    ctx.globalAlpha = 1;
    ty -= 24;
  }
}

function drawBackdrop(ctx, world, t) {
  // Sky gradient that warms as the day runs out.
  const dusk = Math.min(1, world.dayTime / DAY_SECONDS);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, dusk > 0.75 ? '#ffd9a0' : '#aee3ff');
  grad.addColorStop(0.55, '#c8ecc8');
  grad.addColorStop(1, '#7ec850');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Sun / moon arc.
  const sunX = 90 + (W - 180) * (world.dayTime / DAY_SECONDS);
  const sunY = 92 - Math.sin((world.dayTime / DAY_SECONDS) * Math.PI) * 34;
  ctx.fillStyle = dusk > 0.75 ? '#ff9f1c' : '#ffd23f';
  ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, Math.PI * 2); ctx.fill();
  // Clouds drifting.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((t * 6 + i * 430) % (W + 200)) - 100;
    const cy = 78 + i * 22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 26, cy + 4, 30, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rain streaks on rainy days.
  if (WEATHER[world.weather].rain) {
    ctx.strokeStyle = 'rgba(120,180,255,0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 97 + t * 300) % W;
      const ry = (i * 53 + t * 520) % H;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }
  // Grass with a few flowers and a fence along the back.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 84, W, H - 84);
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 60; i++) {
    const fx = (i * 211) % W;
    const fy = 96 + ((i * 137) % 560);
    ctx.fillRect(fx, fy, 3, 8);
  }
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(0, 88, W, 6);
  for (let x = 20; x < W; x += 90) ctx.fillRect(x, 80, 8, 22);
  // Decorative flowers along the bottom edge.
  const flowers = ['#ff6b9d', '#ffd23f', '#ffffff', '#c084fc'];
  for (let i = 0; i < 10; i++) {
    const fx = 60 + i * 120 + (i % 2) * 30;
    ctx.fillStyle = flowers[i % flowers.length];
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 6, 648 + Math.sin(a) * 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e9b949';
    ctx.beginPath(); ctx.arc(fx, 648, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,40,16,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 290, 120, 700, 460, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 290, 120, 700, 460, 16);
  ctx.stroke();
  text(ctx, '🌱 VERDANT VALE', 640, 180, 52, '#2c4a22', 'center', '800');
  text(ctx, 'A gardening game — four seasons, one harvest goal', 640, 228, 20, PALETTE.muted, 'center', '600');
  text(ctx, 'Plant seeds, water them, weed the beds, chase the', 640, 290, 18, PALETTE.text, 'center', '600');
  text(ctx, 'aphids away, and sell your harvest before winter ends.', 640, 316, 18, PALETTE.text, 'center', '600');
  text(ctx, `🎯 Earn ${GOAL_COINS}g from selling by the end of Day ${TOTAL_DAYS} to win.`, 640, 356, 18, '#b8860b', 'center', '800');
  text(ctx, 'Click a bed to plant · C for the watering can · X to sell', 640, 402, 16, PALETTE.text, 'center', '600');
  text(ctx, 'Move with WASD or arrows · Space acts on the nearest bed', 640, 428, 16, PALETTE.text, 'center', '600');
  if (world.best > 0) text(ctx, `Best harvest so far: ${world.best}g`, 640, 462, 16, PALETTE.muted, 'center', '700');
  const pulse = 0.7 + Math.sin(Date.now() / 300) * 0.3;
  ctx.globalAlpha = pulse;
  text(ctx, '▶ CLICK OR PRESS SPACE TO START', 640, 520, 22, '#2c4a22', 'center', '800');
  ctx.globalAlpha = 1;
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(20,40,16,0.6)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, '⏸ PAUSED', 640, 330, 48, '#ffffff', 'center', '800');
  text(ctx, 'Press P or Escape to keep gardening', 640, 390, 20, '#eef1e0', 'center', '600');
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(20,40,16,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 330, 150, 620, 420, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 330, 150, 620, 420, 16);
  ctx.stroke();
  if (world.won) {
    text(ctx, '🏆 HARVEST MASTER!', 640, 210, 44, '#2c4a22', 'center', '800');
    text(ctx, 'Your garden fed the whole valley.', 640, 256, 19, PALETTE.muted, 'center', '600');
  } else {
    text(ctx, '🍂 WINTER HAS COME', 640, 210, 44, '#5a3a1e', 'center', '800');
    text(ctx, 'The season is over — the goal was not quite met.', 640, 256, 19, PALETTE.muted, 'center', '600');
  }
  text(ctx, `Coins earned from selling: ${world.earned}g  (goal ${GOAL_COINS}g)`, 640, 310, 20, PALETTE.text, 'center', '700');
  text(ctx, `Planted ${world.stats.planted} · Watered ${world.stats.watered} · Harvested ${world.stats.harvested} · Weeded ${world.stats.weeded}`, 640, 350, 17, PALETTE.text, 'center', '600');
  text(ctx, `Best harvest: ${world.best}g`, 640, 388, 17, PALETTE.muted, 'center', '700');
  const pulse = 0.7 + Math.sin(Date.now() / 300) * 0.3;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R TO PLANT A NEW GARDEN', 640, 460, 20, '#2c4a22', 'center', '800');
  ctx.globalAlpha = 1;
  text(ctx, 'or refresh the page to start over', 640, 500, 14, PALETTE.muted, 'center', '600');
}

/** Draw the whole game for the current state. `t` is seconds since boot. */
export function render(ctx, world, t, hover) {
  drawBackdrop(ctx, world, t);
  // Beds.
  const hov = hover ? bedIndexAt(hover.x, hover.y) : -1;
  for (let i = 0; i < world.beds.length; i++) drawBed(ctx, world, i, t, hov);
  // Watering droplets in flight.
  ctx.fillStyle = PALETTE.water;
  for (const d of world.drops) {
    ctx.globalAlpha = Math.max(0, 1 - d.t / 0.6);
    ctx.beginPath(); ctx.arc(d.x, d.y, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The gardener, always visible with the can in hand.
  drawGardener(ctx, world.gardener, t);
  drawHud(ctx, world);
  drawSidePanel(ctx, world, hover);
  drawToolbar(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  else if (world.screen === 'pause') drawPause(ctx);
  else if (world.screen === 'over') drawOver(ctx, world);
}

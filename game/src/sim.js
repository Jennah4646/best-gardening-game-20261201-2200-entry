// sim.js — FROSTHOLD GARDEN pure simulation (no DOM, no canvas).
// One clear job: the whole game state and every rule. The renderer, the
// tests and the screenshot staging all drive this file and nothing else.
//
// Loop: plant seeds -> water (moisture carries between days) -> crops grow
// at night -> harvest ripe crops for coins -> the frost line creeps down
// from Autumn on; a moist plot resists the frost, a dry one freezes.
// Season favours one crop at x2 coins: plant now vs what the season rewards.
import { BEDS, COLS, CROPS, CROP_ORDER, CAN_MAX, MOISTURE_MAX, HARVEST_TARGET, LOSE_LOST, START_COINS, START_SEEDS, TOTAL_DAYS, SEASONS, SEASON_DAYS, SEASON_FAVOUR, frostRowForDay, plotRect } from './config.js';
import { mulberry32 } from './rng.js';

export { SEASONS, SEASON_FAVOUR };

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / SEASON_DAYS))];
}
export function seasonBoost(season) { return SEASON_FAVOUR[season]; }
export function seasonDay(day) { return ((day - 1) % SEASON_DAYS) + 1; }

export function createSim(seed = 7) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < BEDS * COLS; i++) plots.push({ crop: null, growth: 0, moisture: 0, frozen: false });
  return {
    seed, rng,
    plots,
    day: 1,
    can: CAN_MAX,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: { carrot: 0, tomato: 0, sunflower: 0, pumpkin: 0 },
    harvests: 0,
    lost: 0,
    score: START_COINS,
    frostRow: 0,
    selected: 'carrot',
    gardener: { x: 560, y: 380, face: 1 },
    pour: null, // {plot, t} transient water-arc visual, set by water, cleared at nextDay
    message: '',
    over: false,
    won: false,
    started: false,
  };
}

export function startRun(sim) {
  sim.started = true;
  sim.message = 'Plant seeds, water them, harvest before the frost!';
}

function cropStage(plot) {
  if (!plot.crop) return -1;
  const c = CROPS[plot.crop];
  return Math.min(4, Math.floor((plot.growth / c.growDays) * 4));
}
export function plotStage(sim, i) { return cropStage(sim.plots[i]); }
export function isRipe(sim, i) {
  const p = sim.plots[i];
  return p.crop !== null && !p.frozen && p.growth >= CROPS[p.crop].growDays;
}
export function harvestValue(sim, crop) {
  const base = CROPS[crop].value;
  return seasonBoost(seasonOf(sim.day)) === crop ? base * 2 : base;
}

function recomputeScore(sim) {
  sim.score = sim.coins + sim.harvests * 10 - sim.lost * 5;
}
export { recomputeScore };

function endDay(sim) {
  // Frost first: rows above the frost line freeze unless moist.
  const fr = frostRowForDay(sim.day + 1);
  sim.frostRow = fr;
  for (let i = 0; i < sim.plots.length; i++) {
    const row = Math.floor(i / COLS);
    const p = sim.plots[i];
    if (row >= fr || !p.crop || p.frozen) continue;
    if (p.moisture > 0) continue; // watered soil holds the frost back
    p.frozen = true;
    sim.lost += 1;
  }
  // Then growth: moist plots grow one night, moisture decays by one.
  for (const p of sim.plots) {
    if (!p.crop || p.frozen) continue;
    if (p.moisture > 0) { p.growth += 1; p.moisture -= 1; }
  }
  sim.day += 1;
  sim.pour = null;
  if (sim.lost >= LOSE_LOST) { sim.over = true; sim.won = false; sim.message = 'The frost took the garden…'; }
  else if (sim.day > TOTAL_DAYS) {
    sim.over = true; sim.won = sim.harvests >= HARVEST_TARGET;
    sim.message = sim.won ? 'Harvest complete — the garden held!' : 'Winter came with the basket short.';
  }
  recomputeScore(sim);
}

// stepSim(sim, input) — one tick. Input: {plant:{plot,seed}} {water:{plot}}
// {harvest:{plot}} {refill:true} {nextDay:true} {select:seed} {move:{dx,dy}}
// {teleport:{x,y}}. Unknown fields are ignored. No-ops never throw.
export function stepSim(sim, input = {}) {
  if (sim.over) return;
  if (input.select && CROPS[input.select]) sim.selected = input.select;
  if (input.teleport) {
    sim.gardener.x = input.teleport.x;
    sim.gardener.y = input.teleport.y;
    if (input.teleport.face) sim.gardener.face = input.teleport.face;
  }
  if (input.move) {
    sim.gardener.x = Math.max(40, Math.min(1000, sim.gardener.x + input.move.dx));
    sim.gardener.y = Math.max(90, Math.min(580, sim.gardener.y + input.move.dy));
    if (input.move.dx !== 0) sim.gardener.face = input.move.dx > 0 ? 1 : -1;
  }
  if (input.plant) {
    const { plot, seed } = input.plant;
    const p = sim.plots[plot];
    if (p && !p.crop && !p.frozen && CROPS[seed] && sim.seeds[seed] > 0) {
      p.crop = seed; p.growth = 0; p.moisture = 0;
      sim.seeds[seed] -= 1;
      sim.message = `Planted ${CROPS[seed].name}.`;
    }
  }
  if (input.water) {
    const p = sim.plots[input.water.plot];
    if (p && p.crop && !p.frozen && sim.can > 0) {
      p.moisture = Math.min(MOISTURE_MAX, p.moisture + 1);
      sim.can -= 1;
      sim.pour = { plot: input.water.plot, t: 0 };
    }
  }
  if (input.harvest) {
    const p = sim.plots[input.harvest.plot];
    if (p && isRipe(sim, input.harvest.plot)) {
      const v = harvestValue(sim, p.crop);
      sim.coins += v;
      sim.harvest[p.crop] += 1;
      sim.harvests += 1;
      sim.seeds[p.crop] += 1; // seed saving: one seed back per harvest
      p.crop = null; p.growth = 0; p.moisture = 0;
      sim.message = `Harvested! +${v} coins.`;
      if (sim.harvests >= HARVEST_TARGET) { sim.over = true; sim.won = true; sim.message = 'Harvest complete — the garden held!'; }
      recomputeScore(sim);
    }
  }
  if (input.refill) {
    sim.can = CAN_MAX;
    sim.message = 'Can refilled at the well.';
  }
  if (input.nextDay) endDay(sim);
  // Gardener stands by the last poured plot (the can is in hand, mid-pour).
  if (sim.pour) {
    const { x, y } = plotCenter(sim.pour.plot);
    sim.gardener.x = x - 90 * sim.gardener.face;
    sim.gardener.y = y + 10;
  }
}

export function plotCenter(i) {
  const r = plotRect(i);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

// stateHash — FNV-1a over the JSON state (determinism gate: two identical
// runs must hash identically).
export function stateHash(sim) {
  const s = JSON.stringify({
    day: sim.day, can: sim.can, coins: sim.coins, seeds: sim.seeds,
    harvest: sim.harvest, harvests: sim.harvests, lost: sim.lost,
    score: sim.score, frostRow: sim.frostRow, over: sim.over, won: sim.won,
    plots: sim.plots.map((p) => [p.crop, p.growth, p.moisture, p.frozen]),
    gardener: [Math.round(sim.gardener.x), Math.round(sim.gardener.y)],
  });
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export { CROP_ORDER };

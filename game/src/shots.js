// shots.js — Deterministic screenshot staging for FROSTHOLD GARDEN.
//
// Each shot scripts the pure sim (createSim / stepSim only, the same calls
// the gameplay tests use) into one frozen, readable frame. Nothing here
// draws; nothing here fakes a state the sim cannot reach — every number is a
// real sim value, so the shot is a true render of the game's own code.
//
// Shot list (the first by name is the cover — it must be the densest frame):
//   hero     — Autumn day 17: ripe pumpkins + carrots, frost wall 2 rows
//               deep, frozen plots above, glowing watered survivors, the
//               gardener mid-pour on a ripe pumpkin, calendar "FROST IN -"
//               (frost is HERE), basket with 2 harvests.
//   planting — Spring day 4: fresh beds, carrots ripe, tomatoes sprouting,
//               sunflowers sprouting, pumpkin seeds in the soil, can full.
//   harvest  — Summer day 10: ripe rows everywhere, basket full, coins 136,
//               gardener harvesting a tomato.
//   frost    — Winter day 24: frost wall 4 rows deep, glowing watered beds
//               holding the line, frozen plots, gardener at the well.
import { createSim, stepSim } from './sim.js';

export const SHOT_NAMES = ['hero', 'planting', 'harvest', 'frost'];

function refill(sim) { stepSim(sim, { refill: true }); }

function waterPlots(sim, list) {
  for (const p of list) {
    if (sim.can <= 0) refill(sim);
    stepSim(sim, { water: { plot: p } });
  }
}

function plantRow(sim, row, seed) {
  for (let c = 0; c < 6; c++) stepSim(sim, { plant: { plot: row * 6 + c, seed } });
}

// Advance one day, watering `list` first (refilling the can as needed).
function day(sim, waterList = []) {
  waterPlots(sim, waterList);
  stepSim(sim, { nextDay: true });
}

function stageHero() {
  const sim = createSim(7);
  sim.started = true;
  // Day 1 (Spring): plant the whole garden.
  plantRow(sim, 0, 'carrot');
  plantRow(sim, 1, 'tomato');
  plantRow(sim, 2, 'sunflower');
  day(sim, [0, 1, 6, 7, 12]); // -> day 2
  day(sim, [0, 1, 6, 7, 12]); // -> day 3
  day(sim, [0, 1, 6, 7, 12]); // -> day 4: carrots ripe, tomatoes/sunflowers mid-growth
  // Day 4: harvest two ripe carrots (Spring favours carrot x2: +10 each),
  // then replant the two plots so they are ripe again for the cover.
  stepSim(sim, { harvest: { plot: 0 } });
  stepSim(sim, { harvest: { plot: 1 } });
  stepSim(sim, { plant: { plot: 0, seed: 'carrot' } });
  stepSim(sim, { plant: { plot: 1, seed: 'carrot' } });
  day(sim, [0, 1]); // -> day 5
  day(sim, [0, 1]); // -> day 6
  day(sim, [0, 1]); // -> day 7: replanted carrots ripe again
  // Day 8: plant the pumpkins (4 seeds); water them every day to ripen.
  plantRow(sim, 3, 'pumpkin'); // plots 18-21 only (4 seeds); 22-23 stay empty
  day(sim, [18, 19, 20, 21]); // -> day 9
  day(sim, [18, 19, 20, 21]); // -> day 10
  day(sim, [18, 19, 20, 21]); // -> day 11
  day(sim, [18, 19, 20, 21]); // -> day 12
  day(sim, [18, 19, 20, 21]); // -> day 13
  day(sim, [18, 19, 20, 21]); // -> day 14
  day(sim, [18, 19, 20, 21]); // -> day 15: pumpkins ripe (7 watered nights)
  // Day 15 (Autumn): frostRow becomes 1 overnight. Water the two hero
  // carrots so they survive; the other row-0 carrots freeze.
  day(sim, [0, 1]); // -> day 16: plots 2-5 frozen, lost +4
  // Day 16: frostRow becomes 2 overnight. Water row-0 heroes + row-1
  // tomatoes 6-11; the row-1 tomatoes survive as GROWING (centre colour).
  day(sim, [0, 1, 6, 7, 8, 9, 10, 11]); // -> day 17: row 1 all survive (lost total 4)
  // Day 17, the cover: gardener mid-pour on a ripe pumpkin.
  stepSim(sim, { water: { plot: 19 } });
  return sim;
}

function stagePlanting() {
  const sim = createSim(7);
  sim.started = true;
  plantRow(sim, 0, 'carrot');
  plantRow(sim, 1, 'tomato');
  plantRow(sim, 2, 'sunflower');
  plantRow(sim, 3, 'pumpkin');
  day(sim, [0, 1, 2, 3, 4, 5, 6, 7, 12]); // -> day 2
  day(sim, [0, 1, 2, 3, 4, 5, 6, 7, 12]); // -> day 3
  day(sim, [0, 1, 2, 3, 4, 5]); // -> day 4: carrots ripe, tomatoes/sunflowers sprouting
  stepSim(sim, { water: { plot: 3 } }); // gardener mid-pour on a ripe carrot
  return sim;
}

function stageHarvest() {
  const sim = createSim(7);
  sim.started = true;
  plantRow(sim, 0, 'carrot');
  plantRow(sim, 1, 'tomato');
  plantRow(sim, 2, 'sunflower');
  plantRow(sim, 3, 'pumpkin');
  day(sim, [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]); // -> day 2
  day(sim, [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]); // -> day 3
  day(sim, [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]); // -> day 4
  day(sim, [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]); // -> day 5: sunflowers ripe
  day(sim, [6, 7, 8, 9, 10, 11, 18, 19, 20, 21]); // -> day 6: tomatoes ripe
  day(sim, [18, 19, 20, 21]); // -> day 7
  day(sim, [18, 19, 20, 21]); // -> day 8: pumpkins ripe (7 watered nights)
  day(sim, []); // -> day 9
  day(sim, []); // -> day 10 (Summer day 3)
  // Harvest six ripe crops: basket full, coins 136.
  stepSim(sim, { harvest: { plot: 6 } });
  stepSim(sim, { harvest: { plot: 7 } });
  stepSim(sim, { harvest: { plot: 12 } });
  stepSim(sim, { harvest: { plot: 13 } });
  stepSim(sim, { harvest: { plot: 18 } });
  stepSim(sim, { harvest: { plot: 19 } });
  stepSim(sim, { water: { plot: 8 } }); // gardener mid-pour on a ripe tomato
  return sim;
}

function stageFrost() {
  const sim = createSim(7);
  sim.started = true;
  // Day 15 (Autumn): plant the two pumpkins, water them daily to ripen.
  for (let d = 1; d < 15; d++) stepSim(sim, { nextDay: true });
  stepSim(sim, { plant: { plot: 18, seed: 'pumpkin' } });
  stepSim(sim, { plant: { plot: 19, seed: 'pumpkin' } });
  day(sim, [18, 19]); // -> day 16
  day(sim, [18, 19]); // -> day 17
  day(sim, [18, 19]); // -> day 18
  day(sim, [18, 19]); // -> day 19
  day(sim, [18, 19]); // -> day 20
  // Day 20: plant the last carrots, tomato + sunflower (doomed, for the
  // frozen-plot drama); water the carrots so they ripen.
  stepSim(sim, { plant: { plot: 0, seed: 'carrot' } });
  stepSim(sim, { plant: { plot: 1, seed: 'carrot' } });
  stepSim(sim, { plant: { plot: 6, seed: 'tomato' } });
  stepSim(sim, { plant: { plot: 12, seed: 'sunflower' } });
  day(sim, [0, 1, 18, 19]); // -> day 21: pumpkins ripe (7 nights)
  day(sim, [0, 1, 18, 19]); // -> day 22: carrots 2/3 nights
  // Day 22: frostRow 4 overnight. Water the four keepers so they survive;
  // the tomato + sunflower freeze (lost +2).
  day(sim, [0, 1, 18, 19]); // -> day 23: carrots ripe, tomato+sunflower frozen
  day(sim, [0, 1, 18, 19]); // -> day 24 (Winter day 3)
  // Gardener below the well (not on its label), can pointing back at the garden.
  stepSim(sim, { refill: true });
  stepSim(sim, { teleport: { x: 1140, y: 380, face: -1 } });
  return sim;
}

export function stageShot(name) {
  if (name === 'hero') return stageHero();
  if (name === 'planting') return stagePlanting();
  if (name === 'harvest') return stageHarvest();
  if (name === 'frost') return stageFrost();
  return null;
}

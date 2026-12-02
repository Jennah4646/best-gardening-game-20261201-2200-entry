// main.js — FROSTHOLD GARDEN boot + game loop.
// One clear job: own the canvas, the fixed 60 Hz tick, the ?shot= staging
// for screenshots, and nothing else. The sim owns the rules; render.js owns
// the picture; input.js owns the events.
import { VIEW_W, VIEW_H } from './config.js';
import { createSim, startRun, stepSim, stateHash } from './sim.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { stageShot, SHOT_NAMES } from './shots.js';

// __SHOT_QS is set by the headless screenshot harness before import
// (setDocumentContent has no query string); in a real browser it is
// absent and location.search is used.
const params = new URLSearchParams(window.__SHOT_QS || window.location.search);
const shotName = params.get('shot');
const seed = parseInt(params.get('seed') || '7', 10);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let sim;
if (shotName && SHOT_NAMES.includes(shotName)) {
  sim = stageShot(shotName);
  sim.shotName = shotName;
} else {
  sim = createSim(seed);
  startRun(sim);
}

function step(input) {
  stepSim(sim, input);
  draw(ctx, sim);
}

attachInput(canvas, sim, step, () => {
  sim = createSim(seed);
  startRun(sim);
  draw(ctx, sim);
});

// Fixed 60 Hz tick: the sim only moves on input and on the day timer, so
// the loop is just a steady redraw (pour-arc shimmer + clock). Deterministic:
// no Date.now() in the sim, no randomness at draw time.
let last = performance.now();
function frame(now) {
  const dt = now - last;
  last = now;
  if (sim.pour) {
    sim.pour.t += dt / 1000;
    if (sim.pour.t > 1.2) sim.pour = null;
  }
  draw(ctx, sim);
  requestAnimationFrame(frame);
}

draw(ctx, sim);
window.__shotReady = !!shotName;
window.__shotName = shotName || null;
window.__stateHash = () => stateHash(sim);
window.__sim = sim;
requestAnimationFrame(frame);

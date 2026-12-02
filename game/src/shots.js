// Staged scenes for screenshots: each one builds a real game state with the
// normal constructors, advances it a fixed number of steps, and paints it.
// Nothing here is a mock render: the same update and draw code runs.
import { CEIL_Y, DISTRICTS, GROUND_Y, VIEW_W } from './config.js';
import { createRandom } from './random.js';
import { createGame, startRun, SCREEN_OVER, SCREEN_VICTORY } from './game.js';
import { makeChimney, makeCoin, makeFirework, makeKite, makeLantern, spawnPattern } from './entities.js';

let gameStep = null;
export function setStepGame(fn) {
  gameStep = { stepGame: fn };
}

const nullInput = {
  held: () => false,
  pressed: () => false,
  flipPressed: () => false,
  mouseFired: () => false,
  clearMouseFire() {},
  endFrame() {},
};

function advance(state, steps) {
  for (let i = 0; i < steps; i++) gameStep.stepGame(state, 1 / 60, nullInput);
}

function seedField(state, random, count) {
  for (let i = 0; i < count; i++) {
    state.entities.push(...spawnPattern(random, state.districtIndex));
  }
}

/** Stage one named scene and return the state to paint. */
export function stageShot(name, audio) {
  const random = createRandom(20261202);
  const state = createGame(20261202, audio);
  state.best = 1840;
  if (name === 'cover') {
    // Rooftop 3, Kite Hill: the spirit mid-flip between a coin arc and a kite,
    // chimneys on both lines, combo hot. The whole game in one frame.
    startRun(state);
    state.districtIndex = 2;
    state.districtDistance = 1200;
    state.score = 1240;
    state.combo = 4;
    state.bestCombo = 4;
    state.coins = 37;
    state.daring = 5;
    state.nearMisses = 3;
    state.side = 'floor';
    state.flipT = 1;
    state.y = GROUND_Y - 21;
    state.entities.push(makeChimney('floor', 620, 120));
    state.entities.push(makeChimney('ceil', 760, 96));
    state.entities.push(makeKite(560, 300, 1.2));
    state.entities.push(makeLantern(880, 0.6));
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      state.entities.push(makeCoin(420 + i * 36, 300 - Math.sin(t * Math.PI) * 46));
    }
    for (let i = 0; i < 3; i++) state.entities.push(makeCoin(700 + i * 34, GROUND_Y - 60));
    state.banner = DISTRICTS[2].banner;
    state.bannerTimer = 1.8;
    state.message = 'DARING +90';
    state.messageTimer = 1.2;
    advance(state, 12);
    state.sparks.push({ x: 170, y: state.y, life: 0.5, size: 4 });
  } else if (name === 'storm') {
    // Rooftop 5, Firework Yard: two bursts going off, a kite threading past,
    // the spirit diving for the low coin line.
    startRun(state);
    state.districtIndex = 4;
    state.districtDistance = 1900;
    state.score = 4860;
    state.combo = 5;
    state.bestCombo = 5;
    state.coins = 96;
    state.daring = 11;
    state.nearMisses = 7;
    state.shield = true;
    state.side = 'floor';
    state.flipT = 1;
    state.y = GROUND_Y - 21;
    const fw1 = makeFirework(560, 240);
    fw1.fuse = 0;
    fw1.burst = 0.12;
    const fw2 = makeFirework(780, 400);
    fw2.fuse = 0.2;
    state.entities.push(fw1, fw2);
    state.entities.push(makeKite(660, 320, 2.1));
    state.entities.push(makeChimney('ceil', 900, 110));
    for (let i = 0; i < 4; i++) state.entities.push(makeCoin(430 + i * 34, GROUND_Y - 60));
    state.banner = DISTRICTS[4].banner;
    state.bannerTimer = 1.4;
    advance(state, 8);
  } else if (name === 'charm') {
    // Rooftop 7, Tea House Row: wish magnet active, calm wind running, a
    // charm field of coins sweeping toward the spirit.
    startRun(state);
    state.districtIndex = 6;
    state.districtDistance = 900;
    state.score = 3120;
    state.combo = 3;
    state.bestCombo = 5;
    state.coins = 74;
    state.daring = 8;
    state.nearMisses = 4;
    state.magnetLeft = 6.4;
    state.calmLeft = 3.2;
    state.side = 'ceil';
    state.flipT = 1;
    state.y = CEIL_Y + 21;
    seedField(state, random, 2);
    for (let i = 0; i < 6; i++) state.entities.push(makeCoin(430 + i * 40, 260 + (i % 2) * 40));
    state.banner = DISTRICTS[6].banner;
    state.bannerTimer = 1.6;
    state.message = 'WISH MAGNET — COINS COME TO YOU';
    state.messageTimer = 1.5;
    advance(state, 10);
  } else if (name === 'end') {
    // Game over on rooftop 4: final score, stats and the named cause of death.
    startRun(state);
    state.districtIndex = 3;
    state.districtDistance = 1500;
    state.score = 2890;
    state.finalScore = 2890;
    state.coins = 61;
    state.daring = 6;
    state.nearMisses = 5;
    state.bestCombo = 4;
    state.charmsUsed = 2;
    state.lives = 0;
    state.deaths = ['a chimney clipped your flame', 'a storm kite tangled your string', 'a firework burst caught you'];
    state.screen = SCREEN_OVER;
    seedField(state, random, 1);
    advance(state, 6);
  }
  return state;
}

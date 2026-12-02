// Boot and the one loop: input is read every frame, the game advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between five screens: title, play,
// paused, game over and victory. R restarts instantly from game over or
// victory; P pauses mid-game.
//
// ?seed=N fixes the town's pattern. ?shot=cover|storm|charm|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?demo=1 runs the autopilot so a plain
// load plays itself for a few seconds.
import { BEST_KEY, MAX_FRAME, VIEW_H, VIEW_W } from './config.js';
import { createAudio } from './audio.js';
import { createGame, startRun, stepAutopilot, stepGame } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { setStepGame, stageShot } from './shots.js';

setStepGame(stepGame);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const demo = params.get('demo') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const input = createInput(canvas);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

if (shot) {
  const state = stageShot(shot, audio);
  state.best = Math.max(readBest(), state.best || 0);
  renderer.draw(state);
  renderer.draw(state);
  window.__shotReady = true;
  if (status) status.textContent = `LANTERNFLIP — staged shot: ${shot}`;
} else {
  const state = createGame(seed, audio);
  state.best = readBest();
  window.__game = state;
  if (demo) startRun(state);
  let last = performance.now();
  let bestSaved = state.best;

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    const steps = Math.max(1, Math.round(elapsed * 60));
    for (let i = 0; i < steps; i++) {
      stepGame(state, 1 / 60, input);
      if (demo) stepAutopilot(state, 1 / 60);
      input.endFrame();
    }
    if (state.score > bestSaved) {
      bestSaved = state.score;
      state.best = bestSaved;
      saveBest(bestSaved);
    }
    renderer.draw(state);
    if (status) {
      status.textContent = state.screen === 'play'
        ? `LANTERNFLIP — rooftop ${state.districtIndex + 1} — score ${state.score}`
        : `LANTERNFLIP — ${state.screen}`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

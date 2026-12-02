// LANTERNFLIP's state machine and update step: title, play, paused, game over
// and victory. One button flips gravity; the town scrolls; coins pay for risk
// and every death names its cause. All randomness comes from the seeded
// generator, so the same seed plays the same town.
import {
  CEIL_Y, CHARMS, COMBO, DISTRICTS, DISTRICT_LENGTH, GROUND_Y, PLAYER,
  PLAYER_R, PLAYER_X, VIEW_H, VIEW_W,
} from './config.js';
import { createRandom } from './random.js';
import { makeCharm, resetIds, spawnPattern } from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_VICTORY = 'victory';

export function createGame(seed, audio) {
  resetIds();
  return {
    seed,
    audio,
    random: createRandom(seed),
    screen: SCREEN_TITLE,
    score: 0,
    best: 0,
    finalScore: 0,
    lives: PLAYER.startLives,
    districtIndex: 0,
    districtDistance: 0,
    distance: 0,
    speed: DISTRICTS[0].speed,
    // The spirit: side 'floor' or 'ceil', flipT animates the crossing.
    side: 'floor',
    flipT: 1,
    flipCooldown: 0,
    y: GROUND_Y - PLAYER_R,
    invulnerable: 0,
    combo: 0,
    bestCombo: 0,
    coins: 0,
    nearMisses: 0,
    daring: 0,
    charmsUsed: 0,
    shield: false,
    calmLeft: 0,
    magnetLeft: 0,
    entities: [],
    spawnTimer: 0.6,
    banner: '',
    bannerTimer: 0,
    message: '',
    messageTimer: 0,
    deaths: [],
    time: 0,
    sparks: [],
    encore: 0,
    flash: 0,
    titleBob: 0,
  };
}

export function startRun(state) {
  const fresh = createGame(state.seed, state.audio);
  fresh.best = state.best;
  Object.assign(state, fresh);
  state.screen = SCREEN_PLAY;
  state.banner = DISTRICTS[0].banner;
  state.bannerTimer = 2.6;
  state.audio.district();
}

function districtSpeed(state) {
  const base = DISTRICTS[state.districtIndex].speed;
  return base * (1 + state.encore * 0.12) * (state.calmLeft > 0 ? 0.65 : 1);
}

function playerY(state) {
  const from = state.side === 'floor' ? CEIL_Y + PLAYER_R : GROUND_Y - PLAYER_R;
  const to = state.side === 'floor' ? GROUND_Y - PLAYER_R : CEIL_Y + PLAYER_R;
  const t = Math.min(1, state.flipT / PLAYER.flipTime);
  const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  return from + (to - from) * eased;
}

function flip(state) {
  if (state.flipCooldown > 0 || state.screen !== SCREEN_PLAY) return;
  state.side = state.side === 'floor' ? 'ceil' : 'floor';
  state.flipT = 0;
  state.flipCooldown = 0.12;
  state.audio.flip();
}

function addScore(state, base, label) {
  const mult = 1 + Math.min(state.combo, COMBO.max) - 1;
  const value = base * Math.max(1, mult);
  state.score += value;
  if (label) {
    state.message = `${label} +${value}`;
    state.messageTimer = 0.9;
  }
  return value;
}

function hit(state, reason) {
  if (state.invulnerable > 0) return;
  if (state.shield) {
    state.shield = false;
    state.invulnerable = 1.2;
    state.message = 'UMBRELLA SAVED YOU';
    state.messageTimer = 1.4;
    state.audio.hit();
    return;
  }
  state.lives -= 1;
  state.combo = 0;
  state.deaths.push(reason);
  state.invulnerable = PLAYER.invulnerable;
  state.flash = 0.35;
  state.audio.hit();
  state.message = reason.toUpperCase();
  state.messageTimer = 1.6;
  if (state.lives <= 0) {
    state.finalScore = state.score;
    state.screen = SCREEN_OVER;
    state.audio.over();
  }
}

function collectCoin(state, coin) {
  const nearHazard = state.entities.some((e) => {
    if (e.kind === 'coin' || e.kind === 'charm') return false;
    const dx = Math.abs(e.x - coin.x);
    const dy = Math.abs((e.y ?? 0) - coin.y);
    return dx < PLAYER.daringRange && dy < PLAYER.daringRange + 40;
  });
  state.coins += 1;
  state.combo = Math.min(state.combo + 1, COMBO.max);
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  if (nearHazard) {
    state.daring += 1;
    addScore(state, PLAYER.daringValue, 'DARING');
    state.audio.daring();
  } else {
    addScore(state, PLAYER.coinValue, null);
    state.audio.coin(state.combo);
  }
}

function useCharm(state, charmId) {
  state.charmsUsed += 1;
  state.audio.charm();
  if (charmId === 'umbrella') {
    state.shield = true;
    state.message = 'UMBRELLA CHARM — ONE HIT IS FREE';
  } else if (charmId === 'calm') {
    state.calmLeft = CHARMS.calm.seconds;
    state.message = 'CALM WIND — THE TOWN SLOWS';
  } else {
    state.magnetLeft = CHARMS.magnet.seconds;
    state.message = 'WISH MAGNET — COINS COME TO YOU';
  }
  state.messageTimer = 1.6;
}

function circleHitsRect(cx, cy, r, rx, ry, rw, rh) {
  const nx = Math.max(rx, Math.min(cx, rx + rw));
  const ny = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

function stepPlay(state, dt, input) {
  state.time += dt;
  state.titleBob += dt;
  const speed = districtSpeed(state);
  state.distance += speed * dt;
  state.districtDistance += speed * dt;
  state.speed = speed;

  if (state.flipCooldown > 0) state.flipCooldown -= dt;
  if (state.invulnerable > 0) state.invulnerable -= dt;
  if (state.flash > 0) state.flash -= dt;
  if (state.calmLeft > 0) state.calmLeft -= dt;
  if (state.magnetLeft > 0) state.magnetLeft -= dt;
  if (state.bannerTimer > 0) state.bannerTimer -= dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;

  if (input.flipPressed()) flip(state);
  if (state.flipT < PLAYER.flipTime) state.flipT += dt;
  state.y = playerY(state);

  // Spawn the next pattern when the timer runs out.
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    state.entities.push(...spawnPattern(state.random, state.districtIndex));
    state.spawnTimer = DISTRICTS[state.districtIndex].spawn * state.random.range(0.85, 1.15);
  }

  // Scroll, bob and fuse everything; drop what left the screen.
  const px = PLAYER_X;
  const py = state.y;
  for (const e of state.entities) {
    e.x -= speed * dt;
    if (e.kind === 'lantern') e.sway += e.swaySpeed * dt;
    if (e.kind === 'kite') {
      e.bob += e.bobSpeed * dt;
      e.x += e.drift * dt;
    }
    if (e.kind === 'firework' && e.fuse > 0) e.fuse -= dt;
    else if (e.kind === 'firework' && e.burst < 0.55) e.burst += dt;
    if (e.kind === 'coin') e.spin += dt * 4;
    if (e.kind === 'charm') e.bob += dt * 2;
    if (e.kind === 'coin' && state.magnetLeft > 0) {
      const dx = px - e.x;
      const dy = py - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 260) {
        e.x += (dx / d) * 320 * dt;
        e.y += (dy / d) * 320 * dt;
      }
    }
    // Near miss: a hazard slips past the spirit on either side, close.
    if (!e.passed && (e.kind === 'chimney' || e.kind === 'lantern' || e.kind === 'kite') && e.x < px - 30) {
      e.passed = true;
      const dy = Math.abs((e.y ?? 0) - py);
      if (dy < PLAYER_R + PLAYER.nearMissRange && state.invulnerable <= 0) {
        state.nearMisses += 1;
        addScore(state, PLAYER.nearMissValue, 'NEAR MISS');
        state.audio.nearMiss();
      }
    }
  }
  state.entities = state.entities.filter((e) => e.x > -140);

  // Collisions: coins first, then hazards.
  const keep = [];
  for (const e of state.entities) {
    let eaten = false;
    if (e.kind === 'coin') {
      const dx = e.x - px;
      const dy = e.y - py;
      if (dx * dx + dy * dy < (PLAYER_R + e.radius) * (PLAYER_R + e.radius)) {
        collectCoin(state, e);
        eaten = true;
      }
    } else if (e.kind === 'charm') {
      const dx = e.x - px;
      const dy = e.y - py;
      if (dx * dx + dy * dy < (PLAYER_R + e.radius + 6) * (PLAYER_R + e.radius + 6)) {
        useCharm(state, e.charmId);
        eaten = true;
      }
    } else if (state.invulnerable <= 0 && state.screen === SCREEN_PLAY) {
      if (e.kind === 'chimney') {
        if (circleHitsRect(px, py, PLAYER_R - 3, e.x - e.width / 2, e.y, e.width, e.height)) {
          hit(state, 'a chimney clipped your flame');
        }
      } else if (e.kind === 'lantern') {
        const lx = e.x + Math.sin(e.sway) * e.swayAmp;
        const dx = lx - px;
        const dy = e.y - py;
        if (dx * dx + dy * dy < (PLAYER_R + e.radius - 4) * (PLAYER_R + e.radius - 4)) {
          hit(state, 'a hanging lantern snuffed you out');
        }
      } else if (e.kind === 'kite') {
        const ky = e.y + Math.sin(e.bob) * e.bobAmp;
        const dx = e.x - px;
        const dy = ky - py;
        if (dx * dx + dy * dy < (PLAYER_R + e.radius - 4) * (PLAYER_R + e.radius - 4)) {
          hit(state, 'a storm kite tangled your string');
        }
      } else if (e.kind === 'firework' && e.fuse <= 0 && e.burst < 0.55) {
        const dx = e.x - px;
        const dy = e.y - py;
        const r = e.radius * Math.min(1, e.burst / 0.18);
        if (dx * dx + dy * dy < (PLAYER_R + r - 6) * (PLAYER_R + r - 6)) {
          hit(state, 'a firework burst caught you');
        }
      }
    }
    if (!eaten) keep.push(e);
  }
  state.entities = keep;

  // Sparks trail behind the spirit.
  if (state.random.next() < 0.6) {
    state.sparks.push({ x: px - 18, y: py + (state.random.next() - 0.5) * 24, life: 0.5, size: state.random.range(2, 4.5) });
  }
  for (const s of state.sparks) {
    s.x -= speed * 0.6 * dt;
    s.life -= dt;
  }
  state.sparks = state.sparks.filter((s) => s.life > 0);

  // Next rooftop when the district's length is scrolled.
  if (state.districtDistance >= DISTRICT_LENGTH) {
    state.districtDistance = 0;
    if (state.districtIndex === DISTRICTS.length - 1) {
      state.finalScore = state.score;
      state.screen = SCREEN_VICTORY;
      state.audio.victory();
    } else {
      state.districtIndex += 1;
      state.banner = DISTRICTS[state.districtIndex].banner;
      state.bannerTimer = 2.6;
      state.audio.district();
      state.score += 100;
    }
  }
}

export function stepGame(state, dt, input) {
  if (input.pressed('KeyM')) {
    const muted = state.audio.toggleMute();
    state.message = muted ? 'SOUND OFF' : 'SOUND ON';
    state.messageTimer = 1;
  }
  if (state.screen === SCREEN_TITLE) {
    state.titleBob += dt;
    state.time += dt;
    if (input.flipPressed() || input.pressed('Enter')) {
      state.audio.unlock();
      startRun(state);
    }
    return;
  }
  if (state.screen === SCREEN_PLAY) {
    if (input.pressed('KeyP') || input.pressed('Escape')) {
      state.screen = SCREEN_PAUSED;
      return;
    }
    stepPlay(state, dt, input);
    return;
  }
  if (state.screen === SCREEN_PAUSED) {
    if (input.pressed('KeyP') || input.pressed('Escape') || input.flipPressed()) {
      state.screen = SCREEN_PLAY;
    }
    return;
  }
  if (state.screen === SCREEN_OVER || state.screen === SCREEN_VICTORY) {
    state.titleBob += dt;
    if (input.pressed('KeyR') || input.flipPressed()) {
      state.audio.unlock();
      startRun(state);
    }
    return;
  }
}

/**
 * Autopilot for ?demo=1: flip when a hazard ahead sits on the spirit's side
 * and there is no safe gap, and flip toward a coin arc when the other side
 * pays. It plays badly on purpose, a demo, not a solver.
 */
export function stepAutopilot(state, dt) {
  if (state.screen !== SCREEN_PLAY) return;
  const px = PLAYER_X;
  const py = state.y;
  let threat = null;
  for (const e of state.entities) {
    if (e.kind === 'coin' || e.kind === 'charm') continue;
    if (e.x > px && e.x < px + 190) {
      const ey = e.kind === 'chimney'
        ? (e.side === 'floor' ? GROUND_Y - e.height / 2 : CEIL_Y + e.height / 2)
        : e.y;
      const onMySide = Math.abs(ey - py) < 190;
      if (onMySide && (!threat || e.x < threat.x)) threat = e;
    }
  }
  if (threat && state.flipCooldown <= 0 && state.flipT >= PLAYER.flipTime) {
    flip(state);
  }
}

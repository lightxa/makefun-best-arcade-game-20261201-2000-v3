// Everything that scrolls through the town: hazards, wish coins and charms.
// A pattern is a small seeded arrangement spawned at the right edge; the
// district's mix picks which pattern comes next, so every rooftop reads
// differently while staying fair: a coin arc never sits inside a chimney.
import { CEIL_Y, CHARMS, COIN, DISTRICTS, GROUND_Y, HAZARDS, VIEW_W } from './config.js';

let nextId = 1;

/** A chimney stands on the floor (side 'floor') or hangs from the bridge (side 'ceil'). */
export function makeChimney(side, x, height) {
  const top = side === 'floor' ? GROUND_Y - height : CEIL_Y;
  return {
    id: nextId++, kind: 'chimney', side, x, y: top, width: HAZARDS.chimney.width, height,
    passed: false, seed: Math.random(),
  };
}

/** A hanging lantern dangles from the bridge and sways. */
export function makeLantern(x, swayPhase) {
  return {
    id: nextId++, kind: 'lantern', side: 'ceil', x, y: CEIL_Y + 46,
    radius: HAZARDS.lantern.radius, sway: swayPhase, swaySpeed: 1.6, swayAmp: 14, passed: false,
  };
}

/** A storm kite drifts and bobs on the wind. */
export function makeKite(x, y, bobPhase) {
  return {
    id: nextId++, kind: 'kite', side: 'any', x, y,
    radius: HAZARDS.kite.radius, bob: bobPhase, bobSpeed: 2.2, bobAmp: 26, drift: -30, passed: false,
  };
}

/** A firework: a telegraph fuse first, then a burst. It never spawns on a running line. */
export function makeFirework(x, y) {
  return {
    id: nextId++, kind: 'firework', side: 'any', x, y,
    radius: HAZARDS.firework.radius, fuse: 0.75, burst: 0, passed: false,
  };
}

export function makeCoin(x, y) {
  return { id: nextId++, kind: 'coin', x, y, radius: COIN.radius, spin: Math.random() * 6 };
}

export function makeCharm(x, y, charmId) {
  return { id: nextId++, kind: 'charm', charmId, x, y, radius: 16, bob: Math.random() * 6 };
}

/**
 * Spawn one pattern at the right edge for the district's mix. Returns the
 * entities it made. `speed` only sets how fast they scroll; the pattern
 * itself is placed in world space, so the run is deterministic per seed.
 */
export function spawnPattern(random, districtIndex) {
  const district = DISTRICTS[districtIndex];
  const kind = random.weighted(district.mix);
  const x0 = VIEW_W + 60;
  const made = [];

  if (kind === 'chimney') {
    const side = random.next() < 0.5 ? 'floor' : 'ceil';
    const height = random.range(84, 150);
    made.push(makeChimney(side, x0, height));
    // A second chimney on the other side, offset, keeps the flip meaningful.
    if (random.next() < 0.45) {
      const other = side === 'floor' ? 'ceil' : 'floor';
      made.push(makeChimney(other, x0 + random.range(150, 220), random.range(84, 140)));
    }
    // A coin trail over the gap rewards the flip that clears it.
    const gapY = side === 'floor' ? GROUND_Y - 120 : CEIL_Y + 120;
    for (let i = 0; i < 3; i++) made.push(makeCoin(x0 + 40 + i * 34, gapY));
  } else if (kind === 'lantern') {
    const count = random.int(2, 3);
    for (let i = 0; i < count; i++) made.push(makeLantern(x0 + i * 110, random.range(0, 6)));
    if (random.next() < 0.5) {
      for (let i = 0; i < 3; i++) made.push(makeCoin(x0 + 60 + i * 34, GROUND_Y - 60));
    }
  } else if (kind === 'kite') {
    const count = random.int(1, 2);
    for (let i = 0; i < count; i++) {
      const y = random.range(190, 460);
      made.push(makeKite(x0 + i * 170, y, random.range(0, 6)));
    }
    // Coins arc under the kite: the daring line runs right past it.
    const ky = made[0].y;
    for (let i = 0; i < 4; i++) {
      const t = i / 3;
      made.push(makeCoin(x0 + 30 + i * 36, ky + 84 - Math.sin(t * Math.PI) * 40));
    }
  } else if (kind === 'firework') {
    const y = random.next() < 0.5 ? 240 : 400;
    made.push(makeFirework(x0, y));
    if (random.next() < 0.5) made.push(makeFirework(x0 + 190, y === 240 ? 400 : 240));
    for (let i = 0; i < 3; i++) made.push(makeCoin(x0 + 90 + i * 34, y === 240 ? GROUND_Y - 60 : CEIL_Y + 60));
  } else {
    // Coin arc: a full smile of coins, high or low, worth a flip.
    const low = random.next() < 0.5;
    const baseY = low ? GROUND_Y - 70 : CEIL_Y + 70;
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      made.push(makeCoin(x0 + i * 36, baseY - Math.sin(t * Math.PI) * 46));
    }
    // A golden kite sometimes carries a charm above the arc.
    if (random.next() < 0.35) {
      const charmId = random.pick(Object.keys(CHARMS));
      made.push(makeCharm(x0 + 90, low ? CEIL_Y + 90 : GROUND_Y - 90, charmId));
    }
  }
  return made;
}

/** Reset the entity id counter for a fresh run (keeps staged shots stable). */
export function resetIds() {
  nextId = 1;
}

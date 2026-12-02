// LANTERNFLIP: every tuning number, colour and rooftop in one place. The
// playfield is a fixed 960x640 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. A paper lantern spirit
// runs across the rooftops of a night festival town and flips gravity with one
// button: rooftops below, sky-bridges above. Nine rooftops, one per district.

export const VIEW_W = 960;
export const VIEW_H = 640;

/** Seconds a slow frame may catch up on; a longer stall is dropped. */
export const MAX_FRAME = 0.25;

/** The two running lines: rooftop tops and the underside of the sky-bridges. */
export const GROUND_Y = 540;
export const CEIL_Y = 108;

/** The spirit's fixed horizontal spot; the town scrolls past it. */
export const PLAYER_X = 200;
export const PLAYER_R = 21;

export const PLAYER = {
  startLives: 3,
  maxLives: 3,
  flipTime: 0.18,
  invulnerable: 1.8,
  coinValue: 10,
  daringValue: 30,
  daringRange: 100,
  nearMissValue: 15,
  nearMissRange: 64,
};

/** Combo: coins without taking a hit raise the multiplier, one step a coin, to x5. */
export const COMBO = { step: 1, max: 5 };

/** A district lasts this many scrolled pixels before the next rooftop opens. */
export const DISTRICT_LENGTH = 2600;

/** Charms dropped by golden kites: they work the moment the spirit touches them. */
export const CHARMS = {
  umbrella: { label: 'UMBRELLA', seconds: 0, blurb: 'one hit bounces off' },
  calm: { label: 'CALM WIND', seconds: 6, blurb: 'the town slows by 35%' },
  magnet: { label: 'WISH MAGNET', seconds: 8, blurb: 'coins drift to you' },
};

/** Hazards, by kind: size, colour and what the death line says. */
export const HAZARDS = {
  chimney: { width: 46, color: '#2a1e3f', trim: '#ff5d8f', death: 'a chimney clipped your flame' },
  lantern: { radius: 17, color: '#ff5d8f', trim: '#ffd166', death: 'a hanging lantern snuffed you out' },
  kite: { radius: 20, color: '#8ecae6', trim: '#eef1f5', death: 'a storm kite tangled your string' },
  firework: { radius: 68, color: '#ff9f43', trim: '#ffe066', death: 'a firework burst caught you' },
};

export const COIN = { radius: 10, color: '#ffd166', core: '#fff3c4' };

/**
 * The nine rooftops of the festival, in the order the run visits them. Each
 * names its place, its sky and roof colours, how fast the town scrolls, how
 * often patterns arrive, and which hazards share the night. Rooftop 9 is the
 * Moon Palace; after it the festival loops faster, an Encore.
 */
export const DISTRICTS = [
  {
    name: 'PAPER GATE', place: 'Paper Gate, festival entrance', speed: 240, spawn: 1.15,
    sky: '#1b1440', skyline: '#241a52', roof: '#120d2e', accent: '#ffd166',
    mix: { chimney: 0.55, lantern: 0.15, kite: 0.15, firework: 0.0, coin: 0.15 },
    banner: 'Paper Gate — learn the flip. Space or click.',
  },
  {
    name: 'NOODLE LANE', place: 'Noodle Lane, steam and neon', speed: 258, spawn: 1.08,
    sky: '#33122e', skyline: '#45203e', roof: '#1d0c1a', accent: '#ff7b6b',
    mix: { chimney: 0.45, lantern: 0.25, kite: 0.15, firework: 0.0, coin: 0.15 },
    banner: 'Noodle Lane — chimneys on both sides now.',
  },
  {
    name: 'KITE HILL', place: 'Kite Hill, where the wind lives', speed: 276, spawn: 1.02,
    sky: '#0e2a3d', skyline: '#17394f', roof: '#0a1c28', accent: '#8ecae6',
    mix: { chimney: 0.35, lantern: 0.2, kite: 0.3, firework: 0.0, coin: 0.15 },
    banner: 'Kite Hill — storm kites ride the wind.',
  },
  {
    name: 'LANTERN ROW', place: 'Lantern Row, a thousand lights', speed: 294, spawn: 0.96,
    sky: '#3a1c17', skyline: '#4d271f', roof: '#220f0c', accent: '#ff9f43',
    mix: { chimney: 0.3, lantern: 0.35, kite: 0.2, firework: 0.0, coin: 0.15 },
    banner: 'Lantern Row — the hanging lanterns bite.',
  },
  {
    name: 'FIREWORK YARD', place: 'Firework Yard, sparks at midnight', speed: 312, spawn: 0.9,
    sky: '#2b1040', skyline: '#3d1a58', roof: '#180a2a', accent: '#ff5d8f',
    mix: { chimney: 0.25, lantern: 0.2, kite: 0.2, firework: 0.2, coin: 0.15 },
    banner: 'Firework Yard — watch the fuse, then the burst.',
  },
  {
    name: 'RIVER BRIDGE', place: 'River Bridge, lights on the water', speed: 330, spawn: 0.86,
    sky: '#0f2a2e', skyline: '#173d42', roof: '#0a1c1e', accent: '#7ee0c3',
    mix: { chimney: 0.3, lantern: 0.25, kite: 0.25, firework: 0.1, coin: 0.1 },
    banner: 'River Bridge — the town runs faster now.',
  },
  {
    name: 'TEA HOUSE ROW', place: 'Tea House Row, quiet roofs', speed: 348, spawn: 0.82,
    sky: '#241a3a', skyline: '#332650', roof: '#140e26', accent: '#e0aaff',
    mix: { chimney: 0.25, lantern: 0.3, kite: 0.2, firework: 0.15, coin: 0.1 },
    banner: 'Tea House Row — patterns tighten, stay sharp.',
  },
  {
    name: 'STORM TERRACE', place: 'Storm Terrace, wind at the edge', speed: 366, spawn: 0.78,
    sky: '#101d33', skyline: '#1a2c4a', roof: '#0a1226', accent: '#4fc3f7',
    mix: { chimney: 0.2, lantern: 0.25, kite: 0.3, firework: 0.15, coin: 0.1 },
    banner: 'Storm Terrace — kites everywhere. Flip early.',
  },
  {
    name: 'MOON PALACE', place: 'Moon Palace, the last rooftop', speed: 384, spawn: 0.74,
    sky: '#1d0f2e', skyline: '#2c1747', roof: '#120a20', accent: '#ffe066',
    mix: { chimney: 0.2, lantern: 0.2, kite: 0.25, firework: 0.25, coin: 0.1 },
    banner: 'Moon Palace — finish the festival.',
  },
];

export const PALETTE = {
  text: '#f6ead8',
  muted: '#b9a8d8',
  danger: '#ff5d8f',
  gold: '#ffd166',
  panel: '#171029',
  star: '#fff8e0',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lanternflip-best';

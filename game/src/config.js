// Lantern Cup — Pocket Soccer. Every tuning number in one place.
// The world is a fixed 1280x720 logical canvas; the renderer scales it to the window.

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;

/** The pitch rectangle inside the canvas (the HUD band sits above it). */
export const PITCH = { x: 90, y: 92, width: 1100, height: 580 };
export const GOAL = { width: 14, mouth: 150, depth: 34 };

export const MATCH = { seconds: 180, goalFreeze: 2.6, kickoffFreeze: 0.9 };

export const BALL = { radius: 9, friction: 0.55, maxSpeed: 980, dribble: 26 };

export const PLAYER = {
  radius: 15,
  speed: 238,
  sprint: 318,
  aiSpeed: 224,
  gkSpeed: 265,
  reach: 30,
  kickCooldown: 0.32,
  tackleCooldown: 0.9,
};

export const TEAMS = [
  {
    name: 'Ember Foxes',
    short: 'FOX',
    kit: '#e8542f',
    kitDark: '#b23318',
    trim: '#ffd23e',
    skin: '#f2c79b',
    attack: 1,
  },
  {
    name: 'Tide Otters',
    short: 'OTT',
    kit: '#1f7fa8',
    kitDark: '#125a7a',
    trim: '#eaf6ff',
    skin: '#c98d64',
    attack: -1,
  },
];

/** Formation spots as fractions of pitch width/height, for the team attacking right. */
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.50 },
  { role: 'DF', x: 0.24, y: 0.28 },
  { role: 'DF', x: 0.24, y: 0.72 },
  { role: 'MF', x: 0.45, y: 0.50 },
  { role: 'FW', x: 0.68, y: 0.42 },
];

export const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

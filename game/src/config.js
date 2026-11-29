// Dustup Duel — stage and fighter tuning.
// One shared place for every number the match rules and the fighters agree on:
// the rooftop floor, the stage walls, round length, and each fighter's move data.

export const STAGE = {
  width: 1280,
  height: 720,
  floorY: 618,          // y of the rooftop surface (fighters' feet rest here)
  minX: 70,             // left wall of the rooftop
  maxX: 1210,           // right wall of the rooftop
  gravity: 2400,        // px / s^2 pulling fighters down
  roundSeconds: 60,     // a round lasts one minute
  roundsToWin: 2,       // first to two round wins takes the match
  maxHealth: 100,
};

export const MOVES = {
  punch:   { damage: 6,  startup: 0.07, active: 0.09, recover: 0.16, range: 64, push: 130 },
  kick:    { damage: 10, startup: 0.12, active: 0.10, recover: 0.26, range: 82, push: 240 },
  special: { damage: 9,  cooldown: 0.85, projectileSpeed: 560 },
};

// Ember, the Rooftop Brawler — warm reds and oranges, a touch slower on foot,
// a touch higher on the jump.
export const EMBER = {
  name: 'EMBER',
  title: 'The Rooftop Brawler',
  body: '#e8442e',
  dark: '#8f1f12',
  light: '#ff9a52',
  accent: '#ffc53d',
  skin: '#f2c79b',
  walkSpeed: 305,
  jumpVelocity: 905,
  homeX: 380,
};

// Frost, the Icebox Kid — cold blues, a step quicker, a slightly lower hop.
export const FROST = {
  name: 'FROST',
  title: 'The Icebox Kid',
  body: '#2e7fd6',
  dark: '#123a6e',
  light: '#7cc4ff',
  accent: '#bfe9ff',
  skin: '#e8d3b3',
  walkSpeed: 320,
  jumpVelocity: 880,
  homeX: 900,
};

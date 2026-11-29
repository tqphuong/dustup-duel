// Dustup Duel — staged screenshot scenes.
// Each scene builds a frozen match state for one screenshot; main.js reads the
// `shot` query param, calls makeFighters() plus the matching stager, and then
// only draws (the `staged` flag freezes the frame loop).

import { EMBER, FROST, STAGE } from './config.js';
import { Fighter } from './fighter.js';

export function makeFighters() {
  return { p1: new Fighter(EMBER, 'p1'), p2: new Fighter(FROST, 'p2') };
}

function baseState(p1, p2) {
  return {
    screen: 'fight',
    staged: true,
    round: 1,
    timer: 60,
    ghost1: p1.health,
    ghost2: p2.health,
    bannerT: 0,
    endBanner: '',
    endSub: '',
    projectiles: [],
    effects: [],
    p1,
    p2,
  };
}

function stageTitle(p1, p2) {
  const s = baseState(p1, p2);
  s.screen = 'title';
  s.timer = 60;
  return s;
}

function stageFight(p1, p2) {
  const s = baseState(p1, p2);
  p1.x = 600; p2.x = 668;                 // nose to nose
  p1.facing = 1; p2.facing = -1;
  p1.state = 'attack'; p1.attackKind = 'punch';
  p1.stateT = 0.07 + 0.045;               // inside the punch active window
  p2.state = 'hit'; p2.stateT = 0.12;
  p1.health = 82; s.ghost1 = 90;
  p2.health = 57; s.ghost2 = 71;
  s.timer = 43;
  s.effects = [{ kind: 'spark', x: 664, y: STAGE.floorY - 78, t: 0.06 }];
  return s;
}

function stageClash(p1, p2) {
  const s = baseState(p1, p2);
  p1.x = 260; p2.x = 1020;
  p1.facing = 1; p2.facing = -1;
  p1.state = 'attack'; p1.attackKind = 'special'; p1.stateT = 0.15;
  p2.state = 'attack'; p2.attackKind = 'special'; p2.stateT = 0.15;
  p1.health = 91; s.ghost1 = 91;
  p2.health = 88; s.ghost2 = 88;
  s.timer = 37;
  s.projectiles = [
    { kind: 'fire', x: 560, y: STAGE.floorY - 110, vx: 560, owner: p1 },
    { kind: 'ice', x: 720, y: STAGE.floorY - 110, vx: -560, owner: p2 },
  ];
  return s;
}

function stageKo(p1, p2) {
  const s = baseState(p1, p2);
  s.screen = 'roundEnd';
  p1.x = 560; p2.x = 700;
  p1.facing = 1; p2.facing = -1;
  p1.state = 'win'; p1.stateT = 0.8;
  p2.state = 'ko'; p2.stateT = 0.5;
  p2.health = 0; s.ghost2 = 0;
  p1.health = 34; s.ghost1 = 34;
  s.timer = 18;
  s.endBanner = 'K.O.!';
  s.endSub = 'EMBER takes the round';
  s.bannerT = 0.5;
  return s;
}

export const SHOTS = { title: stageTitle, fight: stageFight, clash: stageClash, ko: stageKo };

export function stageShot(name) {
  const { p1, p2 } = makeFighters();
  const build = SHOTS[name];
  if (!build) return null;
  return build(p1, p2);
}

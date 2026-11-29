// Dustup Duel — match flow.
// Screens: title -> intro (ROUND n, then FIGHT!) -> fight -> roundEnd ->
// next intro or matchEnd -> rematch. During fight the timer runs, both
// fighters update from their controls, strikes resolve once per attack,
// projectiles fly, hit and cancel, and ghost health eases toward real health.
// Exposes the live state as window.__dustup for playtests and screenshots.

import { MOVES, STAGE } from './config.js';
import { Fighter, separate } from './fighter.js';
import { p1 as p1Controls, p2 as p2Controls, endFrame, installInput, startPressed } from './input.js';
import { sfx, musicTick, unlockAudio } from './audio.js';
import { draw } from './render.js';
import { makeFighters, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

let state;

function freshState() {
  const { p1, p2 } = makeFighters();
  return {
    screen: 'title',
    staged: false,
    round: 1,
    timer: STAGE.roundSeconds,
    ghost1: STAGE.maxHealth,
    ghost2: STAGE.maxHealth,
    bannerT: 0,
    endBanner: '',
    endSub: '',
    projectiles: [],
    effects: [],
    time: 0,
    p1,
    p2,
  };
}

function startRound() {
  state.p1.reset();
  state.p2.reset();
  state.timer = STAGE.roundSeconds;
  state.ghost1 = STAGE.maxHealth;
  state.ghost2 = STAGE.maxHealth;
  state.projectiles = [];
  state.effects = [];
  state.screen = 'intro';
  state.bannerT = 0;
  sfx.round();
}

function endRound(winner, how) {
  state.screen = 'roundEnd';
  state.bannerT = 0;
  if (how === 'ko') {
    state.endBanner = 'K.O.!';
    sfx.ko();
  } else {
    state.endBanner = 'TIME!';
    sfx.blip();
  }
  if (winner) {
    winner.roundsWon += 1;
    state.endSub = `${winner.def.name} takes the round`;
    const loser = winner === state.p1 ? state.p2 : state.p1;
    if (how === 'ko') { loser.state = 'ko'; loser.stateT = 0; }
    if (winner.state !== 'ko') { winner.state = 'win'; winner.stateT = 0; }
  } else {
    state.endSub = 'A draw — nobody takes the round';
  }
}

function strikeHits(attacker, defender) {
  const pt = attacker.strikePoint();
  if (!pt) return false;
  // The strike lands if the defender's body is within reach of the strike point.
  const dx = Math.abs(defender.x - pt.x);
  const withinBody = pt.y > defender.y - 165 && pt.y < defender.y + 4;
  return dx < 48 && withinBody;
}

function resolveStrikes() {
  for (const [atk, def] of [[state.p1, state.p2], [state.p2, state.p1]]) {
    if (atk.state !== 'attack' || atk.attackHit || !atk.attackKind) continue;
    const move = MOVES[atk.attackKind];
    if (!move || !strikeHits(atk, def)) continue; // specials never reach here
    atk.attackHit = true;
    const dir = def.x >= atk.x ? 1 : -1;
    const result = def.takeHit(move.damage, move.push, dir);
    if (result === 'blocked') sfx.block();
    else if (atk.attackKind === 'kick') sfx.kick();
    else sfx.hit();
    state.effects.push({ kind: 'spark', x: atk.x + dir * move.range, y: def.y - 78, t: 0 });
    if (result === 'ko') endRound(atk, 'ko');
  }
}

function updateProjectiles(dt) {
  const list = state.projectiles;
  for (const pr of list) pr.x += pr.vx * dt;
  // Opposing projectiles cancel each other on contact.
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.kind === b.kind) continue;
      if (Math.abs(a.x - b.x) < 26 && Math.abs(a.y - b.y) < 40) {
        state.effects.push({ kind: 'spark', x: (a.x + b.x) / 2, y: a.y, t: 0 });
        sfx.burst();
        list.splice(j, 1);
        list.splice(i, 1);
        i = -1;
        break;
      }
    }
  }
  // Hits: not the owner; a blocking defender takes chip damage.
  for (let i = list.length - 1; i >= 0; i--) {
    const pr = list[i];
    const foe = pr.owner === state.p1 ? state.p2 : state.p1;
    if (Math.abs(pr.x - foe.x) < 40 && pr.y > foe.y - 165 && pr.y < foe.y + 4 && foe.state !== 'ko') {
      const dir = foe.x >= pr.x ? 1 : -1;
      const result = foe.takeHit(MOVES.special.damage, 160, dir);
      if (result === 'blocked') sfx.block();
      else sfx.hit();
      state.effects.push({ kind: 'spark', x: pr.x, y: pr.y, t: 0 });
      if (result === 'ko') endRound(pr.owner, 'ko');
      list.splice(i, 1);
    } else if (pr.x < -40 || pr.x > 1320) {
      list.splice(i, 1);
    }
  }
}

function update(dt) {
  state.time += dt;
  const events = [];

  if (state.screen === 'title') {
    if (startPressed()) {
      unlockAudio();
      state.p1.roundsWon = 0;
      state.p2.roundsWon = 0;
      state.round = 1;
      startRound();
    }
  } else if (state.screen === 'intro') {
    state.bannerT += dt;
    if (state.bannerT >= 1.6) {
      state.screen = 'fight';
      sfx.fight();
    }
  } else if (state.screen === 'fight') {
    state.timer -= dt;
    state.p1.update(dt, p1Controls(), state.p2, events);
    state.p2.update(dt, p2Controls(), state.p1, events);
    separate(state.p1, state.p2);
    resolveStrikes();
    updateProjectiles(dt);
    // Ghost health drains toward real health after a short delay.
    state.ghost1 += (state.p1.health - state.ghost1) * Math.min(1, dt * 1.6);
    state.ghost2 += (state.p2.health - state.ghost2) * Math.min(1, dt * 1.6);
    if (state.timer <= 0 && state.screen === 'fight') {
      state.timer = 0;
      if (state.p1.health === state.p2.health) endRound(null, 'time');
      else endRound(state.p1.health > state.p2.health ? state.p1 : state.p2, 'time');
    }
    musicTick(state.time, true);
  } else if (state.screen === 'roundEnd') {
    state.bannerT += dt;
    state.p1.update(dt, { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, state.p2, events);
    state.p2.update(dt, { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, state.p1, events);
    if (state.bannerT >= 2.4) {
      if (state.p1.roundsWon >= STAGE.roundsToWin || state.p2.roundsWon >= STAGE.roundsToWin) {
        state.screen = 'matchEnd';
      } else {
        state.round += 1;
        startRound();
      }
    }
  } else if (state.screen === 'matchEnd') {
    if (startPressed()) {
      unlockAudio();
      state.p1.roundsWon = 0;
      state.p2.roundsWon = 0;
      state.round = 1;
      startRound();
    }
  }

  // Turn fighter events into effects and sounds.
  for (const e of events) {
    if (e.type === 'dust') state.effects.push({ kind: 'dust', x: e.x, y: e.y, t: 0 });
    else if (e.type === 'swing') sfx.swing();
    else if (e.type === 'cast') {
      sfx.cast();
      const f = e.fighter;
      state.projectiles.push({
        kind: f.side === 'p1' ? 'fire' : 'ice',
        x: f.x + f.facing * 56,
        y: f.y - 96,
        vx: f.facing * MOVES.special.projectileSpeed,
        owner: f,
      });
    }
  }
  for (const e of state.effects) e.t += dt;
  state.effects = state.effects.filter((e) => e.t < 0.6);
  endFrame();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.staged) update(dt);
  draw(ctx, state, state.time);
  requestAnimationFrame(frame);
}

if (shotName) {
  state = stageShot(shotName) ?? freshState();
  state.time = 0;
} else {
  state = freshState();
}
installInput();
window.__dustup = state;
requestAnimationFrame(frame);

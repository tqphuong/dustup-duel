// Dustup Duel — the Fighter state machine.
// A fighter is a small state machine with position, velocity, health and a move
// clock. The update step is split into clear phases: pick a state from the
// controls (only when free), run the physics, then tick the state timer.
// Attacks are frame-timed: a strike is only live inside its active window.

import { MOVES, STAGE } from './config.js';

const FREE = new Set(['idle', 'walk', 'jump']);

export class Fighter {
  constructor(def, side) {
    this.def = def;                 // EMBER or FROST definition from config.js
    this.side = side;               // 'p1' or 'p2'
    this.x = def.homeX;             // feet position, px
    this.y = STAGE.floorY;
    this.vx = 0;
    this.vy = 0;
    this.facing = side === 'p1' ? 1 : -1;
    this.health = STAGE.maxHealth;
    this.state = 'idle';
    this.stateT = 0;                // seconds spent in the current state
    this.attackKind = null;         // 'punch' | 'kick' | 'special' while attacking
    this.attackHit = false;         // whether this strike has already connected
    this.specialCd = 0;             // seconds until the projectile move is ready
    this.blocking = false;
    this.walkPhase = 0;             // walk-cycle animation clock
    this.roundsWon = 0;
    this.homeX = def.homeX;
  }

  get grounded() { return this.y >= STAGE.floorY - 0.5; }
  get alive() { return this.health > 0; }

  reset() {
    this.x = this.homeX;
    this.y = STAGE.floorY;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.side === 'p1' ? 1 : -1;
    this.health = STAGE.maxHealth;
    this.state = 'idle';
    this.stateT = 0;
    this.attackKind = null;
    this.attackHit = false;
    this.specialCd = 0;
    this.blocking = false;
  }

  // Begin an attack: stop dead, remember the kind, restart the state clock.
  startAttack(kind, events) {
    this.vx = 0;
    this.attackKind = kind;
    this.attackHit = false;
    this.state = 'attack';
    this.stateT = 0;
    if (kind !== 'special') events.push({ type: 'swing', kind });
  }

  update(dt, ctrl, foe, events) {
    this.stateT += dt;
    if (this.specialCd > 0) this.specialCd -= dt;

    const free = FREE.has(this.state);
    if (free && this.alive) {
      // Face the opponent while standing on the rooftop.
      if (this.grounded) this.facing = foe.x >= this.x ? 1 : -1;

      const wantLeft = ctrl.left ? -1 : 0;
      const wantRight = ctrl.right ? 1 : 0;
      const move = wantLeft + wantRight;

      if (ctrl.punch) {
        this.startAttack('punch', events);
      } else if (ctrl.kick) {
        this.startAttack('kick', events);
      } else if (ctrl.special && this.specialCd <= 0 && this.grounded) {
        this.specialCd = MOVES.special.cooldown;
        this.startAttack('special', events);
        events.push({ type: 'cast', fighter: this });
      } else if (ctrl.jump && this.grounded) {
        this.vy = -this.def.jumpVelocity;
        this.state = 'jump';
        this.stateT = 0;
      } else if (ctrl.block && this.grounded) {
        this.state = 'block';
        this.stateT = 0;
        this.blocking = true;
        this.vx = 0;
      } else if (move !== 0) {
        this.vx = move * this.def.walkSpeed;
        this.state = this.grounded ? 'walk' : 'jump';
        this.walkPhase += dt * 11;
      } else {
        this.vx = 0;
        if (this.grounded) this.state = 'idle';
      }
      // NOTE: the branch above may have just started an attack; nothing below
      // in this update rewrites the state again, so the fresh attack survives.
    } else if (this.state === 'block') {
      // Blocking lasts exactly as long as the block key is held.
      this.blocking = ctrl.block && this.grounded;
      if (!this.blocking) {
        this.state = 'idle';
        this.stateT = 0;
      }
    } else if (this.state === 'attack') {
      // A special is a 0.3 s cast; punches and kicks run their full frame data.
      const total = this.attackKind === 'special'
        ? 0.3
        : MOVES[this.attackKind].startup + MOVES[this.attackKind].active + MOVES[this.attackKind].recover;
      if (this.stateT >= total) {
        this.state = this.grounded ? 'idle' : 'jump';
        this.stateT = 0;
        this.attackKind = null;
      }
    } else if (this.state === 'hit') {
      if (this.stateT >= 0.34) {
        this.state = this.grounded ? 'idle' : 'jump';
        this.stateT = 0;
      }
    }

    // --- physics ---
    this.vy += STAGE.gravity * dt;
    const wasFalling = this.vy;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y >= STAGE.floorY) {
      if (wasFalling > 620 && this.state !== 'ko') events.push({ type: 'dust', x: this.x, y: STAGE.floorY });
      this.y = STAGE.floorY;
      this.vy = 0;
      if (this.state === 'jump') {
        this.state = 'idle';
        this.stateT = 0;
      }
    }
    // Knockback decays fast so a hit shoves but never slides forever.
    if (this.state === 'hit' && this.grounded) this.vx *= Math.pow(0.0001, dt);
    this.x = Math.max(STAGE.minX, Math.min(STAGE.maxX, this.x));
  }

  // Where the fist or foot is right now, or null when no strike is live.
  // Specials have no move-table entry and never strike — they cast instead.
  strikePoint() {
    if (this.state !== 'attack' || !this.attackKind) return null;
    // Specials never strike — they cast a projectile instead, and they have
    // no entry in the move table's frame data.
    if (this.attackKind === 'special') return null;
    const move = MOVES[this.attackKind];
    if (!move) return null;
    const t = this.stateT;
    if (t < move.startup || t > move.startup + move.active) return null;
    const height = this.attackKind === 'punch' ? 78 : 26;
    return { x: this.x + this.facing * move.range, y: this.y - height };
  }

  // Returns 'blocked', 'hit' or 'ko'.
  takeHit(damage, push, dir) {
    if (this.blocking && this.grounded && this.state !== 'ko') {
      this.health = Math.max(0, this.health - 1); // chip damage
      this.x += dir * 26;
      this.state = 'block';
      this.stateT = 0;
      return 'blocked';
    }
    this.health = Math.max(0, this.health - damage);
    if (this.health <= 0) {
      this.state = 'ko';
      this.stateT = 0;
      this.vx = 0;
      return 'ko';
    }
    this.vx = dir * push;
    if (!this.grounded) this.vy = -260; // popped up a little when hit mid-air
    this.state = 'hit';
    this.stateT = 0;
    this.blocking = false;
    return 'hit';
  }
}

// Push two overlapping fighters apart so they cannot stand inside each other.
// A knocked-out fighter is never moved.
export function separate(a, b) {
  const dy = Math.abs(a.y - b.y);
  if (dy > 90) return;
  const gap = b.x - a.x;
  const minGap = 44;
  if (Math.abs(gap) >= minGap) return;
  const push = (minGap - Math.abs(gap)) / 2;
  const dir = gap >= 0 ? 1 : -1;
  if (a.state !== 'ko') a.x -= dir * push;
  if (b.state !== 'ko') b.x += dir * push;
  a.x = Math.max(STAGE.minX, Math.min(STAGE.maxX, a.x));
  b.x = Math.max(STAGE.minX, Math.min(STAGE.maxX, b.x));
}

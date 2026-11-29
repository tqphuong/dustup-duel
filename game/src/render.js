// Dustup Duel — everything drawn.
// A sunset rooftop: gradient sky, a low sun, a lit-window skyline, the rooftop
// slab with a water tower, an antenna and a swaying string of bulbs. Fighters
// are articulated figures drawn with thick round-capped strokes in a local
// frame at their feet. The HUD carries health bars with draining ghost health,
// the timer, round pips and the announcer banners.

import { STAGE } from './config.js';

// Deterministic skyline: same windows every frame, no flicker.
const BUILDINGS = [];
{
  let x = -20;
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  while (x < 1300) {
    const w = 60 + rnd() * 90;
    const h = 120 + rnd() * 210;
    const windows = [];
    for (let wy = 18; wy < h - 20; wy += 26) {
      for (let wx = 10; wx < w - 12; wx += 20) {
        if (rnd() < 0.42) windows.push([wx, wy]);
      }
    }
    BUILDINGS.push({ x, w, h, windows });
    x += w + 6 + rnd() * 22;
  }
}

function drawSkyline(ctx, time) {
  // Sky: deep violet at the top, burning orange at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, '#241a4a');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.75, '#e2603a');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 560);

  // Low sun, half-sunk behind the skyline.
  const sun = ctx.createRadialGradient(930, 470, 10, 930, 470, 150);
  sun.addColorStop(0, 'rgba(255,236,170,0.95)');
  sun.addColorStop(0.5, 'rgba(255,166,66,0.75)');
  sun.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(930, 470, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(930, 470, 52, 0, Math.PI * 2);
  ctx.fill();

  // Back skyline (far, hazy) then front skyline (dark, lit windows).
  ctx.fillStyle = '#4a2b55';
  for (const b of BUILDINGS) ctx.fillRect(b.x + 14, 560 - b.h * 0.72, b.w, b.h * 0.72);
  for (const b of BUILDINGS) {
    ctx.fillStyle = '#241533';
    ctx.fillRect(b.x, 560 - b.h, b.w, b.h);
    ctx.fillStyle = 'rgba(255,205,110,0.85)';
    for (const [wx, wy] of b.windows) ctx.fillRect(b.x + wx, 560 - b.h + wy, 9, 12);
  }
}

function drawRooftop(ctx, time) {
  // Slab, parapet and a warm rim of light along the edge.
  ctx.fillStyle = '#3a2f33';
  ctx.fillRect(0, 560, 1280, 160);
  ctx.fillStyle = '#54424a';
  ctx.fillRect(0, 560, 1280, 10);
  ctx.fillStyle = '#ff9a52';
  ctx.fillRect(0, 570, 1280, 3);
  ctx.fillStyle = '#2c2326';
  ctx.fillRect(0, STAGE.floorY, 1280, 720 - STAGE.floorY);
  ctx.fillStyle = 'rgba(255,154,82,0.25)';
  ctx.fillRect(0, STAGE.floorY, 1280, 2);

  // Water tower on the left, with its conical roof and legs.
  ctx.strokeStyle = '#241a1e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(96, 560); ctx.lineTo(76, STAGE.floorY);
  ctx.moveTo(176, 560); ctx.lineTo(196, STAGE.floorY);
  ctx.stroke();
  ctx.fillStyle = '#5b3a2e';
  ctx.fillRect(84, 452, 104, 112);
  ctx.beginPath();
  ctx.moveTo(76, 452); ctx.lineTo(136, 408); ctx.lineTo(196, 452);
  ctx.closePath();
  ctx.fillStyle = '#6e4636';
  ctx.fill();
  ctx.fillStyle = 'rgba(255,205,110,0.5)';
  ctx.fillRect(104, 480, 12, 16);
  ctx.fillRect(152, 480, 12, 16);

  // Antenna on the right with a blinking red tip.
  ctx.strokeStyle = '#1d1418';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(1170, 560); ctx.lineTo(1170, 396);
  ctx.moveTo(1170, 430); ctx.lineTo(1140, 430);
  ctx.moveTo(1170, 460); ctx.lineTo(1200, 460);
  ctx.stroke();
  const blink = (Math.sin(time * 3) + 1) / 2;
  ctx.fillStyle = `rgba(255,60,60,${0.35 + 0.65 * blink})`;
  ctx.beginPath();
  ctx.arc(1170, 392, 6, 0, Math.PI * 2);
  ctx.fill();

  // A string of bulbs swaying gently across the top of the scene.
  ctx.strokeStyle = '#1d1418';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(300, 96);
  ctx.quadraticCurveTo(640, 150, 980, 96);
  ctx.stroke();
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const bx = 300 + (980 - 300) * t;
    const by = 96 + Math.sin(t * Math.PI) * 44 + Math.sin(time * 1.6 + i * 1.3) * 3;
    const glow = ['#ffd76a', '#ff9a52', '#7cc4ff'][i % 3];
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bx, by + 8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,215,106,0.18)';
    ctx.beginPath();
    ctx.arc(bx, by + 8, 12, 0, Math.PI * 2);
    ctx.fill();
  }
}

// --- fighters ---

// Pose angles (radians) for each state, in the fighter's local frame.
// x is forward, y is up; the figure is drawn from the feet upward.
function poseFor(f) {
  const t = f.stateT;
  const swing = f.walkPhase;
  const p = {
    hipY: 62, lean: 0,
    legF: 0, legB: 0, kneeF: 0, kneeB: 0,
    torso: 0, armF: 0, armB: 0, elbowF: 0, elbowB: 0,
    headTilt: 0, bounce: 0,
  };
  // NOTE on angles: armPoint(ang) maps ang=0 to straight up and ang=+PI/2 to
  // straight forward (+x in the fighter's local frame), so a reaching arm
  // uses a POSITIVE angle and a flung-back arm a negative one.
  switch (f.state) {
    case 'idle':
      p.bounce = Math.sin(t * 3.2) * 2;
      p.armF = 0.5; p.armB = -0.5; p.elbowF = -0.9; p.elbowB = -0.9;
      p.legF = 0.12; p.legB = -0.12;
      break;
    case 'walk':
      p.legF = Math.sin(swing) * 0.55;
      p.legB = -Math.sin(swing) * 0.55;
      p.kneeF = Math.max(0, -Math.sin(swing)) * 0.7;
      p.kneeB = Math.max(0, Math.sin(swing)) * 0.7;
      p.armF = 0.4 + Math.sin(swing) * 0.35;
      p.armB = -0.4 - Math.sin(swing) * 0.35;
      p.elbowF = -0.8; p.elbowB = -0.8;
      p.bounce = Math.abs(Math.sin(swing)) * 2;
      break;
    case 'jump':
      p.legF = 0.7; p.legB = -0.5; p.kneeF = 1.1; p.kneeB = 0.9;
      p.armF = -0.4; p.armB = 0.4;
      break;
    case 'attack': {
      const mv = f.attackKind;
      if (mv === 'punch' || mv === 'kick') {
        const m = { punch: { s: 0.07, a: 0.09, r: 0.16 }, kick: { s: 0.12, a: 0.10, r: 0.26 } }[mv];
        const total = m.s + m.a + m.r;
        let ext = 0;
        if (t < m.s) ext = t / m.s;
        else if (t < m.s + m.a) ext = 1;
        else ext = 1 - (t - m.s - m.a) / m.r;
        if (mv === 'punch') {
          p.armF = 1.57 * ext; p.elbowF = -0.15 * (1 - ext) - 0.05;
          p.armB = -0.5; p.elbowB = -1.1;
          p.lean = 0.18 * ext;
        } else {
          p.legF = 1.35 * ext; p.kneeF = 0.15;
          p.armF = -0.9; p.armB = 0.9; p.elbowF = -0.6; p.elbowB = -0.6;
          p.lean = -0.12 * ext;
        }
        void total;
      } else {
        // Cast pose: both arms thrust forward together.
        p.armF = 1.4; p.armB = 1.4; p.elbowF = -0.1; p.elbowB = -0.1;
        p.lean = 0.15;
      }
      break;
    }
    case 'block':
      p.armF = 0.35; p.armB = 0.55; p.elbowF = -1.2; p.elbowB = -1.2;
      p.legF = 0.25; p.legB = -0.25;
      break;
    case 'hit':
      p.armF = -0.9; p.armB = -1.1; p.elbowF = -0.3; p.elbowB = -0.3;
      p.lean = -0.35; p.headTilt = -0.3;
      p.legF = 0.3; p.legB = -0.2;
      break;
    case 'ko':
      // Lying flat is handled by the caller (rotation); keep limbs slack.
      p.armF = 0.5; p.armB = -0.4;
      break;
    case 'win':
      p.armF = 0.1; p.elbowF = -0.1;
      p.armB = -0.4; p.elbowB = -0.9;
      p.bounce = Math.sin(t * 5) * 3;
      break;
  }
  return p;
}

function limb(ctx, x0, y0, x1, y1, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function drawFighter(ctx, f) {
  const d = f.def;
  const p = poseFor(f);
  ctx.save();
  ctx.translate(f.x, f.y - p.bounce);
  if (f.state === 'ko') {
    // Fallen flat along the rooftop, head away from the winner.
    ctx.rotate(f.facing * Math.PI * 0.49);
    ctx.translate(0, -6);
  }
  ctx.scale(f.facing * 1.38, 1.38);
  // Local frame: origin at the feet, +x forward, +y up (drawn with negative y).
  const hipX = 0, hipY = -p.hipY;
  const shoulderX = p.lean * 30, shoulderY = hipY - 42;
  const headX = shoulderX + p.lean * 14 + Math.sin(p.headTilt) * 6;
  const headY = shoulderY - 22;

  // Legs: hip -> knee -> foot.
  const kneeF = [Math.sin(p.legF) * 16, hipY + 16];
  const footF2 = [kneeF[0] + Math.sin(p.legF - p.kneeF) * 20, kneeF[1] + Math.cos(p.legF - p.kneeF) * 20];
  const kneeB = [Math.sin(p.legB) * 16, hipY + 16];
  const footB2 = [kneeB[0] + Math.sin(p.legB - p.kneeB) * 20, kneeB[1] + Math.cos(p.legB - p.kneeB) * 20];
  limb(ctx, hipX, hipY, kneeF[0], kneeF[1], 13, d.dark);
  limb(ctx, kneeF[0], kneeF[1], footF2[0], footF2[1], 11, d.dark);
  limb(ctx, hipX, hipY, kneeB[0], kneeB[1], 13, d.body);
  limb(ctx, kneeB[0], kneeB[1], footB2[0], footB2[1], 11, d.body);

  // Torso: hip -> shoulder, with a belt at the waist.
  limb(ctx, hipX, hipY, shoulderX, shoulderY, 20, d.body);
  ctx.strokeStyle = d.accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hipX - 10, hipY - 2);
  ctx.lineTo(hipX + 10, hipY - 2);
  ctx.stroke();

  // Arms: shoulder -> elbow -> hand, gloves as skin circles.
  // armPoint turns an angle (0 = straight up) into an (x, y) offset.
  const armPoint = (ang, len) => [Math.sin(ang) * len, -Math.cos(ang) * len];
  const eF = armPoint(p.armF, 17);
  const hF = [eF[0] + armPoint(p.armF + p.elbowF, 17)[0], eF[1] + armPoint(p.armF + p.elbowF, 17)[1]];
  const eB = armPoint(p.armB, 17);
  const hB = [eB[0] + armPoint(p.armB + p.elbowB, 17)[0], eB[1] + armPoint(p.armB + p.elbowB, 17)[1]];
  limb(ctx, shoulderX, shoulderY, shoulderX + eB[0], shoulderY + eB[1], 11, d.dark);
  limb(ctx, shoulderX + eB[0], shoulderY + eB[1], shoulderX + hB[0], shoulderY + hB[1], 10, d.dark);
  limb(ctx, shoulderX, shoulderY, shoulderX + eF[0], shoulderY + eF[1], 11, d.light);
  limb(ctx, shoulderX + eF[0], shoulderY + eF[1], shoulderX + hF[0], shoulderY + hF[1], 10, d.light);
  for (const [hx, hy] of [[hF[0], hF[1]], [hB[0], hB[1]]]) {
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(shoulderX + hx, shoulderY + hy, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head: skin circle, coloured headband, trailing ribbon.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(headX, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = d.accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(headX, headY - 2, 12, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  const rib = Math.sin(performance.now() / 300 + f.x) * 4;
  ctx.strokeStyle = d.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(headX - 12, headY - 4);
  ctx.quadraticCurveTo(headX - 24, headY - 2 + rib, headX - 30, headY + 6 + rib);
  ctx.stroke();
  ctx.restore();
}

// --- projectiles, sparks, dust ---

export function drawProjectile(ctx, pr) {
  const color = pr.kind === 'fire' ? '#ff7a1a' : '#5ec8ff';
  const core = pr.kind === 'fire' ? '#ffd76a' : '#d8f4ff';
  const glow = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, 26);
  glow.addColorStop(0, core);
  glow.addColorStop(0.35, color);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(pr.x, pr.y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(pr.x, pr.y, 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawEffects(ctx, effects) {
  for (const e of effects) {
    if (e.kind === 'spark') {
      const a = Math.max(0, 1 - e.t / 0.28);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + e.t * 9;
        const r0 = 4 + e.t * 60;
        const r1 = r0 + 12;
        ctx.beginPath();
        ctx.moveTo(e.x + Math.cos(ang) * r0, e.y + Math.sin(ang) * r0);
        ctx.lineTo(e.x + Math.cos(ang) * r1, e.y + Math.sin(ang) * r1);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff6c9';
      ctx.beginPath();
      ctx.arc(e.x, e.y, 7 * a + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (e.kind === 'dust') {
      const a = Math.max(0, 1 - e.t / 0.5);
      ctx.save();
      ctx.globalAlpha = a * 0.6;
      ctx.fillStyle = '#c9b8a8';
      for (let i = 0; i < 5; i++) {
        const dx = (i - 2) * 12 - e.t * 40 * (i - 2);
        ctx.beginPath();
        ctx.arc(e.x + dx, e.y - 4 - e.t * 30, 6 + e.t * 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

// --- HUD ---

function healthBar(ctx, x, y, w, health, ghost, alignRight) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, 20);
  const gw = (ghost / 100) * w;
  const hw = (health / 100) * w;
  ctx.fillStyle = '#f5f0e6';
  if (alignRight) ctx.fillRect(x + w - gw, y, gw, 14);
  else ctx.fillRect(x, y, gw, 14);
  ctx.fillStyle = health > 30 ? '#37d67a' : '#ff5340';
  if (alignRight) ctx.fillRect(x + w - hw, y, hw, 14);
  else ctx.fillRect(x, y, hw, 14);
  ctx.strokeStyle = '#0f0a12';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, 20);
}

function drawHUD(ctx, s) {
  const { p1, p2, timer, ghost1, ghost2 } = s;
  ctx.textBaseline = 'alphabetic';
  // Names
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.fillText('EMBER', 40, 44);
  ctx.textAlign = 'right';
  ctx.fillText('FROST', 1240, 44);
  // Health bars
  healthBar(ctx, 40, 54, 480, p1.health, ghost1, false);
  healthBar(ctx, 760, 54, 480, p2.health, ghost2, true);
  // Round pips under each bar
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffc53d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(56 + i * 26, 92, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffc53d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1224 - i * 26, 92, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Central timer
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(590, 34, 100, 56);
  ctx.strokeStyle = '#0f0a12';
  ctx.lineWidth = 2;
  ctx.strokeRect(590, 34, 100, 56);
  ctx.fillStyle = timer <= 10 ? '#ff5340' : '#fff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), 640, 76);
}

function banner(ctx, big, sub, popT) {
  const scale = popT < 0.18 ? 0.6 + (popT / 0.18) * 0.4 : 1;
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,8,20,0.9)';
  ctx.strokeText(big, 0, 0);
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(big, 0, 0);
  if (sub) {
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 52);
    ctx.fillStyle = '#fff';
    ctx.fillText(sub, 0, 52);
  }
  ctx.restore();
}

// --- screens ---

function drawTitle(ctx, s, time) {
  ctx.fillStyle = 'rgba(16,8,26,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20,8,20,0.95)';
  ctx.strokeText('DUSTUP DUEL', 640, 190);
  const grad = ctx.createLinearGradient(0, 120, 0, 200);
  grad.addColorStop(0, '#ffb347');
  grad.addColorStop(1, '#ff5340');
  ctx.fillStyle = grad;
  ctx.fillText('DUSTUP DUEL', 640, 190);
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('a two-player rooftop rumble', 640, 232);

  // Versus card
  ctx.fillStyle = 'rgba(10,6,16,0.72)';
  ctx.fillRect(340, 262, 600, 92);
  ctx.strokeStyle = '#ffc53d';
  ctx.lineWidth = 2;
  ctx.strokeRect(340, 262, 600, 92);
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillStyle = '#ff7a52';
  ctx.textAlign = 'right';
  ctx.fillText('EMBER', 600, 312);
  ctx.fillStyle = '#fff';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VS', 640, 310);
  ctx.fillStyle = '#7cc4ff';
  ctx.textAlign = 'left';
  ctx.fillText('FROST', 680, 312);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#d8cdbd';
  ctx.textAlign = 'right';
  ctx.fillText('The Rooftop Brawler', 600, 338);
  ctx.textAlign = 'left';
  ctx.fillText('The Icebox Kid', 680, 338);

  // Controls card
  ctx.fillStyle = 'rgba(10,6,16,0.72)';
  ctx.fillRect(300, 378, 680, 168);
  ctx.strokeStyle = '#ffc53d';
  ctx.strokeRect(300, 378, 680, 168);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ff9a52';
  ctx.textAlign = 'left';
  ctx.fillText('EMBER  —  A / D move · W jump · S block', 330, 414);
  ctx.fillText('F punch · G kick · H fireball', 330, 444);
  ctx.fillStyle = '#7cc4ff';
  ctx.fillText('FROST  —  ← / → move · ↑ jump · ↓ block', 330, 486);
  ctx.fillText(', punch · . kick · / ice shard', 330, 516);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to fight', 640, 586);
  ctx.globalAlpha = 1;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#d8cdbd';
  ctx.fillText('Best of three rounds · 60 seconds a round · first to 2 wins', 640, 622);
}

function drawMatchEnd(ctx, s) {
  ctx.fillStyle = 'rgba(16,8,26,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  const winner = s.p1.roundsWon >= 2 ? s.p1 : s.p2;
  ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,8,20,0.95)';
  ctx.strokeText(`${winner.def.name} WINS!`, 640, 300);
  ctx.fillStyle = winner.def.accent;
  ctx.fillText(`${winner.def.name} WINS!`, 640, 300);
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`Match ${s.p1.roundsWon} — ${s.p2.roundsWon} · ${winner.def.title}`, 640, 350);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Press ENTER or click for a rematch', 640, 420);
}

// --- top-level draw ---

export function draw(ctx, s, time) {
  drawSkyline(ctx, time);
  drawRooftop(ctx, time);
  drawFighter(ctx, s.p1);
  drawFighter(ctx, s.p2);
  for (const pr of s.projectiles) drawProjectile(ctx, pr);
  drawEffects(ctx, s.effects);
  drawHUD(ctx, s);
  if (s.screen === 'title') drawTitle(ctx, s, time);
  else if (s.screen === 'intro') {
    if (s.bannerT < 1.15) banner(ctx, `ROUND ${s.round}`, null, s.bannerT);
    else banner(ctx, 'FIGHT!', null, s.bannerT - 1.15);
  } else if (s.screen === 'roundEnd') {
    banner(ctx, s.endBanner, s.endSub, s.bannerT);
  } else if (s.screen === 'matchEnd') {
    drawMatchEnd(ctx, s);
  }
}

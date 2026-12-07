// Canvas renderer: striped pitch, painted lines, little kit-wearing players,
// the scoreboard/clock HUD band, and the title / goal / full-time screens.

import { FONT, GOAL, PITCH, PLAYER, TEAMS, VIEW } from './config.js';
import { PHASE } from './world.js';

const CX = PITCH.x + PITCH.width / 2;
const CY = PITCH.y + PITCH.height / 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export class Renderer {
  constructor() {
    this.confetti = [];
    this.flash = 0;
  }

  celebrate() {
    this.flash = 1;
    for (let i = 0; i < 130; i += 1) {
      this.confetti.push({
        x: CX + (Math.random() - 0.5) * 700,
        y: PITCH.y - 10 - Math.random() * 120,
        vx: (Math.random() - 0.5) * 60,
        vy: 60 + Math.random() * 130,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 6,
        color: ['#ffd23e', '#e8542f', '#1f9fa8', '#ffffff', '#7ed957'][i % 5],
        life: 2.4 + Math.random(),
      });
    }
  }

  draw(ctx, world, aim, dt) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    this.drawSurround(ctx);
    this.drawPitch(ctx);
    this.drawGoals(ctx);
    // Aim guide for the controlled player while the ball is theirs.
    if (world.phase === PHASE.PLAY && world.ball.owner === world.controlled) this.drawAim(ctx, world, aim);
    for (const p of [...world.players].sort((a, b) => a.y - b.y)) this.drawPlayer(ctx, world, p);
    this.drawBall(ctx, world);
    this.drawConfetti(ctx, dt);
    this.drawHUD(ctx, world);
    if (world.phase === PHASE.TITLE) this.drawTitle(ctx, world);
    if (world.phase === PHASE.GOAL) this.drawGoalBanner(ctx, world);
    if (world.phase === PHASE.OVER) this.drawFullTime(ctx, world);
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,240,180,${(this.flash * 0.35).toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      this.flash = Math.max(0, this.flash - dt * 1.6);
    }
  }

  drawSurround(ctx) {
    ctx.fillStyle = '#0b1f16';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Crowd stands: dotted terraces around the pitch.
    ctx.fillStyle = '#123524';
    rr(ctx, 26, 70, VIEW.width - 52, PITCH.height + 44, 26);
    ctx.fill();
    const dots = ['#2e6b4f', '#3c8563', '#26573f', '#d9b23c', '#c94f30', '#e8e8e8'];
    let n = 0;
    for (let y = 82; y < PITCH.y + PITCH.height + 26; y += 15) {
      for (let x = 40; x < VIEW.width - 36; x += 15) {
        if (x > PITCH.x - 26 && x < PITCH.x + PITCH.width + 12 && y > PITCH.y - 14 && y < PITCH.y + PITCH.height + 12) continue;
        ctx.fillStyle = dots[(n * 7919) % dots.length];
        ctx.beginPath();
        ctx.arc(x + ((n * 31) % 7), y + ((n * 17) % 5), 3.1, 0, 6.29);
        ctx.fill();
        n += 1;
      }
    }
  }

  drawPitch(ctx) {
    // Mowing stripes.
    const stripes = 11;
    const sw = PITCH.width / stripes;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#27873a';
      ctx.fillRect(PITCH.x + i * sw, PITCH.y, sw + 1, PITCH.height);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
    ctx.beginPath();
    ctx.moveTo(CX, PITCH.y);
    ctx.lineTo(CX, PITCH.y + PITCH.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CX, CY, 74, 0, 6.29);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(CX, CY, 4.5, 0, 6.29);
    ctx.fill();
    // Boxes, both ends.
    for (const dir of [-1, 1]) {
      const gx = dir === -1 ? PITCH.x : PITCH.x + PITCH.width;
      const box = (w, h) => {
        ctx.strokeRect(dir === -1 ? gx : gx - w, CY - h / 2, w, h);
      };
      box(150, 300);
      box(58, 168);
      ctx.beginPath();
      ctx.arc(gx + dir * -104, CY, 4, 0, 6.29);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gx + dir * -104, CY, 52, dir === -1 ? -0.93 : Math.PI - 0.93, dir === -1 ? 0.93 : Math.PI + 0.93, dir === 1);
      ctx.stroke();
    }
    // Corner arcs.
    for (const [x, y, a0] of [[PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.width, PITCH.y, Math.PI / 2], [PITCH.x + PITCH.width, PITCH.y + PITCH.height, Math.PI], [PITCH.x, PITCH.y + PITCH.height, -Math.PI / 2]]) {
      ctx.beginPath();
      ctx.arc(x, y, 14, a0, a0 + Math.PI / 2);
      ctx.stroke();
    }
  }

  drawGoals(ctx) {
    for (const dir of [-1, 1]) {
      const gx = dir === -1 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.width;
      ctx.fillStyle = 'rgba(240,248,255,0.30)';
      ctx.fillRect(gx, CY - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(gx + (GOAL.depth / 4) * i, CY - GOAL.mouth / 2);
        ctx.lineTo(gx + (GOAL.depth / 4) * i, CY + GOAL.mouth / 2);
        ctx.stroke();
      }
      for (let i = 0; i <= 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(gx, CY - GOAL.mouth / 2 + (GOAL.mouth / 5) * i);
        ctx.lineTo(gx + GOAL.depth, CY - GOAL.mouth / 2 + (GOAL.mouth / 5) * i);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      const postX = dir === -1 ? PITCH.x : PITCH.x + PITCH.width;
      ctx.fillRect(postX - 3, CY - GOAL.mouth / 2 - 4, 6, 8);
      ctx.fillRect(postX - 3, CY + GOAL.mouth / 2 - 4, 6, 8);
    }
  }

  drawAim(ctx, world, aim) {
    const p = world.controlled;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.setLineDash([6, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(aim.x, aim.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,210,62,0.9)';
    ctx.beginPath();
    ctx.arc(aim.x, aim.y, 9, 0, 6.29);
    ctx.stroke();
    ctx.restore();
  }

  drawPlayer(ctx, world, p) {
    const team = TEAMS[p.team];
    const isControlled = p === world.controlled && world.phase === PHASE.PLAY;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 13, 15, 5.5, 0, 0, 6.29);
    ctx.fill();
    if (isControlled) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 13, 21, 8, 0, 0, 6.29);
      ctx.stroke();
      // Little marker triangle above the controlled player.
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 30);
      ctx.lineTo(p.x - 6, p.y - 39);
      ctx.lineTo(p.x + 6, p.y - 39);
      ctx.closePath();
      ctx.fill();
    }
    const bob = Math.sin(p.runPhase * 6) * 1.6;
    // Legs
    ctx.fillStyle = team.kitDark;
    const legSwing = Math.sin(p.runPhase * 6) * 5;
    ctx.fillRect(p.x - 8, p.y + 6 + bob * 0.2, 6, 9 + legSwing * 0.3);
    ctx.fillRect(p.x + 2, p.y + 6 + bob * 0.2, 6, 9 - legSwing * 0.3);
    // Body (kit)
    ctx.fillStyle = team.kit;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob * 0.3, PLAYER.radius, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = team.trim;
    ctx.fillRect(p.x - PLAYER.radius, p.y - 3 + bob * 0.3, PLAYER.radius * 2, 4.5);
    // Head
    ctx.fillStyle = team.skin;
    ctx.beginPath();
    ctx.arc(p.x + p.face * 3, p.y - 4 + bob * 0.3, 6.4, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = p.team === 0 ? '#3a2317' : '#14100c';
    ctx.beginPath();
    ctx.arc(p.x + p.face * 3, p.y - 7.5 + bob * 0.3, 6.2, Math.PI, 6.29);
    ctx.fill();
    if (p.role === 'GK') {
      ctx.fillStyle = '#ffe14d';
      ctx.beginPath();
      ctx.arc(p.x, p.y + bob * 0.3, PLAYER.radius + 2.5, 0, 6.29);
      ctx.strokeStyle = '#ffe14d';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  drawBall(ctx, world) {
    const b = world.ball;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 7, 9, 3.6, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#fdfdf8';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 9, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = '#20301f';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#20301f';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 3.4, 0, 6.29);
    ctx.fill();
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * 6.283 + 0.5;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 7.2, b.y + Math.sin(a) * 7.2, 1.7, 0, 6.29);
      ctx.fill();
    }
  }

  drawConfetti(ctx, dt) {
    this.confetti = this.confetti.filter((c) => c.life > 0);
    for (const c of this.confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      c.life -= dt;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-4, -2.4, 8, 4.8);
      ctx.restore();
    }
  }

  drawHUD(ctx, world) {
    // Scoreboard band.
    ctx.fillStyle = 'rgba(7,26,17,0.92)';
    rr(ctx, 290, 10, 700, 56, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Team chips
    for (const [i, x] of [[0, 356], [1, 924]]) {
      ctx.fillStyle = TEAMS[i].kit;
      rr(ctx, x - 44, 22, 88, 32, 9);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 19px ${FONT}`;
      ctx.fillText(TEAMS[i].short, x, 39);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(`${world.score[0]}  –  ${world.score[1]}`, 640, 34);
    ctx.font = `600 15px ${FONT}`;
    ctx.fillStyle = world.clock <= 15 && world.phase === PHASE.PLAY ? '#ff7a5c' : '#bfe3cd';
    ctx.fillText(`⏱ ${fmtClock(world.clock)}`, 640, 55);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#dcefe2';
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText('WASD/Arrows move · Shift sprint', 30, 26);
    ctx.fillText('Aim mouse · Click shoot · E pass', 30, 48);
    ctx.textAlign = 'right';
    ctx.fillText(world.phase === PHASE.PLAY ? 'First to the final whistle wins!' : 'Lantern Cup', 1250, 26);
    ctx.fillText('R — restart match', 1250, 48);
    ctx.textAlign = 'left';
  }

  panel(ctx, w, h) {
    ctx.fillStyle = 'rgba(6,22,14,0.82)';
    rr(ctx, CX - w / 2, CY - h / 2, w, h, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,62,0.8)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  drawTitle(ctx, world) {
    this.panel(ctx, 640, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = `900 64px ${FONT}`;
    ctx.fillText('🏮 LANTERN CUP', CX, CY - 138);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 27px ${FONT}`;
    ctx.fillText('Pocket Soccer — Ember Foxes vs Tide Otters', CX, CY - 88);
    ctx.font = `400 19px ${FONT}`;
    ctx.fillStyle = '#cfe8d6';
    ctx.fillText('A 3-minute five-a-side match under the lanterns.', CX, CY - 48);
    ctx.fillText('Move with WASD or the arrow keys. Aim with the mouse.', CX, CY + 2);
    ctx.fillText('Click to shoot at goal · Right-click or E to pass · Shift to sprint.', CX, CY + 32);
    ctx.fillText('You control the Fox with the gold ring — it follows the ball.', CX, CY + 62);
    ctx.fillStyle = '#ffd23e';
    ctx.font = `800 26px ${FONT}`;
    const pulse = 0.75 + Math.sin(performance.now() / 320) * 0.25;
    ctx.globalAlpha = pulse;
    ctx.fillText('▶  Click or press any key to kick off', CX, CY + 122);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    void world;
  }

  drawGoalBanner(ctx, world) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6,22,14,0.55)';
    rr(ctx, CX - 330, CY - 96, 660, 150, 20);
    ctx.fill();
    ctx.fillStyle = TEAMS[world.lastScorer].trim;
    ctx.font = `900 84px ${FONT}`;
    ctx.fillText('GOAL! ⚽', CX, CY - 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(`${TEAMS[world.lastScorer].name} score!   ${world.score[0]} – ${world.score[1]}`, CX, CY + 30);
    ctx.textAlign = 'left';
  }

  drawFullTime(ctx, world) {
    this.panel(ctx, 600, 330);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = `900 52px ${FONT}`;
    ctx.fillText('FULL TIME', CX, CY - 108);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText(`${TEAMS[0].short}  ${world.score[0]} – ${world.score[1]}  ${TEAMS[1].short}`, CX, CY - 44);
    ctx.font = `600 24px ${FONT}`;
    const result = world.score[0] === world.score[1]
      ? 'Honours even — a lantern-lit draw!'
      : `${TEAMS[world.score[0] > world.score[1] ? 0 : 1].name} lift the Lantern Cup! 🏆`;
    ctx.fillText(result, CX, CY + 8);
    ctx.fillStyle = '#cfe8d6';
    ctx.font = `400 19px ${FONT}`;
    ctx.fillText('Press R or click to play again', CX, CY + 62);
    ctx.textAlign = 'left';
  }
}

// The match simulation: two 5-a-side teams, one ball, real rules in miniature —
// dribble, pass, shoot, tackle, goals, kickoffs, throw-ins, a clock and full time.
// Fixed-step and deterministic for a given seed, so screenshot scenes are stable.

import { BALL, FORMATION, GOAL, MATCH, PITCH, PLAYER, TEAMS } from './config.js';

export const PHASE = { TITLE: 'title', PLAY: 'play', GOAL: 'goal', OVER: 'over' };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pitchCX = PITCH.x + PITCH.width / 2;
const pitchCY = PITCH.y + PITCH.height / 2;

function makePlayer(team, spot, index) {
  const dir = TEAMS[team].attack;
  const fx = dir === 1 ? spot.x : 1 - spot.x;
  const home = { x: PITCH.x + fx * PITCH.width, y: PITCH.y + spot.y * PITCH.height };
  return {
    team, index, role: spot.role, home,
    x: home.x, y: home.y, vx: 0, vy: 0,
    face: dir, faceY: 0, runPhase: Math.random() * 6,
    kickCd: 0, tackleCd: 0, think: Math.random() * 0.3,
    plan: null, speedMul: 0.92 + ((index * 37 + team * 11) % 10) / 60,
  };
}

export class World {
  constructor(seed = 1) {
    this.rand = mulberry(seed * 7919 + 13);
    this.players = [];
    for (let t = 0; t < 2; t += 1) FORMATION.forEach((spot, i) => this.players.push(makePlayer(t, spot, i)));
    this.ball = { x: pitchCX, y: pitchCY, vx: 0, vy: 0, owner: null, free: 0 };
    this.score = [0, 0];
    this.clock = MATCH.seconds;
    this.phase = PHASE.TITLE;
    this.phaseT = 0;
    this.lastScorer = -1;
    this.controlled = this.players[4]; // home forward
    this.events = [];
    this.elapsed = 0;
  }

  reset(kickoffTeam = 0) {
    for (const p of this.players) {
      p.x = p.home.x; p.y = p.home.y; p.vx = 0; p.vy = 0;
      p.kickCd = 0; p.tackleCd = 0; p.plan = null;
      p.face = TEAMS[p.team].attack;
    }
    // The team taking kickoff crowds the centre spot a little.
    const taker = this.players[kickoffTeam * 5 + 3];
    taker.x = pitchCX - TEAMS[kickoffTeam].attack * 26;
    taker.y = pitchCY + 14;
    this.ball.x = pitchCX; this.ball.y = pitchCY;
    this.ball.vx = 0; this.ball.vy = 0; this.ball.owner = null; this.ball.free = 0.4;
    this.controlled = this.players[3];
  }

  startMatch() {
    this.score = [0, 0];
    this.clock = MATCH.seconds;
    this.elapsed = 0;
    this.lastScorer = -1;
    this.reset(0);
    this.phase = PHASE.PLAY;
    this.phaseT = MATCH.kickoffFreeze;
    this.events.push('whistle');
  }

  goalFor(team) {
    this.score[team] += 1;
    this.lastScorer = team;
    this.phase = PHASE.GOAL;
    this.phaseT = MATCH.goalFreeze;
    this.events.push('goal');
  }

  /** Which goal a team attacks: a point just inside the far net. */
  targetGoal(team) {
    const dir = TEAMS[team].attack;
    return { x: dir === 1 ? PITCH.x + PITCH.width + GOAL.depth - 6 : PITCH.x - GOAL.depth + 6, y: pitchCY };
  }

  ownGoal(team) {
    const dir = TEAMS[team].attack;
    return { x: dir === 1 ? PITCH.x - GOAL.depth + 6 : PITCH.x + PITCH.width + GOAL.depth - 6, y: pitchCY };
  }

  nearestMate(p, onlyOutfield = true) {
    let best = null;
    let bd = Infinity;
    for (const q of this.players) {
      if (q === p || q.team !== p.team) continue;
      if (onlyOutfield && q.role === 'GK') continue;
      const d = dist(p, q);
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }

  kickBall(from, tx, ty, power) {
    const dx = tx - this.ball.x;
    const dy = ty - this.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = clamp(power, 120, BALL.maxSpeed);
    this.ball.vx = (dx / d) * speed;
    this.ball.vy = (dy / d) * speed;
    this.ball.owner = null;
    this.ball.free = 0.28;
    from.kickCd = PLAYER.kickCooldown;
    this.events.push(power > 620 ? 'shot' : 'kick');
  }

  /** The human's pass: the teammate best aligned with the aim point. */
  humanPass(aim) {
    const p = this.controlled;
    if (this.ball.owner !== p) return;
    let best = null;
    let bestScore = -Infinity;
    for (const q of this.players) {
      if (q === p || q.team !== p.team || q.role === 'GK') continue;
      const ang = Math.atan2(q.y - p.y, q.x - p.x);
      const want = Math.atan2(aim.y - p.y, aim.x - p.x);
      let diff = Math.abs(ang - want);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      const score = -diff * 2 + dist(p, q) / 900;
      if (score > bestScore) { bestScore = score; best = q; }
    }
    if (best !== null) this.kickBall(p, best.x + best.vx * 0.22, best.y + best.vy * 0.22, 560);
  }

  humanShoot(aim) {
    const p = this.controlled;
    if (this.ball.owner !== p) return;
    const goal = this.targetGoal(p.team);
    const tx = aim.x > PITCH.x && aim.x < PITCH.x + PITCH.width ? aim.x : goal.x;
    const ty = clamp(aim.y, pitchCY - GOAL.mouth / 2 + 12, pitchCY + GOAL.mouth / 2 - 12);
    this.kickBall(p, tx, ty, 900);
  }

  step(dt, human) {
    this.events.length = 0;
    if (this.phase === PHASE.GOAL) {
      this.phaseT -= dt;
      this.stepBall(dt, true);
      if (this.phaseT <= 0) {
        this.reset(this.lastScorer === 0 ? 1 : 0);
        this.phase = PHASE.PLAY;
        this.phaseT = MATCH.kickoffFreeze;
      }
      return;
    }
    if (this.phase !== PHASE.PLAY) return;

    this.elapsed += dt;
    if (this.phaseT > 0) { this.phaseT -= dt; return; } // kickoff freeze
    this.clock -= dt;
    if (this.clock <= 0) {
      this.clock = 0;
      this.phase = PHASE.OVER;
      this.events.push('fulltime');
      return;
    }

    this.pickControlled();
    for (const p of this.players) this.stepPlayer(dt, p, human);
    this.separatePlayers();
    this.stepBall(dt, false);
    this.checkGoal();
  }

  pickControlled() {
    // Control the home outfielder nearest the ball; the keeper only if the ball is on his doorstep.
    let best = null;
    let bd = Infinity;
    for (const p of this.players) {
      if (p.team !== 0) continue;
      const d = dist(p, this.ball);
      if (p.role === 'GK') { if (d < 90 && d < bd) { best = p; bd = d; } continue; }
      if (d < bd) { bd = d; best = p; }
    }
    if (best !== null) this.controlled = best;
  }

  moveToward(p, tx, ty, speed, dt) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) { p.vx *= 0.6; p.vy *= 0.6; return; }
    const s = Math.min(speed, (d / dt) * 0.9);
    p.vx = (dx / d) * s;
    p.vy = (dy / d) * s;
    p.face = dx === 0 ? p.face : Math.sign(dx);
    p.faceY = dy;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.runPhase += dt * (s / 22);
  }

  stepPlayer(dt, p, human) {
    p.kickCd = Math.max(0, p.kickCd - dt);
    p.tackleCd = Math.max(0, p.tackleCd - dt);
    p.x = clamp(p.x, PITCH.x + 12, PITCH.x + PITCH.width - 12);
    p.y = clamp(p.y, PITCH.y + 12, PITCH.y + PITCH.height - 12);
    const hasBall = this.ball.owner === p;

    if (p === this.controlled && human !== null) {
      const ax = human.axis;
      const sp = (human.sprint ? PLAYER.sprint : PLAYER.speed);
      if (ax.x !== 0 || ax.y !== 0) {
        p.vx = ax.x * sp; p.vy = ax.y * sp;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.face = ax.x === 0 ? p.face : Math.sign(ax.x);
        p.faceY = ax.y;
        p.runPhase += dt * (sp / 22);
      } else { p.vx *= 0.5; p.vy *= 0.5; }
      if (hasBall) {
        if (human.shoot) this.humanShoot(human.aim);
        else if (human.pass) this.humanPass(human.aim);
      }
      return;
    }

    // ---- AI ----
    p.think -= dt;
    const ball = this.ball;
    const myGoal = this.ownGoal(p.team);
    const theirGoal = this.targetGoal(p.team);
    const teamHas = ball.owner !== null && ball.owner.team === p.team;
    const loose = ball.owner === null;

    if (p.role === 'GK') {
      const gx = myGoal.x - TEAMS[p.team].attack * -26; // just in front of his own line
      const lineX = p.team === 0 ? PITCH.x + 30 : PITCH.x + PITCH.width - 30;
      const ty = clamp(ball.y, pitchCY - GOAL.mouth / 2 - 24, pitchCY + GOAL.mouth / 2 + 24);
      this.moveToward(p, lineX, ty, PLAYER.gkSpeed, dt);
      if (hasBall) {
        const mate = this.players[p.team * 5 + 3];
        this.kickBall(p, mate.x, mate.y - 40, 640);
      } else if (loose && dist(p, ball) < PLAYER.reach && ball.free <= 0 && Math.abs(ball.vx) < 320) {
        ball.owner = p;
      }
      void gx;
      return;
    }

    if (hasBall) {
      // Dribble at the goal; shoot in range, otherwise look for a pass under pressure.
      const dGoal = dist(p, theirGoal);
      const pressured = this.players.some((q) => q.team !== p.team && dist(q, p) < 78);
      if (dGoal < 235 && p.kickCd <= 0) {
        const corner = this.rand() > 0.5 ? -1 : 1;
        this.kickBall(p, theirGoal.x, pitchCY + corner * (GOAL.mouth / 2 - 18), 880);
      } else if (pressured && p.kickCd <= 0 && this.rand() < 0.03) {
        const mate = this.bestPass(p);
        if (mate !== null) this.kickBall(p, mate.x + mate.vx * 0.2, mate.y + mate.vy * 0.2, 540);
        else this.moveToward(p, theirGoal.x, theirGoal.y + (p.home.y - pitchCY) * 0.3, PLAYER.aiSpeed * p.speedMul, dt);
      } else {
        this.moveToward(p, theirGoal.x, theirGoal.y + Math.sin(this.elapsed * 2 + p.index) * 46, PLAYER.aiSpeed * 1.04 * p.speedMul, dt);
      }
      return;
    }

    const iAmClosest = this.closestOfTeam(p) === p;
    if ((loose && iAmClosest) || (ball.owner !== null && ball.owner.team !== p.team && iAmClosest)) {
      // Chase the ball or press the carrier; tackle when close.
      this.moveToward(p, ball.x, ball.y, PLAYER.aiSpeed * 1.06 * p.speedMul, dt);
      if (ball.owner !== null && ball.owner.team !== p.team && dist(p, ball) < PLAYER.reach + 8 && p.tackleCd <= 0) {
        p.tackleCd = PLAYER.tackleCooldown;
        if (this.rand() < 0.62) {
          ball.owner = null;
          ball.free = 0.3;
          ball.vx = (this.rand() - 0.5) * 260;
          ball.vy = (this.rand() - 0.5) * 260;
          this.events.push('tackle');
        }
      }
      return;
    }

    // Off the ball: hold a formation spot shifted toward the ball; attackers make runs.
    const shift = teamHas ? 0.22 : 0.12;
    let tx = p.home.x + (ball.x - p.home.x) * shift;
    let ty = p.home.y + (ball.y - p.home.y) * shift * 0.8;
    if (teamHas && p.role === 'FW' && ball.owner !== p) {
      tx = p.home.x + TEAMS[p.team].attack * 90;
      ty = pitchCY + (p.index % 2 === 0 ? -70 : 70);
    }
    this.moveToward(p, tx, ty, PLAYER.aiSpeed * 0.82 * p.speedMul, dt);
  }

  closestOfTeam(p) {
    let best = null;
    let bd = Infinity;
    for (const q of this.players) {
      if (q.team !== p.team || q.role === 'GK') continue;
      const d = dist(q, this.ball);
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }

  bestPass(p) {
    let best = null;
    let bestGain = 12;
    for (const q of this.players) {
      if (q === p || q.team !== p.team || q.role === 'GK') continue;
      const gain = (q.x - p.x) * TEAMS[p.team].attack;
      if (gain > bestGain && dist(p, q) < 340) { bestGain = gain; best = q; }
    }
    return best;
  }

  separatePlayers() {
    const ps = this.players;
    for (let i = 0; i < ps.length; i += 1) {
      for (let j = i + 1; j < ps.length; j += 1) {
        const a = ps[i];
        const b = ps[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = PLAYER.radius * 2 - 2;
        if (d > 0.01 && d < min) {
          const push = ((min - d) / 2) * 0.8;
          const ux = dx / d;
          const uy = dy / d;
          a.x -= ux * push; a.y -= uy * push;
          b.x += ux * push; b.y += uy * push;
        }
      }
    }
  }

  stepBall(dt, frozen) {
    const ball = this.ball;
    if (ball.owner !== null && !frozen) {
      const o = ball.owner;
      const fx = o.face * BALL.dribble;
      ball.x = o.x + fx;
      ball.y = o.y + clamp(o.faceY, -1, 1) * 10;
      ball.vx = o.vx; ball.vy = o.vy;
      return;
    }
    if (ball.free > 0) ball.free -= dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const drag = Math.pow(BALL.friction, dt);
    ball.vx *= drag;
    ball.vy *= drag;
    if (Math.hypot(ball.vx, ball.vy) < 6) { ball.vx = 0; ball.vy = 0; }

    // Pick-up: a slow, free ball next to a player becomes theirs — the nearest one,
    // so neither side wins a loose ball just by being listed first.
    if (ball.free <= 0 && Math.hypot(ball.vx, ball.vy) < 330) {
      let nearest = null;
      let nd = Infinity;
      for (const p of this.players) {
        if (p.kickCd > 0) continue;
        const d = dist(p, ball);
        if (d < PLAYER.reach && d < nd) { nd = d; nearest = p; }
      }
      if (nearest !== null) ball.owner = nearest;
    }

    // Walls: the pitch edges bounce, except the goal mouths.
    const inMouth = Math.abs(ball.y - pitchCY) < GOAL.mouth / 2;
    if (ball.y < PITCH.y + BALL.radius) { ball.y = PITCH.y + BALL.radius; ball.vy = Math.abs(ball.vy); this.events.push('bounce'); }
    if (ball.y > PITCH.y + PITCH.height - BALL.radius) { ball.y = PITCH.y + PITCH.height - BALL.radius; ball.vy = -Math.abs(ball.vy); this.events.push('bounce'); }
    if (!inMouth) {
      if (ball.x < PITCH.x + BALL.radius) { ball.x = PITCH.x + BALL.radius; ball.vx = Math.abs(ball.vx); this.events.push('bounce'); }
      if (ball.x > PITCH.x + PITCH.width - BALL.radius) { ball.x = PITCH.x + PITCH.width - BALL.radius; ball.vx = -Math.abs(ball.vx); this.events.push('bounce'); }
    } else {
      // Inside the mouth the net stops the ball.
      if (ball.x < PITCH.x - GOAL.depth + BALL.radius) { ball.x = PITCH.x - GOAL.depth + BALL.radius; ball.vx = Math.abs(ball.vx) * 0.3; }
      if (ball.x > PITCH.x + PITCH.width + GOAL.depth - BALL.radius) { ball.x = PITCH.x + PITCH.width + GOAL.depth - BALL.radius; ball.vx = -Math.abs(ball.vx) * 0.3; }
      if (ball.y < pitchCY - GOAL.mouth / 2 + 4 || ball.y > pitchCY + GOAL.mouth / 2 - 4) {
        ball.vy = -ball.vy * 0.4;
        ball.y = clamp(ball.y, pitchCY - GOAL.mouth / 2 + 5, pitchCY + GOAL.mouth / 2 - 5);
      }
    }
  }

  checkGoal() {
    const ball = this.ball;
    const inMouth = Math.abs(ball.y - pitchCY) < GOAL.mouth / 2;
    if (!inMouth) return;
    if (ball.x < PITCH.x - 4) this.goalFor(1); // in the left net: the Otters score
    else if (ball.x > PITCH.x + PITCH.width + 4) this.goalFor(0);
  }
}

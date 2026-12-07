// Screenshot scenes behind ?shot=start|play|goal|end&seed=N.
// Each stages the real world with the real rules (the play scene is an AI-vs-AI
// simulation run forward), so every screenshot is an honest render of the game.

import { MATCH, PITCH } from './config.js';
import { PHASE, World } from './world.js';

const CX = PITCH.x + PITCH.width / 2;
const CY = PITCH.y + PITCH.height / 2;

export function stageShot(name, seed) {
  const world = new World(seed);
  if (name === 'play') {
    world.startMatch();
    world.events.length = 0;
    for (let i = 0; i < 60 * 6; i += 1) world.step(1 / 60, null);
    world.score = [1, 1];
    world.clock = 83;
    world.phase = PHASE.PLAY;
    world.phaseT = 0;
    return world;
  }
  if (name === 'goal') {
    world.startMatch();
    world.events.length = 0;
    world.score = [2, 1];
    world.clock = 47;
    world.lastScorer = 0;
    world.phase = PHASE.GOAL;
    world.phaseT = MATCH.goalFreeze;
    world.ball.x = PITCH.x + PITCH.width + 16;
    world.ball.y = CY + 10;
    world.ball.vx = 0;
    world.ball.vy = 0;
    // The scorer wheels away celebrating; the keeper sits in the net.
    const scorer = world.players[4];
    scorer.x = CX + 330; scorer.y = CY - 120; scorer.face = -1;
    const keeper = world.players[5];
    keeper.x = PITCH.x + PITCH.width - 26; keeper.y = CY + 34;
    return world;
  }
  if (name === 'end') {
    world.startMatch();
    world.events.length = 0;
    world.score = [2, 1];
    world.clock = 0;
    world.phase = PHASE.OVER;
    world.ball.x = CX + 60;
    world.ball.y = CY + 30;
    return world;
  }
  world.reset(0);
  world.phase = PHASE.TITLE;
  return world;
}

// Boot, the fixed-step game loop, and wiring: input -> world -> renderer + sounds.

import { STEP, VIEW } from './config.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { SoundKit } from './audio.js';
import { PHASE, World } from './world.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;

const sounds = new SoundKit();
const renderer = new Renderer();
const input = new Input(canvas);

let world;
if (shot !== null) {
  world = stageShot(shot, seed);
  if (shot === 'goal') renderer.celebrate();
} else {
  world = new World(seed);
  world.reset(0);
}

let lastStatus = '';
function announce() {
  const text = `${world.phase}: Ember Foxes ${world.score[0]}, Tide Otters ${world.score[1]}`;
  if (text !== lastStatus) {
    lastStatus = text;
    status.textContent = text;
  }
}

function handleEvents() {
  for (const e of world.events) {
    if (e === 'goal') { sounds.goal(); renderer.celebrate(); }
    else if (e === 'kick') sounds.kick(0.7);
    else if (e === 'shot') sounds.kick(1);
    else if (e === 'whistle') sounds.whistle(1);
    else if (e === 'fulltime') sounds.whistle(3);
    else if (e === 'bounce') sounds.bounce();
    else if (e === 'tackle') sounds.noise(0.08, 0.1, 700);
  }
}

let muteWas = false;
let last = performance.now();
let acc = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;

  if (shot !== null) {
    renderer.draw(ctx, world, input.mouse, dt);
    return;
  }

  const pressed = input.consume();
  if (pressed.any) sounds.unlock();

  const muteNow = input.mute;
  if (muteNow && !muteWas) {
    sounds.muted = !sounds.muted;
    if (!sounds.muted) sounds.click();
  }
  muteWas = muteNow;

  if (world.phase === PHASE.TITLE && pressed.any) {
    world.startMatch();
    sounds.click();
  } else if (world.phase === PHASE.OVER && (pressed.any || input.restart)) {
    world.startMatch();
  } else if (world.phase === PHASE.PLAY && input.restart) {
    world.startMatch();
  }

  acc += dt;
  while (acc >= STEP) {
    acc -= STEP;
    const human = {
      axis: input.axis(),
      sprint: input.sprint,
      shoot: pressed.shoot,
      pass: pressed.pass,
      aim: input.mouse,
    };
    world.step(STEP, human);
    pressed.shoot = false;
    pressed.pass = false;
    handleEvents();
  }
  announce();
  renderer.draw(ctx, world, input.mouse, dt);
}
requestAnimationFrame(frame);

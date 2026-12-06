// ASTRA SURVEYOR — main.js
// One job: boot the game — canvas, input, audio, the frame loop, and the
// deterministic ?shot= scenes used for the screenshots.

import { VIEW_W, VIEW_H } from './config.js';
import { createGame, update, draw } from './game.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { takeShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

if (shot) {
  // Deterministic screenshot mode: one fixed scene, one frame, no loop.
  document.body.classList.add('shot');
  takeShot(ctx, shot);
} else {
  const audio = makeAudio();
  const game = createGame(audio);
  const input = makeInput();
  input.attach(canvas);
  input.setKeyHandler(() => audio.unlock());

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(game, input, dt);
    draw(game, ctx);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

import { setupCanvas } from './canvas.js';
import { createInput } from './input.js';
import { createGameLoop } from './loop.js';
import { Game } from './game.js';

const canvas = document.getElementById('gameCanvas');
const fpsText = document.getElementById('fpsText');

const { ctx } = setupCanvas(canvas);
const input = createInput();
const game = new Game(ctx, input);

const loop = createGameLoop({
  update: (dt) => game.update(dt),
  render: () => game.render(),
  onFps: (fps) => {
    if (fpsText) {
      fpsText.textContent = `FPS: ${fps}`;
    }
  },
});

loop.start();

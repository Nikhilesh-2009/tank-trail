import { CONFIG } from './config.js';
import { AssetManager } from './assets.js';
import { setupCanvas } from './canvas.js';
import { createInput } from './input.js';
import { createGameLoop } from './loop.js';
import { Game } from './game.js';

function showErrorOverlay(message) {
  const overlay = document.getElementById('errorOverlay');
  const errorText = document.getElementById('errorMessage');
  if (overlay && errorText) {
    errorText.textContent = message;
    overlay.hidden = false;
  }
}

async function init() {
  const canvas = document.getElementById('gameCanvas');
  const fpsText = document.getElementById('fpsText');
  const statusText = document.getElementById('statusText');

  if (!canvas) {
    throw new Error('Game canvas element (#gameCanvas) not found.');
  }

  const canvasManager = setupCanvas(canvas);
  const assets = new AssetManager();
  const assetSummary = await assets.loadManifest(CONFIG.assets);

  if (assetSummary.errors.length > 0 && statusText) {
    statusText.textContent = `Loaded with ${assetSummary.errors.length} missing asset(s)`;
  }

  const input = createInput(canvas, canvasManager.screenToWorld);
  const game = new Game(canvasManager.ctx, input, assets);

  const loop = createGameLoop({
    update: (dt) => game.update(dt),
    render: () => game.render(),
    onStats: (stats) => {
      if (fpsText) {
        fpsText.textContent = `FPS: ${stats.fps} (${stats.frameMs} ms)`;
      }
    },
    onError: (err, phase, count) => {
      console.error(`[TankTrail:${phase}] Error #${count}:`, err);
      if (count >= CONFIG.maxConsecutiveErrors) {
        showErrorOverlay(`Game loop stopped after repeated errors: ${err.message || err}`);
      }
    },
  });

  // Expose read-only diagnostics for debugging and automated verification
  window.__TANK_TRAIL__ = {
    version: '0.1.0',
    getCanvasMetrics: () => canvasManager.getMetrics(),
    getLoopStats: () => loop.getStats(),
    isRunning: () => loop.isRunning(),
    assetSummary,
  };

  loop.start();
}

window.addEventListener('error', (event) => {
  console.error('[TankTrail:window.error]', event.error || event.message);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[TankTrail:unhandledrejection]', event.reason);
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    init().catch((err) => {
      console.error('[TankTrail:init]', err);
      showErrorOverlay(`Initialization failed: ${err.message || err}`);
    });
  }, { once: true });
} else {
  init().catch((err) => {
    console.error('[TankTrail:init]', err);
    showErrorOverlay(`Initialization failed: ${err.message || err}`);
  });
}

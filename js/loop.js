import { CONFIG } from './config.js';

/**
 * Lightweight requestAnimationFrame loop with clamped delta time
 * and a throttled FPS callback to avoid DOM churn.
 */
export function createGameLoop({ update, render, onFps }) {
  let rafId = null;
  let running = false;
  let lastTime = 0;
  let frameCount = 0;
  let fpsElapsed = 0;

  function tick(now) {
    if (!running) return;

    const rawDt = (now - lastTime) / 1000;
    lastTime = now;

    const dt = Math.min(Math.max(rawDt, 0), CONFIG.maxDeltaSeconds);
    update(dt);
    render();

    frameCount += 1;
    fpsElapsed += rawDt;
    if (fpsElapsed >= 0.5) {
      if (onFps) {
        onFps(Math.round(frameCount / fpsElapsed));
      }
      frameCount = 0;
      fpsElapsed = 0;
    }

    rafId = window.requestAnimationFrame(tick);
  }

  return {
    start() {
      if (running) return;
      running = true;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
  };
}

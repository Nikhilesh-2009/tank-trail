import { CONFIG } from './config.js';

/**
 * Lightweight requestAnimationFrame loop with clamped delta time,
 * pause-on-hidden-tab handling, performance stats, and safe error handling.
 */
export function createGameLoop({ update, render, onStats, onError }) {
  let rafId = null;
  let running = false;
  let paused = false;
  let lastTime = 0;
  let frameCount = 0;
  let sampleElapsed = 0;
  let workTimeTotalMs = 0;
  let consecutiveErrors = 0;
  let lastStats = { fps: 0, frameMs: 0, dtMs: 0 };

  function handleError(phase, err) {
    consecutiveErrors += 1;
    if (onError) {
      onError(err, phase, consecutiveErrors);
    } else {
      console.error(`[GameLoop:${phase}]`, err);
    }

    if (consecutiveErrors >= CONFIG.maxConsecutiveErrors) {
      stop();
    }
  }

  function tick(now) {
    if (!running || paused) return;

    const rawDt = Math.max(0, (now - lastTime) / 1000);
    lastTime = now;

    const dt = Math.min(rawDt, CONFIG.maxDeltaSeconds);
    const workStart = performance.now();

    try {
      update(dt);
      render();
      consecutiveErrors = 0;
    } catch (err) {
      handleError('tick', err);
      if (!running) return;
    }

    const workMs = performance.now() - workStart;
    workTimeTotalMs += workMs;
    frameCount += 1;
    sampleElapsed += rawDt;

    if (sampleElapsed >= CONFIG.fpsSampleInterval) {
      lastStats = {
        fps: Math.round(frameCount / sampleElapsed),
        frameMs: Number((workTimeTotalMs / frameCount).toFixed(2)),
        dtMs: Number((dt * 1000).toFixed(2)),
      };
      if (onStats) {
        onStats(lastStats);
      }
      frameCount = 0;
      sampleElapsed = 0;
      workTimeTotalMs = 0;
    }

    rafId = window.requestAnimationFrame(tick);
  }

  function onVisibilityChange() {
    if (!running) return;
    if (document.hidden) {
      paused = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else {
      paused = false;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function start() {
    if (running) return;
    running = true;
    paused = false;
    consecutiveErrors = 0;
    lastTime = performance.now();
    document.addEventListener('visibilitychange', onVisibilityChange);
    rafId = window.requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    paused = false;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  return {
    start,
    stop,
    getStats: () => ({ ...lastStats }),
    isRunning: () => running && !paused,
  };
}

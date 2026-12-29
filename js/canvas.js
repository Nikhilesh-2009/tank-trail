import { CONFIG } from './config.js';

/**
 * Configures a responsive 900x600 logical canvas optimized for
 * Windows 11 displays and low-end integrated graphics.
 */
export function setupCanvas(canvas) {
  if (!canvas || typeof canvas.getContext !== 'function') {
    throw new Error('Invalid canvas element provided to setupCanvas.');
  }

  const ctx = canvas.getContext('2d', {
    alpha: false, // Opaque canvas lets the compositor skip alpha blending
    desynchronized: true, // Hints lower latency where supported
  });

  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.');
  }

  let scale = 1;
  let displayW = CONFIG.width;
  let displayH = CONFIG.height;

  function resize() {
    const parent = canvas.parentElement;
    const availW = Math.max(1, parent ? parent.clientWidth : window.innerWidth);
    const availH = Math.max(1, parent ? parent.clientHeight : window.innerHeight);

    // Fit 900x600 cleanly inside parent container preserving 3:2 aspect ratio
    const fitScale = Math.min(availW / CONFIG.width, availH / CONFIG.height);
    displayW = Math.max(1, Math.floor(CONFIG.width * fitScale));
    displayH = Math.max(1, Math.floor(CONFIG.height * fitScale));

    const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxDpr);
    const backingW = Math.max(1, Math.floor(displayW * dpr));
    const backingH = Math.max(1, Math.floor(displayH * dpr));

    if (canvas.width !== backingW || canvas.height !== backingH) {
      canvas.width = backingW;
      canvas.height = backingH;
    }

    canvas.style.width = `${displayW}px`;
    canvas.style.height = `${displayH}px`;

    scale = backingW / CONFIG.width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = true;
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * CONFIG.width;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * CONFIG.height;
    return { x, y };
  }

  let observer = null;
  if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
    observer = new ResizeObserver(resize);
    observer.observe(canvas.parentElement);
  }
  window.addEventListener('resize', resize);
  resize();

  return {
    ctx,
    resize,
    screenToWorld,
    getMetrics() {
      return {
        logicalWidth: CONFIG.width,
        logicalHeight: CONFIG.height,
        displayWidth: displayW,
        displayHeight: displayH,
        backingWidth: canvas.width,
        backingHeight: canvas.height,
        dpr: Math.min(window.devicePixelRatio || 1, CONFIG.maxDpr),
        scale,
      };
    },
    destroy() {
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      window.removeEventListener('resize', resize);
    },
  };
}

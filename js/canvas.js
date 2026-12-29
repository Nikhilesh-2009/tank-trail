import { CONFIG } from './config.js';

/**
 * Configures a responsive 900x600 logical canvas optimized for
 * Windows 11 displays and low-end integrated graphics.
 */
export function setupCanvas(canvas) {
  const ctx = canvas.getContext('2d', {
    alpha: false, // Opaque canvas lets the compositor skip alpha blending
    desynchronized: true, // Hints lower latency where supported
  });

  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.');
  }

  let scale = 1;

  function resize() {
    const parent = canvas.parentElement;
    const availW = parent ? parent.clientWidth : window.innerWidth;
    const availH = parent ? parent.clientHeight : window.innerHeight;

    // Fit 900x600 cleanly inside parent container preserving 3:2 aspect ratio
    const fitScale = Math.min(availW / CONFIG.width, availH / CONFIG.height);
    const displayW = Math.max(1, Math.floor(CONFIG.width * fitScale));
    const displayH = Math.max(1, Math.floor(CONFIG.height * fitScale));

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

  resize();
  window.addEventListener('resize', resize);

  return {
    ctx,
    resize,
    destroy() {
      window.removeEventListener('resize', resize);
    },
  };
}

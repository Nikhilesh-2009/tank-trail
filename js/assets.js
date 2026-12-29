import { CONFIG } from './config.js';

/**
 * Lightweight, fault-tolerant asset manager for images and audio.
 * Missing or timed-out assets are recorded as errors without crashing startup.
 */
export class AssetManager {
  constructor(options = {}) {
    this.timeoutMs = options.timeoutMs ?? CONFIG.assetTimeoutMs;
    this.images = new Map();
    this.audio = new Map();
    this.errors = [];
    this.total = 0;
    this.loaded = 0;
  }

  get progress() {
    return this.total === 0 ? 1 : this.loaded / this.total;
  }

  loadImage(key, src) {
    return new Promise((resolve) => {
      const img = new Image();
      let settled = false;

      const finish = (ok, reason) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        this.loaded += 1;
        if (ok) {
          this.images.set(key, img);
          resolve(img);
        } else {
          this.errors.push({ type: 'image', key, src, reason });
          resolve(null);
        }
      };

      const timer = window.setTimeout(
        () => finish(false, `Timed out after ${this.timeoutMs}ms`),
        this.timeoutMs
      );

      img.addEventListener('load', () => finish(true), { once: true });
      img.addEventListener('error', () => finish(false, 'Failed to load image'), { once: true });
      img.src = src;
    });
  }

  loadAudio(key, src) {
    return new Promise((resolve) => {
      const el = new Audio();
      el.preload = 'auto';
      let settled = false;

      const finish = (ok, reason) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        this.loaded += 1;
        if (ok) {
          this.audio.set(key, el);
          resolve(el);
        } else {
          this.errors.push({ type: 'audio', key, src, reason });
          resolve(null);
        }
      };

      const timer = window.setTimeout(
        () => finish(false, `Timed out after ${this.timeoutMs}ms`),
        this.timeoutMs
      );

      el.addEventListener('canplaythrough', () => finish(true), { once: true });
      el.addEventListener('error', () => finish(false, 'Failed to load audio'), { once: true });
      el.src = src;
    });
  }

  async loadManifest(manifest = CONFIG.assets, onProgress) {
    const imageEntries = Object.entries(manifest.images || {});
    const audioEntries = Object.entries(manifest.audio || {});
    this.total = imageEntries.length + audioEntries.length;
    this.loaded = 0;
    this.errors = [];

    if (this.total === 0) {
      if (onProgress) onProgress(1);
      return { loaded: 0, total: 0, errors: [] };
    }

    const tasks = [
      ...imageEntries.map(([key, src]) =>
        this.loadImage(key, src).then((res) => {
          if (onProgress) onProgress(this.progress);
          return res;
        })
      ),
      ...audioEntries.map(([key, src]) =>
        this.loadAudio(key, src).then((res) => {
          if (onProgress) onProgress(this.progress);
          return res;
        })
      ),
    ];

    await Promise.all(tasks);
    return {
      loaded: this.images.size + this.audio.size,
      total: this.total,
      errors: [...this.errors],
    };
  }

  getImage(key) {
    return this.images.get(key) || null;
  }

  getAudio(key) {
    return this.audio.get(key) || null;
  }
}

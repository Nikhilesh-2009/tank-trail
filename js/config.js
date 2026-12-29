export const CONFIG = Object.freeze({
  title: 'Tank Trail',
  width: 900,
  height: 600,
  // Cap DPR to 1.5 so high-DPI displays don't overload low-end integrated GPUs
  maxDpr: 1.5,
  targetFps: 60,
  maxDeltaSeconds: 0.05,
  maxConsecutiveErrors: 3,
  fpsSampleInterval: 0.5,
  assetTimeoutMs: 5000,
  debug: false,
  assets: Object.freeze({
    images: Object.freeze({}),
    audio: Object.freeze({}),
  }),
  colors: Object.freeze({
    background: '#161c24',
    grid: '#202936',
    border: '#344358',
    tankBody: '#4ecdc4',
    tankTurret: '#e6edf3',
    trail: 'rgba(78, 205, 196, 0.28)',
    text: '#c9d4e3',
    errorBg: 'rgba(17, 22, 29, 0.92)',
    errorText: '#ff8a80',
  }),
});

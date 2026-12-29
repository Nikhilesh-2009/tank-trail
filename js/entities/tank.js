import { CONFIG } from '../config.js';

export class Tank {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.angle = 0;
    this.speed = 210;
    this.size = 24;
    this.trail = [];
    this.maxTrailLength = 90;
    this.trailTimer = 0;
  }

  update(dt, input) {
    const move = input.getMoveVector();
    if (move.x === 0 && move.y === 0) return;

    this.x += move.x * this.speed * dt;
    this.y += move.y * this.speed * dt;
    this.angle = Math.atan2(move.y, move.x);

    const pad = this.size * 0.75;
    this.x = Math.max(pad, Math.min(CONFIG.width - pad, this.x));
    this.y = Math.max(pad, Math.min(CONFIG.height - pad, this.y));

    this.trailTimer += dt;
    if (this.trailTimer >= 0.03) {
      this.trailTimer = 0;
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > this.maxTrailLength) {
        this.trail.shift();
      }
    }
  }

  render(ctx) {
    // Draw lightweight trail polyline (single stroke path for low GPU overhead)
    if (this.trail.length > 1) {
      ctx.beginPath();
      ctx.moveTo(this.trail[0].x, this.trail[0].y);
      for (let i = 1; i < this.trail.length; i += 1) {
        ctx.lineTo(this.trail[i].x, this.trail[i].y);
      }
      ctx.strokeStyle = CONFIG.colors.trail;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Body
    ctx.fillStyle = CONFIG.colors.tankBody;
    ctx.fillRect(-14, -10, 28, 20);

    // Turret and barrel
    ctx.fillStyle = CONFIG.colors.tankTurret;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillRect(4, -2.5, 14, 5);

    ctx.restore();
  }
}

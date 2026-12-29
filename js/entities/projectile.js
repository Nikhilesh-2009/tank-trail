/**
 * Lightweight enemy projectile shell.
 */
export class Projectile {
  constructor(x, y, vx, vy, radius = 5, owner = 'enemy') {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.owner = owner;
    this.alive = true;
  }

  update(dt) {
    if (!this.alive) return;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  collidesWithCircle(cx, cy, cr) {
    const dist = Math.hypot(this.x - cx, this.y - cy);
    return dist <= this.radius + cr;
  }

  render(ctx) {
    if (!this.alive) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    if (this.owner === 'player') {
      ctx.fillStyle = '#e0f2fe';
      ctx.fill();
      ctx.strokeStyle = '#06b6d4';
    } else {
      ctx.fillStyle = '#fde047';
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
    }
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

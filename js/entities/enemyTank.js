/**
 * Patrolling hostile enemy tank for moderate-difficulty encounters.
 * Moves smoothly between waypoints at a fair, readable speed.
 */
export class EnemyTank {
  constructor(def) {
    this.id = def.id || 'enemy-tank';
    this.waypoints = def.waypoints.map((p) => ({ x: p.x, y: p.y }));
    this.speed = def.speed ?? 68;
    this.boundRadius = def.boundRadius ?? 22;
    this.canShoot = Boolean(def.canShoot);
    this.fireCooldown = def.fireCooldown ?? 2.2;
    this.fireRange = def.fireRange ?? 340;
    this.projectileSpeed = def.projectileSpeed ?? 220;
    this.reset();
  }

  reset() {
    const start = this.waypoints[0];
    this.x = start.x;
    this.y = start.y;
    this.waypointIndex = this.waypoints.length > 1 ? 1 : 0;
    this.angle = 0;
    this.turretAngle = Math.PI;
    this.trackOffset = 0;
    this.fireTimer = this.fireCooldown * 0.6;
  }

  update(dt, playerTank = null, battlefield = null, onShoot = null) {
    if (this.waypoints.length < 2 || dt <= 0) return;

    const target = this.waypoints[this.waypointIndex];
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= this.speed * dt + 2) {
      this.x = target.x;
      this.y = target.y;
      this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
    } else {
      const nx = dx / dist;
      const ny = dy / dist;
      this.x += nx * this.speed * dt;
      this.y += ny * this.speed * dt;
      this.angle = Math.atan2(ny, nx);
      this.trackOffset = (this.trackOffset + this.speed * dt) % 10;
    }

    if (playerTank) {
      this.turretAngle = Math.atan2(playerTank.y - this.y, playerTank.x - this.x);

      if (this.canShoot && onShoot) {
        this.fireTimer = Math.max(0, this.fireTimer - dt);
        const distToPlayer = Math.hypot(playerTank.x - this.x, playerTank.y - this.y);
        const clearShot = battlefield
          ? battlefield.hasLineOfSight(this.x, this.y, playerTank.x, playerTank.y)
          : true;

        if (this.fireTimer <= 0 && distToPlayer <= this.fireRange && clearShot) {
          this.fireTimer = this.fireCooldown;
          const muzzleDist = 28;
          const mx = this.x + Math.cos(this.turretAngle) * muzzleDist;
          const my = this.y + Math.sin(this.turretAngle) * muzzleDist;
          onShoot(
            mx,
            my,
            Math.cos(this.turretAngle) * this.projectileSpeed,
            Math.sin(this.turretAngle) * this.projectileSpeed
          );
        }
      }
    } else {
      this.turretAngle = this.angle;
    }
  }

  collidesWith(tank) {
    const dist = Math.hypot(this.x - tank.x, this.y - tank.y);
    return dist <= this.boundRadius + tank.boundRadius * 0.78;
  }

  render(ctx) {
    // Hull & animated tracks
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Tracks
    ctx.fillStyle = '#181c22';
    ctx.fillRect(-21, -18, 42, 7);
    ctx.fillRect(-21, 11, 42, 7);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(-18, -11, 40, 26);

    // Armored hostile body
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-19, -13, 38, 26);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-15, -9, 30, 18);
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-19, -13, 38, 26);

    ctx.restore();

    // Tracking turret & barrel
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.turretAngle);

    ctx.fillStyle = '#374151';
    ctx.fillRect(6, -2.5, 22, 5);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1;
    ctx.strokeRect(6, -2.5, 22, 5);

    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#7f1d1d';
    ctx.fill();
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#f87171';
    ctx.fill();

    ctx.restore();
  }
}

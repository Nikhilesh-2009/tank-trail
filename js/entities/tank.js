import { CONFIG } from '../config.js';

function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function moveAngleToward(current, target, maxDelta) {
  const diff = normalizeAngle(target - current);
  if (Math.abs(diff) <= maxDelta) return target;
  return current + Math.sign(diff) * maxDelta;
}

/**
 * Detailed player tank with animated tracks, layered armored body,
 * rotating turret, barrel with muzzle brake, smooth acceleration,
 * turning, and strict boundary clamping.
 */
export class Tank {
  constructor(x = CONFIG.width / 2, y = CONFIG.height / 2) {
    this.x = x;
    this.y = y;

    // Hull & turret orientation (radians; 0 points right)
    this.angle = 0;
    this.turretAngle = 0;

    // Physical dimensions
    this.hullLength = 46;
    this.hullWidth = 34;
    this.trackWidth = 8;
    this.boundRadius = 26;

    // Motion & tuning
    this.speed = 0;
    this.maxSpeed = 230;
    this.maxReverseSpeed = 120;
    this.acceleration = 420;
    this.deceleration = 560;
    this.drag = 260;
    this.turnSpeed = 2.8; // rad/s
    this.turretTurnSpeed = 4.6; // rad/s

    // Animated tread offset
    this.trackOffset = 0;

    // Lightweight tread trail
    this.leftTrail = [];
    this.rightTrail = [];
    this.maxTrailLength = 65;
    this.trailTimer = 0;
    this.muzzleFlashTimer = 0;
  }

  reset(x = CONFIG.width / 2, y = CONFIG.height / 2, angle = 0) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.turretAngle = angle;
    this.speed = 0;
    this.trackOffset = 0;
    this.leftTrail = [];
    this.rightTrail = [];
    this.trailTimer = 0;
    this.muzzleFlashTimer = 0;
  }

  triggerMuzzleFlash() {
    this.muzzleFlashTimer = 0.08;
  }

  update(dt, input, battlefield = null) {
    if (dt <= 0) return;
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    }

    const throttle = input.getThrottle();
    const turn = input.getTurn();
    const turretTurn = input.getTurretTurn ? input.getTurretTurn() : 0;
    const pointer = input.getPointer ? input.getPointer() : null;

    // Smooth hull turning (allow slight steering even when stationary)
    if (turn !== 0) {
      const turnFactor = Math.abs(this.speed) > 15 ? (this.speed >= 0 ? 1 : -1) : 1;
      this.angle = normalizeAngle(this.angle + turn * turnFactor * this.turnSpeed * dt);
    }

    // Acceleration, reverse, and natural coasting drag
    if (throttle > 0) {
      const rate = this.speed < 0 ? this.deceleration : this.acceleration;
      this.speed = Math.min(this.maxSpeed, this.speed + rate * dt);
    } else if (throttle < 0) {
      const rate = this.speed > 0 ? this.deceleration : this.acceleration;
      this.speed = Math.max(-this.maxReverseSpeed, this.speed - rate * dt);
    } else if (this.speed !== 0) {
      const drop = this.drag * dt;
      if (Math.abs(this.speed) <= drop) {
        this.speed = 0;
      } else {
        this.speed -= Math.sign(this.speed) * drop;
      }
    }

    // Move along hull heading
    const dx = Math.cos(this.angle) * this.speed * dt;
    const dy = Math.sin(this.angle) * this.speed * dt;
    this.x += dx;
    this.y += dy;

    // Animate tread links
    this.trackOffset = (this.trackOffset + this.speed * dt) % 10;

    // Clamp strictly inside the battlefield and slide smoothly around obstacles
    let hitWall = false;
    if (battlefield) {
      const resolved = battlefield.resolveCircleCollision(this.x, this.y, this.boundRadius);
      this.x = resolved.x;
      this.y = resolved.y;
      hitWall = resolved.collided;
    } else {
      const minX = this.boundRadius;
      const maxX = CONFIG.width - this.boundRadius;
      const minY = this.boundRadius;
      const maxY = CONFIG.height - this.boundRadius;

      if (this.x < minX) {
        this.x = minX;
        hitWall = true;
      } else if (this.x > maxX) {
        this.x = maxX;
        hitWall = true;
      }
      if (this.y < minY) {
        this.y = minY;
        hitWall = true;
      } else if (this.y > maxY) {
        this.y = maxY;
        hitWall = true;
      }
    }
    if (hitWall) {
      this.speed *= 0.65;
    }

    // Turret rotation: manual Q/E > pointer aim > follow hull
    if (turretTurn !== 0) {
      this.turretAngle = normalizeAngle(
        this.turretAngle + turretTurn * this.turretTurnSpeed * dt
      );
    } else if (pointer) {
      const targetAngle = Math.atan2(pointer.y - this.y, pointer.x - this.x);
      this.turretAngle = moveAngleToward(
        this.turretAngle,
        targetAngle,
        this.turretTurnSpeed * dt
      );
    } else {
      this.turretAngle = moveAngleToward(
        this.turretAngle,
        this.angle,
        this.turretTurnSpeed * 0.65 * dt
      );
    }

    // Record dual tread marks when moving
    if (Math.abs(this.speed) > 10) {
      this.trailTimer += dt;
      if (this.trailTimer >= 0.04) {
        this.trailTimer = 0;
        const perpX = -Math.sin(this.angle);
        const perpY = Math.cos(this.angle);
        const trackHalfOffset = this.hullWidth / 2;

        this.leftTrail.push({
          x: this.x + perpX * trackHalfOffset,
          y: this.y + perpY * trackHalfOffset,
        });
        this.rightTrail.push({
          x: this.x - perpX * trackHalfOffset,
          y: this.y - perpY * trackHalfOffset,
        });

        if (this.leftTrail.length > this.maxTrailLength) this.leftTrail.shift();
        if (this.rightTrail.length > this.maxTrailLength) this.rightTrail.shift();
      }
    }
  }

  renderTrail(ctx, points) {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.strokeStyle = CONFIG.colors.trail;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  renderTracks(ctx) {
    const halfL = this.hullLength / 2;
    const halfW = this.hullWidth / 2;
    const tw = this.trackWidth;
    const offsetsY = [-halfW - tw * 0.3, halfW - tw * 0.7];

    for (const ty of offsetsY) {
      // Track base
      ctx.fillStyle = '#1e252e';
      ctx.fillRect(-halfL - 1, ty, this.hullLength + 2, tw);
      ctx.strokeStyle = '#384658';
      ctx.lineWidth = 1;
      ctx.strokeRect(-halfL - 1, ty, this.hullLength + 2, tw);

      // Animated tread links
      ctx.fillStyle = '#4c5c70';
      const startX = -halfL + ((this.trackOffset % 10) + 10) % 10 - 6;
      for (let x = startX; x < halfL; x += 10) {
        if (x + 3 > -halfL && x < halfL) {
          ctx.fillRect(x, ty + 1, 3, tw - 2);
        }
      }
    }
  }

  renderHull(ctx) {
    const halfL = this.hullLength / 2;
    const halfW = this.hullWidth / 2;

    // Ground contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(-halfL + 3, -halfW + 4, this.hullLength, this.hullWidth);

    // Main armored body
    ctx.fillStyle = '#2d938c';
    ctx.fillRect(-halfL + 2, -halfW + 3, this.hullLength - 4, this.hullWidth - 6);

    // Upper armor deck highlight
    ctx.fillStyle = CONFIG.colors.tankBody;
    ctx.fillRect(-halfL + 6, -halfW + 6, this.hullLength - 12, this.hullWidth - 12);

    // Front glacis indicator strip
    ctx.fillStyle = '#8ef0e8';
    ctx.fillRect(halfL - 8, -halfW + 7, 4, this.hullWidth - 14);

    // Rear engine vents
    ctx.fillStyle = '#1d4d4a';
    for (let vy = -8; vy <= 6; vy += 5) {
      ctx.fillRect(-halfL + 7, vy, 8, 2.5);
    }

    // Crisp hull outline
    ctx.strokeStyle = '#102426';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-halfL + 2, -halfW + 3, this.hullLength - 4, this.hullWidth - 6);
  }

  renderTurret(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.turretAngle);

    // Barrel shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(8, -1.5, 24, 6);

    // Cannon barrel
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(8, -3, 22, 6);
    ctx.strokeStyle = '#1b2633';
    ctx.lineWidth = 1;
    ctx.strokeRect(8, -3, 22, 6);

    // Muzzle brake
    ctx.fillStyle = '#e6edf3';
    ctx.fillRect(28, -4.5, 6, 9);
    ctx.strokeRect(28, -4.5, 6, 9);

    // Muzzle flash burst when firing
    if (this.muzzleFlashTimer > 0) {
      ctx.beginPath();
      ctx.arc(38, 0, 8 + this.muzzleFlashTimer * 60, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(37, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    // Turret body
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#38a9a1';
    ctx.fill();
    ctx.strokeStyle = '#102426';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner cupola / hatch
    ctx.beginPath();
    ctx.arc(-2, 0, 6, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.colors.tankTurret;
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  render(ctx) {
    // Dual tread trails behind the tank
    this.renderTrail(ctx, this.leftTrail);
    this.renderTrail(ctx, this.rightTrail);

    // Hull & animated tracks
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    this.renderTracks(ctx);
    this.renderHull(ctx);
    ctx.restore();

    // Rotating turret & barrel on top
    this.renderTurret(ctx);
  }
}

function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export const ENEMY_STATES = Object.freeze({
  PATROL: 'patrol',
  SUSPICIOUS: 'suspicious',
  PURSUIT: 'pursuit',
});

/**
 * Enemy tank with patrol, FOV cone detection, strict LOS wall blocking,
 * investigation (suspicious), pursuit, color-coded visual state,
 * and tangent-based obstacle avoidance so it never gets stuck.
 */
export class EnemyTank {
  constructor(def) {
    this.id = def.id || 'enemy-tank';
    this.waypoints = def.waypoints.map((p) => ({ x: p.x, y: p.y }));
    this.speed = def.speed ?? 68;
    this.boundRadius = def.boundRadius ?? 22;

    // Vision / FOV cone
    this.visionRange = def.visionRange ?? 280;
    this.fovAngle = def.fovAngle ?? Math.PI * 0.55; // ~100 deg cone

    // Combat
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
    this.turretAngle = 0;
    this.trackOffset = 0;
    this.fireTimer = this.fireCooldown * 0.6;

    // AI state
    this.state = ENEMY_STATES.PATROL;
    this.suspicion = 0; // 0..1
    this.lastKnownPos = null;
    this.investigateTimer = 0;
    this.avoidDir = 1;
  }

  getStateColors() {
    if (this.state === ENEMY_STATES.PURSUIT) {
      return {
        hull: '#991b1b',
        deck: '#dc2626',
        turret: '#7f1d1d',
        stroke: '#fca5a5',
        cone: 'rgba(239, 68, 68, 0.16)',
        coneEdge: 'rgba(239, 68, 68, 0.45)',
      };
    }
    if (this.state === ENEMY_STATES.SUSPICIOUS) {
      return {
        hull: '#a16207',
        deck: '#eab308',
        turret: '#854d0e',
        stroke: '#fef08a',
        cone: 'rgba(250, 204, 21, 0.16)',
        coneEdge: 'rgba(250, 204, 21, 0.45)',
      };
    }
    return {
      hull: '#166534',
      deck: '#22c55e',
      turret: '#14532d',
      stroke: '#86efac',
      cone: 'rgba(34, 197, 94, 0.12)',
      coneEdge: 'rgba(34, 197, 94, 0.35)',
    };
  }

  canSeePlayer(playerTank, battlefield) {
    if (!playerTank) return false;
    const dx = playerTank.x - this.x;
    const dy = playerTank.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > this.visionRange) return false;

    const angleToPlayer = Math.atan2(dy, dx);
    const diff = Math.abs(normalizeAngle(angleToPlayer - this.turretAngle));
    if (diff > this.fovAngle * 0.5) return false;

    if (battlefield && !battlefield.hasLineOfSight(this.x, this.y, playerTank.x, playerTank.y)) {
      return false;
    }
    return true;
  }

  moveToward(targetX, targetY, speed, dt, battlefield) {
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 2) return true;

    const nx = dx / dist;
    const ny = dy / dist;
    const step = Math.min(dist, speed * dt);

    let nextX = this.x + nx * step;
    let nextY = this.y + ny * step;

    if (battlefield) {
      const direct = battlefield.resolveCircleCollision(nextX, nextY, this.boundRadius);
      if (direct.collided) {
        // Obstacle avoidance: try tangent left/right to slide around obstacles cleanly
        const px = -ny * this.avoidDir;
        const py = nx * this.avoidDir;
        const alt1 = battlefield.resolveCircleCollision(
          this.x + px * step,
          this.y + py * step,
          this.boundRadius
        );
        if (!alt1.collided) {
          nextX = alt1.x;
          nextY = alt1.y;
        } else {
          this.avoidDir *= -1;
          const alt2 = battlefield.resolveCircleCollision(
            this.x - px * step,
            this.y - py * step,
            this.boundRadius
          );
          nextX = alt2.x;
          nextY = alt2.y;
        }
      } else {
        nextX = direct.x;
        nextY = direct.y;
      }
    }

    const movedX = nextX - this.x;
    const movedY = nextY - this.y;
    if (Math.hypot(movedX, movedY) > 0.05) {
      this.angle = Math.atan2(movedY, movedX);
      this.trackOffset = (this.trackOffset + Math.hypot(movedX, movedY)) % 10;
    }
    this.x = nextX;
    this.y = nextY;
    return dist <= speed * dt + 4;
  }

  update(dt, playerTank = null, battlefield = null, onShoot = null) {
    if (dt <= 0) return;

    const seesPlayer = this.canSeePlayer(playerTank, battlefield);

    if (seesPlayer) {
      this.lastKnownPos = { x: playerTank.x, y: playerTank.y };
      this.suspicion = Math.min(1, this.suspicion + dt * 1.4);
      this.investigateTimer = 3.0;
      this.state = this.suspicion >= 1 ? ENEMY_STATES.PURSUIT : ENEMY_STATES.SUSPICIOUS;
    } else {
      this.suspicion = Math.max(0, this.suspicion - dt * 0.35);
      if (this.state === ENEMY_STATES.PURSUIT || this.state === ENEMY_STATES.SUSPICIOUS) {
        this.investigateTimer = Math.max(0, this.investigateTimer - dt);
        if (this.investigateTimer <= 0 && this.suspicion <= 0.05) {
          this.state = ENEMY_STATES.PATROL;
          this.lastKnownPos = null;
        } else {
          this.state = ENEMY_STATES.SUSPICIOUS;
        }
      }
    }

    // Movement behavior by state
    if (this.state === ENEMY_STATES.PURSUIT && playerTank) {
      const target = seesPlayer ? playerTank : (this.lastKnownPos || playerTank);
      this.moveToward(target.x, target.y, this.speed * 1.15, dt, battlefield);
      this.turretAngle = Math.atan2(target.y - this.y, target.x - this.x);
    } else if (this.state === ENEMY_STATES.SUSPICIOUS && this.lastKnownPos) {
      const arrived = this.moveToward(
        this.lastKnownPos.x,
        this.lastKnownPos.y,
        this.speed * 0.9,
        dt,
        battlefield
      );
      this.turretAngle = Math.atan2(this.lastKnownPos.y - this.y, this.lastKnownPos.x - this.x);
      if (arrived && !seesPlayer) {
        this.investigateTimer = Math.max(0, this.investigateTimer - dt * 1.5);
      }
    } else if (this.waypoints.length >= 2) {
      const wp = this.waypoints[this.waypointIndex];
      const arrived = this.moveToward(wp.x, wp.y, this.speed, dt, battlefield);
      if (arrived) {
        this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
      }
      this.turretAngle = this.angle;
    }

    // Shooting strictly requires PURSUIT state, LOS, and range
    if (this.canShoot && onShoot && playerTank && this.state === ENEMY_STATES.PURSUIT) {
      this.fireTimer = Math.max(0, this.fireTimer - dt);
      const distToPlayer = Math.hypot(playerTank.x - this.x, playerTank.y - this.y);
      const clearShot = battlefield
        ? battlefield.hasLineOfSight(this.x, this.y, playerTank.x, playerTank.y)
        : true;

      if (this.fireTimer <= 0 && distToPlayer <= this.fireRange && clearShot) {
        this.fireTimer = this.fireCooldown;
        const muzzleDist = 28;
        onShoot(
          this.x + Math.cos(this.turretAngle) * muzzleDist,
          this.y + Math.sin(this.turretAngle) * muzzleDist,
          Math.cos(this.turretAngle) * this.projectileSpeed,
          Math.sin(this.turretAngle) * this.projectileSpeed
        );
      }
    }
  }

  collidesWith(tank) {
    const dist = Math.hypot(this.x - tank.x, this.y - tank.y);
    return dist <= this.boundRadius + tank.boundRadius * 0.78;
  }

  render(ctx) {
    const colors = this.getStateColors();

    // Subtle FOV vision cone
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(
      0,
      0,
      this.visionRange * 0.65,
      this.turretAngle - this.fovAngle * 0.5,
      this.turretAngle + this.fovAngle * 0.5
    );
    ctx.closePath();
    ctx.fillStyle = colors.cone;
    ctx.fill();
    ctx.strokeStyle = colors.coneEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Hull & tracks
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    ctx.fillStyle = '#181c22';
    ctx.fillRect(-21, -18, 42, 7);
    ctx.fillRect(-21, 11, 42, 7);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(-18, -11, 40, 26);

    ctx.fillStyle = colors.hull;
    ctx.fillRect(-19, -13, 38, 26);
    ctx.fillStyle = colors.deck;
    ctx.fillRect(-15, -9, 30, 18);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-19, -13, 38, 26);

    ctx.restore();

    // Turret & barrel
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
    ctx.fillStyle = colors.turret;
    ctx.fill();
    ctx.strokeStyle = colors.stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }
}

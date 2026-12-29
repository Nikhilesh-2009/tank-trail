import { CONFIG } from './config.js';

/**
 * Manages dangerous battlefield hazards (mines, explosive barrels,
 * hostile barriers, moving patrolling obstacles, and environmental hazards)
 * plus lightweight explosion effects.
 *
 * Ordinary static obstacles stay in Battlefield and block movement;
 * dangerous hazards trigger an explosion and mission failure.
 */
export class HazardManager {
  constructor(customHazardDefs = null) {
    this.time = 0;
    this.explosions = [];
    this.hazardDefs = customHazardDefs !== null
      ? customHazardDefs.map((d) => ({ ...d }))
      : [
      // Land mines (small circular triggers along side flanks)
      { id: 'mine-nw', type: 'mine', x: 345, y: 120, radius: 13 },
      { id: 'mine-se', type: 'mine', x: 520, y: 478, radius: 13 },

      // Explosive fuel barrels
      { id: 'barrel-sw', type: 'barrel', x: 162, y: 368, radius: 15 },
      { id: 'barrel-ne', type: 'barrel', x: 742, y: 204, radius: 15 },

      // Hostile electrified barriers (AABB triggers)
      { id: 'hostile-n', type: 'hostile_barrier', x: 548, y: 184, w: 64, h: 16 },
      { id: 'hostile-s', type: 'hostile_barrier', x: 264, y: 382, w: 64, h: 16 },

      // Moving patrolling hazard obstacles
      {
        id: 'patrol-w',
        type: 'moving_obstacle',
        x: 340,
        y: 230,
        w: 28,
        h: 28,
        axis: 'y',
        min: 204,
        max: 374,
        speed: 58,
        dir: 1,
      },
      {
        id: 'patrol-e',
        type: 'moving_obstacle',
        x: 560,
        y: 332,
        w: 28,
        h: 28,
        axis: 'y',
        min: 204,
        max: 374,
        speed: 52,
        dir: -1,
      },

      // Varied environmental hazards (burning fuel pit / acid pool)
      { id: 'fire-pit', type: 'env_hazard', variant: 'fire', x: 64, y: 298, radius: 22 },
      { id: 'acid-pool', type: 'env_hazard', variant: 'acid', x: 834, y: 188, radius: 22 },
    ];

    this.reset();
  }

  reset() {
    this.time = 0;
    this.explosions = [];
    this.hazards = this.hazardDefs.map((def) => ({
      ...def,
      triggered: false,
    }));
  }

  spawnExplosion(x, y) {
    const particles = [];
    const count = 18;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (i % 3) * 0.12;
      const speed = 55 + (i % 5) * 28;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + (i % 4) * 1.5,
        color: i % 2 === 0 ? '#f97316' : i % 3 === 0 ? '#fde047' : '#ef4444',
      });
    }

    this.explosions.push({
      x,
      y,
      age: 0,
      duration: 0.9,
      particles,
    });
  }

  getDefeatReason(type, variant) {
    switch (type) {
      case 'mine':
        return 'Hit a land mine!';
      case 'barrel':
        return 'Detonated an explosive barrel!';
      case 'hostile_barrier':
        return 'Hit a hostile electrified barrier!';
      case 'moving_obstacle':
        return 'Collided with a patrolling hazard!';
      case 'env_hazard':
        return variant === 'acid'
          ? 'Tank dissolved in toxic acid pool!'
          : 'Tank destroyed in burning fuel pit!';
      default:
        return 'Destroyed by battlefield hazard!';
    }
  }

  checkHit(h, tank) {
    const r = tank.boundRadius * 0.8;
    if (h.w !== undefined && h.h !== undefined) {
      const closestX = Math.max(h.x, Math.min(tank.x, h.x + h.w));
      const closestY = Math.max(h.y, Math.min(tank.y, h.y + h.h));
      const dx = tank.x - closestX;
      const dy = tank.y - closestY;
      return dx * dx + dy * dy <= r * r;
    }
    const dist = Math.hypot(tank.x - h.x, tank.y - h.y);
    return dist <= h.radius + r * 0.75;
  }

  update(dt, tank, mission) {
    this.time += dt;

    // Update explosion animations even during defeat state
    for (let i = this.explosions.length - 1; i >= 0; i -= 1) {
      const ex = this.explosions[i];
      ex.age += dt;
      for (const p of ex.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
      if (ex.age >= ex.duration) {
        this.explosions.splice(i, 1);
      }
    }

    if (mission.state !== 'playing') return;

    // Update moving obstacles and check all dangerous hazard collisions
    for (const h of this.hazards) {
      if (h.type === 'moving_obstacle') {
        const key = h.axis === 'x' ? 'x' : 'y';
        h[key] += h.dir * h.speed * dt;
        if (h[key] <= h.min) {
          h[key] = h.min;
          h.dir = 1;
        } else if (h[key] >= h.max) {
          h[key] = h.max;
          h.dir = -1;
        }
      }

      if (!h.triggered && this.checkHit(h, tank)) {
        h.triggered = true;
        const ex = h.w !== undefined ? h.x + h.w / 2 : h.x;
        const ey = h.h !== undefined ? h.y + h.h / 2 : h.y;
        this.spawnExplosion(ex, ey);
        this.spawnExplosion(tank.x, tank.y);
        mission.triggerDefeat(this.getDefeatReason(h.type, h.variant));
        return;
      }
    }
  }

  render(ctx) {
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 6);

    for (const h of this.hazards) {
      if (h.type === 'mine') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#334155';
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Pulsing red trigger light
        ctx.beginPath();
        ctx.arc(h.x, h.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(239, 68, 68, ${0.45 + pulse * 0.55})`;
        ctx.fill();
        ctx.restore();
      } else if (h.type === 'barrel') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#b91c1c';
        ctx.fill();
        ctx.strokeStyle = '#450a0a';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Yellow hazard ring
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius - 5, 0, Math.PI * 2);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      } else if (h.type === 'hostile_barrier') {
        ctx.save();
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(h.x, h.y, h.w, h.h);
        ctx.fillStyle = `rgba(239, 68, 68, ${0.55 + pulse * 0.4})`;
        for (let sx = h.x + 4; sx < h.x + h.w - 6; sx += 14) {
          ctx.fillRect(sx, h.y + 3, 7, h.h - 6);
        }
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(h.x, h.y, h.w, h.h);
        ctx.restore();
      } else if (h.type === 'moving_obstacle') {
        ctx.save();
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(h.x, h.y, h.w, h.h);
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 2;
        ctx.strokeRect(h.x, h.y, h.w, h.h);
        // X hazard mark
        ctx.beginPath();
        ctx.moveTo(h.x + 5, h.y + 5);
        ctx.lineTo(h.x + h.w - 5, h.y + h.h - 5);
        ctx.moveTo(h.x + h.w - 5, h.y + 5);
        ctx.lineTo(h.x + 5, h.y + h.h - 5);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      } else if (h.type === 'env_hazard') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        if (h.variant === 'acid') {
          ctx.fillStyle = `rgba(132, 204, 22, ${0.45 + pulse * 0.25})`;
          ctx.fill();
          ctx.strokeStyle = '#4d7c0f';
        } else {
          ctx.fillStyle = `rgba(234, 88, 12, ${0.5 + pulse * 0.28})`;
          ctx.fill();
          ctx.strokeStyle = '#9a3412';
        }
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * 0.5, 0, Math.PI * 2);
        ctx.fillStyle =
          h.variant === 'acid' ? 'rgba(217, 249, 157, 0.55)' : 'rgba(254, 240, 138, 0.55)';
        ctx.fill();
        ctx.restore();
      }
    }
  }

  renderExplosions(ctx) {
    for (const ex of this.explosions) {
      const t = ex.age / ex.duration;
      const alpha = Math.max(0, 1 - t);

      ctx.save();
      // Expanding shockwave ring
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, 12 + t * 56, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(254, 240, 138, ${alpha * 0.85})`;
      ctx.lineWidth = 4 * alpha;
      ctx.stroke();

      // Particles
      for (const p of ex.particles) {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.restore();
    }
  }
}

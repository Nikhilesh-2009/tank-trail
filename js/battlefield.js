import { CONFIG } from './config.js';

/**
 * Desert military battlefield with offscreen-cached terrain textures,
 * clear convoy navigation routes, varied static obstacles, and
 * smooth circle-vs-AABB collision resolution.
 */
export class Battlefield {
  constructor(width = CONFIG.width, height = CONFIG.height, customObstacles = null) {
    this.width = width;
    this.height = height;
    this.wallThickness = 14;
    this.terrainCanvas = null;

    // Varied static obstacles laid out with wide navigation lanes (>= 100px clearance).
    // Center spawn (450, 300) is completely open.
    this.obstacles = customObstacles
      ? customObstacles.map((o) => ({ ...o }))
      : [
      // Concrete bunkers (corner cover)
      { id: 'bunker-nw', type: 'bunker', x: 110, y: 90, w: 92, h: 64 },
      { id: 'bunker-se', type: 'bunker', x: 698, y: 446, w: 92, h: 64 },

      // Sandstone rock formations
      { id: 'rock-ne', type: 'rock', x: 700, y: 86, w: 84, h: 72 },
      { id: 'rock-sw', type: 'rock', x: 116, y: 438, w: 88, h: 68 },

      // Military supply crate clusters
      { id: 'crates-n', type: 'crates', x: 404, y: 96, w: 92, h: 48 },
      { id: 'crates-s', type: 'crates', x: 404, y: 456, w: 92, h: 48 },

      // Sandbag barricades flanking center lanes
      { id: 'sandbags-w', type: 'sandbags', x: 196, y: 268, w: 36, h: 64 },
      { id: 'sandbags-e', type: 'sandbags', x: 668, y: 268, w: 36, h: 64 },

      // Jersey barriers along diagonal routes
      { id: 'barrier-nw', type: 'barrier', x: 274, y: 198, w: 68, h: 24 },
      { id: 'barrier-se', type: 'barrier', x: 558, y: 378, w: 68, h: 24 },
    ];
  }

  /**
   * Simple deterministic PRNG so desert grain/details never flicker across reloads.
   */
  createRng(seed = 1337) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  ensureTerrainCache() {
    if (this.terrainCanvas || typeof document === 'undefined') return;
    const canvas = document.createElement('canvas');
    canvas.width = this.width;
    canvas.height = this.height;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    this.drawTerrain(ctx);
    this.terrainCanvas = canvas;
  }

  drawTerrain(ctx) {
    const rng = this.createRng(4242);

    // Base desert sand gradient
    const bg = ctx.createLinearGradient(0, 0, this.width, this.height);
    bg.addColorStop(0, '#c8ae7e');
    bg.addColorStop(0.5, '#bfa271');
    bg.addColorStop(1, '#ae9060');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

    // Soft dune bands
    ctx.fillStyle = 'rgba(255, 240, 200, 0.14)';
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      const y = i * 110 + 30;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(
        this.width * 0.33,
        y - 26,
        this.width * 0.66,
        y + 26,
        this.width,
        y - 10
      );
      ctx.lineTo(this.width, y + 48);
      ctx.lineTo(0, y + 48);
      ctx.closePath();
      ctx.fill();
    }

    // Main dirt convoy navigation routes (horizontal & vertical cross)
    ctx.fillStyle = 'rgba(138, 110, 72, 0.42)';
    ctx.fillRect(0, 252, this.width, 96);
    ctx.fillRect(398, 0, 104, this.height);

    // Central tactical plaza ring
    ctx.beginPath();
    ctx.arc(this.width / 2, this.height / 2, 74, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(138, 110, 72, 0.35)';
    ctx.fill();

    // Tire ruts & faint dashed lane guides
    ctx.strokeStyle = 'rgba(92, 71, 44, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(this.wallThickness, 300);
    ctx.lineTo(this.width - this.wallThickness, 300);
    ctx.moveTo(450, this.wallThickness);
    ctx.lineTo(450, this.height - this.wallThickness);
    ctx.stroke();
    ctx.setLineDash([]);

    // Subtle military sector grid
    ctx.strokeStyle = 'rgba(72, 58, 38, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 100; x < this.width; x += 100) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = 100; y < this.height; y += 100) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();

    // Desert sand speckle & small pebbles (purely decorative)
    for (let i = 0; i < 420; i += 1) {
      const px = rng() * this.width;
      const py = rng() * this.height;
      const r = 1 + rng() * 1.8;
      ctx.fillStyle =
        rng() > 0.5 ? 'rgba(95, 75, 45, 0.18)' : 'rgba(255, 245, 215, 0.22)';
      ctx.fillRect(px, py, r, r);
    }

    // Small dry desert scrub tufts away from roads
    const scrubs = [
      [68, 224],
      [826, 376],
      [252, 68],
      [626, 536],
      [78, 520],
      [832, 86],
    ];
    for (const [sx, sy] of scrubs) {
      ctx.fillStyle = 'rgba(92, 102, 56, 0.55)';
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.arc(sx + 5, sy + 2, 4.5, 0, Math.PI * 2);
      ctx.arc(sx - 4, sy + 3, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Faint compass emblem in bottom-right safe area
    ctx.save();
    ctx.translate(this.width - 48, this.height - 46);
    ctx.strokeStyle = 'rgba(54, 44, 30, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(4, 0);
    ctx.lineTo(0, -3);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(54, 44, 30, 0.45)';
    ctx.fill();
    ctx.fillStyle = 'rgba(54, 44, 30, 0.55)';
    ctx.font = '700 9px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, -19);
    ctx.restore();

    // Concrete perimeter boundary wall
    const w = this.wallThickness;
    ctx.fillStyle = '#5a564c';
    ctx.fillRect(0, 0, this.width, w);
    ctx.fillRect(0, this.height - w, this.width, w);
    ctx.fillRect(0, 0, w, this.height);
    ctx.fillRect(this.width - w, 0, w, this.height);

    // Hazard stripe trim along inner perimeter edge
    ctx.strokeStyle = '#3a362f';
    ctx.lineWidth = 2;
    ctx.strokeRect(w, w, this.width - w * 2, this.height - w * 2);
    ctx.strokeStyle = 'rgba(218, 178, 72, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 14]);
    ctx.strokeRect(w - 4, w - 4, this.width - (w - 4) * 2, this.height - (w - 4) * 2);
    ctx.setLineDash([]);
  }

  renderObstacle(ctx, o) {
    // Ground cast shadow
    ctx.fillStyle = 'rgba(35, 28, 18, 0.34)';
    ctx.fillRect(o.x + 5, o.y + 6, o.w, o.h);

    if (o.type === 'bunker') {
      ctx.fillStyle = '#6f7370';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#858a86';
      ctx.fillRect(o.x + 6, o.y + 6, o.w - 12, o.h - 12);
      ctx.strokeStyle = '#3b3f3c';
      ctx.lineWidth = 2;
      ctx.strokeRect(o.x, o.y, o.w, o.h);

      // Rooftop hatch & vents
      ctx.fillStyle = '#4e524f';
      ctx.fillRect(o.x + 14, o.y + 14, 22, 14);
      ctx.fillRect(o.x + o.w - 28, o.y + o.h - 24, 16, 12);
      ctx.strokeStyle = '#2d302e';
      ctx.lineWidth = 1;
      ctx.strokeRect(o.x + 14, o.y + 14, 22, 14);
    } else if (o.type === 'rock') {
      ctx.fillStyle = '#8c6d4d';
      ctx.fillRect(o.x + 6, o.y + 4, o.w - 12, o.h - 8);
      ctx.fillStyle = '#a3825c';
      ctx.fillRect(o.x + 2, o.y + 10, o.w - 8, o.h - 20);
      ctx.fillStyle = '#b99972';
      ctx.fillRect(o.x + 12, o.y + 12, o.w - 30, o.h - 30);
      ctx.strokeStyle = '#5c4630';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(o.x + 4, o.y + 6, o.w - 8, o.h - 12);
    } else if (o.type === 'crates') {
      const halfW = (o.w - 4) / 2;
      const positions = [o.x, o.x + halfW + 4];
      for (const cx of positions) {
        ctx.fillStyle = '#6c7a49';
        ctx.fillRect(cx, o.y, halfW, o.h);
        ctx.strokeStyle = '#3b4426';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx, o.y, halfW, o.h);
        ctx.beginPath();
        ctx.moveTo(cx + 4, o.y + 4);
        ctx.lineTo(cx + halfW - 4, o.y + o.h - 4);
        ctx.moveTo(cx + halfW - 4, o.y + 4);
        ctx.lineTo(cx + 4, o.y + o.h - 4);
        ctx.strokeStyle = 'rgba(42, 48, 28, 0.5)';
        ctx.stroke();
      }
    } else if (o.type === 'sandbags') {
      ctx.fillStyle = '#9c865b';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeStyle = '#5c4d32';
      ctx.lineWidth = 1.5;
      const rows = 4;
      const rowH = o.h / rows;
      for (let i = 0; i < rows; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? '#b29b6d' : '#a48c5f';
        ctx.fillRect(o.x + 2, o.y + i * rowH + 2, o.w - 4, rowH - 3);
        ctx.strokeRect(o.x + 2, o.y + i * rowH + 2, o.w - 4, rowH - 3);
      }
    } else if (o.type === 'barrier') {
      ctx.fillStyle = '#7d7a72';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      // Hazard stripes
      ctx.fillStyle = '#d4a63a';
      for (let sx = o.x + 4; sx < o.x + o.w - 6; sx += 16) {
        ctx.fillRect(sx, o.y + 4, 8, o.h - 8);
      }
      ctx.strokeStyle = '#383630';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(o.x, o.y, o.w, o.h);
    }
  }

  renderTerrain(ctx) {
    this.ensureTerrainCache();
    if (this.terrainCanvas) {
      ctx.drawImage(this.terrainCanvas, 0, 0);
    } else {
      this.drawTerrain(ctx);
    }
  }

  renderObstacles(ctx) {
    for (const obstacle of this.obstacles) {
      this.renderObstacle(ctx, obstacle);
    }
  }

  /**
   * Resolves a circle (tank bounding sphere) against battlefield perimeter
   * walls and all static obstacles so movement is smoothly blocked with sliding.
   */
  resolveCircleCollision(x, y, radius) {
    let rx = x;
    let ry = y;
    let collided = false;

    const minX = this.wallThickness + radius;
    const maxX = this.width - this.wallThickness - radius;
    const minY = this.wallThickness + radius;
    const maxY = this.height - this.wallThickness - radius;

    if (rx < minX) {
      rx = minX;
      collided = true;
    } else if (rx > maxX) {
      rx = maxX;
      collided = true;
    }
    if (ry < minY) {
      ry = minY;
      collided = true;
    } else if (ry > maxY) {
      ry = maxY;
      collided = true;
    }

    // Two passes ensure corner-to-obstacle separation never traps the player
    for (let pass = 0; pass < 2; pass += 1) {
      for (const o of this.obstacles) {
        const closestX = Math.max(o.x, Math.min(rx, o.x + o.w));
        const closestY = Math.max(o.y, Math.min(ry, o.y + o.h));
        const dx = rx - closestX;
        const dy = ry - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < radius * radius) {
          collided = true;
          if (distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const overlap = radius - dist;
            rx += (dx / dist) * overlap;
            ry += (dy / dist) * overlap;
          } else {
            // Exact interior fallback: push out along nearest edge
            const left = Math.abs(rx - o.x);
            const right = Math.abs(o.x + o.w - rx);
            const top = Math.abs(ry - o.y);
            const bottom = Math.abs(o.y + o.h - ry);
            const minEdge = Math.min(left, right, top, bottom);
            if (minEdge === left) rx = o.x - radius;
            else if (minEdge === right) rx = o.x + o.w + radius;
            else if (minEdge === top) ry = o.y - radius;
            else ry = o.y + o.h + radius;
          }
        }
      }
    }

    // Re-clamp to outer perimeter after obstacle push-out
    rx = Math.max(minX, Math.min(maxX, rx));
    ry = Math.max(minY, Math.min(maxY, ry));

    return { x: rx, y: ry, collided };
  }

  /**
   * Returns true if the point is inside any solid static obstacle or outside walls.
   */
  hitsSolidWall(x, y, radius = 0) {
    const w = this.wallThickness;
    if (x - radius < w || x + radius > this.width - w || y - radius < w || y + radius > this.height - w) {
      return true;
    }
    for (const o of this.obstacles) {
      if (
        x + radius >= o.x &&
        x - radius <= o.x + o.w &&
        y + radius >= o.y &&
        y - radius <= o.y + o.h
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * Segment-vs-AABB line-of-sight check so enemies cannot shoot through solid walls.
   */
  hasLineOfSight(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return true;

    const steps = Math.ceil(dist / 8);
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const sx = x1 + dx * t;
      const sy = y1 + dy * t;
      if (this.hitsSolidWall(sx, sy, 0)) {
        return false;
      }
    }
    return true;
  }
}

import { CONFIG } from './config.js';
import { LEVELS } from './levels.js';
import { Battlefield } from './battlefield.js';
import { HazardManager } from './hazards.js';
import { Mission, MISSION_STATES } from './mission.js';
import { Tank } from './entities/tank.js';
import { EnemyTank } from './entities/enemyTank.js';
import { Projectile } from './entities/projectile.js';

export class Game {
  constructor(ctx, input, assets = null, initialLevelIndex = 0) {
    this.ctx = ctx;
    this.input = input;
    this.assets = assets;
    this.restartHeld = false;
    this.nextHeld = false;
    this.hasMoved = false;
    this.loadLevel(initialLevelIndex);
  }

  loadLevel(index) {
    const safeIndex = ((index % LEVELS.length) + LEVELS.length) % LEVELS.length;
    this.levelIndex = safeIndex;
    this.level = LEVELS[safeIndex];
    this.hasMoved = false;

    this.battlefield = new Battlefield(
      CONFIG.width,
      CONFIG.height,
      this.level.obstacles
    );
    this.hazards = new HazardManager(this.level.hazards);
    this.enemies = (this.level.enemies || []).map((def) => new EnemyTank(def));
    this.projectiles = [];
    this.playerFireTimer = 0;
    this.mission = new Mission({
      timeLimit: this.level.timeLimit,
      objectiveDefs: this.level.objectiveDefs,
      finishZone: this.level.finishZone,
    });
    const sp = this.level.spawn;
    this.tank = new Tank(sp.x, sp.y);
    this.tank.angle = sp.angle || 0;
    this.tank.turretAngle = sp.angle || 0;
  }

  restart() {
    this.hasMoved = false;
    this.projectiles = [];
    this.playerFireTimer = 0;
    this.mission.reset();
    this.hazards.reset();
    for (const enemy of this.enemies) {
      enemy.reset();
    }
    const sp = this.level.spawn;
    this.tank.reset(sp.x, sp.y, sp.angle || 0);
  }

  getTutorialHint() {
    if (!this.level.tutorial || this.mission.state !== MISSION_STATES.PLAYING) {
      return '';
    }
    if (!this.hasMoved) {
      return 'Tutorial: Hold W / ↑ to drive forward toward Checkpoint A';
    }
    if (this.mission.completedCount === 0) {
      return 'Steer with A/D or ←/→ around cover to reach Checkpoint A';
    }
    if (!this.mission.allObjectivesComplete) {
      return 'Great! Follow the route to Checkpoint B (Q/E or Mouse aims turret)';
    }
    return 'All checkpoints done! Drive into the green FINISH zone';
  }

  update(dt) {
    // Edge-triggered restart on KeyR
    const rDown = this.input.isDown ? this.input.isDown('KeyR') : false;
    if (rDown && !this.restartHeld) {
      this.restart();
    }
    this.restartHeld = rDown;

    // Edge-triggered next level (or replay from Level 1 after campaign victory)
    const nDown = this.input.isDown
      ? this.input.isDown('KeyN') || this.input.isDown('Enter')
      : false;
    if (nDown && !this.nextHeld && this.mission.state === MISSION_STATES.VICTORY) {
      this.loadLevel(this.levelIndex < LEVELS.length - 1 ? this.levelIndex + 1 : 0);
      this.nextHeld = nDown;
      return;
    }
    this.nextHeld = nDown;

    if (this.mission.state !== MISSION_STATES.PLAYING) {
      this.hazards.update(dt, this.tank, this.mission);
      if (
        this.mission.state === MISSION_STATES.VICTORY &&
        this.levelIndex === LEVELS.length - 1 &&
        this.hazards.explosions.length < 3
      ) {
        this.hazards.spawnExplosion(
          160 + Math.random() * (CONFIG.width - 320),
          120 + Math.random() * (CONFIG.height - 240)
        );
      }
      return;
    }

    this.tank.update(dt, this.input, this.battlefield);
    if (Math.abs(this.tank.speed) > 5) {
      this.hasMoved = true;
    }

    // Player firing with Space
    this.playerFireTimer = Math.max(0, this.playerFireTimer - dt);
    if (this.input.isDown && this.input.isDown('Space') && this.playerFireTimer <= 0) {
      this.playerFireTimer = 0.38;
      this.tank.triggerMuzzleFlash();
      const a = this.tank.turretAngle;
      this.projectiles.push(
        new Projectile(
          this.tank.x + Math.cos(a) * 30,
          this.tank.y + Math.sin(a) * 30,
          Math.cos(a) * 360,
          Math.sin(a) * 360,
          5,
          'player'
        )
      );
    }

    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = this.enemies[i];
      if (enemy.destroyed) continue;
      enemy.update(dt, this.tank, this.battlefield, (x, y, vx, vy) => {
        this.projectiles.push(new Projectile(x, y, vx, vy, 5, 'enemy'));
      });
      if (enemy.collidesWith(this.tank)) {
        this.hazards.spawnExplosion(this.tank.x, this.tank.y);
        this.hazards.spawnExplosion(enemy.x, enemy.y);
        this.mission.triggerDefeat('Destroyed by enemy tank!');
        return;
      }
    }

    // Update projectiles (destroyed on solid walls, enemies, or player hit)
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.update(dt);
      if (this.battlefield.hitsSolidWall(p.x, p.y, p.radius)) {
        p.alive = false;
        this.hazards.spawnExplosion(p.x, p.y);
        this.projectiles.splice(i, 1);
        continue;
      }
      if (p.owner === 'player') {
        let hitEnemy = false;
        for (const enemy of this.enemies) {
          if (!enemy.destroyed && p.collidesWithCircle(enemy.x, enemy.y, enemy.boundRadius)) {
            const destroyed = enemy.takeDamage(1);
            this.hazards.spawnExplosion(p.x, p.y);
            if (destroyed) {
              this.hazards.spawnExplosion(enemy.x, enemy.y);
              this.mission.score += 150;
            }
            hitEnemy = true;
            break;
          }
        }
        if (hitEnemy) {
          this.projectiles.splice(i, 1);
        }
      } else if (p.collidesWithCircle(this.tank.x, this.tank.y, this.tank.boundRadius * 0.78)) {
        this.hazards.spawnExplosion(this.tank.x, this.tank.y);
        this.projectiles.splice(i, 1);
        this.mission.triggerDefeat('Hit by enemy shell!');
        return;
      }
    }

    this.hazards.update(dt, this.tank, this.mission);
    this.mission.update(dt, this.tank);
  }

  render() {
    this.battlefield.renderTerrain(this.ctx);
    this.mission.renderWorldMarkers(this.ctx);
    this.hazards.render(this.ctx);
    for (const enemy of this.enemies) {
      enemy.render(this.ctx);
    }
    for (const p of this.projectiles) {
      p.render(this.ctx);
    }
    this.tank.render(this.ctx);
    this.battlefield.renderObstacles(this.ctx);
    this.hazards.renderExplosions(this.ctx);

    this.ctx.fillStyle = '#241d12';
    this.ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    this.ctx.fillText(this.level.name.toUpperCase(), 24, 34);

    this.ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    this.ctx.fillStyle = 'rgba(36, 29, 18, 0.85)';
    const spd = Math.round(Math.abs(this.tank.speed));
    this.ctx.fillText(`Speed: ${spd} px/s`, 24, CONFIG.height - 22);

    // Beginner-friendly tutorial banner for Level 1
    const hint = this.getTutorialHint();
    if (hint) {
      this.ctx.save();
      this.ctx.fillStyle = 'rgba(22, 28, 36, 0.84)';
      this.ctx.fillRect(CONFIG.width / 2 - 235, CONFIG.height - 52, 470, 28);
      this.ctx.strokeStyle = 'rgba(78, 205, 196, 0.55)';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(CONFIG.width / 2 - 235, CONFIG.height - 52, 470, 28);
      this.ctx.fillStyle = '#e6edf3';
      this.ctx.font = '500 12px "Segoe UI", system-ui, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(hint, CONFIG.width / 2, CONFIG.height - 38);
      this.ctx.restore();
    }

    this.mission.renderHud(this.ctx);

    // Next-level / campaign-complete prompt on Victory
    if (this.mission.state === MISSION_STATES.VICTORY) {
      this.ctx.save();
      this.ctx.textAlign = 'center';
      this.ctx.fillStyle = '#fde68a';
      this.ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
      const label =
        this.levelIndex < LEVELS.length - 1
          ? `Press Enter or N for ${LEVELS[this.levelIndex + 1].name}`
          : 'CAMPAIGN COMPLETE! Press Enter or N to Replay from Level 1';
      this.ctx.fillText(label, CONFIG.width / 2, 400);
      this.ctx.restore();
    }
  }
}

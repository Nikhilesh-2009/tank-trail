import { CONFIG } from './config.js';
import { Battlefield } from './battlefield.js';
import { HazardManager } from './hazards.js';
import { Mission, MISSION_STATES } from './mission.js';
import { Tank } from './entities/tank.js';

export class Game {
  constructor(ctx, input, assets = null) {
    this.ctx = ctx;
    this.input = input;
    this.assets = assets;
    this.battlefield = new Battlefield(CONFIG.width, CONFIG.height);
    this.hazards = new HazardManager();
    this.mission = new Mission();
    this.tank = new Tank(CONFIG.width / 2, CONFIG.height / 2);
    this.restartHeld = false;
  }

  restart() {
    this.mission.reset();
    this.hazards.reset();
    this.tank.reset(CONFIG.width / 2, CONFIG.height / 2, 0);
  }

  update(dt) {
    // Edge-triggered restart on KeyR
    const rDown = this.input.isDown ? this.input.isDown('KeyR') : false;
    if (rDown && !this.restartHeld) {
      this.restart();
    }
    this.restartHeld = rDown;

    if (this.mission.state !== MISSION_STATES.PLAYING) {
      // Keep explosions animating during the defeat overlay
      this.hazards.update(dt, this.tank, this.mission);
      return;
    }

    this.tank.update(dt, this.input, this.battlefield);
    this.hazards.update(dt, this.tank, this.mission);
    this.mission.update(dt, this.tank);
  }

  render() {
    this.battlefield.renderTerrain(this.ctx);
    this.mission.renderWorldMarkers(this.ctx);
    this.hazards.render(this.ctx);
    this.tank.render(this.ctx);
    this.battlefield.renderObstacles(this.ctx);
    this.hazards.renderExplosions(this.ctx);

    this.ctx.fillStyle = '#241d12';
    this.ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    this.ctx.fillText('TANK TRAIL', 24, 34);

    this.ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    this.ctx.fillStyle = 'rgba(36, 29, 18, 0.85)';
    const spd = Math.round(Math.abs(this.tank.speed));
    this.ctx.fillText(`Speed: ${spd} px/s`, 24, CONFIG.height - 22);

    this.mission.renderHud(this.ctx);
  }
}

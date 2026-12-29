import { CONFIG } from './config.js';
import { Battlefield } from './battlefield.js';
import { Tank } from './entities/tank.js';

export class Game {
  constructor(ctx, input, assets = null) {
    this.ctx = ctx;
    this.input = input;
    this.assets = assets;
    this.battlefield = new Battlefield(CONFIG.width, CONFIG.height);
    this.tank = new Tank(CONFIG.width / 2, CONFIG.height / 2);
  }

  update(dt) {
    this.tank.update(dt, this.input, this.battlefield);
  }

  render() {
    this.battlefield.renderTerrain(this.ctx);
    this.tank.render(this.ctx);
    this.battlefield.renderObstacles(this.ctx);

    this.ctx.fillStyle = '#241d12';
    this.ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    this.ctx.fillText('TANK TRAIL', 24, 34);

    this.ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    this.ctx.fillStyle = 'rgba(36, 29, 18, 0.85)';
    const spd = Math.round(Math.abs(this.tank.speed));
    this.ctx.fillText(`Speed: ${spd} px/s`, 24, CONFIG.height - 22);
  }
}

import { CONFIG } from './config.js';
import { Tank } from './entities/tank.js';

export class Game {
  constructor(ctx, input, assets = null) {
    this.ctx = ctx;
    this.input = input;
    this.assets = assets;
    this.tank = new Tank(CONFIG.width / 2, CONFIG.height / 2);
  }

  update(dt) {
    this.tank.update(dt, this.input);
  }

  renderBackground() {
    const { ctx } = this;
    ctx.fillStyle = CONFIG.colors.background;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

    // Subtle 50px grid drawn in a single batched path
    ctx.beginPath();
    for (let x = 50; x < CONFIG.width; x += 50) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CONFIG.height);
    }
    for (let y = 50; y < CONFIG.height; y += 50) {
      ctx.moveTo(0, y);
      ctx.lineTo(CONFIG.width, y);
    }
    ctx.strokeStyle = CONFIG.colors.grid;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.strokeStyle = CONFIG.colors.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, CONFIG.width - 2, CONFIG.height - 2);
  }

  render() {
    this.renderBackground();
    this.tank.render(this.ctx);

    this.ctx.fillStyle = CONFIG.colors.text;
    this.ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
    this.ctx.fillText('TANK TRAIL', 20, 32);

    this.ctx.font = '400 12px "Segoe UI", system-ui, sans-serif';
    this.ctx.fillStyle = 'rgba(201, 212, 227, 0.72)';
    const spd = Math.round(Math.abs(this.tank.speed));
    this.ctx.fillText(`Speed: ${spd} px/s`, 20, CONFIG.height - 16);
  }
}

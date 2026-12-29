import { CONFIG } from './config.js';

export const MISSION_STATES = Object.freeze({
  PLAYING: 'playing',
  VICTORY: 'victory',
  DEFEAT: 'defeat',
});

/**
 * Mission controller managing required objectives, countdown timer,
 * scoring, gated finish-line extraction, victory/defeat states, and restart.
 */
export class Mission {
  constructor(options = {}) {
    this.timeLimit = options.timeLimit ?? 60;
    this.objectivePoints = options.objectivePoints ?? 250;
    this.victoryBonus = options.victoryBonus ?? 500;
    this.timeBonusPerSec = options.timeBonusPerSec ?? 10;

    // Three tactical checkpoints placed on open, obstacle-free desert ground
    this.objectiveDefs = options.objectiveDefs
      ? options.objectiveDefs.map((d) => ({ ...d }))
      : [
          { id: 'alpha', label: 'A', x: 280, y: 120, radius: 22 },
          { id: 'bravo', label: 'B', x: 610, y: 120, radius: 22 },
          { id: 'charlie', label: 'C', x: 280, y: 480, radius: 22 },
        ];

    // Extraction / finish zone at the east end of the main convoy road
    this.finishZone = options.finishZone
      ? { ...options.finishZone }
      : {
          x: 792,
          y: 300,
          w: 72,
          h: 72,
        };

    this.reset();
  }

  reset() {
    this.state = MISSION_STATES.PLAYING;
    this.timeRemaining = this.timeLimit;
    this.elapsedTime = 0;
    this.score = 0;
    this.defeatReason = '';
    this.noticeText = '';
    this.noticeTimer = 0;

    this.objectives = this.objectiveDefs.map((def) => ({
      ...def,
      completed: false,
    }));
  }

  get completedCount() {
    let count = 0;
    for (const obj of this.objectives) {
      if (obj.completed) count += 1;
    }
    return count;
  }

  get allObjectivesComplete() {
    return this.completedCount === this.objectives.length;
  }

  isInsideFinishZone(x, y, radius = 0) {
    const fz = this.finishZone;
    const halfW = fz.w / 2;
    const halfH = fz.h / 2;
    return (
      x + radius >= fz.x - halfW &&
      x - radius <= fz.x + halfW &&
      y + radius >= fz.y - halfH &&
      y - radius <= fz.y + halfH
    );
  }

  triggerDefeat(reason = 'Mission failed') {
    if (this.state !== MISSION_STATES.PLAYING) return;
    this.state = MISSION_STATES.DEFEAT;
    this.defeatReason = reason;
    this.noticeText = '';
    this.noticeTimer = 0;
  }

  update(dt, tank) {
    if (this.state !== MISSION_STATES.PLAYING) return;

    this.elapsedTime += dt;
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);

    if (this.noticeTimer > 0) {
      this.noticeTimer = Math.max(0, this.noticeTimer - dt);
      if (this.noticeTimer === 0) {
        this.noticeText = '';
      }
    }

    // Check required objective pickups
    for (const obj of this.objectives) {
      if (obj.completed) continue;
      const dist = Math.hypot(tank.x - obj.x, tank.y - obj.y);
      if (dist <= obj.radius + tank.boundRadius * 0.85) {
        obj.completed = true;
        this.score += this.objectivePoints;
        this.noticeText = `Objective ${obj.label} secured! (+${this.objectivePoints})`;
        this.noticeTimer = 1.8;
      }
    }

    // Check finish-line extraction (strictly gated on required objectives)
    if (this.isInsideFinishZone(tank.x, tank.y, tank.boundRadius * 0.5)) {
      if (this.allObjectivesComplete) {
        this.state = MISSION_STATES.VICTORY;
        const timeBonus = Math.ceil(this.timeRemaining) * this.timeBonusPerSec;
        this.score += this.victoryBonus + timeBonus;
        this.noticeText = '';
        this.noticeTimer = 0;
        return;
      }
      this.noticeText = `Finish locked: complete ${this.objectives.length - this.completedCount} more objective(s)`;
      this.noticeTimer = 1.2;
    }

    // Timer-based defeat check
    if (this.timeRemaining <= 0) {
      this.triggerDefeat('Time expired');
    }
  }

  renderWorldMarkers(ctx) {
    // Render finish/extraction zone
    const fz = this.finishZone;
    const fx = fz.x - fz.w / 2;
    const fy = fz.y - fz.h / 2;
    const unlocked = this.allObjectivesComplete;

    ctx.save();
    ctx.fillStyle = unlocked ? 'rgba(46, 204, 113, 0.28)' : 'rgba(217, 119, 6, 0.22)';
    ctx.fillRect(fx, fy, fz.w, fz.h);

    ctx.strokeStyle = unlocked ? '#16a34a' : '#b45309';
    ctx.lineWidth = 3;
    ctx.setLineDash(unlocked ? [] : [8, 6]);
    ctx.strokeRect(fx, fy, fz.w, fz.h);
    ctx.setLineDash([]);

    ctx.fillStyle = unlocked ? '#0f5132' : '#78350f';
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(unlocked ? 'FINISH' : 'LOCKED', fz.x, fz.y - 2);
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      unlocked ? 'EXTRACT' : `${this.completedCount}/${this.objectives.length}`,
      fz.x,
      fz.y + 12
    );
    ctx.restore();

    // Render required objective beacons
    for (const obj of this.objectives) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(obj.x, obj.y, obj.radius, 0, Math.PI * 2);
      if (obj.completed) {
        ctx.fillStyle = 'rgba(46, 204, 113, 0.18)';
        ctx.strokeStyle = '#15803d';
      } else {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
        ctx.strokeStyle = '#d97706';
      }
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = obj.completed ? '#14532d' : '#451a03';
      ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(obj.completed ? '✓' : obj.label, obj.x, obj.y);
      ctx.restore();
    }
  }

  renderHud(ctx) {
    const secs = Math.ceil(this.timeRemaining);
    const timeLabel = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

    ctx.save();
    ctx.fillStyle = 'rgba(22, 28, 36, 0.78)';
    ctx.fillRect(CONFIG.width - 282, 18, 260, 32);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.strokeRect(CONFIG.width - 282, 18, 260, 32);

    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    ctx.fillStyle = '#fde68a';
    ctx.fillText(`OBJ ${this.completedCount}/${this.objectives.length}`, CONFIG.width - 270, 34);

    ctx.fillStyle = this.timeRemaining <= 10 ? '#fca5a5' : '#e6edf3';
    ctx.fillText(`TIME ${timeLabel}`, CONFIG.width - 196, 34);

    ctx.fillStyle = '#4ecdc4';
    ctx.fillText(`SCORE ${this.score}`, CONFIG.width - 106, 34);

    // Transient objective / locked-finish notice
    if (this.noticeText && this.state === MISSION_STATES.PLAYING) {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(22, 28, 36, 0.85)';
      ctx.fillRect(CONFIG.width / 2 - 170, 20, 340, 28);
      ctx.fillStyle = '#fde68a';
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(this.noticeText, CONFIG.width / 2, 34);
    }

    // End-of-mission Victory / Defeat overlay
    if (this.state !== MISSION_STATES.PLAYING) {
      ctx.fillStyle = 'rgba(17, 22, 29, 0.78)';
      ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

      const isVictory = this.state === MISSION_STATES.VICTORY;
      ctx.textAlign = 'center';

      ctx.fillStyle = isVictory ? '#4ade80' : '#f87171';
      ctx.font = '700 40px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(isVictory ? 'MISSION COMPLETE' : 'MISSION FAILED', CONFIG.width / 2, 240);

      ctx.fillStyle = '#e6edf3';
      ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
      const subtitle = isVictory
        ? `All objectives secured in ${this.elapsedTime.toFixed(1)}s`
        : this.defeatReason || 'Try again';
      ctx.fillText(subtitle, CONFIG.width / 2, 285);

      ctx.fillStyle = '#4ecdc4';
      ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`Final Score: ${this.score}`, CONFIG.width / 2, 325);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('Press R to Restart', CONFIG.width / 2, 370);
    }

    ctx.restore();
  }
}

import { GAME_CONFIG } from "../config.js";

/**
 * Player — the defendable entity at bottom-center.
 * Enemies converge on this position.
 * Has a gentle pulse animation for visual life.
 */
export class Player {
  constructor(canvasWidth, canvasHeight) {
    this.x = canvasWidth * GAME_CONFIG.PLAYER_X_RATIO;
    this.y = canvasHeight * GAME_CONFIG.PLAYER_Y_RATIO;
    this.radius = GAME_CONFIG.PLAYER_RADIUS;
    this.pulseTime = 0;
    this.alive = true;
    this.hp = 100;
    this.maxHp = 100;
    this._canvasWidth = canvasWidth;
    this._canvasHeight = canvasHeight;
    this._damageCooldown = 0;
    this._damageCooldownMax = 1.0;
  }

  resize(w, h) {
    this._canvasWidth = w;
    this._canvasHeight = h;
    this.x = w * GAME_CONFIG.PLAYER_X_RATIO;
    this.y = h * GAME_CONFIG.PLAYER_Y_RATIO;
  }

  update(dt) {
    this.pulseTime += dt * GAME_CONFIG.PLAYER_PULSE_SPEED;
    if (this._damageCooldown > 0) {
      this._damageCooldown = Math.max(0, this._damageCooldown - dt);
    }
  }

  getPulseRadius() {
    return (
      this.radius +
      Math.sin(this.pulseTime) * GAME_CONFIG.PLAYER_PULSE_AMPLITUDE
    );
  }

  takeDamage(amount) {
    if (this._damageCooldown > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this._damageCooldown = this._damageCooldownMax;
    if (this.hp <= 0) {
      this.alive = false;
    }
    return true;
  }

  isInvulnerable() {
    return this._damageCooldown > 0;
  }

  getHpRatio() {
    return this.hp / this.maxHp;
  }
}

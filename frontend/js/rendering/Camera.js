import { GAME_CONFIG } from "../config.js";

/**
 * Camera — handles screen shake and viewport transformation.
 */
export class Camera {
  constructor() {
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeTimer = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
  }

  shake(intensity, duration) {
    this.shakeIntensity = intensity || GAME_CONFIG.SCREEN_SHAKE_INTENSITY;
    this.shakeDuration = duration || GAME_CONFIG.SCREEN_SHAKE_DURATION;
    this.shakeTimer = this.shakeDuration;
  }

  update(dt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      const progress = this.shakeTimer / this.shakeDuration;
      const mag = this.shakeIntensity * progress;
      this.shakeX = (Math.random() - 0.5) * 2 * mag;
      this.shakeY = (Math.random() - 0.5) * 2 * mag;
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  apply(ctx) {
    if (this.shakeX !== 0 || this.shakeY !== 0) {
      ctx.translate(this.shakeX, this.shakeY);
    }
  }

  restore(ctx) {
    if (this.shakeX !== 0 || this.shakeY !== 0) {
      ctx.translate(-this.shakeX, -this.shakeY);
    }
  }
}

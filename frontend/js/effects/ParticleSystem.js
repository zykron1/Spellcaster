import { GAME_CONFIG } from "../config.js";

let _nextId = 0;

export class ParticleSystem {
  constructor() {
    this._pool = [];
    this._active = [];
  }

  emit(x, y, color, count, speed, life, size) {
    for (let i = 0; i < count; i++) {
      const p = this._pool.length > 0 ? this._pool.pop() : {};
      const angle = Math.random() * Math.PI * 2;
      const spd = (speed || 140) * (0.5 + Math.random() * 0.5);
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd;
      p.life = life || 0.7;
      p.maxLife = p.life;
      p.color = color;
      p.size = (size || 5) * (0.6 + Math.random() * 0.8);
      p.gravity = 0;
      p.active = true;
      this._active.push(p);
    }
  }

  update(dt) {
    for (let i = this._active.length - 1; i >= 0; i--) {
      const p = this._active[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this._active.splice(i, 1);
        this._pool.push(p);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
  }

  getActive() {
    return this._active;
  }
}

import { GAME_CONFIG } from "../config.js";

/**
 * FloatingText — score popups and spell feedback text that drift upward.
 */
export class FloatingText {
  constructor() {
    this._pool = [];
    this._active = [];
  }

  spawn(x, y, text, color, fontSize) {
    const t = this._pool.length > 0 ? this._pool.pop() : {};
    t.x = x;
    t.y = y;
    t.text = text;
    t.color = color || "#2d3436";
    t.fontSize = fontSize || GAME_CONFIG.FLOAT_TEXT_FONT_SIZE;
    t.life = GAME_CONFIG.FLOAT_TEXT_LIFE;
    t.maxLife = t.life;
    t.vy = -GAME_CONFIG.FLOAT_TEXT_SPEED;
    t.active = true;
    this._active.push(t);
  }

  update(dt) {
    for (let i = this._active.length - 1; i >= 0; i--) {
      const t = this._active[i];
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        this._active.splice(i, 1);
        this._pool.push(t);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.98;
    }
  }

  getActive() {
    return this._active;
  }
}

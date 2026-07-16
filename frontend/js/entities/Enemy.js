import { GAME_CONFIG, SPELLS } from "../config.js";

let _nextId = 0;

const ENEMY_SHAPES = ["circle", "diamond", "hexagon", "pentagon"];
const EYE_STYLES = ["normal", "angry", "crazy", "tiny"];

export class Enemy {
  constructor(x, y, symbols, speed) {
    this.id = _nextId++;
    this.x = x;
    this.y = y;
    this.symbols = [...symbols];
    this.symbol = this.symbols[0];
    this.speed = speed;
    this.radius = GAME_CONFIG.ENEMY_RADIUS * (1 + (this.symbols.length - 1) * 0.1);
    this.alive = true;
    this.dying = false;
    this.deathTimer = 0;
    this.deathDuration = GAME_CONFIG.ENEMY_DEATH_DURATION / 1000;
    this.opacity = 0;
    this.spawnDuration = 0.4;
    this.color = SPELLS[this.symbol]?.color || "#999";
    this.hitFlash = 0;
    
    // Visual variety
    this.shape = ENEMY_SHAPES[Math.floor(Math.random() * ENEMY_SHAPES.length)];
    this.eyeStyle = EYE_STYLES[Math.floor(Math.random() * EYE_STYLES.length)];
    this.sizeMultiplier = 0.85 + Math.random() * 0.3;
  }

  update(dt, targetX, targetY) {
    if (this.dying) {
      this.deathTimer += dt;
      if (this.deathTimer >= this.deathDuration) {
        this.alive = false;
      }
      return;
    }

    if (this.opacity < 1) {
      this.opacity = Math.min(1, this.opacity + dt / this.spawnDuration);
    }

    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 1) {
      this.x += (dx / dist) * this.speed * dt;
      this.y += (dy / dist) * this.speed * dt;
    }

    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 5);
    }
  }

  hitSymbol(symbol) {
    if (this.symbols[0] !== symbol) return false;
    this.symbols.shift();
    this.hitFlash = 1;
    if (this.symbols.length === 0) {
      this.startDeath();
      return true;
    }
    this.symbol = this.symbols[0];
    this.color = SPELLS[this.symbol]?.color || "#999";
    return false;
  }

  startDeath() {
    if (this.dying) return;
    this.dying = true;
    this.deathTimer = 0;
    this.hitFlash = 1;
  }

  getDeathProgress() {
    return Math.min(1, this.deathTimer / this.deathDuration);
  }

  distanceTo(x, y) {
    const dx = this.x - x;
    const dy = this.y - y;
    return Math.sqrt(dx * dx + dy * dy);
  }
}

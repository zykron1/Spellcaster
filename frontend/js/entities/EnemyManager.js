import { GAME_CONFIG } from "../config.js";
import { Enemy } from "./Enemy.js";

export class EnemyManager {
  constructor(canvasWidth, canvasHeight) {
    this.enemies = [];
    this._canvasWidth = canvasWidth;
    this._canvasHeight = canvasHeight;
    this._spawnTimer = 0;
    this._spawnInterval = GAME_CONFIG.ENEMY_SPAWN_INTERVAL / 1000;
    this._speedMult = 1;
    this._spawnMult = 1;
    this._groupChance = GAME_CONFIG.DIFFICULTY_GROUP_CHANCE;
    this._groupSizeMax = GAME_CONFIG.DIFFICULTY_GROUP_SIZE_MAX;
    this._wave = 1;
    this._playerX = 0;
    this._playerY = 0;
  }

  resize(w, h) {
    this._canvasWidth = w;
    this._canvasHeight = h;
  }

  update(dt, playerX, playerY) {
    this._playerX = playerX;
    this._playerY = playerY;
    this._spawnTimer += dt;

    const interval = Math.max(
      GAME_CONFIG.ENEMY_SPAWN_INTERVAL_MIN / 1000,
      this._spawnInterval * this._spawnMult
    );

    if (this._spawnTimer >= interval) {
      this._spawnTimer -= interval;
      this._spawnEnemy(playerX, playerY);
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.update(dt, playerX, playerY);
      if (!e.alive) {
        this.enemies.splice(i, 1);
      }
    }
  }

  onWave(wave) {
    this._wave = wave;
    if (wave <= GAME_CONFIG.DIFFICULTY_CAP_WAVE) {
      this._speedMult *= GAME_CONFIG.DIFFICULTY_SPEED_MULT;
      this._spawnMult *= GAME_CONFIG.DIFFICULTY_SPAWN_MULT;
    }
    this._groupChance = Math.min(
      0.35,
      this._groupChance + GAME_CONFIG.WAVE_GROUP_CHANCE_BONUS
    );
    this._groupSizeMax = Math.min(
      4,
      this._groupSizeMax + (Math.random() < GAME_CONFIG.WAVE_GROUP_SIZE_BONUS ? 1 : 0)
    );
  }

  getAliveEnemies() {
    return this.enemies.filter((e) => !e.dying);
  }

  killAll() {
    const killed = [];
    for (const e of this.enemies) {
      if (!e.dying) {
        e.startDeath();
        killed.push(e);
      }
    }
    return killed;
  }

  getEnemiesBySymbol(symbol) {
    return this.enemies.filter((e) => e.symbol === symbol && !e.dying);
  }

  getClosestEnemyBySymbol(symbol) {
    let best = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      if (e.dying || e.symbol !== symbol) continue;
      const d = e.distanceTo(this._playerX, this._playerY);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  checkPlayerCollision(playerX, playerY, playerRadius) {
    for (const e of this.enemies) {
      if (e.dying) continue;
      if (e.distanceTo(playerX, playerY) < e.radius + playerRadius) {
        return e;
      }
    }
    return null;
  }

  _spawnEnemy(playerX, playerY) {
    const symbols = this._wave >= 3 ? ["|", "-", "↻", "↺"] : ["|", "-"];

    const waveSpeedBonus = 1 + (this._wave - 1) * GAME_CONFIG.WAVE_SPEED_BONUS;
    const baseSpeed = GAME_CONFIG.ENEMY_BASE_SPEED * this._speedMult * waveSpeedBonus;
    const speed =
      baseSpeed + (Math.random() - 0.5) * GAME_CONFIG.ENEMY_SPEED_VARIANCE;

    const shouldGroup = Math.random() < this._groupChance;
    const groupSize = shouldGroup
      ? 2 + Math.floor(Math.random() * (this._groupSizeMax - 1))
      : 1;

    for (let g = 0; g < groupSize; g++) {
      const enemySymbols = this._pickSymbols(symbols);
      const pos = this._getSpawnPosition();
      const groupOffset = g * 35;
      this.enemies.push(
        new Enemy(pos.x + groupOffset * 0.3, pos.y + groupOffset, enemySymbols, speed)
      );
    }
  }

  _pickSymbols(allSymbols) {
    const count = this._pickSymbolCount();
    const result = [allSymbols[Math.floor(Math.random() * allSymbols.length)]];
    for (let i = 1; i < count; i++) {
      let next;
      do {
        next = allSymbols[Math.floor(Math.random() * allSymbols.length)];
      } while (next === result[result.length - 1]);
      result.push(next);
    }
    return result;
  }

  _pickSymbolCount() {
    if (this._wave >= GAME_CONFIG.MULTI_SYMBOL_SECOND_WAVE && Math.random() < GAME_CONFIG.MULTI_SYMBOL_CHANCE) {
      const hasThree = this.enemies.some(e => !e.dying && e.symbols.length === 3);
      if (!hasThree) return 3;
      return 2;
    }
    if (this._wave >= GAME_CONFIG.MULTI_SYMBOL_MIN_WAVE && Math.random() < GAME_CONFIG.MULTI_SYMBOL_CHANCE) return 2;
    return 1;
  }

  _getSpawnPosition() {
    const w = this._canvasWidth;
    const h = this._canvasHeight;
    const margin = 50;
    const side = Math.floor(Math.random() * 4);

    switch (side) {
      case 0:
        return { x: margin + Math.random() * (w - 2 * margin), y: -margin };
      case 1:
        return { x: w + margin, y: margin + Math.random() * (h * 0.5) };
      case 2:
        return { x: -margin, y: margin + Math.random() * (h * 0.5) };
      default:
        return {
          x: Math.random() < 0.5 ? -margin : w + margin,
          y: h * 0.3 + Math.random() * (h * 0.3),
        };
    }
  }
}

import { GAME_CONFIG, SPELLS } from "../config.js";

export class SpellManager {
  constructor(eventBus, enemyManager, particleSystem, floatingText, camera) {
    this._bus = eventBus;
    this._enemies = enemyManager;
    this._particles = particleSystem;
    this._floatingText = floatingText;
    this._camera = camera;
    this._comboCount = 0;
    this._comboTimer = 0;
    this._comboTimeout = 2.5;
    this._focus = 0;
    this._ultimateArmed = false;
    this.score = 0;
    this._totalKills = 0;

    this._bus.on("spell", (symbol) => this.cast(symbol));
  }

  update(dt) {
    if (this._comboTimer > 0) {
      this._comboTimer -= dt;
      if (this._comboTimer <= 0) {
        this._comboCount = 0;
      }
    }
  }

  cast(symbol) {
    const spellDef = SPELLS[symbol];
    if (!spellDef) return;

    const enemy = this._enemies.getClosestEnemyBySymbol(symbol);
    if (!enemy) return;

    this._comboCount++;
    this._comboTimer = this._comboTimeout;

    const killed = enemy.hitSymbol(symbol);
    const comboMultiplier = Math.min(this._comboCount, 5);

    if (killed) {
      const points = spellDef.points * comboMultiplier;
      this.score += points;
      this._totalKills++;

      this._particles.emit(
        enemy.x, enemy.y, spellDef.color,
        spellDef.particleCount, 160, 0.8, 5
      );
      this._particles.emit(
        enemy.x, enemy.y, "rgba(255,255,255,0.7)",
        8, 80, 0.4, 2
      );

      const comboText = comboMultiplier > 1
        ? `+${points} x${comboMultiplier}`
        : `+${points}`;
      this._floatingText.spawn(
        enemy.x, enemy.y - 35, comboText, spellDef.color,
        comboMultiplier > 1 ? 26 : 20
      );

      this._camera.shake(Math.min(12, 5 + comboMultiplier));

      this._focus = Math.min(
        GAME_CONFIG.ULTIMATE_FOCUS_THRESHOLD,
        this._focus + GAME_CONFIG.FOCUS_PER_KILL
      );
      if (this._focus >= GAME_CONFIG.ULTIMATE_FOCUS_THRESHOLD && !this._ultimateArmed) {
        this._ultimateArmed = true;
        this._bus.emit("ultimateReady");
      }
    } else {
      const points = 25 * comboMultiplier;
      this.score += points;

      this._particles.emit(
        enemy.x, enemy.y, spellDef.color,
        8, 80, 0.4, 3
      );
      this._particles.emit(
        enemy.x, enemy.y, "rgba(255,255,255,0.5)",
        4, 50, 0.3, 2
      );

      this._floatingText.spawn(
        enemy.x, enemy.y - 30,
        `${enemy.symbols.length} left`, "#ffffff", 16
      );

      this._camera.shake(3, 0.15);
    }

    this._bus.emit("spellCast", {
      symbol,
      kills: killed ? 1 : 0,
      score: this.score,
      combo: this._comboCount,
    });
  }

  getScore() {
    return this.score;
  }

  getCombo() {
    return this._comboCount;
  }

  activateUltimate() {
    if (!this._ultimateArmed) return 0;
    this._ultimateArmed = false;
    this._focus = 0;

    const killed = this._enemies.killAll();
    for (const enemy of killed) {
      const points = 200;
      this.score += points;
      this._totalKills++;

      this._particles.emit(
        enemy.x, enemy.y, "#f9ca24",
        30, 200, 1.0, 6
      );
      this._particles.emit(
        enemy.x, enemy.y, "rgba(255,255,255,0.8)",
        12, 100, 0.6, 3
      );

      this._floatingText.spawn(
        enemy.x, enemy.y - 35, "+200", "#f9ca24", 24
      );
    }

    this._bus.emit("ultimateUsed", { kills: killed.length });
    return killed.length;
  }

  isUltimateArmed() {
    return this._ultimateArmed;
  }

  getFocus() {
    return this._focus;
  }

  getFocusRatio() {
    return this._focus / GAME_CONFIG.ULTIMATE_FOCUS_THRESHOLD;
  }
}

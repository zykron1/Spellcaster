import { EventBus } from "./EventBus.js";
import { GAME_CONFIG, SPELLS, TUTORIAL_STEPS } from "./config.js";
import { MouseSpellInput } from "./input/MouseSpellInput.js";
import { WebSerialSpellInput } from "./input/WebSerialSpellInput.js";
import { WebSerialPowerup } from "./input/WebSerialPowerup.js";
import { Player } from "./entities/Player.js";
import { EnemyManager } from "./entities/EnemyManager.js";
import { Renderer } from "./rendering/Renderer.js";
import { Camera } from "./rendering/Camera.js";
import { ParticleSystem } from "./effects/ParticleSystem.js";
import { FloatingText } from "./effects/FloatingText.js";
import { SpellManager } from "./spells/SpellManager.js";
import { AudioManager } from "./audio/AudioManager.js";

export class Game {
  constructor(canvas) {
    this._canvas = canvas;
    this._eventBus = new EventBus();
    this._renderer = new Renderer(canvas);
    this._camera = new Camera();
    this._particles = new ParticleSystem();
    this._floatingText = new FloatingText();
    this._mouseInput = new MouseSpellInput(canvas);
    this._serialInput = new WebSerialSpellInput();
    this._powerupInput = new WebSerialPowerup();
    this._activeInput = this._mouseInput;
    this._audio = new AudioManager();
    this._player = null;
    this._enemyManager = null;
    this._spellManager = null;
    this._running = false;
    this._lastTime = 0;
    this._animFrame = null;
    this._gameOver = false;
    this._elapsed = 0;
    this._wave = 1;
    this._waveTimer = 0;
    this._waveTransition = 0;
    this._tutorialQueue = [...TUTORIAL_STEPS];
    this._activeTutorial = null;
    this._tutorialTimer = 0;
    this._firstKillFired = false;
    this._ambientTimer = 0;
    this._serialAvailable = !!navigator.serial;

    this._onResize = this._onResize.bind(this);
    this._gameLoop = this._gameLoop.bind(this);
  }

  async init() {
    this._onResize();
    window.addEventListener("resize", this._onResize);

    this._player = new Player(this._canvas.width, this._canvas.height);
    this._enemyManager = new EnemyManager(
      this._canvas.width,
      this._canvas.height
    );
    this._spellManager = new SpellManager(
      this._eventBus,
      this._enemyManager,
      this._particles,
      this._floatingText,
      this._camera
    );

    this._startInput(this._activeInput);

    this._eventBus.on("spellCast", ({ symbol, kills }) => {
      const def = this._getSpellDef(symbol);
      if (def) {
        this._renderer.triggerSpellFlash(def.color);
      }
      this._audio.playSpell();
      if (kills > 0) {
        this._audio.playEnemyDeath();
      }

      if (!this._firstKillFired && kills > 0) {
        this._firstKillFired = true;
        this._showTutorial("firstKill");
      }
    });

    this._eventBus.on("ultimateReady", () => {
      if (this._powerupInput.isConnected()) {
        this._powerupInput.send("light");
      }
      this._renderer.triggerSpellFlash("#f9ca24");
      this._camera.shake(8, 0.4);
      this._floatingText.spawn(
        this._player.x, this._player.y - 60,
        "ULTIMATE READY!", "#f9ca24", 32
      );
    });

    this._powerupInput.on("powerup", () => {
      const kills = this._spellManager.activateUltimate();
      if (kills > 0) {
        this._audio.playUltimateActivated();
        this._renderer.triggerSpellFlash("#f9ca24");
        this._camera.shake(15, 0.8);
        this._floatingText.spawn(
          this._player.x, this._player.y - 80,
          "ULTIMATE!", "#f9ca24", 40
        );
      }
    });

    await this._audio.load();
    this._audio.startMusic();
    this._showTutorial("start");
  }

  _startInput(input) {
    input.start();
    input.onSpell((symbol) => {
      this._eventBus.emit("spell", symbol);
    });
  }

  async connectWand() {
    const ok = await this._serialInput.connect();
    if (ok) {
      this._mouseInput.stop();
      this._activeInput = this._serialInput;
      this._startInput(this._serialInput);
      return true;
    }
    return false;
  }

  disconnectWand() {
    this._serialInput.stop();
    this._activeInput = this._mouseInput;
    this._startInput(this._mouseInput);
  }

  isWandConnected() {
    return this._serialInput.isConnected();
  }

  async connectPowerup() {
    const ok = await this._powerupInput.connect();
    return ok;
  }

  disconnectPowerup() {
    this._powerupInput.stop();
  }

  isPowerupConnected() {
    return this._powerupInput.isConnected();
  }

  isSerialAvailable() {
    return this._serialAvailable;
  }

  getAudio() {
    return this._audio;
  }

  start() {
    this._running = true;
    this._gameOver = false;
    this._lastTime = performance.now();
    this._animFrame = requestAnimationFrame(this._gameLoop);
  }

  stop() {
    this._running = false;
    if (this._animFrame) {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = null;
    }
  }

  destroy() {
    this.stop();
    this._mouseInput.stop();
    this._serialInput.stop();
    this._powerupInput.stop();
    window.removeEventListener("resize", this._onResize);
  }

  restart() {
    this.stop();
    this._eventBus = new EventBus();
    this._player = new Player(this._canvas.width, this._canvas.height);
    this._enemyManager = new EnemyManager(
      this._canvas.width,
      this._canvas.height
    );
    this._spellManager = new SpellManager(
      this._eventBus,
      this._enemyManager,
      this._particles,
      this._floatingText,
      this._camera
    );
    this._elapsed = 0;
    this._wave = 1;
    this._waveTimer = 0;
    this._waveTransition = 0;
    this._tutorialQueue = [...TUTORIAL_STEPS];
    this._activeTutorial = null;
    this._tutorialTimer = 0;
    this._firstKillFired = false;
    this._ambientTimer = 0;
    this._gameOver = false;

    this._activeInput.stop();
    this._startInput(this._activeInput);

    this._eventBus.on("spellCast", ({ symbol, kills }) => {
      const def = this._getSpellDef(symbol);
      if (def) {
        this._renderer.triggerSpellFlash(def.color);
      }
      this._audio.playSpell();
      if (kills > 0) {
        this._audio.playEnemyDeath();
      }

      if (!this._firstKillFired && kills > 0) {
        this._firstKillFired = true;
        this._showTutorial("firstKill");
      }
    });

    this._eventBus.on("ultimateReady", () => {
      if (this._powerupInput.isConnected()) {
        this._powerupInput.send("light");
      }
      this._renderer.triggerSpellFlash("#f9ca24");
      this._camera.shake(8, 0.4);
      this._floatingText.spawn(
        this._player.x, this._player.y - 60,
        "ULTIMATE READY!", "#f9ca24", 32
      );
    });

    this._powerupInput.on("powerup", () => {
      const kills = this._spellManager.activateUltimate();
      if (kills > 0) {
        this._audio.playUltimateActivated();
        this._renderer.triggerSpellFlash("#f9ca24");
        this._camera.shake(15, 0.8);
        this._floatingText.spawn(
          this._player.x, this._player.y - 80,
          "ULTIMATE!", "#f9ca24", 40
        );
      }
    });

    this._audio.startMusic();
    this._showTutorial("start");
    this.start();
  }

  _gameLoop(timestamp) {
    if (!this._running) return;

    const dt = Math.min((timestamp - this._lastTime) / 1000, 0.05);
    this._lastTime = timestamp;

    this._update(dt);
    this._render();

    this._animFrame = requestAnimationFrame(this._gameLoop);
  }

  _update(dt) {
    if (this._gameOver) return;

    this._elapsed += dt;

    this._waveTimer += dt;
    if (this._waveTimer >= GAME_CONFIG.WAVE_DURATION) {
      this._waveTimer -= GAME_CONFIG.WAVE_DURATION;
      this._wave++;
      this._enemyManager.onWave(this._wave);
      this._waveTransition = 1.0;

      if (this._wave === 3) this._showTutorial("wave3");
      if (this._wave === 5) this._showTutorial("wave5");
      if (this._wave === 6) this._showTutorial("wave6");
      if (this._wave === 10) this._showTutorial("wave10");
    }

    if (this._waveTransition > 0) {
      this._waveTransition = Math.max(0, this._waveTransition - dt * 0.8);
    }

    if (this._activeTutorial) {
      this._tutorialTimer -= dt;
      if (this._tutorialTimer <= 0) {
        this._activeTutorial = null;
      }
    }

    this._ambientTimer += dt;
    if (this._ambientTimer >= GAME_CONFIG.AMBIENT_PARTICLE_INTERVAL) {
      this._ambientTimer -= GAME_CONFIG.AMBIENT_PARTICLE_INTERVAL;
      this._spawnAmbientParticle();
    }

    this._player.update(dt);
    this._enemyManager.update(dt, this._player.x, this._player.y);
    this._spellManager.update(dt);
    this._camera.update(dt);
    this._particles.update(dt);
    this._floatingText.update(dt);
    this._renderer.update(dt);

    const trail = this._activeInput.getTrail();
    for (let i = trail.length - 1; i >= 0; i--) {
      trail[i].alpha -= GAME_CONFIG.TRAIL_FADE_SPEED;
      if (trail[i].alpha <= 0) {
        trail.splice(i, 1);
      }
    }

    const collidingEnemy = this._enemyManager.checkPlayerCollision(
      this._player.x,
      this._player.y,
      this._player.radius
    );
    if (collidingEnemy) {
      collidingEnemy.startDeath();
      this._particles.emit(
        collidingEnemy.x, collidingEnemy.y, "#e74c3c",
        12, 100, 0.5, 4
      );
      const hit = this._player.takeDamage(10);
      if (hit) {
        this._camera.shake(10, 0.5);
      }
      if (!this._player.alive) {
        this._audio.playGameOver();
        this._gameOver = true;
        this._eventBus.emit("gameOver", {
          score: this._spellManager.getScore(),
          wave: this._wave,
        });
      }
    }
  }

  _render() {
    const ctx = this._renderer.getCtx();
    this._renderer.clear(this._elapsed);

    ctx.save();
    this._camera.apply(ctx);

    this._renderer.drawPlayer(this._player);

    for (const enemy of this._enemyManager.enemies) {
      this._renderer.drawEnemy(enemy, this._elapsed);
    }

    this._renderer.drawTrail(this._activeInput.getTrail());
    this._renderer.drawParticles(this._particles);
    this._renderer.drawFloatingText(this._floatingText);

    ctx.restore();

    this._renderer.drawSpellFlash();

    this._renderer.drawUI(
      this._spellManager.getScore(),
      this._spellManager.getCombo(),
      this._player.getHpRatio(),
      this._wave,
      this._waveTransition,
      this._spellManager.getFocusRatio(),
      this._spellManager.isUltimateArmed()
    );

    if (this._activeTutorial) {
      this._renderer.drawTutorial(
        this._activeTutorial.lines,
        this._tutorialTimer,
        this._activeTutorial.duration
      );
    }
  }

  _showTutorial(trigger) {
    const step = this._tutorialQueue.find((s) => s.trigger === trigger);
    if (!step) return;
    this._activeTutorial = step;
    this._tutorialTimer = step.duration;
  }

  _spawnAmbientParticle() {
    const w = this._canvas.width;
    const h = this._canvas.height;
    const colors = [
      "rgba(82, 183, 136, 0.15)",
      "rgba(45, 106, 79, 0.12)",
      "rgba(218, 165, 32, 0.1)",
      "rgba(52, 152, 219, 0.08)",
    ];
    this._particles.emit(
      Math.random() * w,
      h + 10,
      colors[Math.floor(Math.random() * colors.length)],
      1,
      15 + Math.random() * 20,
      3 + Math.random() * 4,
      2 + Math.random() * 3
    );
    const pts = this._particles.getActive();
    const last = pts[pts.length - 1];
    if (last) {
      last.vy = -(20 + Math.random() * 40);
      last.vx = (Math.random() - 0.5) * 15;
      last.gravity = -5;
    }
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this._renderer.resize(w, h);
    if (this._player) this._player.resize(w, h);
    if (this._enemyManager) this._enemyManager.resize(w, h);
  }

  _getSpellDef(symbol) {
    return SPELLS[symbol] || null;
  }
}

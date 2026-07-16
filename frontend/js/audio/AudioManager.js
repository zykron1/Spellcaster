import { GAME_CONFIG, AUDIO_FILES } from "../config.js";

export class AudioManager {
  constructor() {
    this._sounds = {};
    this._bgm = null;
    this._muted = false;
    this._loaded = false;
  }

  async load() {
    if (this._loaded) return;
    const entries = Object.entries(AUDIO_FILES);
    const promises = entries.map(([key, src]) => {
      return new Promise((resolve) => {
        const audio = new Audio(src);
        audio.preload = "auto";
        audio.addEventListener("canplaythrough", () => {
          this._sounds[key] = audio;
          resolve();
        }, { once: true });
        audio.addEventListener("error", () => {
          console.warn(`[audio] failed to load: ${src}`);
          resolve();
        }, { once: true });
      });
    });
    await Promise.all(promises);
    this._loaded = true;
    console.log(`[audio] loaded ${Object.keys(this._sounds).length} sounds`);
  }

  _play(key, volume) {
    if (this._muted) return;
    const src = this._sounds[key];
    if (!src) return;
    const clone = src.cloneNode();
    clone.volume = (volume ?? 1) * GAME_CONFIG.AUDIO_SFX_VOLUME;
    clone.play().catch(() => {});
  }

  playSpell() {
    this._play("spell");
  }

  playEnemyDeath() {
    this._play("enemyDeath");
  }

  playUltimateActivated() {
    this._play("ultimateActivated");
  }

  playGameOver() {
    this._play("gameOver");
  }

  startMusic() {
    if (this._muted) return;
    if (this._bgm) return;
    const src = this._sounds.bgm;
    if (!src) return;
    this._bgm = src.cloneNode();
    this._bgm.loop = true;
    this._bgm.volume = GAME_CONFIG.AUDIO_MUSIC_VOLUME;
    this._bgm.play().catch(() => {});
  }

  stopMusic() {
    if (this._bgm) {
      this._bgm.pause();
      this._bgm = null;
    }
  }

  setMuted(muted) {
    this._muted = muted;
    if (muted) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
  }

  isMuted() {
    return this._muted;
  }
}

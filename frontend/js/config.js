export const SPELLS = {
  "|": {
    name: "Vertical Slash",
    color: "#e74c3c",
    glowColor: "rgba(231, 76, 60, 0.6)",
    particleCount: 20,
    points: 100,
    trailColor: "rgba(231, 76, 60, VAL)",
  },
  "-": {
    name: "Horizontal Sweep",
    color: "#2ecc71",
    glowColor: "rgba(46, 204, 113, 0.6)",
    particleCount: 20,
    points: 100,
    trailColor: "rgba(46, 204, 113, VAL)",
  },
  "↻": {
    name: "Clockwise Spin",
    color: "#0984e3",
    glowColor: "rgba(9, 132, 227, 0.6)",
    particleCount: 20,
    points: 100,
    trailColor: "rgba(9, 132, 227, VAL)",
  },
  "↺": {
    name: "Counterclockwise Spin",
    color: "#e17055",
    glowColor: "rgba(225, 112, 85, 0.6)",
    particleCount: 20,
    points: 100,
    trailColor: "rgba(225, 112, 85, VAL)",
  },
};

export const TUTORIAL_STEPS = [
  {
    trigger: "start",
    duration: 5,
    lines: [
      "Enemies are coming!",
      "Wave your wand to cast spells",
    ],
  },
  {
    trigger: "firstKill",
    duration: 4,
    lines: [
      "Nice! Keep going",
      "Match the symbol above each enemy",
    ],
  },
  {
    trigger: "wave3",
    duration: 5,
    lines: [
      "New enemies! Draw circles to defeat them",
      "↻ clockwise  ↺ counterclockwise",
    ],
  },
  {
    trigger: "wave5",
    duration: 5,
    lines: [
      "Shielded enemies need multiple spells!",
      "Strip each symbol to defeat them",
    ],
  },
  {
    trigger: "wave6",
    duration: 4,
    lines: [
      "Wave 6 — groups incoming!",
      "Each spell hits the closest enemy",
    ],
  },
  {
    trigger: "wave10",
    duration: 5,
    lines: [
      "Wave 10 — you're a real spellcaster!",
    ],
  },
];

export const GAME_CONFIG = {
  CANVAS_BG_TOP: "#0d1117",
  CANVAS_BG_MID: "#161b22",
  CANVAS_BG_BOTTOM: "#1f2937",

  PLAYER_RADIUS: 28,
  PLAYER_X_RATIO: 0.5,
  PLAYER_Y_RATIO: 0.85,
  PLAYER_PULSE_SPEED: 2,
  PLAYER_PULSE_AMPLITUDE: 3,

  ENEMY_RADIUS: 22,
  ENEMY_BASE_SPEED: 45,
  ENEMY_SPEED_VARIANCE: 20,
  ENEMY_SPAWN_INTERVAL: 3000,
  ENEMY_SPAWN_INTERVAL_MIN: 600,
  ENEMY_SYMBOL_FONT_SIZE: 28,
  ENEMY_DEATH_DURATION: 350,

  DIFFICULTY_RAMP_INTERVAL: 12000,
  DIFFICULTY_SPEED_MULT: 1.05,
  DIFFICULTY_SPAWN_MULT: 0.92,
  DIFFICULTY_GROUP_CHANCE: 0.10,
  DIFFICULTY_GROUP_SIZE_MAX: 2,
  DIFFICULTY_MAX_SPEED_MULT: 2.5,
  DIFFICULTY_CAP_WAVE: 5,

  WAVE_DURATION: 12,
  WAVE_SPEED_BONUS: 0.05,
  WAVE_SPAWN_BONUS: 0.02,
  WAVE_GROUP_CHANCE_BONUS: 0.03,
  WAVE_GROUP_SIZE_BONUS: 0.15,

  PARTICLE_SPEED: 140,
  PARTICLE_LIFE: 0.7,
  PARTICLE_SIZE: 5,

  FLOAT_TEXT_SPEED: 70,
  FLOAT_TEXT_LIFE: 1.2,
  FLOAT_TEXT_FONT_SIZE: 20,

  SCREEN_SHAKE_INTENSITY: 6,
  SCREEN_SHAKE_DURATION: 0.3,

  SPELL_FLASH_DURATION: 0.18,
  SPELL_FLASH_OPACITY: 0.15,

  GESTURE_MIN_POINTS: 8,
  GESTURE_LINE_ASPECT_RATIO: 2.0,
  GESTURE_CARET_PEAK_RATIO: 0.4,
  GESTURE_SIMPLIFY_EPSILON: 5,

  TRAIL_WIDTH: 4,
  TRAIL_MAX_POINTS: 50,
  TRAIL_FADE_SPEED: 0.04,

  AMBIENT_PARTICLE_INTERVAL: 0.15,
  AMBIENT_PARTICLE_COUNT: 1,

  MULTI_SYMBOL_MIN_WAVE: 6,
  MULTI_SYMBOL_SECOND_WAVE: 10,
  MULTI_SYMBOL_CHANCE: 0.20,

  ULTIMATE_FOCUS_THRESHOLD: 100,
  FOCUS_PER_KILL: 15,

  AUDIO_MASTER_VOLUME: 0.7,
  AUDIO_SFX_VOLUME: 0.3,
  AUDIO_MUSIC_VOLUME: 0.3,
};

export const AUDIO_FILES = {
  spell: "audio/spell.mp3",
  enemyDeath: "audio/enemy-death.mp3",
  ultimateActivated: "audio/ultimate-activated.mp3",
  gameOver: "audio/game-over.mp3",
  bgm: "audio/bgm.mp3",
};

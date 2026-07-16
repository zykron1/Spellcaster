import { Game } from "./Game.js";

const canvas = document.getElementById("game-canvas");
const gameOverScreen = document.getElementById("game-over-screen");
const restartBtn = document.getElementById("restart-btn");
const finalScoreEl = document.getElementById("final-score");
const finalWaveEl = document.getElementById("final-wave");
const wandBtn = document.getElementById("wand-btn");
const powerupBtn = document.getElementById("powerup-btn");
const muteBtn = document.getElementById("mute-btn");

let game = null;

async function startGame() {
  gameOverScreen.classList.add("hidden");

  if (game) {
    game.destroy();
  }

  game = new Game(canvas);
  await game.init();

  game._eventBus.on("gameOver", ({ score, wave }) => {
    finalScoreEl.textContent = `Score: ${score}`;
    finalWaveEl.textContent = `Survived to Wave ${wave}`;
    gameOverScreen.classList.remove("hidden");
  });

  updateWandButton();
  updatePowerupButton();
  game.start();
}

function updateWandButton() {
  if (!game || !game.isSerialAvailable()) {
    wandBtn.classList.add("hidden");
    return;
  }
  wandBtn.classList.remove("hidden");
  if (game.isWandConnected()) {
    wandBtn.textContent = "Disconnect Wand";
    wandBtn.classList.add("connected");
  } else {
    wandBtn.textContent = "Connect Wand";
    wandBtn.classList.remove("connected");
  }
}

wandBtn.addEventListener("click", async () => {
  if (!game) return;
  if (game.isWandConnected()) {
    game.disconnectWand();
  } else {
    await game.connectWand();
  }
  updateWandButton();
});

function updatePowerupButton() {
  if (!game || !game.isSerialAvailable()) {
    powerupBtn.classList.add("hidden");
    return;
  }
  powerupBtn.classList.remove("hidden");
  if (game.isPowerupConnected()) {
    powerupBtn.textContent = "Disconnect Powerup";
    powerupBtn.classList.add("connected");
  } else {
    powerupBtn.textContent = "Connect Powerup";
    powerupBtn.classList.remove("connected");
  }
}

powerupBtn.addEventListener("click", async () => {
  if (!game) return;
  if (game.isPowerupConnected()) {
    game.disconnectPowerup();
  } else {
    await game.connectPowerup();
  }
  updatePowerupButton();
});

restartBtn.addEventListener("click", startGame);

muteBtn.addEventListener("click", () => {
  if (!game) return;
  const audio = game.getAudio();
  audio.setMuted(!audio.isMuted());
  muteBtn.textContent = audio.isMuted() ? "🔇" : "🔊";
  muteBtn.classList.toggle("muted", audio.isMuted());
});

startGame();

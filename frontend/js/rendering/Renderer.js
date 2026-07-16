import { GAME_CONFIG, SPELLS } from "../config.js";

export class Renderer {
  constructor(canvas) {
    this._canvas = canvas;
    this._ctx = canvas.getContext("2d");
    this._spellFlash = 0;
    this._spellFlashColor = "white";
    this._waveBannerAlpha = 0;
  }

  resize(w, h) {
    this._canvas.width = w;
    this._canvas.height = h;
  }

  triggerSpellFlash(color) {
    this._spellFlash = 1;
    this._spellFlashColor = color || "white";
  }

  update(dt) {
    if (this._spellFlash > 0) {
      this._spellFlash = Math.max(
        0,
        this._spellFlash - dt / GAME_CONFIG.SPELL_FLASH_DURATION
      );
    }
  }

  clear(elapsed) {
    const ctx = this._ctx;
    const w = this._canvas.width;
    const h = this._canvas.height;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, GAME_CONFIG.CANVAS_BG_TOP);
    grad.addColorStop(0.5, GAME_CONFIG.CANVAS_BG_MID);
    grad.addColorStop(1, GAME_CONFIG.CANVAS_BG_BOTTOM);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "rgba(255,255,255,0.4)";
    const seed = 42;
    for (let i = 0; i < 80; i++) {
      const sx = ((seed * (i + 1) * 7919) % w);
      const sy = ((seed * (i + 1) * 104729) % (h * 0.7));
      const phase = (elapsed || 0) * 0.5 + i * 0.7;
      const twinkle = 0.3 + Math.sin(phase) * 0.3;
      ctx.globalAlpha = twinkle;
      ctx.beginPath();
      ctx.arc(sx, sy, 1 + (i % 3 === 0 ? 0.8 : 0), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = "rgba(255,255,255,0.015)";
    ctx.lineWidth = 1;
    const gridSpacing = 60;
    for (let x = 0; x < w; x += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  drawPlayer(player) {
    if (!player.alive) return;
    const ctx = this._ctx;
    const r = player.getPulseRadius();
    const x = player.x;
    const y = player.y;
    const isHurt = player.isInvulnerable();

    const glowGrad = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 3);
    glowGrad.addColorStop(0, isHurt
      ? "rgba(231, 76, 60, 0.2)"
      : "rgba(45, 106, 79, 0.25)");
    glowGrad.addColorStop(1, "rgba(45, 106, 79, 0)");
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(x, y, r * 3, 0, Math.PI * 2);
    ctx.fill();

    const runeTime = (performance.now() / 1000) * 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(runeTime);
    ctx.strokeStyle = `rgba(82, 183, 136, ${isHurt ? 0.1 : 0.3})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, r + 8, 0, Math.PI * 2);
    ctx.stroke();

    const hpRatio = player.getHpRatio();
    const hpColor =
      hpRatio > 0.5 ? "#52b788" : hpRatio > 0.25 ? "#fdcb6e" : "#e74c3c";
    ctx.strokeStyle = hpColor;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(x, y, r + 8, -Math.PI / 2, -Math.PI / 2 + hpRatio * Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 6;

    const bodyGrad = ctx.createRadialGradient(
      x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r
    );
    bodyGrad.addColorStop(0, isHurt ? "#ff7675" : "#52b788");
    bodyGrad.addColorStop(1, isHurt ? "#d63031" : "#2d6a4f");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.arc(x - r * 0.2, y - r * 0.25, r * 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(x - 8, y - 4, 5, 0, Math.PI * 2);
    ctx.arc(x + 8, y - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isHurt ? "#d63031" : "#2d3436";
    ctx.beginPath();
    ctx.arc(x - 7, y - 3, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 9, y - 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawEnemy(enemy, elapsed) {
    const ctx = this._ctx;
    const alpha = enemy.dying
      ? 1 - enemy.getDeathProgress()
      : enemy.opacity;
    const scale = enemy.dying ? 1 + enemy.getDeathProgress() * 0.4 : 1;
    const wobble = Math.sin((elapsed || 0) * 3 + enemy.id) * 2;
    const r = enemy.radius * enemy.sizeMultiplier;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(enemy.x, enemy.y + wobble);
    ctx.scale(scale, scale);

    ctx.fillStyle = "rgba(0,0,0,0.15)";
    ctx.beginPath();
    ctx.ellipse(2, r + 4, r * 0.7, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.25)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;

    const bodyGrad = ctx.createRadialGradient(
      -r * 0.15, -r * 0.15, r * 0.1,
      0, 0, r
    );
    bodyGrad.addColorStop(0, this._lighten(enemy.color, 40));
    bodyGrad.addColorStop(1, enemy.color);
    ctx.fillStyle = bodyGrad;
    
    this._drawEnemyShape(ctx, 0, 0, r, enemy.shape);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = this._darken(enemy.color, 30);
    ctx.lineWidth = 2;
    this._drawEnemyShape(ctx, 0, 0, r, enemy.shape);
    ctx.stroke();

    if (enemy.hitFlash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${enemy.hitFlash * 0.6})`;
      this._drawEnemyShape(ctx, 0, 0, r, enemy.shape);
      ctx.fill();
    }

    this._drawEnemyEyes(ctx, r, enemy.eyeStyle);

    const pillGap = 6;
    const fontSize = GAME_CONFIG.ENEMY_SYMBOL_FONT_SIZE;
    ctx.font = `bold ${fontSize}px Fredoka, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";

    const pills = enemy.symbols.map((sym, i) => {
      const text = sym === "-" ? "—" : sym;
      const tw = ctx.measureText(text).width;
      return { text, w: tw + 22, sym, active: i === 0 };
    });

    const totalW = pills.reduce((sum, p) => sum + p.w, 0) + pillGap * (pills.length - 1);
    let px = -totalW / 2;
    const pillH = fontSize + 14;
    const pillY = -r - 18;

    for (const pill of pills) {
      const alpha = pill.active ? 1 : 0.55;
      const spellColor = SPELLS[pill.sym]?.color || "#999";

      ctx.globalAlpha = alpha;
      if (pill.active) {
        ctx.shadowColor = spellColor;
        ctx.shadowBlur = 12;
      }

      ctx.fillStyle = pill.active ? "rgba(13, 17, 23, 0.95)" : "rgba(13, 17, 23, 0.7)";
      this._roundRect(ctx, px, pillY - pillH, pill.w, pillH, 10);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = pill.active ? spellColor : `rgba(255,255,255,0.15)`;
      ctx.lineWidth = pill.active ? 2 : 1;
      this._roundRect(ctx, px, pillY - pillH, pill.w, pillH, 10);
      ctx.stroke();

      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillText(pill.text, px + pill.w / 2 + 1, pillY - 4);
      ctx.fillStyle = spellColor;
      ctx.fillText(pill.text, px + pill.w / 2, pillY - 5);
      px += pill.w + pillGap;
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  drawTrail(trail) {
    if (!trail || trail.length < 2) return;
    const ctx = this._ctx;

    for (let i = 1; i < trail.length; i++) {
      const p0 = trail[i - 1];
      const p1 = trail[i];
      const progress = i / trail.length;
      const alpha = p1.alpha * progress;

      ctx.strokeStyle = `rgba(82, 183, 136, ${alpha * 0.9})`;
      ctx.lineWidth = GAME_CONFIG.TRAIL_WIDTH * progress;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      if (progress > 0.5) {
        ctx.strokeStyle = `rgba(45, 106, 79, ${alpha * 0.25})`;
        ctx.lineWidth = GAME_CONFIG.TRAIL_WIDTH * progress * 3;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }

    if (trail.length > 0) {
      const tip = trail[trail.length - 1];
      const tipGrad = ctx.createRadialGradient(
        tip.x, tip.y, 0, tip.x, tip.y, 14
      );
      tipGrad.addColorStop(0, `rgba(82, 183, 136, ${tip.alpha * 0.6})`);
      tipGrad.addColorStop(1, `rgba(45, 106, 79, 0)`);
      ctx.fillStyle = tipGrad;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawParticles(particleSystem) {
    const ctx = this._ctx;
    for (const p of particleSystem.getActive()) {
      const lifeRatio = p.life / p.maxLife;
      ctx.globalAlpha = lifeRatio * 0.9;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.3 + lifeRatio * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloatingText(floatingText) {
    const ctx = this._ctx;
    for (const t of floatingText.getActive()) {
      const lifeRatio = t.life / t.maxLife;
      const scale = 0.8 + lifeRatio * 0.4;
      ctx.save();
      ctx.globalAlpha = lifeRatio;
      ctx.translate(t.x, t.y);
      ctx.scale(scale, scale);

      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.font = `bold ${t.fontSize}px Fredoka, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t.text, 1, 1);

      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  drawSpellFlash() {
    if (this._spellFlash <= 0) return;
    const ctx = this._ctx;
    const w = this._canvas.width;
    const h = this._canvas.height;
    const ease = this._spellFlash * this._spellFlash;
    ctx.globalAlpha = ease * GAME_CONFIG.SPELL_FLASH_OPACITY;
    ctx.fillStyle = this._spellFlashColor;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  drawUI(score, combo, hpRatio, wave, waveTransition, focusRatio, ultimateArmed) {
    const ctx = this._ctx;
    const w = this._canvas.width;
    const h = this._canvas.height;

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "bold 30px Fredoka, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 4;
    ctx.fillText(`${score}`, 24, 20);
    ctx.shadowBlur = 0;

    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.font = "16px Fredoka, sans-serif";
    ctx.fillText(`Wave ${wave}`, 24, 56);

    if (combo > 1) {
      const comboAlpha = Math.min(1, 0.5 + combo * 0.1);
      ctx.fillStyle = `rgba(218, 165, 32, ${comboAlpha})`;
      ctx.font = `bold ${20 + combo * 2}px Fredoka, sans-serif`;
      ctx.shadowColor = "rgba(184, 134, 11, 0.6)";
      ctx.shadowBlur = 8;
      ctx.fillText(`x${combo}`, 24, 78);
      ctx.shadowBlur = 0;
    }

    const barW = 180;
    const barH = 10;
    const barX = 24;
    const barY = h - 52;

    ctx.fillStyle = "rgba(255,255,255,0.06)";
    this._roundRect(ctx, barX, barY, barW, barH, 5);
    ctx.fill();

    const hpColor =
      hpRatio > 0.5 ? "#52b788" : hpRatio > 0.25 ? "#fdcb6e" : "#e74c3c";
    if (hpRatio > 0) {
      ctx.fillStyle = hpColor;
      this._roundRect(ctx, barX, barY, barW * hpRatio, barH, 5);
      ctx.fill();
    }

    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.font = "13px Fredoka, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText("HP", barX, barY - 4);

    const focusBarY = barY + barH + 8;
    const focusBarH = 8;

    ctx.fillStyle = "rgba(255,255,255,0.06)";
    this._roundRect(ctx, barX, focusBarY, barW, focusBarH, 4);
    ctx.fill();

    const focusColor = ultimateArmed ? "#f9ca24" : "#52b788";
    if (focusRatio > 0) {
      ctx.fillStyle = focusColor;
      this._roundRect(ctx, barX, focusBarY, barW * focusRatio, focusBarH, 4);
      ctx.fill();
    }

    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.font = "13px Fredoka, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText("Focus", barX, focusBarY - 4);

    if (waveTransition > 0) {
      const alpha = Math.min(1, waveTransition * 2) * Math.min(1, waveTransition * 3);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.font = "bold 48px Fredoka, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(218, 165, 32, 0.6)";
      ctx.shadowBlur = 20;
      ctx.fillText(`Wave ${wave}`, w / 2, this._canvas.height * 0.3);
      ctx.shadowBlur = 0;
      ctx.restore();
    }
  }

  drawTutorial(lines, timer, totalDuration) {
    const ctx = this._ctx;
    const w = this._canvas.width;
    const h = this._canvas.height;

    let alpha = 1;
    if (timer > totalDuration - 0.5) {
      alpha = (totalDuration - timer) / 0.5;
    } else if (timer < 0.5) {
      alpha = timer / 0.5;
    }
    alpha = Math.max(0, Math.min(1, alpha));

    ctx.save();
    ctx.globalAlpha = alpha * 0.85;

    const textHeight = lines.length * 28;
    const pillW = 340;
    const pillH = textHeight + 24;
    const pillX = w / 2 - pillW / 2;
    const pillY = h * 0.15;

    ctx.fillStyle = "rgba(13, 17, 23, 0.8)";
    this._roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();

    ctx.strokeStyle = "rgba(82, 183, 136, 0.3)";
    ctx.lineWidth = 1;
    this._roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "18px Fredoka, sans-serif";
    lines.forEach((line, i) => {
      ctx.fillText(line, w / 2, pillY + 22 + i * 28);
    });

    ctx.restore();
  }

  _drawEnemyShape(ctx, x, y, r, shape) {
    ctx.beginPath();
    switch (shape) {
      case "diamond":
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r, y);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r, y);
        break;
      case "hexagon":
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i - Math.PI / 2;
          const px = x + r * Math.cos(angle);
          const py = y + r * Math.sin(angle);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        break;
      case "pentagon":
        for (let i = 0; i < 5; i++) {
          const angle = (Math.PI * 2 / 5) * i - Math.PI / 2;
          const px = x + r * Math.cos(angle);
          const py = y + r * Math.sin(angle);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        break;
      default: // circle
        ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.closePath();
  }

  _drawEnemyEyes(ctx, r, style) {
    const eyeSpacing = r * 0.35;
    const eyeY = -r * 0.1;
    const eyeR = r * 0.18;
    const pupilR = r * 0.09;
    
    switch (style) {
      case "angry":
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(-eyeSpacing, eyeY, eyeR, 0, Math.PI * 2);
        ctx.arc(eyeSpacing, eyeY, eyeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2d3436";
        ctx.beginPath();
        ctx.arc(-eyeSpacing + 1, eyeY + 1, pupilR, 0, Math.PI * 2);
        ctx.arc(eyeSpacing + 1, eyeY + 1, pupilR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#2d3436";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-eyeSpacing - eyeR, eyeY - eyeR * 0.8);
        ctx.lineTo(-eyeSpacing + eyeR * 0.5, eyeY - eyeR * 0.3);
        ctx.moveTo(eyeSpacing + eyeR, eyeY - eyeR * 0.8);
        ctx.lineTo(eyeSpacing - eyeR * 0.5, eyeY - eyeR * 0.3);
        ctx.stroke();
        break;
      case "crazy":
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(-eyeSpacing, eyeY, eyeR * 1.2, 0, Math.PI * 2);
        ctx.arc(eyeSpacing, eyeY - 2, eyeR * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e74c3c";
        ctx.beginPath();
        ctx.arc(-eyeSpacing, eyeY, pupilR * 1.3, 0, Math.PI * 2);
        ctx.arc(eyeSpacing, eyeY - 2, pupilR * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(-eyeSpacing - 1, eyeY - 1, pupilR * 0.4, 0, Math.PI * 2);
        ctx.arc(eyeSpacing - 1, eyeY - 3, pupilR * 0.3, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "tiny":
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(-eyeSpacing * 0.8, eyeY, eyeR * 0.6, 0, Math.PI * 2);
        ctx.arc(eyeSpacing * 0.8, eyeY, eyeR * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2d3436";
        ctx.beginPath();
        ctx.arc(-eyeSpacing * 0.8, eyeY, pupilR * 0.5, 0, Math.PI * 2);
        ctx.arc(eyeSpacing * 0.8, eyeY, pupilR * 0.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      default: // normal
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(-eyeSpacing, eyeY, eyeR, 0, Math.PI * 2);
        ctx.arc(eyeSpacing, eyeY, eyeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2d3436";
        ctx.beginPath();
        ctx.arc(-eyeSpacing + 1, eyeY, pupilR, 0, Math.PI * 2);
        ctx.arc(eyeSpacing + 1, eyeY, pupilR, 0, Math.PI * 2);
        ctx.fill();
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    if (w <= 0) return;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  _lighten(hex, amount) {
    const num = parseInt(hex.replace("#", ""), 16);
    const r = Math.min(255, ((num >> 16) & 0xff) + amount);
    const g = Math.min(255, ((num >> 8) & 0xff) + amount);
    const b = Math.min(255, (num & 0xff) + amount);
    return `rgb(${r},${g},${b})`;
  }

  _darken(hex, amount) {
    const num = parseInt(hex.replace("#", ""), 16);
    const r = Math.max(0, ((num >> 16) & 0xff) - amount);
    const g = Math.max(0, ((num >> 8) & 0xff) - amount);
    const b = Math.max(0, (num & 0xff) - amount);
    return `rgb(${r},${g},${b})`;
  }

  getCtx() {
    return this._ctx;
  }

  getCanvas() {
    return this._canvas;
  }
}

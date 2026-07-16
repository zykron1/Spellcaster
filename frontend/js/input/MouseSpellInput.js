import { SpellInput } from "./SpellInput.js";
import { GestureRecognizer } from "./GestureRecognizer.js";
import { GAME_CONFIG } from "../config.js";

/**
 * MouseSpellInput — captures mouse gestures on a canvas element,
 * passes them through GestureRecognizer, and emits spell events.
 */
export class MouseSpellInput extends SpellInput {
  constructor(canvas) {
    super();
    this._canvas = canvas;
    this._recognizer = new GestureRecognizer();
    this._drawing = false;
    this._trail = [];

    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);
    this._onTouchStart = this._onTouchStart.bind(this);
    this._onTouchMove = this._onTouchMove.bind(this);
    this._onTouchEnd = this._onTouchEnd.bind(this);
  }

  start() {
    this._canvas.addEventListener("mousedown", this._onMouseDown);
    this._canvas.addEventListener("mousemove", this._onMouseMove);
    window.addEventListener("mouseup", this._onMouseUp);
    this._canvas.addEventListener("touchstart", this._onTouchStart, { passive: false });
    this._canvas.addEventListener("touchmove", this._onTouchMove, { passive: false });
    window.addEventListener("touchend", this._onTouchEnd);
  }

  stop() {
    this._canvas.removeEventListener("mousedown", this._onMouseDown);
    this._canvas.removeEventListener("mousemove", this._onMouseMove);
    window.removeEventListener("mouseup", this._onMouseUp);
    this._canvas.removeEventListener("touchstart", this._onTouchStart);
    this._canvas.removeEventListener("touchmove", this._onTouchMove);
    window.removeEventListener("touchend", this._onTouchEnd);
  }

  _getCanvasPos(e) {
    const rect = this._canvas.getBoundingClientRect();
    const scaleX = this._canvas.width / rect.width;
    const scaleY = this._canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  _onMouseDown(e) {
    this._startStroke(e.clientX, e.clientY);
  }

  _onMouseMove(e) {
    if (!this._drawing) return;
    this._moveStroke(e.clientX, e.clientY);
  }

  _onMouseUp() {
    this._endStroke();
  }

  _onTouchStart(e) {
    e.preventDefault();
    const t = e.touches[0];
    this._startStroke(t.clientX, t.clientY);
  }

  _onTouchMove(e) {
    e.preventDefault();
    if (!this._drawing) return;
    const t = e.touches[0];
    this._moveStroke(t.clientX, t.clientY);
  }

  _onTouchEnd() {
    this._endStroke();
  }

  _startStroke(clientX, clientY) {
    this._drawing = true;
    this._recognizer.beginStroke();
    this._trail.length = 0;
    const pos = this._getCanvasPos({ clientX, clientY });
    this._recognizer.addPoint(pos.x, pos.y);
    this._trail.push({ x: pos.x, y: pos.y, alpha: 1.0 });
    super.emit("strokeStart", this._trail);
  }

  _moveStroke(clientX, clientY) {
    const pos = this._getCanvasPos({ clientX, clientY });
    this._recognizer.addPoint(pos.x, pos.y);
    this._trail.push({ x: pos.x, y: pos.y, alpha: 1.0 });
    if (this._trail.length > GAME_CONFIG.TRAIL_MAX_POINTS) {
      this._trail.shift();
    }
  }

  _endStroke() {
    if (!this._drawing) return;
    this._drawing = false;
    const symbol = this._recognizer.endStroke();
    if (symbol) {
      super.emit(symbol);
    }
  }

  isDrawing() {
    return this._drawing;
  }

  getTrail() {
    return this._trail;
  }

  getRecognizer() {
    return this._recognizer;
  }
}

import { EventBus } from "../EventBus.js";

/**
 * SpellInput — abstract base for all spell input providers.
 * Subclasses capture gestures (mouse, controller, webcam) and call
 * this.emit(symbol) to notify gameplay code.
 *
 * Gameplay should only use onSpell() to react to spells.
 */
export class SpellInput extends EventBus {
  constructor() {
    super();
  }

  /** Subclasses call this when a gesture is recognized. */
  emit(symbol) {
    super.emit("spell", symbol);
  }

  /** Gameplay registers here to receive spell events. */
  onSpell(callback) {
    return this.on("spell", callback);
  }

  /** Override in subclass to start listening. */
  start() {}

  /** Override in subclass to stop listening. */
  stop() {}
}

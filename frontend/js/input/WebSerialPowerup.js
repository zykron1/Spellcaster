import { EventBus } from "../EventBus.js";

export class WebSerialPowerup extends EventBus {
  constructor() {
    super();
    this._port = null;
    this._writer = null;
    this._reader = null;
    this._buffer = "";
    this._connected = false;
    this._reading = false;
  }

  async connect() {
    if (!navigator.serial) {
      console.warn("[powerup] Web Serial not supported");
      return false;
    }
    try {
      const granted = await navigator.serial.getPorts();
      console.log("[powerup] previously granted ports:", granted.length);
      console.log("[powerup] requesting port...");
      this._port = await navigator.serial.requestPort();
      console.log("[powerup] got port:", this._port.getInfo());
      await this._port.open({ baudRate: 115200 });
      this._connected = true;
      this._reading = true;
      console.log("[powerup] connected!");
      this._readLoop();
      return true;
    } catch (e) {
      console.warn("[powerup] connection failed:", e);
      return false;
    }
  }

  async _readLoop() {
    while (this._port && this._reading) {
      try {
        const reader = this._port.readable.getReader();
        this._reader = reader;
        while (this._reading) {
          const { value, done } = await reader.read();
          if (done) break;
          const text = new TextDecoder().decode(value);
          this._buffer += text;
          this._processBuffer();
        }
        reader.releaseLock();
      } catch (e) {
        if (this._reading) console.warn("[powerup] read error:", e);
        break;
      }
    }
  }

  _processBuffer() {
    const newlineIdx = this._buffer.indexOf("\n");
    if (newlineIdx === -1) return;

    const line = this._buffer.substring(0, newlineIdx).trim();
    this._buffer = this._buffer.substring(newlineIdx + 1);

    console.log("[powerup] received:", JSON.stringify(line));

    if (line.startsWith("SPELL_START")) {
      console.log("[powerup] button pressed!");
      super.emit("powerup");
    }

    this._processBuffer();
  }

  send(message) {
    if (!this._port || !this._connected) return;
    try {
      const writer = this._port.writable.getWriter();
      const data = new TextEncoder().encode(message + "\n");
      writer.write(data);
      writer.releaseLock();
      console.log("[powerup] sent:", JSON.stringify(message));
    } catch (e) {
      console.warn("[powerup] send failed:", e);
    }
  }

  stop() {
    this._reading = false;
    if (this._reader) {
      this._reader.cancel().catch(() => {});
      this._reader = null;
    }
    if (this._port) {
      this._port.close().catch(() => {});
      this._port = null;
    }
    this._connected = false;
  }

  isConnected() {
    return this._connected;
  }
}

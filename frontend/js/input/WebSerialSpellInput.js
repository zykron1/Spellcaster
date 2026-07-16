import { SpellInput } from "./SpellInput.js";

const WAND_MAP = {
  "H_LINE": "-",
  "V_LINE": "|",
  "ROLL_CW": "↻",
  "ROLL_CCW": "↺",
};

export class WebSerialSpellInput extends SpellInput {
  constructor() {
    super();
    this._port = null;
    this._reader = null;
    this._buffer = "";
    this._connected = false;
    this._reading = false;
  }

  async start() {
    if (!navigator.serial) {
      console.warn("Web Serial API not supported in this browser");
      return false;
    }
    return false;
  }

  async connect() {
    if (!navigator.serial) {
      console.warn("[wand] Web Serial not supported");
      return false;
    }
    try {
      const granted = await navigator.serial.getPorts();
      console.log("[wand] previously granted ports:", granted.length);
      console.log("[wand] requesting port...");
      this._port = await navigator.serial.requestPort();
      console.log("[wand] got port:", this._port.getInfo());
      await this._port.open({ baudRate: 115200 });
      this._connected = true;
      this._reading = true;
      console.log("[wand] connected! Listening for data...");
      this._readLoop();
      return true;
    } catch (e) {
      console.warn("[wand] Serial connection failed:", e);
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
        if (this._reading) console.warn("Serial read error:", e);
        break;
      }
    }
  }

  _processBuffer() {
    const newlineIdx = this._buffer.indexOf("\n");
    if (newlineIdx === -1) return;

    const line = this._buffer.substring(0, newlineIdx).trim();
    this._buffer = this._buffer.substring(newlineIdx + 1);

    console.log("[wand] received:", JSON.stringify(line));

    const symbol = WAND_MAP[line];
    if (symbol) {
      console.log("[wand] mapped to symbol:", symbol);
      super.emit(symbol);
    } else {
      console.log("[wand] no mapping for:", JSON.stringify(line));
    }

    this._processBuffer();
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

  getTrail() {
    return [];
  }
}

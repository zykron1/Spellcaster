# Spellcaster

A gesture-based wave defense game. Draw spells with your mouse to defeat incoming enemies, or wave a physical wand at your screen.
Made in collaboration with [Ro Devnani](https://github.com/ro-devnani) at Hack Club's Outpost Hackathon.

![irl](images/irl.png)

Built for the [Hack Club Outpost Hackathon](https://outpost.hackclub.com).

## Video Demo
[https://youtu.be/YRvtDWZ-2TE](url)

## How it works

Enemies creep toward you. Each one carries a symbol: `|` `-` `↻` `↺`. Draw the matching gesture to strip their shields. Lose all 100 HP and it's game over.

## Play it

You need a browser with Web Serial API support (Chrome or Edge).

```bash
npx serve frontend
```

Open `http://localhost:3000` and you're in. Mouse/touch gestures work out of the box.

## Hardware (optional)

- **Wand Electronics** - An MPU9250 IMU connectd to an ESP32-C3 that sends gesture data over USB serial. Wave it to cast spells.
- **Wand Frame** - Custom 3D printable frame made with rods, couplers, and a decorative star at the top. Technically infinitly expandable in length (:
- **Powerup Button** - An RP2040 with an LED and a big arcade button. Triggers the ultimate ability which clears all enimies on screen.

### Bill of Materials

| Qty | Part |
|-----|------|
| 2x | ESP32-C3 (or other small dev board) |
| 1x | MPU6050 / MPU9250 |
| 4x | Female-to-female jumper wires |
| 4x | Male-to-male jumper wires |
| 1x | 60mm arcade button |
| 1x | 3D-printed wand frame |

Wire as such:

![KiCAD Schematic](images/schematic.png)

Flash the firmware from `firmware/` using Arduino IDE, or `arduino-cli`.

## Project structure

```
frontend/ The game (vanilla JS, Canvas 2D, no build step)
firmware/ Arduino code for the wand and powerup button
cad/ Placeholder for 3D-printable enclosures
```

## Tech

Using basically no external tools. Custom MPU9520 driver, custom game "engine", and a custom frame. Arduino framework was used, though usage was limited to the Wire and GPIO interfaces.

![game](images/game.png)
![cad](images/cad.png)

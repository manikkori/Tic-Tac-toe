# Tic-Tac-Toe — Tactical Edition

A modern, zero-dependency Tic-Tac-Toe game built with vanilla HTML, CSS, and JavaScript. Designed to go far beyond the classic 3×3 grid with distinct tactical modes, an unbeatable Minimax AI, live move hints, synthesized audio, and step-by-step match replay.

## Game Modes

- **Classic** — Pure 3×3 Tic-Tac-Toe with an unbeatable Alpha-Beta Minimax AI.
- **Vanishing** — Each player can keep at most **3 marks** on the board. Placing a 4th mark vanishes your oldest piece (marked with a dashed ring and countdown dots). Zero draws.
- **Ultimate** — A 3×3 grid of 3×3 mini-boards. The cell you choose sends your opponent to the matching mini-board. Win 3 mini-boards in a row to claim the match.
- **Power** — Classic 3×3 with tactical power-ups. Each player gets one **Blast** (erase an opponent's mark) and one **Lock** (seal an empty tile for one opponent turn).

## Features

- **vs AI (3 Levels)** — Easy, Sharp, and Master (exact Minimax for Classic, queue-aware Minimax for Vanishing, strategic lookahead for Ultimate, and tactical Power-Up decisions).
- **2 Players (Local)** — Pass-and-play on the same device.
- **AI Move Hints (`H`)** — Toggle live evaluation scores directly on the board to see optimal moves.
- **Blitz Mode** — Optional 5-second turn clock with warning ticks and auto-move on timeout.
- **Match Replay & History** — Every completed round is saved to `localStorage` with full step-by-step playback (Play/Pause, Prev, Next).
- **Persistent Stats** — Wins, Draws, Best Streak, and win-rate bar tracked per mode.
- **Atelier & Noir Themes (`T`)** — Tactile light warm-ivory palette and matte charcoal dark mode.
- **Procedural Web Audio (`M`)** — Synthesized sound effects with zero external audio files.
- **Keyboard Shortcuts** — `1–9` to place, `U` undo, `H` hints, `R` restart, `M` mute, `T` theme, `Esc` cancel/close.

## Run Locally

Open `index.html` directly in your browser, or serve the folder with any static server:

```bash
python3 -m http.server 8000
```

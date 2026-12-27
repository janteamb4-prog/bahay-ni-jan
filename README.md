# BAHAY NI JAN v4.1

Glassmorphism multiplayer game house built with Node.js, Express and Socket.IO.

## Run locally

```bash
npm install
npm start
```

Open `http://localhost:3000`. Node.js 20 or newer is recommended.

## New in v4.1 — 3D Battle Arena

- Three.js 3D arena with first-person and third-person camera options.
- WASD / arrow-key movement, mouse aiming, click-to-fire, reload and sprint.
- Seven enemy bots, health, ammo, eliminations and respawning opponents.
- Fullscreen button available before starting and during play.
- The 3D game uses the Three.js r128 CDN build, so the browser needs internet access to load the 3D engine.

### Controls

- `W A S D` or arrow keys: move
- Mouse: aim (click the arena to lock pointer)
- Left click: fire
- `R`: reload
- `V`: switch first-person / third-person camera
- `Shift`: sprint
- `Esc`: release pointer / exit fullscreen

**Gameplay scope:** the 3D arena is a local single-player bot survival mode. It is not a PUBG-scale online battle royale and does not yet include networked 3D players, a shrinking zone, vehicles, loot drops or matchmaking. The existing Socket.IO room system remains in place for the other multiplayer games.

## Render deployment

The included `render.yaml` starts the app with `npm start`. Push the project contents to your existing GitHub repository and deploy the latest commit on your existing Render web service.

## V4.2 — Movement, controls and racing

### 3D Battle Arena
- Added jump, crouch, sprint, slide, stamina and camera toggle.
- Added in-game settings for mouse sensitivity, field of view and key rebinding.
- Key bindings and settings are saved in the browser.
- Local single-player practice against AI bots; this is not an online PUBG-scale battle royale.

### 3D Street Racing
- Added a Three.js arcade circuit time trial.
- Select among six original generic car designs, including Supra-inspired coupe and GT-R-inspired AWD styling.
- Acceleration, braking, steering, handbrake, boost, lap counter, speed and chase camera.
- Vehicle designs are original approximations and do not use manufacturer logos or licensed 3D models.

### Controls
Battle Arena: WASD move, Space jump, Ctrl crouch, Shift sprint, C slide, R reload, V camera, mouse aim/fire.
Racing: W accelerate, S brake/reverse, A/D steer, Space handbrake, Shift boost.


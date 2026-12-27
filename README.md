# BAHAY NI JAN v4.5 — Shooter & Racing Controls Update

Glassmorphism multiplayer game house built with Node.js, Express, Socket.IO and Three.js.

## Run locally

```bash
npm install
npm start
```

Open `http://localhost:3000`. Node.js 20 or newer is recommended. The 3D engine loads from a CDN, so the browser needs internet access.

## 3D Battle Arena
- Select Bot Survival, Free For All (bots), 2v2 Team Deathmatch (bot teams), Battle Royale (bot survival), or the real-player lobby option.
- Select Training Yard, Industrial Warehouse, Desert Outpost, or Urban Blocks.
- Distinct arena geometry and themed cover layouts for each map; solid walls and buildings block player movement and weapon raycasts.
- Visible player weapon model, muzzle flash, bullet tracers, bot bullet tracers, hit-screen damage flash, health, ammo, kills and stamina.
- Select an assault rifle or shotgun as the primary weapon; press Q to switch to the secondary pistol.
- Bots patrol and reposition, have imperfect aim and only deal damage when they have a clear line of sight.
- Matches start immediately; the ready countdown has been removed.
- The existing Socket.IO room lobby supports room creation, joining, room codes, player lists and chat.

**Online limitation:** real-player lobby selection and the existing room waiting area are available, but network synchronization of 3D player positions, weapons, hits and match state is not implemented. The 2v2 and Battle Royale options currently use local bot opponents; Battle Royale does not yet include a shrinking zone, loot drops or a full online match service. The real-player option intentionally remains in a waiting state rather than pretending online combat works.

## 3D Street Racing
- Select among five environments: Neon City, Desert Dunes, Pine Forest, Mountain Pass and Coastal Highway.
- Six original generic car designs.
- Reworked acceleration, reverse/braking, steering, handbrake drifting, tire smoke, boost, speed display, lap counter, timer and chase camera.
- The garage renders the selected vehicle before the race starts. Five environments now have different scenery and landmarks; touch driving buttons are available on smaller screens.
- Drift angle responds to steering, speed, grip and handbrake input.
- Existing Socket.IO rooms provide a shared lobby, room code, player list and chat.

**Online limitation:** racing rooms can be created and joined, but live vehicle position synchronization, shared race countdown, collision handling and finish-order replication are not implemented. The 3D driving simulation is currently local time-trial gameplay.

## Controls
Battle Arena: WASD move, Space jump, Ctrl crouch, Shift sprint, C slide, Q switch primary/pistol, R reload, V camera, mouse aim/fire.

Racing: W / Up accelerate, S / Down brake/reverse, A/D / Left/Right steer, Space handbrake/drift, Shift boost. Touch controls are also available on mobile.

## Deployment

The `room:create` handler normalizes legacy `racing` / `race` game values to `racing3d`, preventing the stale game-key validation error. Deploy `server.js` together with the updated `public/` directory.
The included `render.yaml` starts the app with `npm start`. Deploy the project contents to your Node.js web service.


## Version 4.6 gameplay fixes

- Racing chase camera uses a damped follow heading, so steering no longer snaps the camera around with the car.
- Racing circuit expanded to a 132.5-unit centerline radius with a much larger environment and map scenery.
- Shooter arena perimeter is open; movement uses world bounds and collision sliding rather than enclosing boundary walls. Training-yard cover was repositioned to keep the spawn route clear, with a safe-spawn search.
- Added a real-player-only PvP mode for 3D Battle Arena. The room host can start when at least two people are present; bots are disabled. Socket.IO relays player transforms and validates shot cooldown, range, and aim direction on the server. Players cannot join an already-started PvP match.
- PvP remains dependent on the Render web service's Socket.IO connection. Use a Render instance/configuration that supports persistent WebSocket connections.

### PvP controls

- Create or join a **3D Battle Arena** room with at least two real players.
- In the 3D lobby choose **Player vs. Player (PvP only — real players, no bots)**.
- The host selects the arena and presses **Start Match**. Other players wait in the same room.
- Move with WASD, aim with the mouse, click to fire, use R to reload, Q to switch to pistol, Space to jump, Shift to sprint, Ctrl to crouch, and C to slide.
- PvP server relays player transforms, rate-limits movement and firing, validates range/aim, and rejects shots blocked by the selected map's cover.


## v4.7 visual and driving update
- Refined Battle Arena floor, lighting, grid markings and cover readability; removed the Training Yard center-lane blocker.
- Racing now uses a closer third-person chase camera that follows the car direction smoothly.
- Reworked throttle, braking, reverse, speed-sensitive steering, drift and visible wheel steering/rotation for easier, more natural handling.

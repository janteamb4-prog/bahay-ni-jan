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

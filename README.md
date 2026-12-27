# BAHAY NI JAN v4.3 — Expanded 3D Shooter & Street Racing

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
- First-person / third-person camera, mouse aiming, shooting, reload, sprint, jump, crouch, slide, health, ammo, kills and stamina.
- The existing Socket.IO room lobby supports room creation, joining, room codes, player lists and chat.

**Online limitation:** real-player lobby selection and the existing room waiting area are available, but network synchronization of 3D player positions, weapons, hits and match state is not implemented. The 2v2 and Battle Royale options currently use local bot opponents; Battle Royale does not yet include a shrinking zone, loot drops or a full online match service. The real-player option intentionally remains in a waiting state rather than pretending online combat works.

## 3D Street Racing
- Select among five environments: Neon City, Desert Dunes, Pine Forest, Mountain Pass and Coastal Highway.
- Six original generic car designs.
- Arcade acceleration, reverse/braking, steering, handbrake drifting, visible tire smoke, boost, speed display, lap counter, timer and chase camera.
- Drift angle responds to steering, speed, grip and handbrake input.
- Existing Socket.IO rooms provide a shared lobby, room code, player list and chat.

**Online limitation:** racing rooms can be created and joined, but live vehicle position synchronization, shared race countdown, collision handling and finish-order replication are not implemented. The 3D driving simulation is currently local time-trial gameplay.

## Controls
Battle Arena: WASD move, Space jump, Ctrl crouch, Shift sprint, C slide, R reload, V camera, mouse aim/fire.

Racing: W accelerate, S brake/reverse, A/D steer, Space handbrake/drift, Shift boost.

## Deployment
The included `render.yaml` starts the app with `npm start`. Deploy the project contents to your Node.js web service.

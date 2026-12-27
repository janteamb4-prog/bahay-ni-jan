# BAHAY NI JAN V4

A Node.js + Express + Socket.IO multiplayer game house, configured for Render.

## V4 features
- Frosted-glass responsive lobby and game-room UI with animated ambient backgrounds.
- Multiplayer Monopoly-style property game, Snakes & Ladders, server-validated chess, Tic-Tac-Toe and Connect Four.
- Memory Match (shared deck, turn tracking, pair scoring) and Rock Paper Scissors (simultaneous reveal and round scoring).
- Pixel Showdown multiplayer top-down arena: FFA/team modes, WASD movement, click-to-hit combat, score tracking and respawns. This is a 2D arena shooter, not a 3D first-person shooter.
- Room codes, live room list, real-time chat, host room deletion and idle-room cleanup.

## Run locally
- Node.js 20+
- `npm install`
- `npm start`
- Open `http://localhost:3000`

## Render
The included `render.yaml` deploys the Node service. Build command: `npm install`; start command: `npm start`.

## Notes
- Multiplayer games require players to join the same room in separate browser sessions.
- Game state is held in server memory; rooms reset when the Render instance restarts or sleeps.
- Monopoly remains a simplified original property-trading game, not an official licensed Monopoly implementation.
- The arena shooter is a playable 2D multiplayer prototype. It does not claim to implement a 3D FPS engine, advanced weapon loadouts, or production matchmaking.

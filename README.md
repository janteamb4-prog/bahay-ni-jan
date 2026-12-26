# BAHAY NI JAN v3

A lightweight Node.js + Socket.IO multiplayer game house for Render.

## What's new in v3
- Monopoly is now an in-site playable multiplayer property board game: 2–6 players, two dice, turn order, starting cash, property purchase/pass, rent, railroads/utilities, taxes, Chance and Community Chest cards, Go bonus, jail landing, basic bankruptcy tracking, and house building.
- Snakes & Ladders now has a numbered 100-square board, serpentine layout, visible player tokens, snake/ladder transitions, animated roll button, turn order, overshoot rule, and first-to-100 win condition.
- Keeps server-side chess validation, room creation/join/deletion, room listing, chat, 20-minute idle room expiry, Tic-Tac-Toe, and Connect Four.

## Run / deploy
- Node.js 20+
- `npm install`
- `npm start`
- Render uses `render.yaml`; no `node_modules` upload is needed.

## Honest feature status
The shooter remains a lightweight click-to-fire arena prototype in this version. It is **not** yet a full 3D first-person game with Fortnite-style lobby, weapon loadouts, movement, teams, matchmaking, or the requested competitive modes. Monopoly is an original simplified property-trading implementation, not an official licensed Monopoly product; advanced official rules such as player-to-player trading, auctions, mortgage management, full jail escape rules, and complete property-set rent multipliers are not implemented yet. The game should be tested with multiple browser sessions after deployment.

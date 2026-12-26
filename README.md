# BAHAY NI JAN — v2

A lightweight browser multiplayer game house using Node.js, Express and Socket.IO.

## Included
- Public room directory with join buttons.
- Host-only room deletion; rooms automatically expire after 20 minutes without room activity (chat, join, or game action).
- Server-validated chess powered by `chess.js` (legal moves, turns, check/checkmate/draw state, promotion defaults to queen).
- Snake & Ladder shared dice/positions.
- Tic-Tac-Toe and Connect Four with server-side turn and win validation.
- Room chat.
- Basic Monopoly movement mode; the button also opens the external Monopoly Online game at https://monopoly-game.io/en.
- Pixel target-click prototype (not yet a full first-person shooter).

## Deploy to Render
1. Upload the contents of this folder to the GitHub repository root (do not upload `node_modules`).
2. In Render, open the existing Blueprint and choose **Manual sync** if needed, or trigger a deploy from the web service.
3. Render installs dependencies with `npm install` and starts with `npm start`.
4. Share the Render URL. Players can see open rooms and join from the lobby.

## Important scope notes
This release fixes the illegal-chess-move issue and adds room management plus two fully playable small board games. It does **not** yet include a full Monopoly rules engine (auctions, property deeds, rent, mortgages, trades, houses/hotels, cards, bankruptcy), or a Veck.io-style first-person multiplayer shooter with movement, weapon inventory, hit detection and health. Those are substantial game systems and should be built and tested as separate milestones. The external Monopoly link is a link to the independently operated site, not an embedded or copied version of its game.

Rooms are held in server memory, so a Render restart clears them. Free hosting may sleep when idle and can interrupt live matches.

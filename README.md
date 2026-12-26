# BAHAY NI JAN

A lightweight browser-based multiplayer game house. Built with HTML, CSS, vanilla JavaScript, Node.js, Express and Socket.IO. An optional C++ rules module is included under `cpp/` for future native/WebAssembly integration.

## Included starter games
- Snake & Ladder: shared room positions and dice rolls.
- Monopoly: shared dice movement and starting cash / GO bonus (property buying and trading are future work).
- Chess: shared board display and move broadcasting (starter movement interface; full legal-move validation is future work).
- Pixel Showdown: lightweight 2D click-to-fire arena with shared shot effects.
- Room chat and room codes.

## Run locally
1. Install Node.js 20 or newer.
2. In this folder run `npm install`
3. Run `npm start`
4. Open http://localhost:3000 in two browser windows.

## Deploy to Render
1. Push this folder to a GitHub repository.
2. In Render choose **New + → Blueprint**, connect the repository, and let Render read `render.yaml`.
   - Or create a **Web Service** manually, select the repository, set Runtime to Node, Build Command to `npm install`, Start Command to `npm start`.
3. Deploy. Render provides the public URL. Share that URL and a room code with friends.

## Notes
- The app uses Socket.IO WebSockets with HTTP long-polling fallback.
- Free hosting instances may sleep when idle and have limited CPU/memory. First request after sleep can take longer.
- The UI intentionally avoids WebGL and heavy 3D frameworks. Canvas/DOM 2D rendering is appropriate for low-end computers and systems without a dedicated GPU.
- The C++ file is a starting point for performance-sensitive rules; it is not currently compiled into the Node server. For a production C++ service, use a Docker-based Render deployment and expose a compatible HTTP/WebSocket API.
- Add authentication, rate limiting, persistent storage, server-side turn validation, and full game rules before public competitive use.

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const PORT = process.env.PORT || 3000;
app.use(express.static("public"));
app.get("/health", (_, res) => res.json({ ok: true, rooms: rooms.size }));

const rooms = new Map();
const games = new Set(["snake", "monopoly", "chess", "shooter"]);
const makeCode = () => crypto.randomBytes(3).toString("hex").toUpperCase();
const cleanName = n => String(n || "Player").trim().slice(0, 18) || "Player";

function newGameState(game) {
  if (game === "snake") return { positions: {}, turn: 0, winner: null };
  if (game === "monopoly") return { positions: {}, cash: {}, properties: {}, turn: 0, lastRoll: null };
  if (game === "chess") return { moves: [], turn: "white", board: null, winner: null };
  if (game === "shooter") return { players: {}, bullets: [], startedAt: Date.now() };
  return {};
}
function publicRoom(room) {
  return { code: room.code, game: room.game, players: [...room.players.values()].map(p => ({ id:p.id, name:p.name })), state: room.state };
}
function emitRoom(room) { io.to(room.code).emit("room:update", publicRoom(room)); }

io.on("connection", socket => {
  socket.on("room:create", ({ name, game }, cb = () => {}) => {
    if (!games.has(game)) return cb({ error: "Choose a valid game." });
    const code = makeCode();
    const room = { code, game, host: socket.id, players: new Map(), messages: [], state: newGameState(game) };
    rooms.set(code, room);
    joinRoom(socket, room, name);
    cb({ room: publicRoom(room) });
  });
  socket.on("room:join", ({ name, code }, cb = () => {}) => {
    const room = rooms.get(String(code || "").toUpperCase());
    if (!room) return cb({ error: "Room not found. Check the code and try again." });
    if (room.players.size >= 8) return cb({ error: "This room is full (8 players max)." });
    joinRoom(socket, room, name);
    cb({ room: publicRoom(room) });
  });
  socket.on("chat:send", text => {
    const room = roomFor(socket);
    const message = String(text || "").trim().slice(0, 240);
    if (!room || !message) return;
    const player = room.players.get(socket.id);
    const item = { name: player.name, text: message, time: Date.now() };
    room.messages.push(item); room.messages = room.messages.slice(-60);
    io.to(room.code).emit("chat:new", item);
  });
  socket.on("game:action", action => {
    const room = roomFor(socket);
    if (!room || !action || typeof action !== "object") return;
    const p = room.players.get(socket.id);
    const s = room.state;
    if (room.game === "snake" && action.type === "roll") {
      if (s.winner) return;
      const roll = 1 + Math.floor(Math.random() * 6);
      const pos = Math.min(100, (s.positions[socket.id] || 0) + roll);
      s.positions[socket.id] = pos;
      if (pos === 100) s.winner = p.name;
      io.to(room.code).emit("game:event", { type:"roll", name:p.name, roll, position:pos, state:s });
    } else if (room.game === "monopoly" && action.type === "roll") {
      const roll = 1 + Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6);
      s.positions[socket.id] = ((s.positions[socket.id] || 0) + roll) % 40;
      s.cash[socket.id] = (s.cash[socket.id] ?? 1500) + (s.positions[socket.id] < roll ? 200 : 0);
      s.lastRoll = { name:p.name, roll, position:s.positions[socket.id] };
      io.to(room.code).emit("game:event", { type:"monopoly-roll", state:s });
    } else if (room.game === "chess" && action.type === "move") {
      const move = { from:action.from, to:action.to, by:p.name, color: room.players.size > 1 && [...room.players.keys()].indexOf(socket.id) % 2 ? "black":"white" };
      s.moves.push(move); s.turn = s.turn === "white" ? "black":"white";
      io.to(room.code).emit("game:event", { type:"chess-move", move, state:s });
    } else if (room.game === "shooter" && action.type === "shoot") {
      io.to(room.code).emit("game:event", { type:"shot", by:p.name, x:Math.max(0,Math.min(1,Number(action.x)||.5)), y:Math.max(0,Math.min(1,Number(action.y)||.5)) });
    }
    emitRoom(room);
  });
  socket.on("disconnect", () => {
    const room = roomFor(socket);
    if (!room) return;
    room.players.delete(socket.id);
    if (!room.players.size) rooms.delete(room.code);
    else { if (room.host === socket.id) room.host = room.players.keys().next().value; emitRoom(room); }
  });
});
function joinRoom(socket, room, name) {
  socket.join(room.code);
  room.players.set(socket.id, { id:socket.id, name:cleanName(name) });
  socket.data.roomCode = room.code;
  emitRoom(room);
}
function roomFor(socket) { return rooms.get(socket.data.roomCode); }

server.listen(PORT, () => console.log(`BAHAY NI JAN running on ${PORT}`));

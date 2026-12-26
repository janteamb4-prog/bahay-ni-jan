const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const { Chess } = require('chess.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const PORT = process.env.PORT || 3000;
const IDLE_MS = 20 * 60 * 1000;
app.use(express.static('public'));
const rooms = new Map();
const games = new Set(['snake','monopoly','chess','shooter','tictactoe','connect4']);
const makeCode = () => crypto.randomBytes(3).toString('hex').toUpperCase();
const cleanName = n => String(n || 'Player').trim().slice(0,18) || 'Player';

function newGameState(game) {
  if (game === 'snake') return { positions:{}, winner:null, turn:0 };
  if (game === 'monopoly') return { positions:{}, cash:{}, properties:{}, turn:0, lastRoll:null };
  if (game === 'chess') return { fen:new Chess().fen(), turn:'w', winner:null, history:[] };
  if (game === 'tictactoe') return { cells:Array(9).fill(''), turn:'X', winner:null, draw:false, marks:{} };
  if (game === 'connect4') return { cells:Array(42).fill(''), turn:'R', winner:null, draw:false, marks:{} };
  if (game === 'shooter') return { scores:{}, startedAt:Date.now() };
  return {};
}
function roomSummary(r) { return { code:r.code, game:r.game, players:[...r.players.values()].map(p=>({id:p.id,name:p.name,mark:p.mark})), maxPlayers:r.game==='chess'?2:r.game==='tictactoe'?2:r.game==='connect4'?2:8, started:r.started, lastActivity:r.lastActivity }; }
function publicRoom(r) { return { ...roomSummary(r), state:r.state, host:r.host }; }
function touch(r) { r.lastActivity=Date.now(); }
function emitRoom(r) { io.to(r.code).emit('room:update',publicRoom(r)); emitRoomList(); }
function emitRoomList() { io.emit('rooms:list',[...rooms.values()].map(roomSummary).filter(r=>r.players.length < r.maxPlayers).sort((a,b)=>b.lastActivity-a.lastActivity)); }
function roomFor(socket) { const code=socket.data.roomCode; return code ? rooms.get(code) : null; }
function sendError(cb,msg){ if(typeof cb==='function') cb({error:msg}); }
function joinRoom(socket,r,name) {
  const existing=roomFor(socket); if(existing && existing.code!==r.code) leaveRoom(socket,existing);
  const mark = r.game==='chess' ? (r.players.size===0?'w':'b') : r.game==='tictactoe' ? (r.players.size===0?'X':'O') : r.game==='connect4' ? (r.players.size===0?'R':'Y') : null;
  r.players.set(socket.id,{id:socket.id,name:cleanName(name),mark});
  if(!r.host) r.host=socket.id;
  socket.join(r.code); socket.data.roomCode=r.code; touch(r); emitRoom(r);
}
function leaveRoom(socket,r) {
  r.players.delete(socket.id); socket.leave(r.code); socket.data.roomCode=null; touch(r);
  if(r.host===socket.id) r.host=r.players.keys().next().value||null;
  if(!r.players.size) r.started=false;
  emitRoom(r);
}
function gameEvent(r,event){ touch(r); io.to(r.code).emit('game:event',{...event,state:r.state}); emitRoom(r); }
function winnerLine(cells,mark,n=3,rows=3,cols=3){
  const dirs=[[0,1],[1,0],[1,1],[1,-1]];
  for(let i=0;i<cells.length;i++) if(cells[i]===mark){const row=Math.floor(i/cols),col=i%cols;for(const [dr,dc] of dirs){let ok=true;for(let k=1;k<n;k++){const rr=row+dr*k,cc=col+dc*k;if(rr<0||rr>=rows||cc<0||cc>=cols||cells[rr*cols+cc]!==mark){ok=false;break;}}if(ok)return true;}}
  return false;
}

io.on('connection',socket=>{
  socket.emit('rooms:list',[...rooms.values()].map(roomSummary));
  socket.on('rooms:request',()=>emitRoomList());
  socket.on('room:create',({name,game},cb=()=>{})=>{
    if(!games.has(game)) return sendError(cb,'Choose a valid game.');
    const code=makeCode(); const r={code,game,host:null,players:new Map(),messages:[],state:newGameState(game),started:false,lastActivity:Date.now()};
    rooms.set(code,r); joinRoom(socket,r,name); cb({room:publicRoom(r)});
  });
  socket.on('room:join',({name,code},cb=()=>{})=>{
    const r=rooms.get(String(code||'').toUpperCase());
    if(!r) return sendError(cb,'Room not found.');
    const max=r.game==='chess'||r.game==='tictactoe'||r.game==='connect4'?2:8;
    if(r.players.size>=max) return sendError(cb,'This room is full.');
    if([...r.players.keys()].includes(socket.id)) return cb({room:publicRoom(r)});
    joinRoom(socket,r,name); cb({room:publicRoom(r)});
  });
  socket.on('room:delete',cb=>{
    const r=roomFor(socket); if(!r) return sendError(cb,'You are not in a room.');
    if(r.host!==socket.id) return sendError(cb,'Only the room host can delete this room.');
    io.to(r.code).emit('room:deleted',{code:r.code});
    for(const id of r.players.keys()){const s=io.sockets.sockets.get(id);if(s){s.leave(r.code);s.data.roomCode=null;}}
    rooms.delete(r.code); emitRoomList(); if(typeof cb==='function')cb({ok:true});
  });
  socket.on('room:leave',()=>{const r=roomFor(socket);if(r)leaveRoom(socket,r);});
  socket.on('chat:send',text=>{const r=roomFor(socket);const msg=String(text||'').trim().slice(0,240);if(!r||!msg)return;touch(r);const p=r.players.get(socket.id);const item={name:p.name,text:msg,time:Date.now()};r.messages.push(item);r.messages=r.messages.slice(-60);io.to(r.code).emit('chat:new',item);emitRoomList();});
  socket.on('game:action',action=>{
    const r=roomFor(socket);if(!r||!action||typeof action!=='object')return;const p=r.players.get(socket.id);if(!p)return;const s=r.state;
    if(action.type==='reset'&&r.host===socket.id){r.state=newGameState(r.game);return gameEvent(r,{type:'reset'});}
    if(r.game==='chess'&&action.type==='move'){
      if(r.players.size!==2)return socket.emit('game:error','Chess needs two players.');
      const chess=new Chess(s.fen);if(chess.turn()!==p.mark)return socket.emit('game:error','It is not your turn.');
      try{const move=chess.move({from:String(action.from),to:String(action.to),promotion:action.promotion||'q'});if(!move)return;}catch{return socket.emit('game:error','Illegal chess move.');}
      s.fen=chess.fen();s.turn=chess.turn();s.history.push(chess.history().slice(-1)[0]);if(chess.isGameOver())s.winner=chess.isCheckmate()?(chess.turn()==='w'?'Black':'White'):(chess.isDraw()?'Draw':'Game over');
      return gameEvent(r,{type:'chess-update',fen:s.fen,move:s.history.at(-1),winner:s.winner});
    }
    if(r.game==='snake'&&action.type==='roll'){
      if(s.winner)return;const roll=1+Math.floor(Math.random()*6);const pos=Math.min(100,(s.positions[socket.id]||0)+roll);s.positions[socket.id]=pos;if(pos===100)s.winner=p.name;return gameEvent(r,{type:'snake-roll',name:p.name,roll,position:pos});
    }
    if(r.game==='tictactoe'&&action.type==='place'){
      if(r.players.size!==2||s.winner||s.draw||p.mark!==s.turn)return;
      const i=Number(action.index);if(!Number.isInteger(i)||i<0||i>8||s.cells[i])return;
      s.cells[i]=p.mark;if(winnerLine(s.cells,p.mark,3,3,3))s.winner=p.name;else if(s.cells.every(Boolean))s.draw=true;else s.turn=p.mark==='X'?'O':'X';
      return gameEvent(r,{type:'tictactoe'});
    }
    if(r.game==='connect4'&&action.type==='drop'){
      if(r.players.size!==2||s.winner||s.draw||p.mark!==s.turn)return;
      const col=Number(action.col);if(!Number.isInteger(col)||col<0||col>6)return;let row=-1;for(let rr=5;rr>=0;rr--)if(!s.cells[rr*7+col]){row=rr;break;}if(row<0)return;
      s.cells[row*7+col]=p.mark;if(winnerLine(s.cells,p.mark,4,6,7))s.winner=p.name;else if(s.cells.every(Boolean))s.draw=true;else s.turn=p.mark==='R'?'Y':'R';
      return gameEvent(r,{type:'connect4'});
    }
    if(r.game==='monopoly'&&action.type==='roll'){
      const roll=1+Math.floor(Math.random()*6)+1+Math.floor(Math.random()*6);const old=s.positions[socket.id]||0;s.positions[socket.id]=(old+roll)%40;s.cash[socket.id]=(s.cash[socket.id]??1500)+(old+roll>=40?200:0);s.lastRoll={name:p.name,roll,position:s.positions[socket.id]};return gameEvent(r,{type:'monopoly-roll'});
    }
    if(r.game==='shooter'&&action.type==='shoot')return gameEvent(r,{type:'shot',by:p.name,x:Math.max(0,Math.min(1,Number(action.x)||.5)),y:Math.max(0,Math.min(1,Number(action.y)||.5))});
  });
  socket.on('disconnect',()=>{const r=roomFor(socket);if(r)leaveRoom(socket,r);});
});
setInterval(()=>{const now=Date.now();for(const [code,r] of rooms){if(now-r.lastActivity>=IDLE_MS){io.to(code).emit('room:deleted',{code,reason:'Room deleted after 20 minutes of inactivity.'});for(const id of r.players.keys()){const s=io.sockets.sockets.get(id);if(s){s.leave(code);s.data.roomCode=null;}}rooms.delete(code);}}emitRoomList();},60*1000).unref();
app.get('/health',(_,res)=>res.json({ok:true,rooms:rooms.size}));
server.listen(PORT,()=>console.log(`BAHAY NI JAN running on ${PORT}`));

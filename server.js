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
const games = new Set(['snake','monopoly','chess','shooter','tictactoe','connect4','memory','rps','battle3d','racing3d']);
const MONO = [
['GO','go',0],['Mediterranean Avenue','property',60,2,'brown'],['Community Chest','chest',0],['Baltic Avenue','property',60,4,'brown'],['Income Tax','tax',200],['Reading Railroad','railroad',200,25],['Oriental Avenue','property',100,6,'lightblue'],['Chance','chance',0],['Vermont Avenue','property',100,6,'lightblue'],['Connecticut Avenue','property',120,8,'lightblue'],['Jail / Just Visiting','jail',0],['St. Charles Place','property',140,10,'pink'],['Electric Company','utility',150],['States Avenue','property',140,10,'pink'],['Virginia Avenue','property',160,12,'pink'],['Pennsylvania Railroad','railroad',200,25],['St. James Place','property',180,14,'orange'],['Community Chest','chest',0],['Tennessee Avenue','property',180,14,'orange'],['New York Avenue','property',200,16,'orange'],['Free Parking','free',0],['Kentucky Avenue','property',220,18,'red'],['Chance','chance',0],['Indiana Avenue','property',220,18,'red'],['Illinois Avenue','property',240,20,'red'],['B&O Railroad','railroad',200,25],['Atlantic Avenue','property',260,22,'yellow'],['Ventnor Avenue','property',260,22,'yellow'],['Water Works','utility',150],['Marvin Gardens','property',280,24,'yellow'],['Go To Jail','gotojail',0],['Pacific Avenue','property',300,26,'green'],['North Carolina Avenue','property',300,26,'green'],['Community Chest','chest',0],['Pennsylvania Avenue','property',320,28,'green'],['Short Line','railroad',200,25],['Chance','chance',0],['Park Place','property',350,35,'blue'],['Luxury Tax','tax',100],['Boardwalk','property',400,50,'blue']
];
const SNAKES = {99:54,95:75,92:88,89:68,74:53,64:60,62:19,49:11,46:25,16:6};
const LADDERS = {2:38,7:14,8:31,15:26,21:42,28:84,36:44,51:67,71:91,78:98,87:94};
const makeCode = () => crypto.randomBytes(3).toString('hex').toUpperCase();
const cleanName = n => String(n || 'Player').trim().slice(0,18) || 'Player';

const B3D_BLOCKS = {
  training:[[-23,-16,5,4],[23,16,5,4],[-22,19,4,4],[22,-19,4,4],[0,-30,10,2]],
  warehouse:[[-18,-12,12,9],[0,-12,12,9],[18,-12,12,9],[-18,12,12,9],[0,12,12,9],[18,12,12,9],[0,0,3,3]],
  desert:[[-18,-14,8,5],[16,-16,9,6],[-15,15,10,5],[17,14,7,6],[0,-23,12,5],[0,20,14,5]],
  city:[[-20,-15,10,10],[0,-18,12,12],[20,-14,9,9],[-19,15,10,10],[3,16,12,10],[21,16,8,8],[0,0,4,4]]
};
function b3dBlocked(map,x,z,r=.45){
  const blocks=[...(B3D_BLOCKS[map]||B3D_BLOCKS.training)];
  if(map==='desert')for(let i=0;i<24;i++){const rx=((i*17)%58)-29,rz=((i*23)%58)-29;if(Math.hypot(rx,rz)<12||(Math.abs(Math.abs(rx)-30)<8&&Math.abs(Math.abs(rz)-30)<8))continue;blocks.push([rx,rz,1.5+(i%3)*.55,1.5+(i%2)*.7]);}
  return blocks.some(([cx,cz,w,d])=>x+r>cx-w/2&&x-r<cx+w/2&&z+r>cz-d/2&&z-r<cz+d/2);
}
function b3dLineBlocked(map,x1,z1,x2,z2){const steps=Math.max(8,Math.ceil(Math.hypot(x2-x1,z2-z1)/1.2));for(let i=1;i<steps;i++){const t=i/steps;if(b3dBlocked(map,x1+(x2-x1)*t,z1+(z2-z1)*t,.08))return true;}return false;}

function newGameState(game) {
  if (game === 'snake') return { positions:{}, winner:null, turn:0, lastRoll:null };
  if (game === 'monopoly') return { positions:{}, cash:{}, properties:{}, turn:0, lastRoll:null, pending:null, jailed:{}, doubles:0, bankrupt:[] };
  if (game === 'chess') return { fen:new Chess().fen(), turn:'w', winner:null, history:[] };
  if (game === 'tictactoe') return { cells:Array(9).fill(''), turn:'X', winner:null, draw:false, marks:{} };
  if (game === 'connect4') return { cells:Array(42).fill(''), turn:'R', winner:null, draw:false, marks:{} };
  if (game === 'shooter') return { scores:{}, startedAt:Date.now(), players:{}, kills:[], mode:'ffa' };
  if (game === 'battle3d') return { mode:'pvp-only', engine:'threejs', pvp:{started:false,map:'training',players:{},kills:{}} };
  if (game === 'memory') return { deck:memoryDeck(), flipped:[], matched:[], turn:0, scores:{}, lastMatch:null, winner:null };
  if (game === 'rps') return { choices:{}, round:1, wins:{}, result:null };
  return {};
}
function memoryDeck(){const icons=['🍓','🍋','🍇','🍉','🍒','🥝','🍍','🥑'];return [...icons,...icons].sort(()=>Math.random()-.5);}
function roomSummary(r) { return { code:r.code, game:r.game, players:[...r.players.values()].map(p=>({id:p.id,name:p.name,mark:p.mark})), maxPlayers:['chess','tictactoe','connect4'].includes(r.game)?2:r.game==='monopoly'||r.game==='memory'?6:r.game==='rps'?2:8, started:r.started, lastActivity:r.lastActivity }; }
function visibleState(r){const state=JSON.parse(JSON.stringify(r.state));if(r.game==='rps'&&!state.result)state.choices=Object.fromEntries(Object.keys(state.choices||{}).map(id=>[id,true]));return state;}
function publicRoom(r) { return { ...roomSummary(r), state:visibleState(r), host:r.host }; }
function touch(r) { r.lastActivity=Date.now(); }
function emitRoom(r) { io.to(r.code).emit('room:update',publicRoom(r)); emitRoomList(); }
function emitRoomList() { io.emit('rooms:list',[...rooms.values()].map(roomSummary).filter(r=>r.players.length < r.maxPlayers).sort((a,b)=>b.lastActivity-a.lastActivity)); }
function roomFor(socket) { const code=socket.data.roomCode; return code ? rooms.get(code) : null; }
function sendError(cb,msg){ if(typeof cb==='function') cb({error:msg}); }
function joinRoom(socket,r,name) {
  const existing=roomFor(socket); if(existing && existing.code!==r.code) leaveRoom(socket,existing);
  const mark = r.game==='chess' ? (r.players.size===0?'w':'b') : r.game==='tictactoe' ? (r.players.size===0?'X':'O') : r.game==='connect4' ? (r.players.size===0?'R':'Y') : null;
  r.players.set(socket.id,{id:socket.id,name:cleanName(name),mark});
  if(r.game==='shooter'&&Object.keys(r.state.players||{}).length){r.state.players[socket.id]={x:.1+Math.random()*.8,y:.15+Math.random()*.7,hp:100,team:(r.players.size-1)%2};}
  if(!r.host) r.host=socket.id;
  socket.join(r.code); socket.data.roomCode=r.code; touch(r); emitRoom(r);
}
function leaveRoom(socket,r) {
  r.players.delete(socket.id); if(r.game==='battle3d'&&r.state.pvp?.players){delete r.state.pvp.players[socket.id];delete r.state.pvp.kills?.[socket.id];if(r.players.size<2)r.state.pvp.started=false;io.to(r.code).emit('battle3d:state',r.state);} socket.leave(r.code); socket.data.roomCode=null; touch(r);
  if(r.host===socket.id) r.host=r.players.keys().next().value||null;
  if(!r.players.size) r.started=false;
  emitRoom(r);
}
function gameEvent(r,event){ touch(r); io.to(r.code).emit('game:event',{...event,state:visibleState(r)}); emitRoom(r); }
function winnerLine(cells,mark,n=3,rows=3,cols=3){
  const dirs=[[0,1],[1,0],[1,1],[1,-1]];
  for(let i=0;i<cells.length;i++) if(cells[i]===mark){const row=Math.floor(i/cols),col=i%cols;for(const [dr,dc] of dirs){let ok=true;for(let k=1;k<n;k++){const rr=row+dr*k,cc=col+dc*k;if(rr<0||rr>=rows||cc<0||cc>=cols||cells[rr*cols+cc]!==mark){ok=false;break;}}if(ok)return true;}}
  return false;
}

io.on('connection',socket=>{
  socket.emit('rooms:list',[...rooms.values()].map(roomSummary));
  socket.on('rooms:request',()=>emitRoomList());
  socket.on('room:create',(payload={},cb=()=>{})=>{
    const name=payload.name;
    let game=String(payload.game||'').trim().toLowerCase();
    if(game==='racing'||game==='race') game='racing3d';
    if(!games.has(game)) return sendError(cb,'Choose a valid game.');
    const code=makeCode(); const r={code,game,host:null,players:new Map(),messages:[],state:newGameState(game),started:false,lastActivity:Date.now()};
    rooms.set(code,r); joinRoom(socket,r,name); cb({room:publicRoom(r)});
  });
  socket.on('room:join',({name,code},cb=()=>{})=>{
    const r=rooms.get(String(code||'').toUpperCase());
    if(!r) return sendError(cb,'Room not found.');
    const max=['chess','tictactoe','connect4'].includes(r.game)?2:r.game==='monopoly'||r.game==='memory'?6:r.game==='rps'?2:8;
    if(r.game==='battle3d'&&r.state.pvp?.started)return sendError(cb,'This PvP match is already in progress. Join when the host opens a new match.');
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
    if(r.game==='monopoly'){s.order=s.order||[];for(const id of r.players.keys())if(!s.order.includes(id)){s.order.push(id);s.cash[id]=1500;}}
    if(r.game==='snake' && action.type==='roll'){
      if(r.players.size<2)return socket.emit('game:error','Invite at least one opponent first.');
      const order=[...r.players.keys()];if(order[s.turn%order.length]!==socket.id)return socket.emit('game:error','Wait for your turn.');if(s.winner)return;
      const roll=1+Math.floor(Math.random()*6);let pos=s.positions[socket.id]||0;const landing=pos+roll;pos=landing>100?pos:landing;let effect='';if(SNAKES[pos]){effect=`Snake! ${pos} → ${SNAKES[pos]}`;pos=SNAKES[pos]}else if(LADDERS[pos]){effect=`Ladder! ${pos} → ${LADDERS[pos]}`;pos=LADDERS[pos]}s.positions[socket.id]=pos;if(pos===100)s.winner=p.name;const result={type:'snake-roll',name:p.name,roll,position:pos,effect};s.lastRoll=result;if(!s.winner)s.turn=(s.turn+1)%order.length;return gameEvent(r,result);
    }
    if(r.game==='chess'&&action.type==='move'){
      if(r.players.size!==2)return socket.emit('game:error','Chess needs two players.');
      const chess=new Chess(s.fen);if(chess.turn()!==p.mark)return socket.emit('game:error','It is not your turn.');
      try{const move=chess.move({from:String(action.from),to:String(action.to),promotion:action.promotion||'q'});if(!move)return;}catch{return socket.emit('game:error','Illegal chess move.');}
      s.fen=chess.fen();s.turn=chess.turn();s.history.push(chess.history().slice(-1)[0]);if(chess.isGameOver())s.winner=chess.isCheckmate()?(chess.turn()==='w'?'Black':'White'):(chess.isDraw()?'Draw':'Game over');
      return gameEvent(r,{type:'chess-update',fen:s.fen,move:s.history.at(-1),winner:s.winner});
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
    if(r.game==='monopoly'){
      const order=(s.order||[...r.players.keys()]).filter(id=>r.players.has(id)&&!s.bankrupt.includes(id));if(!order.length)return;
      if(action.type==='roll'){
        if(order[s.turn%order.length]!==socket.id)return socket.emit('game:error','Wait for your turn.');if(s.pending)return socket.emit('game:error','Resolve the current property first.');
        const d1=1+Math.floor(Math.random()*6),d2=1+Math.floor(Math.random()*6),roll=d1+d2,old=s.positions[socket.id]||0;let pos=(old+roll)%40;if(old+roll>=40)s.cash[socket.id]+=200;s.positions[socket.id]=pos;s.lastRoll={name:p.name,d1,d2,roll,position:pos};const tile=MONO[pos];let message='';
        if(tile[1]==='property'||tile[1]==='railroad'||tile[1]==='utility'){const owner=s.properties[pos];if(!owner)s.pending={player:socket.id,tile:pos};else if(owner!==socket.id){const rent=tile[1]==='property'?tile[3]*(1+(s.houses?.[pos]||0)*2):tile[1]==='railroad'?25*(1+Object.values(s.properties).filter(v=>v===owner).length-1):Math.max(20,roll*4);s.cash[socket.id]-=rent;s.cash[owner]=(s.cash[owner]||0)+rent;message=`${p.name} paid ₱${rent} rent to ${r.players.get(owner)?.name||'another player'}.`;}}
        else if(tile[1]==='tax'){s.cash[socket.id]-=tile[2];message=`Paid ₱${tile[2]} tax.`}
        else if(tile[1]==='gotojail'){s.positions[socket.id]=10;s.jailed[socket.id]=true;message='Go directly to Jail.'}
        else if(tile[1]==='chance'||tile[1]==='chest'){const cards=tile[1]==='chance'?[['Bank dividend',50],['Pay repairs',-40],['Won a contest',100],['Pay school fees',-50],['Advance to GO',200]]:[['Holiday fund',100],['Doctor fee',-50],['Birthday gift',20],['Sale of stock',50],['Pay hospital',-100]];const card=cards[Math.floor(Math.random()*cards.length)];s.cash[socket.id]+=card[1];message=`${tile[1]==='chance'?'Chance':'Community Chest'}: ${card[0]} (${card[1]>=0?'+':''}₱${card[1]}).`;}
        if(s.cash[socket.id]<0){s.bankrupt.push(socket.id);message+=' Player is bankrupt.';}
        gameEvent(r,{type:'monopoly-roll',message});return;
      }
      if(action.type==='buy'){if(!s.pending||s.pending.player!==socket.id)return socket.emit('game:error','No property is waiting for you.');const tile=MONO[s.pending.tile];if(s.cash[socket.id]<tile[2])return socket.emit('game:error','Not enough cash.');s.cash[socket.id]-=tile[2];s.properties[s.pending.tile]=socket.id;s.pending=null;return gameEvent(r,{type:'monopoly-buy',message:`${p.name} bought ${tile[0]}.`});}
      if(action.type==='pass'){if(!s.pending||s.pending.player!==socket.id)return;s.pending=null;return gameEvent(r,{type:'monopoly-pass',message:`${p.name} passed on the property.`});}
      if(action.type==='endturn'){if(s.pending)return socket.emit('game:error','Buy or pass before ending your turn.');s.turn=(s.turn+1)%order.length;return gameEvent(r,{type:'monopoly-turn'});}
      if(action.type==='build'){const idx=Number(action.tile),tile=MONO[idx];if(!tile||tile[1]!=='property'||s.properties[idx]!==socket.id)return socket.emit('game:error','You must own this property to build.');if(s.cash[socket.id]<100)return socket.emit('game:error','Building costs ₱100.');s.houses=s.houses||{};if((s.houses[idx]||0)>=4)return socket.emit('game:error','Maximum 4 houses per property.');s.houses[idx]=(s.houses[idx]||0)+1;s.cash[socket.id]-=100;return gameEvent(r,{type:'monopoly-build',message:`${p.name} built on ${tile[0]}.`});}
    }
    if(r.game==='memory'&&action.type==='flip'){
      const memoryOrder=[...r.players.keys()];if(memoryOrder[s.turn%memoryOrder.length]!==socket.id)return socket.emit('game:error','Wait for your turn.');
      if(r.players.size<2)return socket.emit('game:error','Invite at least one opponent first.');
      if(r.state.winner||r.state.flipped.length>=2||r.state.matched.includes(action.index)||r.state.flipped.includes(action.index))return;
      if(!s.scores[p.id])s.scores[p.id]=0;
      s.flipped.push(cardIndex);
      if(s.flipped.length===2){const [a,b]=s.flipped;if(s.deck[a]===s.deck[b]){s.matched.push(a,b);s.scores[p.id]++;s.lastMatch={player:p.name,match:true};s.flipped=[];if(s.matched.length===16)s.winner=p.name;}else{s.lastMatch={player:p.name,match:false};s.turn=(s.turn+1)%r.players.size;setTimeout(()=>{if(rooms.get(r.code)!==r||r.state.flipped.length!==2)return;r.state.flipped=[];gameEvent(r,{type:'memory-hide'});},1100);}}
      return gameEvent(r,{type:'memory-flip'});
    }
    if(r.game==='rps'&&action.type==='next'){if(!s.result)return;s.result=null;return gameEvent(r,{type:'rps-next'});}
    if(r.game==='rps'&&action.type==='choose'){
      if(r.players.size<2)return socket.emit('game:error','Invite an opponent first.');
      if(!['rock','paper','scissors'].includes(action.choice)||s.choices[socket.id])return;
      s.choices[socket.id]=action.choice;
      if([...r.players.keys()].every(id=>s.choices[id])){const ids=[...r.players.keys()],a=s.choices[ids[0]],b=s.choices[ids[1]],win=a===b?-1:({rock:'scissors',paper:'rock',scissors:'paper'}[a]===b?0:1);s.result={choices:ids.map(id=>({name:r.players.get(id).name,choice:s.choices[id]})),winner:win<0?'Draw':r.players.get(ids[win]).name};if(win>=0)s.wins[ids[win]]=(s.wins[ids[win]]||0)+1;s.choices={};s.round++;}
      return gameEvent(r,{type:'rps-update'});
    }
    if(r.game==='battle3d'){
      const pvp=s.pvp||(s.pvp={started:false,map:'training',players:{},kills:{}});
      if(action.type==='pvp-start'){
        if(r.host!==socket.id)return socket.emit('game:error','Only the room host can start this PvP match.');
        if(r.players.size<2)return socket.emit('game:error','PvP needs at least two real players. Bots are not allowed.');
        pvp.started=true;pvp.map=['training','warehouse','desert','city'].includes(action.map)?action.map:'training';pvp.players={};pvp.kills={};
        const spawnPoints=[[-30,-30],[30,-30],[-30,30],[30,30],[0,-36],[0,36],[-36,0],[36,0]];let i=0;for(const id of r.players.keys()){const spot=spawnPoints[i%spawnPoints.length],x=spot[0],z=spot[1];pvp.players[id]={x,z,yaw:Math.atan2(x,z),hp:100};pvp.kills[id]=0;i++;}
        touch(r);io.to(r.code).emit('battle3d:state',s);emitRoom(r);return;
      }
      if(action.type==='pvp-move'){
        if(!pvp.started||!pvp.players[socket.id]||pvp.players[socket.id].hp<=0)return;
        const now=Date.now();if(socket.data.b3dMoveAt&&now-socket.data.b3dMoveAt<35)return;socket.data.b3dMoveAt=now;
        const v=pvp.players[socket.id];const x=Number(action.x),z=Number(action.z),yaw=Number(action.yaw);
        if(Number.isFinite(x)&&Number.isFinite(z)&&Number.isFinite(yaw)){const elapsed=Math.min(.25,Math.max(.035,(now-(v.lastMoveAt||now-50))/1000)),dx=x-v.x,dz=z-v.z,dist=Math.hypot(dx,dz),maxStep=elapsed*15+0.8,scale=dist>maxStep?maxStep/dist:1;const nx=Math.max(-44,Math.min(44,v.x+dx*scale)),nz=Math.max(-44,Math.min(44,v.z+dz*scale));if(!b3dBlocked(pvp.map,nx,nz,.45)){v.x=nx;v.z=nz;}else{if(!b3dBlocked(pvp.map,nx,v.z,.45))v.x=nx;if(!b3dBlocked(pvp.map,v.x,nz,.45))v.z=nz;}v.yaw=yaw;v.lastMoveAt=now;}
        touch(r);io.to(r.code).emit('battle3d:state',s);return;
      }
      if(action.type==='pvp-shoot'){
        if(!pvp.started||!pvp.players[socket.id])return;
        const target=String(action.target||''),from=pvp.players[socket.id],to=pvp.players[target];if(!from||from.hp<=0||!to||target===socket.id||to.hp<=0)return;
        const now=Date.now();if(socket.data.b3dShotAt&&now-socket.data.b3dShotAt<180)return;socket.data.b3dShotAt=now;
        const dx=to.x-from.x,dz=to.z-from.z,dist=Math.hypot(dx,dz);if(dist>62)return;
        const targetYaw=Math.atan2(-dx,-dz),delta=Math.atan2(Math.sin(targetYaw-from.yaw),Math.cos(targetYaw-from.yaw));if(Math.abs(delta)>.32||b3dLineBlocked(pvp.map,from.x,from.z,to.x,to.z))return;
        const damage=action.weapon==='shotgun'?65:action.weapon==='pistol'?24:34;to.hp=Math.max(0,to.hp-damage);if(to.hp===0){pvp.kills[socket.id]=(pvp.kills[socket.id]||0)+1;setTimeout(()=>{const roomNow=rooms.get(r.code),pl=roomNow?.state?.pvp?.players?.[target];if(pl&&roomNow.state.pvp.started){pl.hp=100;const spawns=[[-30,-30],[30,-30],[-30,30],[30,30],[0,-36],[0,36],[-36,0],[36,0]],idx=Math.max(0,[...roomNow.players.keys()].indexOf(target))%spawns.length;pl.x=spawns[idx][0];pl.z=spawns[idx][1];pl.yaw=Math.atan2(pl.x,pl.z);io.to(r.code).emit('battle3d:state',roomNow.state);}},2200);}
        touch(r);io.to(r.code).emit('battle3d:state',s);return;
      }
    }
    if(r.game==='shooter'){
      if(action.type==='start'){s.startedAt=Date.now();s.mode=action.mode==='teams'?'teams':'ffa';for(const id of r.players.keys()){s.players[id]=s.players[id]||{x:.15+Math.random()*.7,y:.15+Math.random()*.7,hp:100,team:[...r.players.keys()].indexOf(id)%2};}return gameEvent(r,{type:'shooter-start'});}
      if(action.type==='move'){const v=s.players[socket.id]||{x:.5,y:.5,hp:100,team:[...r.players.keys()].indexOf(socket.id)%2};v.x=Math.max(.04,Math.min(.96,Number(action.x)||v.x));v.y=Math.max(.08,Math.min(.92,Number(action.y)||v.y));s.players[socket.id]=v;touch(r);io.to(r.code).emit('shooter:state',s);return;}
      if(action.type==='shoot'){const target=String(action.target||'');const v=s.players[target];if(!s.players[socket.id]||!v||target===socket.id||v.hp<=0)return;if(s.mode==='teams'&&s.players[socket.id].team===v.team)return;v.hp-=34;if(v.hp<=0){s.scores[socket.id]=(s.scores[socket.id]||0)+1;s.kills.unshift({by:p.name,victim:r.players.get(target)?.name||'Player'});s.kills=s.kills.slice(0,8);setTimeout(()=>{if(s.players[target]){s.players[target].hp=100;s.players[target].x=.1+Math.random()*.8;s.players[target].y=.15+Math.random()*.7;io.to(r.code).emit('shooter:state',s);}},1800);}return gameEvent(r,{type:'shooter-hit',by:p.name});}
    }
  });
  socket.on('disconnect',()=>{const r=roomFor(socket);if(r)leaveRoom(socket,r);});
});
setInterval(()=>{const now=Date.now();for(const [code,r] of rooms){if(now-r.lastActivity>=IDLE_MS){io.to(code).emit('room:deleted',{code,reason:'Room deleted after 20 minutes of inactivity.'});for(const id of r.players.keys()){const s=io.sockets.sockets.get(id);if(s){s.leave(code);s.data.roomCode=null;}}rooms.delete(code);}}emitRoomList();},60*1000).unref();
app.get('/health',(_,res)=>res.json({ok:true,rooms:rooms.size}));
server.listen(PORT,()=>console.log(`BAHAY NI JAN running on ${PORT}`));

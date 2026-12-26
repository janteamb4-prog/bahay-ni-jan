const socket = io();
const $ = id => document.getElementById(id);
let room = null, selectedSquare = null;
const pieces = {r:"♜",n:"♞",b:"♝",q:"♛",k:"♚",p:"♟",R:"♖",N:"♘",B:"♗",Q:"♕",K:"♔",P:"♙"};
let chess = ["rnbqkbnr","pppppppp","........","........","........","........","PPPPPPPP","RNBQKBNR"].map(x=>x.split(""));
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2300)}
function name(){return $("playerName").value.trim() || "Player"}
function create(game){socket.emit("room:create",{name:name(),game},res=>res.error?toast(res.error):enter(res.room))}
function join(){socket.emit("room:join",{name:name(),code:$("roomCode").value},res=>res.error?toast(res.error):enter(res.room))}
function enter(data){room=data;$("gameRoom").classList.remove("hidden");$("roomTitle").textContent=label(data.game);$("roomCodeLabel").textContent=data.code;$("chatMessages").innerHTML="";window.scrollTo({top:$("gameRoom").offsetTop-20,behavior:"smooth"});renderRoom(data)}
function label(g){return ({snake:"Snake & Ladder",monopoly:"Monopoly",chess:"Chess",shooter:"Pixel Showdown"})[g]}
function action(type,extra={}){socket.emit("game:action",{type,...extra})}
$("createBtn").onclick=()=>create($("gameSelect").value);$("joinBtn").onclick=join;
document.querySelectorAll(".game-card").forEach(c=>c.onclick=()=>{$("gameSelect").value=c.dataset.game;create(c.dataset.game)});
$("copyCode").onclick=()=>navigator.clipboard?.writeText(room?.code||"").then(()=>toast("Room code copied!"));
$("leaveBtn").onclick=()=>location.reload();
$("chatForm").onsubmit=e=>{e.preventDefault();const v=$("chatInput").value.trim();if(v){socket.emit("chat:send",v);$("chatInput").value=""}};
socket.on("room:update",data=>{if(room&&data.code===room.code){room=data;renderRoom(data)}});
socket.on("chat:new",m=>{const el=document.createElement("div");el.className="chat-message";const time=new Date(m.time).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});el.innerHTML=`<b>${escapeHTML(m.name)}</b><span>${escapeHTML(m.text)}</span><time>${time}</time>`;$("chatMessages").append(el);$("chatMessages").scrollTop=$("chatMessages").scrollHeight});
socket.on("game:event",ev=>{if(!room)return;if(ev.type==="roll")$("gameHint").textContent=`${ev.name} rolled ${ev.roll} and moved to tile ${ev.position}.`;if(ev.type==="monopoly-roll")$("gameHint").textContent=`${ev.state.lastRoll.name} rolled ${ev.state.lastRoll.roll}.`;if(ev.type==="shot"){const arena=document.querySelector(".arena");if(arena){const t=document.createElement("span");t.className="target";t.textContent="💥";t.style.left=(ev.x*100)+"%";t.style.top=(ev.y*100)+"%";arena.append(t);setTimeout(()=>t.remove(),700)}}if(ev.type==="chess-move"){const f=ev.move.from.split(",").map(Number),t=ev.move.to.split(",").map(Number);chess[t[0]][t[1]]=chess[f[0]][f[1]];chess[f[0]][f[1]]=".";renderChess()}});
function escapeHTML(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderRoom(data){$("playersList").innerHTML=data.players.map((p,i)=>`<span class="player-chip">${i===0?"👑":"●"} ${escapeHTML(p.name)}</span>`).join("");const board=$("gameBoard"),controls=$("gameControls");controls.innerHTML="";
if(data.game==="snake"){board.innerHTML=`<div class="board-grid">${Array.from({length:100},(_,i)=>{let n=100-i;let p=data.players.find(x=>data.state.positions[x.id]===n);return `<div class="tile">${n}${n===100?" 🏁":n===1?" 🐾":""}${p?`<span class="pawn">🔵</span>`:""}</div>`}).join("")}</div>`;button(controls,"🎲 Roll dice",()=>action("roll"));$("gameHint").textContent=data.state.winner?`${data.state.winner} wins!`:"First player to reach 100 wins. Take turns rolling the dice."}
if(data.game==="monopoly"){board.innerHTML=`<div class="mono-stats">${data.players.map(p=>`<div class="stat">${escapeHTML(p.name)}<b>₱${data.state.cash[p.id]??1500}</b><small>Tile ${data.state.positions[p.id]||0}</small></div>`).join("")}</div>`;button(controls,"🎲 Roll 2 dice",()=>action("roll"));$("gameHint").textContent="Move around the board and collect ₱200 when you pass GO. Property trading is a starter feature."}
if(data.game==="chess"){renderChess();$("gameHint").textContent="Local board prototype: choose a piece, then a destination. Invite exactly one opponent for a two-player match."}
if(data.game==="shooter"){board.innerHTML='<div class="arena" title="Click to fire"><span class="target" style="left:50%;top:50%">🎯</span></div>';$("gameHint").textContent="Click anywhere in the arena to fire. Shots are broadcast to everyone in the room.";board.querySelector(".arena").onclick=e=>{const r=e.currentTarget.getBoundingClientRect();action("shoot",{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height})}}
}
function button(parent,text,fn){const b=document.createElement("button");b.className="action-btn";b.textContent=text;b.onclick=fn;parent.append(b)}
function renderChess(){const board=$("gameBoard");board.innerHTML=`<div class="chess-board">${chess.map((row,r)=>row.map((p,c)=>`<div class="chess-square ${(r+c)%2?"dark":"light"} ${selectedSquare===r+","+c?"selected":""}" data-r="${r}" data-c="${c}">${pieces[p]||""}</div>`).join("")).join("")}</div>`;board.querySelectorAll(".chess-square").forEach(s=>s.onclick=()=>{const r=+s.dataset.r,c=+s.dataset.c;if(!selectedSquare){if(chess[r][c]!=="."){selectedSquare=r+","+c;renderChess()}}else{const [fr,fc]=selectedSquare.split(",").map(Number);action("move",{from:`${fr},${fc}`,to:`${r},${c}`});selectedSquare=null}})}

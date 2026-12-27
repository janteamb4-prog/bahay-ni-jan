/* BAHAY NI JAN V4.2 — responsive 3D arena. Local solo practice against bots. */
(()=> {
 let renderer,scene,camera,player,clock,raf,active=false,third=false,locked=false;
 let keys={},yaw=0,pitch=0,hp=100,ammo=30,reserve=150,kills=0,stamina=100,bots=[],solids=[],lastShot=0,reloading=false;
 let vy=0,onGround=true,crouch=false,sliding=0,ray=new THREE.Raycaster(),settings={sensitivity:1.0,fov:76,volume:0.5,keys:{forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',jump:'Space',crouch:'ControlLeft',sprint:'ShiftLeft',reload:'KeyR',view:'KeyV',slide:'KeyC'}};
 const $=id=>document.getElementById(id), host=()=> $('battle3dStage');
 const load=()=>{try{settings={...settings,...JSON.parse(localStorage.getItem('b3dSettings')||'{}')};}catch{}};
 const save=()=>localStorage.setItem('b3dSettings',JSON.stringify(settings));
 const material=(c,r=.7,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 function hud(){if(!$('b3dHealth'))return;$('b3dHealth').textContent=Math.max(0,Math.ceil(hp));$('b3dAmmo').textContent=`${ammo} / ${reserve}`;$('b3dKills').textContent=kills;$('b3dStamina').textContent=Math.ceil(stamina);$('b3dHealthBar').style.width=Math.max(0,hp)+'%';}
 function addBox(w,h,d,x,y,z,mat){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);scene.add(o);return o;}
 function bot(i){let g=new THREE.Group(),color=[0xff657a,0xffb84d,0xa58bff,0x57d9d0,0xf071d5][i%5];let body=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,1.35,10),material(color));body.position.y=1.05;g.add(body);let head=new THREE.Mesh(new THREE.SphereGeometry(.23,12,10),material(0xe8c4a5));head.position.y=1.72;g.add(head);g.position.set((Math.random()-.5)*34,0,(Math.random()-.5)*34);scene.add(g);return {g,id:i,hp:100,alive:true,respawn:0,fire:1+Math.random()*2};}
 function build(){
  const h=host();scene=new THREE.Scene();scene.background=new THREE.Color(0x9bc8dc);scene.fog=new THREE.Fog(0x9bc8dc,42,105);
  scene.add(new THREE.HemisphereLight(0xe8f7ff,0x53627b,2));let sun=new THREE.DirectionalLight(0xffffff,2.3);sun.position.set(-15,28,10);sun.castShadow=true;scene.add(sun);
  let ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),material(0x536e65));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);let grid=new THREE.GridHelper(100,50,0xb8d8d2,0x819e97);grid.position.y=.02;scene.add(grid);
  const wall=material(0x526c80),accent=material(0x8bb9c8,.4,.25);
  for(let i=-1;i<=1;i+=2){addBox(70,5,1,i*35,2.5,0,wall);addBox(1,5,70,0,2.5,i*35,wall);}
  for(let i=0;i<24;i++){let x=(Math.random()-.5)*52,z=(Math.random()-.5)*52;if(Math.abs(x)<6&&Math.abs(z)<6)x+=12;let w=1.5+Math.random()*2.5,d=1.5+Math.random()*2.5,hh=1+Math.random()*3;let o=addBox(w,hh,d,x,hh/2,z,i%3?wall:accent);solids.push(o);}
  player=new THREE.Group();let torso=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,1.25,10),material(0x239a9a));torso.position.y=1.03;player.add(torso);scene.add(player);
  camera=new THREE.PerspectiveCamera(settings.fov,Math.max(.1,h.clientWidth/h.clientHeight),.1,180);scene.add(camera);
  bots=Array.from({length:8},(_,i)=>bot(i));clock=new THREE.Clock();
  renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.domElement.className='b3d-canvas';h.insertBefore(renderer.domElement,h.firstChild);
  renderer.domElement.addEventListener('click',()=>{if(active&&!matchMedia('(pointer:coarse)').matches)renderer.domElement.requestPointerLock?.();});
  renderer.domElement.addEventListener('mousedown',e=>{if(e.button===0&&active)shoot();});
  renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
 }
 function mount(){
  load();let f=$('battle3dFrame');if(!f)return;
  f.innerHTML=`<div class="b3d-top"><div><b>BAHAY BATTLE ARENA</b><small>3D SURVIVAL · PRACTICE RANGE</small></div><div class="b3d-stats"><span>HP <b id="b3dHealth">100</b><i><em id="b3dHealthBar"></em></i></span><span>AMMO <b id="b3dAmmo">30 / 150</b></span><span>KILLS <b id="b3dKills">0</b></span><span>ENERGY <b id="b3dStamina">100</b></span></div></div><div id="battle3dStage" class="battle3d-stage"><div class="b3d-crosshair">＋</div><div id="b3dHit" class="b3d-hit">✦</div><div id="b3dOverlay" class="b3d-overlay"><span id="b3dMode">FIRST PERSON</span><b id="b3dStatus">WASD move · Mouse aim · Click shoot</b><small>Space jump · Ctrl crouch · Shift sprint · C slide · R reload · V camera</small></div><div id="b3dStart" class="b3d-start"><div class="b3d-start-card"><span>✦ BAHAY NI JAN</span><h2 id="b3dStartTitle">3D BATTLE ARENA</h2><p id="b3dStartText">Practice against bots. Tune your controls before dropping in.</p><div class="b3d-start-actions"><button id="b3dPlay">START MATCH</button><button id="b3dFull">⛶ FULLSCREEN</button><button id="b3dSettingsBtn">⚙ SETTINGS</button></div></div></div><div id="b3dSettings" class="b3d-settings hidden"><div class="b3d-settings-card"><button id="b3dSettingsClose" class="b3d-close">✕</button><h3>GAME SETTINGS</h3><label>Mouse sensitivity <output id="sensOut"></output><input id="sens" type="range" min=".2" max="3" step=".1"></label><label>Field of view <output id="fovOut"></output><input id="fov" type="range" min="60" max="110" step="1"></label><h4>KEY BINDINGS — click a key then press a replacement</h4><div id="b3dKeyList" class="b3d-keylist"></div><button id="b3dSave" class="b3d-save">SAVE SETTINGS</button></div></div></div><div class="b3d-bottom"><span>WASD MOVE · SPACE JUMP · CTRL CROUCH · SHIFT SPRINT · C SLIDE</span><div><button id="b3dView">⇄ FPS / TPS</button><button id="b3dReload">↻ RELOAD</button><button id="b3dFullscreen">⛶ FULLSCREEN</button><button id="b3dSettingsBottom">⚙ SETTINGS</button></div></div>`;
  $('b3dPlay').onclick=start;$('b3dFull').onclick=()=>{full();start()};$('b3dFullscreen').onclick=full;$('b3dView').onclick=toggleView;$('b3dReload').onclick=reload;$('b3dSettingsBtn').onclick=$('b3dSettingsBottom').onclick=openSettings;$('b3dSettingsClose').onclick=()=> $('b3dSettings').classList.add('hidden');$('b3dSave').onclick=saveSettings;
  drawSettings();if(renderer?.domElement?.isConnected===false)host().insertBefore(renderer.domElement,host().firstChild);
 }
 function drawSettings(){if(!$('b3dKeyList'))return;$('sens').value=settings.sensitivity;$('fov').value=settings.fov;$('sensOut').textContent=settings.sensitivity.toFixed(1);$('fovOut').textContent=settings.fov;
  const labels={forward:'Move forward',back:'Move backward',left:'Move left',right:'Move right',jump:'Jump',crouch:'Crouch',sprint:'Sprint',reload:'Reload',view:'Switch camera',slide:'Slide'};
  $('b3dKeyList').innerHTML=Object.entries(labels).map(([k,l])=>`<label>${l}<button data-bind="${k}">${settings.keys[k].replace('Key','').replace('Left',' L').replace('Right',' R')}</button></label>`).join('');
  $('b3dKeyList').querySelectorAll('[data-bind]').forEach(b=>b.onclick=()=>{b.textContent='PRESS KEY…';let fn=e=>{e.preventDefault();settings.keys[b.dataset.bind]=e.code;b.textContent=e.code;window.removeEventListener('keydown',fn,true);};window.addEventListener('keydown',fn,true);});
  $('sens').oninput=e=>{$('sensOut').textContent=Number(e.target.value).toFixed(1)};$('fov').oninput=e=>{$('fovOut').textContent=e.target.value};
 }
 function openSettings(){drawSettings();$('b3dSettings').classList.remove('hidden');}
 function saveSettings(){settings.sensitivity=Number($('sens').value);settings.fov=Number($('fov').value);save();if(camera){camera.fov=settings.fov;camera.updateProjectionMatrix();}drawSettings();$('b3dSettings').classList.add('hidden');}
 function start(){if(active)return;if(!renderer)build();active=true;hp=100;ammo=30;reserve=150;kills=0;stamina=100;vy=0;onGround=true;crouch=false;sliding=0;yaw=0;pitch=0;player.position.set(0,0,0);bots.forEach(b=>{b.alive=true;b.hp=100;b.g.visible=true;b.g.position.set((Math.random()-.5)*34,0,(Math.random()-.5)*34)});$('b3dStart').classList.add('hidden');$('b3dOverlay').classList.remove('hidden');$('b3dStatus').textContent='Survive and eliminate the bots.';hud();resize();clock.start();cancelAnimationFrame(raf);loop();}
 function stop(){active=false;cancelAnimationFrame(raf);if(document.pointerLockElement)document.exitPointerLock();}
 function resize(){if(!renderer||!host())return;let w=host().clientWidth,h=host().clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();}
 function full(){let el=$('battle3dFrame');if(!document.fullscreenElement)el.requestFullscreen?.();else document.exitFullscreen?.();}
 function toggleView(){third=!third;if($('b3dMode'))$('b3dMode').textContent=third?'THIRD PERSON':'FIRST PERSON';}
 function code(name){return settings.keys[name];}
 window.addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select'))return;keys[e.code]=true;if(active&&e.code===code('reload'))reload();if(active&&e.code===code('view'))toggleView();if(active&&e.code===code('jump')&&onGround){vy=7.4;onGround=false;}if(active&&e.code===code('crouch'))crouch=true;if(active&&e.code===code('slide')&&onGround&&sliding<=0){sliding=.65;crouch=true;}});
 window.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code===code('crouch'))crouch=false;});
 document.addEventListener('pointerlockchange',()=>locked=document.pointerLockElement===renderer?.domElement);
 document.addEventListener('mousemove',e=>{if(!active||!locked)return;yaw-=e.movementX*.0022*settings.sensitivity;pitch-=e.movementY*.0018*settings.sensitivity;pitch=THREE.MathUtils.clamp(pitch,-1.2,1.2);});
 window.addEventListener('resize',resize);
 function reload(){if(!active||ammo===30||reserve<=0||reloading)return;reloading=true;$('b3dStatus').textContent='RELOADING…';setTimeout(()=>{let n=Math.min(30-ammo,reserve);ammo+=n;reserve-=n;reloading=false;hud();if($('b3dStatus'))$('b3dStatus').textContent='Ready';},1050);}
 function shoot(){if(!active||Date.now()-lastShot<150||reloading)return;if(ammo<=0){reload();return;}lastShot=Date.now();ammo--;hud();ray.setFromCamera(new THREE.Vector2(0,0),camera);let hits=ray.intersectObjects(bots.filter(b=>b.alive).map(b=>b.g),true);if(hits.length){let o=hits[0].object;while(o.parent&&!bots.some(b=>b.g===o))o=o.parent;let b=bots.find(x=>x.g===o);if(b){b.hp-=50;if(b.hp<=0){b.alive=false;b.g.visible=false;b.respawn=performance.now()+3800;kills++;reserve=Math.min(210,reserve+10);hud();$('b3dStatus').textContent='BOT ELIMINATED +1';}}}}
 function loop(){if(!active)return;raf=requestAnimationFrame(loop);let dt=Math.min(clock.getDelta(),.04),fwd=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),move=new THREE.Vector3();
  if(keys[code('forward')])move.add(fwd);if(keys[code('back')])move.sub(fwd);if(keys[code('right')])move.add(right);if(keys[code('left')])move.sub(right);
  let sprint=keys[code('sprint')]&&stamina>0&&!crouch&&sliding<=0, speed=sliding>0?13:(sprint?10:6);if(move.lengthSq())move.normalize().multiplyScalar(speed*dt);player.position.add(move);player.position.x=THREE.MathUtils.clamp(player.position.x,-32,32);player.position.z=THREE.MathUtils.clamp(player.position.z,-32,32);
  if(sprint&&move.lengthSq())stamina=Math.max(0,stamina-24*dt);else stamina=Math.min(100,stamina+15*dt);if(sliding>0)sliding=Math.max(0,sliding-dt);else if(!keys.KeyC&&!keys[code('crouch')])crouch=false;
  vy-=19*dt;player.position.y+=vy*dt;if(player.position.y<=0){player.position.y=0;vy=0;onGround=true;}
  let eye=crouch?1.05:1.65;
  if(third){let off=new THREE.Vector3(Math.sin(yaw)*5,2.6+player.position.y,Math.cos(yaw)*5);camera.position.copy(player.position).add(off);camera.lookAt(player.position.x,player.position.y+1.25,player.position.z);}
  else{camera.position.set(player.position.x,player.position.y+eye,player.position.z);camera.rotation.set(pitch,yaw,0,'YXZ');}
  player.rotation.y=yaw;player.children[0].scale.y=crouch?.72:1;
  bots.forEach(b=>{if(!b.alive){if(performance.now()>b.respawn){b.alive=true;b.hp=100;b.g.visible=true;b.g.position.set((Math.random()-.5)*34,0,(Math.random()-.5)*34);}return;}let d=player.position.clone().sub(b.g.position),dist=d.length();if(dist>4)b.g.position.add(d.normalize().multiplyScalar(dt*(1.2+(b.g.id%3)*.15)));b.g.lookAt(player.position.x,1,player.position.z);b.fire-=dt;if(dist<20&&b.fire<=0){b.fire=1.5+Math.random()*1.5;if(Math.random()>.48){hp-=Math.round(4+Math.random()*7);hud();if(hp<=0){hp=0;hud();stop();$('b3dStart').classList.remove('hidden');$('b3dStartTitle').textContent='MATCH OVER';$('b3dStartText').textContent=`You eliminated ${kills} bots. Try again?`;}}}});
  hud();renderer.render(scene,camera);
 }
 function mountSafe(){mount();}
 window.BahayBattle3D={mount:mountSafe,stop};
})();
/* BAHAY NI JAN V4.7 — smooth third-person chase camera and road-car handling. */
(()=>{
 let renderer,scene,camera,car,clock,raf,active=false,keys={},speed=0,heading=Math.PI/2,cameraHeading=Math.PI/2,distance=0,lap=1,lapTime=0,selected=0,selectedMap='city',driftAngle=0,smoke=[],built=false,steerVisual=0;
 const $=id=>document.getElementById(id);
 const maps={
  city:{name:'Neon City',sky:0x829db8,ground:0x343b48,road:0x20252d,decor:0x526b83,kind:'city'},
  desert:{name:'Desert Dunes',sky:0xe9b879,ground:0xc99b5c,road:0x66513d,decor:0x9a7448,kind:'desert'},
  forest:{name:'Pine Forest',sky:0x9fc6b1,ground:0x45684b,road:0x303b38,decor:0x234d37,kind:'forest'},
  mountain:{name:'Mountain Pass',sky:0x9bbbd0,ground:0x687b70,road:0x3c454b,decor:0x667b89,kind:'mountain'},
  coast:{name:'Coastal Highway',sky:0x83c8dc,ground:0x7caa78,road:0x39434b,decor:0x247b9a,kind:'coast'}
 };
 const cars=[
  {name:'Street Coupe',color:0xff8a35,power:29,grip:1.0},
  {name:'AWD Sport',color:0x4b83ed,power:33,grip:1.2},
  {name:'Track Hypercar',color:0x8c70ef,power:37,grip:1.08},
  {name:'Rally Sport',color:0xe6e9f2,power:27,grip:1.32},
  {name:'Classic Muscle',color:0xd94d62,power:32,grip:.88},
  {name:'Electric GT',color:0x50d7bd,power:35,grip:1.16}
 ];
 const mat=(c,m=.2,r=.5)=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r});
 function box(w,h,d,x,y,z,m,parent=scene){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function makeCar(idx){if(car&&scene)scene.remove(car);car=new THREE.Group();const c=cars[idx],paint=mat(c.color,.72,.24),glass=mat(0x142c43,.65,.15),rubber=mat(0x11151c,.02,.85),chrome=mat(0xb7c7d7,.8,.2);
  box(1.95,.58,4.1,0,.66,0,paint,car);box(1.48,.68,1.9,0,1.2,-.18,glass,car);box(1.78,.12,1.2,0,1.56,-.18,paint,car);
  box(1.72,.12,.18,0,.91,2.02,mat(0x171b20,.2,.5),car);
  for(const x of [-1,1]){box(.2,.12,.12,x*.72,.82,-2.06,mat(0xfff0bf,.1,.2),car);box(.2,.12,.12,x*.72,.82,2.06,mat(0xff3948,.1,.2),car);}
  car.userData.frontWheels=[];car.userData.wheels=[];for(const x of [-1,1])for(const z of [-1.3,1.3]){const pivot=new THREE.Group();pivot.position.set(x*1.0,.4,z);car.add(pivot);const w=new THREE.Mesh(new THREE.CylinderGeometry(.37,.37,.24,24),rubber);w.rotation.z=Math.PI/2;pivot.add(w);car.userData.wheels.push(w);if(z<0)car.userData.frontWheels.push(pivot);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.25,20),chrome);hub.rotation.z=Math.PI/2;hub.position.x=.015;pivot.add(hub);}
  car.position.set(0,0,-132.5);car.rotation.y=heading;scene.add(car);if($('raceCarName'))$('raceCarName').textContent=c.name;
 }
 function addTree(x,z,theme){const trunk=mat(0x5d4532),leaf=mat(theme.kind==='desert'?0x66804b:theme.kind==='coast'?0x27805a:theme.kind==='forest'?0x24543b:0x456b55);box(.55,3,.55,x,1.5,z,trunk);const crown=new THREE.Mesh(new THREE.ConeGeometry(theme.kind==='coast'?1.8:2.2,5,7),leaf);crown.position.set(x,5,z);crown.castShadow=true;scene.add(crown);}
 function build(){const h=$('racing3dStage');if(!h)return;scene=new THREE.Scene();const t=maps[selectedMap]||maps.city;scene.background=new THREE.Color(t.sky);scene.fog=new THREE.Fog(t.sky,125,380);scene.add(new THREE.HemisphereLight(0xeaf8ff,0x5b6658,1.8));const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(-40,75,25);sun.castShadow=true;scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(1800,1800),mat(t.ground,0,.96));ground.rotation.x=-Math.PI/2;ground.position.y=-.15;ground.receiveShadow=true;scene.add(ground);
  const road=new THREE.Mesh(new THREE.RingGeometry(110,155,240),mat(t.road,.08,.86));road.rotation.x=-Math.PI/2;road.position.y=.015;road.receiveShadow=true;scene.add(road);
  for(const [radius,color] of [[110,0xf2eee0],[155,0xe65b61]]){const curb=new THREE.Mesh(new THREE.RingGeometry(radius-.35,radius+.35,180),mat(color));curb.rotation.x=-Math.PI/2;curb.position.y=.06;scene.add(curb);}
  for(let i=0;i<96;i++){const a=i/96*Math.PI*2,x=Math.cos(a)*132.5,z=Math.sin(a)*132.5;const dash=box(.22,.035,2.2,x,.08,z,mat(0xf5f5ed));dash.rotation.y=-a;}
  // Distinct landmarks and scenery for each map, not just different ground colors.
  for(let i=0;i<48;i++){const a=i/48*Math.PI*2,r=190+(i%4)*18,x=Math.cos(a)*r,z=Math.sin(a)*r;
   if(t.kind==='city'){const ht=8+(i%5)*4;box(7,ht,7,x,ht/2,z,mat(i%2?0x52657b:0x68798a,.25,.6));for(let y=2;y<ht;y+=2.5)box(7.05,.16,7.05,x,y,z,mat(0x9bc9e8,.35,.25));}
   else if(t.kind==='desert'){const dune=new THREE.Mesh(new THREE.SphereGeometry(7+(i%4),12,8),mat(i%2?0xc69a60:0xb78b53,0,.98));dune.scale.y=.32;dune.position.set(x,-1,z);scene.add(dune);if(i%3===0)addTree(x+4,z+3,t);}
   else if(t.kind==='forest'||t.kind==='coast'){addTree(x,z,t);if(i%2===0)addTree(x+5,z-3,t);}
   else {const rock=new THREE.Mesh(new THREE.ConeGeometry(5+(i%3)*2,12+(i%4)*4,7),mat(i%2?0x697a82:0x89969b,0,.95));rock.position.set(x,5,z);scene.add(rock);}
  }
  if(t.kind==='coast'){const water=new THREE.Mesh(new THREE.PlaneGeometry(1800,1800),mat(0x287d9a,.15,.25));water.rotation.x=-Math.PI/2;water.position.set(0,-.12,0);scene.add(water);}
  camera=new THREE.PerspectiveCamera(68,Math.max(1,h.clientWidth)/Math.max(1,h.clientHeight),.1,1200);makeCar(selected);
  renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.domElement.className='race-canvas';h.insertBefore(renderer.domElement,h.firstChild);built=true;resize();preview();
 }
 function mount(){const f=$('racing3dFrame');if(!f)return;active=false;cancelAnimationFrame(raf);if(renderer){renderer.dispose();renderer.domElement.remove();renderer=null;}f.innerHTML=`<div class="race-head"><div><b>BAHAY STREET RACING</b><small>3D RACING · DRIFT · MULTI-WORLD</small></div><div class="race-metrics"><span><b id="raceSpeed">0</b><small>KM/H</small></span><span><b id="raceLap">1</b><small>LAP</small></span><span><b id="raceTime">00:00.0</b><small>TIME</small></span></div></div><div id="racing3dStage" class="racing3d-stage"><div class="race-overlay"><b id="raceCarName">Street Coupe</b><span>W / ↑ GAS · S / ↓ BRAKE / REVERSE · A D / ← → STEER · SPACE HANDBRAKE · SHIFT BOOST</span></div><div id="raceStart" class="race-start"><div class="race-start-card"><span>✦ BAHAY NI JAN</span><h2>RACE GARAGE</h2><p>Your selected car is shown behind this lobby. Choose your car and world before driving.</p><label>RACE MAP<select id="raceMapSelect">${Object.entries(maps).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}</select></label><label>SELECT YOUR CAR<select id="raceCarSelect">${cars.map((c,i)=>`<option value="${i}">${c.name}</option>`).join('')}</select></label><div class="race-start-actions"><button id="racePlay">START RACE</button><button id="raceFull">⛶ FULLSCREEN</button></div></div></div></div><div class="race-controls"><span>W / ↑ GAS · S / ↓ BRAKE / REVERSE · A D / ← → STEER · SPACE HANDBRAKE · SHIFT BOOST</span><div><button id="raceReset">↻ RESET</button><button id="raceFullscreen">⛶ FULLSCREEN</button></div></div><div class="race-touch-controls"><button data-drive="KeyA">◀</button><button data-drive="KeyW">▲</button><button data-drive="KeyS">▼</button><button data-drive="KeyD">▶</button><button data-drive="Space">DRIFT</button><button data-drive="ShiftLeft">BOOST</button></div>`;
  $('raceCarSelect').value=String(selected);$('raceMapSelect').value=selectedMap;
  $('raceMapSelect').onchange=e=>{selectedMap=e.target.value;resetScene();};$('raceCarSelect').onchange=e=>{selected=Number(e.target.value);if(car){makeCar(selected);preview();}};
  $('racePlay').onclick=start;$('raceFull').onclick=()=>{full();start();};$('raceFullscreen').onclick=full;$('raceReset').onclick=()=>reset(true);
  f.querySelectorAll('[data-drive]').forEach(b=>{const code=b.dataset.drive;const down=e=>{e.preventDefault();keys[code]=true;};const up=e=>{e.preventDefault();keys[code]=false;};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointerleave',up);b.addEventListener('pointercancel',up);});
  build();
 }
 function resetScene(){active=false;cancelAnimationFrame(raf);if(renderer){renderer.dispose();renderer.domElement.remove();renderer=null;}built=false;build();}
 function resize(){if(!renderer||!$('racing3dStage'))return;const h=$('racing3dStage'),w=h.clientWidth,hh=h.clientHeight;renderer.setSize(w,hh,false);camera.aspect=w/Math.max(1,hh);camera.updateProjectionMatrix();preview();}
 function full(){const e=$('racing3dFrame');if(!document.fullscreenElement)e.requestFullscreen?.();else document.exitFullscreen?.();}
 function preview(){if(!renderer||!car)return;const behind=new THREE.Vector3(-Math.sin(heading)*10,4.2,Math.cos(heading)*10);camera.position.copy(car.position).add(behind);camera.lookAt(car.position.x+Math.sin(heading)*4,1.1,car.position.z-Math.cos(heading)*4);renderer.render(scene,camera);}
 function start(){if(!renderer)build();if(active)return;active=true;reset(false);$('raceStart').classList.add('hidden');clock=new THREE.Clock();resize();loop();}
 function reset(show=true){speed=0;heading=Math.PI/2;cameraHeading=heading;steerVisual=0;distance=0;lap=1;lapTime=0;driftAngle=0;smoke.forEach(p=>{scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();});smoke=[];if(car){car.position.set(0,0,-132.5);car.rotation.y=heading;}if($('raceLap'))$('raceLap').textContent='1';if($('raceSpeed'))$('raceSpeed').textContent='0';if(show)$('raceStart').classList.remove('hidden');preview();}
 function loop(){if(!active)return;raf=requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.04),c=cars[selected],acc=keys.KeyW||keys.ArrowUp,brake=keys.KeyS||keys.ArrowDown,steer=(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0),boost=keys.ShiftLeft||keys.ShiftRight,hand=keys.Space;
  // Smooth throttle, braking and speed-sensitive steering for predictable road-car handling.
  const maxForward=boost?54:43, maxReverse=9;
  if(acc)speed+=c.power*(boost?1.22:1)*dt;
  else if(brake){if(speed>1)speed-=Math.min(speed,30*dt);else speed-=15*dt;}
  else speed-=speed*Math.min(1,dt*(Math.abs(speed)>.8?0.42:2.8));
  speed=THREE.MathUtils.clamp(speed,-maxReverse,maxForward);
  const speedRatio=Math.min(1,Math.abs(speed)/28);
  const steerRate=(.18+speedRatio*.72)*c.grip*(hand?1.45:1);
  heading+=steer*steerRate*dt*(speed<-.2?-1:1);
  const targetDrift=steer*speedRatio*(hand?.78:.10);driftAngle+=(targetDrift-driftAngle)*Math.min(1,dt*(hand?2.2:3.8));const travel=heading+driftAngle*.38;
  car.position.x+=Math.sin(travel)*speed*dt*2.15;car.position.z-=Math.cos(travel)*speed*dt*2.15;car.rotation.y=heading-driftAngle*.12;
  steerVisual+=(steer-steerVisual)*Math.min(1,dt*8);if(car.userData.frontWheels){for(const w of car.userData.frontWheels)w.rotation.y=-steerVisual*.38;}if(car.userData.wheels){for(const w of car.userData.wheels)w.rotation.x+=speed*dt*1.7;}
  if(hand&&Math.abs(speed)>8&&Math.abs(steer)>.05){for(const side of [-.72,.72]){const puff=new THREE.Mesh(new THREE.SphereGeometry(.22+Math.random()*.18,8,6),new THREE.MeshBasicMaterial({color:0xdce5e8,transparent:true,opacity:.38}));puff.position.set(car.position.x-Math.sin(heading)*1.7+Math.cos(heading)*side,.32,car.position.z+Math.cos(heading)*1.7+Math.sin(heading)*side);scene.add(puff);smoke.push({mesh:puff,life:.7});}}
  smoke=smoke.filter(p=>{p.life-=dt;p.mesh.material.opacity=Math.max(0,p.life)*.5;p.mesh.scale.multiplyScalar(1.012);if(p.life<=0){scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();return false;}return true;});
  // Keep the car on the wide circuit without snapping it back to the center.
  const radius=Math.hypot(car.position.x,car.position.z);if(radius>154.2||radius<110.8){speed*=.985;const target=THREE.MathUtils.clamp(radius,111.5,153.5);if(radius>0){car.position.x*=target/radius;car.position.z*=target/radius;}}
  distance+=Math.abs(speed)*dt*2.35;lapTime+=dt;if(distance>2*Math.PI*132.5){distance-=2*Math.PI*132.5;lap++;$('raceLap').textContent=lap;}
  $('raceSpeed').textContent=Math.round(Math.abs(speed)*4.2);$('raceTime').textContent=`${String(Math.floor(lapTime/60)).padStart(2,'0')}:${String(Math.floor(lapTime%60)).padStart(2,'0')}.${Math.floor(lapTime%1*10)}`;
  let yawDelta=((heading-cameraHeading+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;cameraHeading+=yawDelta*Math.min(1,dt*5.2);const follow=new THREE.Vector3(-Math.sin(cameraHeading)*10.5,4.1,Math.cos(cameraHeading)*10.5);const desired=car.position.clone().add(follow);camera.position.lerp(desired,1-Math.exp(-dt*5.5));const lookAhead=car.position.clone().add(new THREE.Vector3(Math.sin(heading)*4,1.15,-Math.cos(heading)*4));camera.lookAt(lookAhead);renderer.render(scene,camera);
 }
 window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(!e.repeat||e.code.startsWith('Arrow'))keys[e.code]=true;});window.addEventListener('keyup',e=>keys[e.code]=false);window.addEventListener('blur',()=>keys={});window.addEventListener('resize',resize);
 window.BahayRacing3D={mount,stop:()=>{active=false;cancelAnimationFrame(raf);keys={};}};
})();

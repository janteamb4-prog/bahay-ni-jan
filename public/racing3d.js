/* BAHAY NI JAN — arcade 3D racing time trial. Original generic vehicle meshes, no manufacturer logos. */
(()=> {
 let renderer,scene,camera,car,clock,raf,active=false,keys={},speed=0,heading=0,distance=0,lap=1,lapTime=0,best=0,selected=0,selectedMap='city',carBody,driftAngle=0,smoke=[],settings={sensitivity:1};
 const maps={city:{name:'Neon City',sky:0x829db8,ground:0x343b48,road:0x20252d,decor:0x526b83},desert:{name:'Desert Dunes',sky:0xe9b879,ground:0xc99b5c,road:0x66513d,decor:0x9a7448},forest:{name:'Pine Forest',sky:0x9fc6b1,ground:0x45684b,road:0x303b38,decor:0x234d37},mountain:{name:'Mountain Pass',sky:0x9bbbd0,ground:0x687b70,road:0x3c454b,decor:0x667b89},coast:{name:'Coastal Highway',sky:0x83c8dc,ground:0x7caa78,road:0x39434b,decor:0x247b9a}};
 const $=id=>document.getElementById(id),cars=[
  {name:'Supra-inspired Coupe',color:0xff8a35,power:34,grip:1.0,shape:0},
  {name:'GT-R-inspired AWD',color:0x4b83ed,power:38,grip:1.22,shape:1},
  {name:'Track Hypercar',color:0x8c70ef,power:42,grip:1.08,shape:2},
  {name:'Rally Sport',color:0xe6e9f2,power:31,grip:1.35,shape:3},
  {name:'Classic Muscle',color:0xd94d62,power:36,grip:.88,shape:4},
  {name:'Electric Performance',color:0x50d7bd,power:40,grip:1.16,shape:5}
 ];
 const host=()=> $('racing3dStage');
 function mat(c,metal=.25,rough=.4){return new THREE.MeshStandardMaterial({color:c,metalness:metal,roughness:rough});}
 function box(w,h,d,x,y,z,m,parent=scene){let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;}
 function makeCar(idx){if(car)scene.remove(car);car=new THREE.Group();let c=cars[idx],paint=mat(c.color,.72,.24),glass=mat(0x142c43,.6,.16),rubber=mat(0x11151c,.05,.8),light=mat(0xf8e8b5,.25,.2);
  carBody=box(1.9,.55,4.0,0,.65,0,paint,car);box(1.42,.62,1.85,0,1.18,-.25,glass,car);box(1.75,.12,1.2,0,1.5,-.25,paint,car);
  box(.18,.13,.12,-.68,.8,-2.02,light,car);box(.18,.13,.12,.68,.8,-2.02,light,car);
  for(let x of [-1,1])for(let z of [-1.25,1.25]){let w=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.22,18),rubber);w.rotation.z=Math.PI/2;w.position.set(x*1.0,.38,z);car.add(w);let hub=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.23,12),mat(0xb7c7d7,.8,.2));hub.rotation.z=Math.PI/2;hub.position.set(x*1.01,.38,z);car.add(hub);}
  car.position.set(0,0,0);scene.add(car);$('raceCarName').textContent=c.name;
 }
 function build(){let h=host();scene=new THREE.Scene();scene.background=new THREE.Color(0x9bc9e4);scene.fog=new THREE.Fog(0x9bc9e4,100,260);scene.add(new THREE.HemisphereLight(0xeaf8ff,0x5b6658,2));let sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(-40,70,20);scene.add(sun);
  let theme=maps[selectedMap]||maps.city;scene.background=new THREE.Color(theme.sky);scene.fog=new THREE.Fog(theme.sky,110,330);let ground=new THREE.Mesh(new THREE.PlaneGeometry(900,900),mat(theme.ground,0,.95));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;scene.add(ground);
  // Oval circuit: two concentric ellipses and curbs.
  let road=new THREE.Mesh(new THREE.RingGeometry(35,58,128),mat(theme.road,.05,.88));road.rotation.x=-Math.PI/2;road.position.y=.02;scene.add(road);
  let inner=new THREE.Mesh(new THREE.RingGeometry(34.5,35.3,128),mat(0xf3f3e9));inner.rotation.x=-Math.PI/2;inner.position.y=.04;scene.add(inner);
  let outer=new THREE.Mesh(new THREE.RingGeometry(57.5,58.3,128),mat(0xe65b61));outer.rotation.x=-Math.PI/2;outer.position.y=.04;scene.add(outer);
  for(let i=0;i<64;i++){let a=i/64*Math.PI*2,x=Math.cos(a)*46.5,z=Math.sin(a)*46.5;let dash=box(.22,.025,2.1,x,.05,z,mat(0xf5f5ed));dash.rotation.y=-a;}
  for(let i=0;i<32;i++){let a=i/32*Math.PI*2;let t=box(1,3,1,Math.cos(a)*70,1.5,Math.sin(a)*70,mat(i%2?theme.decor:0x456177));}
  camera=new THREE.PerspectiveCamera(65,Math.max(1,h.clientWidth)/Math.max(1,h.clientHeight),.1,500);makeCar(selected);
  renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.domElement.className='race-canvas';h.insertBefore(renderer.domElement,h.firstChild);clock=new THREE.Clock();
 }
 function mount(){let f=$('racing3dFrame');if(!f)return;f.innerHTML=`<div class="race-head"><div><b>BAHAY STREET RACING</b><small>3D STREET RACING · DRIFT & MULTI-MAP</small></div><div class="race-metrics"><span><b id="raceSpeed">0</b><small>KM/H</small></span><span><b id="raceLap">1</b><small>LAP</small></span><span><b id="raceTime">00:00.0</b><small>TIME</small></span></div></div><div id="racing3dStage" class="racing3d-stage"><div class="race-overlay"><b id="raceCarName">Supra-inspired Coupe</b><span>WASD / ARROWS · SPACE DRIFT/HANDBRAKE · SHIFT BOOST</span></div><div id="raceStart" class="race-start"><div class="race-start-card"><span>✦ BAHAY NI JAN</span><h2>3D STREET RACING</h2><p>Choose a world, pick your ride, and master the drift.</p><label>RACE MAP<select id="raceMapSelect">${Object.entries(maps).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}</select></label><label>SELECT CAR<select id="raceCarSelect">${cars.map((c,i)=>`<option value="${i}">${c.name}</option>`).join('')}</select></label><div class="race-start-actions"><button id="racePlay">START RACE</button><button id="raceFull">⛶ FULLSCREEN</button></div></div></div></div><div class="race-controls"><span>W / ↑ ACCELERATE · S / ↓ BRAKE · A D / ← → STEER · SPACE DRIFT / HANDBRAKE · SHIFT BOOST</span><div><button id="raceReset">↻ RESET</button><button id="raceFullscreen">⛶ FULLSCREEN</button></div></div>`;
  $('raceCarSelect').value=selected;$('raceMapSelect').value=selectedMap;$('raceMapSelect').onchange=e=>{selectedMap=e.target.value;if(scene){active=false;cancelAnimationFrame(raf);renderer?.domElement.remove();renderer?.dispose();renderer=null;build();resize();}};$('raceCarSelect').onchange=e=>{selected=Number(e.target.value);$('raceCarName').textContent=cars[selected].name;if(scene)makeCar(selected);};$('racePlay').onclick=start;$('raceFull').onclick=()=>{full();start()};$('raceFullscreen').onclick=full;$('raceReset').onclick=reset;if(renderer?.domElement&&!renderer.domElement.isConnected)host().insertBefore(renderer.domElement,host().firstChild);
 }
 function resize(){if(!renderer||!host())return;let w=host().clientWidth,h=host().clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();}
 function full(){let e=$('racing3dFrame');if(!document.fullscreenElement)e.requestFullscreen?.();else document.exitFullscreen?.();}
 function start(){if(!renderer)build();active=true;reset(false);$('raceStart').classList.add('hidden');clock.start();resize();loop();}
 function reset(show=true){speed=0;heading=0;distance=0;lap=1;lapTime=0;driftAngle=0;smoke.forEach(p=>scene.remove(p.mesh));smoke=[];car.position.set(0,0,0);car.rotation.y=0;if(show)$('raceStart').classList.remove('hidden');$('raceSpeed').textContent='0';}
 function loop(){if(!active)return;raf=requestAnimationFrame(loop);let dt=Math.min(clock.getDelta(),.04),c=cars[selected],acc=keys.KeyW||keys.ArrowUp,brake=keys.KeyS||keys.ArrowDown,steer=(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0),boost=keys.ShiftLeft;
  if(acc)speed+=c.power*(boost?1.45:1)*dt;else speed-=8*dt;if(brake)speed-=34*dt;speed=Math.max(-8,Math.min(boost?65:48,speed));let handbrake=!!keys.Space,grip=c.grip*(handbrake?.22:1);let driftTarget=steer*Math.min(1,Math.abs(speed)/28)*(handbrake?1.25:.48);driftAngle+=(driftTarget-driftAngle)*Math.min(1,dt*(handbrake?2.2:5.5));heading+=steer*speed*.012*grip*dt;
  let travel=heading+driftAngle*.48;let vx=Math.sin(travel)*speed*dt,vz=-Math.cos(travel)*speed*dt;car.position.x+=vx*3;car.position.z+=vz*3;car.rotation.y=heading-driftAngle*.22;
  if(handbrake&&Math.abs(speed)>12&&Math.abs(steer)>.1){for(let side of [-.65,.65]){let puff=new THREE.Mesh(new THREE.SphereGeometry(.22+Math.random()*.18,7,6),new THREE.MeshBasicMaterial({color:0xdce5e8,transparent:true,opacity:.35}));puff.position.set(car.position.x-Math.sin(heading)*2+Math.cos(heading)*side,.35,car.position.z+Math.cos(heading)*2+Math.sin(heading)*side);scene.add(puff);smoke.push({mesh:puff,life:.55});}}smoke=smoke.filter(p=>{p.life-=dt;p.mesh.material.opacity=Math.max(0,p.life)*.55;p.mesh.scale.multiplyScalar(1.012);if(p.life<=0){scene.remove(p.mesh);return false;}return true;});
  // Soft track-edge recovery keeps the arcade car on the circuit.
  let radius=Math.hypot(car.position.x,car.position.z);if(radius>58||radius<35){speed*=.94;let target=radius>58?57:36;car.position.x*=target/radius;car.position.z*=target/radius;}
  distance+=Math.abs(speed)*dt;lapTime+=dt;
  if(distance>2*Math.PI*46.5*3){distance=0;lap++;$('raceLap').textContent=lap;}
  $('raceSpeed').textContent=Math.round(Math.abs(speed)*4);$('raceTime').textContent=`${String(Math.floor(lapTime/60)).padStart(2,'0')}:${String(Math.floor(lapTime%60)).padStart(2,'0')}.${Math.floor(lapTime%1*10)}`;
  let follow=new THREE.Vector3(Math.sin(heading)*10,6,Math.cos(heading)*10);camera.position.copy(car.position).add(follow);camera.lookAt(car.position.x,1,car.position.z);renderer.render(scene,camera);
 }
 window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();keys[e.code]=true;});window.addEventListener('keyup',e=>keys[e.code]=false);window.addEventListener('resize',resize);
 window.BahayRacing3D={mount,stop:()=>{active=false;cancelAnimationFrame(raf);}};
})();
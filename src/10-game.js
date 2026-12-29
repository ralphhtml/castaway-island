/* ---------- the game: player, survival, animals, day and night, camera and HUD ---------- */
const PL={x:FX+3,z:FZ+3,y:0,vy:0,on:true,yaw:0,hp:100,hg:80,th:80,wood:0,food:0,hurtT:0};PL.y=H(PL.x,PL.z);
const PH=new Human(SHIRTS[0]);PH.setTool(0);PH.g.position.set(PL.x,PL.y,PL.z);
let camYaw=.8,camPitch=.5,camDist=14,camAuto=0,drag=null,gameT=0,lastT=performance.now()/1000,hudT=0,spawnCd=0;
for(const c of cabins)addSolid(c.x,c.z,3.1);
const KS={fox:{sp:5,hostile:0,hp:1,food:2},goat:{sp:4,hostile:0,hp:3,food:3},cow:{sp:3,hostile:0,hp:6,food:6},leopard:{sp:7,hostile:1,hp:5,dmg:16,food:4},deer:{sp:4,hostile:0,hp:2,food:3},rabbit:{sp:4.5,hostile:0,hp:1,food:1},boar:{sp:6.5,hostile:1,hp:4,dmg:14,food:3},wolf:{sp:8,hostile:1,hp:3,dmg:12,food:2},bear:{sp:4.5,hostile:1,hp:7,dmg:22,food:5}};
const animals=[];
const blocked=(x,z,pad=.4)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const L=solid.get(((x>>3)+i)+','+((z>>3)+j));if(L)for(const o of L)if(o.r>0&&Math.hypot(x-o.x,z-o.z)<o.r+pad)return o}return null};
function landPt(cx,cz,minD,maxD){for(let t=0;t<80;t++){const a=Math.random()*TAU,d=minD+Math.random()*(maxD-minD),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;if(H(x,z)>.8&&!blocked(x,z,1)&&Math.hypot(x-FX,z-FZ)>SAFE+6&&Math.hypot(x,z)<R+30)return[x,z]}return null}
function spawnAnimal(k,cx,cz,minD,maxD){const p=landPt(cx,cz,minD,maxD);if(!p)return;const o=mkBeast(k);scene.add(o.g);animals.push({o,k,S:KS[k],x:p[0],z:p[1],hp:KS[k].hp,t:0,w:0,go:0,cd:0})}
function hurt(n){if(PL.hp<=0)return;PL.hp-=n;PL.hurtT=.5;if(PL.hp<=0){toast('You collapsed. The camp brought you back.');PL.x=FX+3;PL.z=FZ+3;PL.y=H(PL.x,PL.z);PL.vy=0;PL.hp=100;PL.hg=PL.th=70}}
function lerpAng(a,b,k){const d=((b-a+Math.PI*3)%TAU)-Math.PI;return a+d*k}
function chop(){let best=null,bd=3.4;for(const t of trees){if(t.dead)continue;const d=Math.hypot(t.x-PL.x,t.z-PL.z);if(d<bd){bd=d;best=t}}
  if(best){best.dead=1;if(best.col)best.col.r=0;PL.wood+=3;toast('Chopped a tree: +3 wood');updateLOD(true);return}
  for(const a of animals){if(a.hp<=0||a.pet||Math.hypot(a.x-PL.x,a.z-PL.z)>3.2)continue;const dmg=1+(PL.wood>=5?1:0);a.hp-=dmg;a.hit=1;if(a.hp<=0){PL.food+=a.S.food;toast('+'+a.S.food+' food')}}hitElems()}
function eat(){if(PL.food>0&&PL.hg<95){PL.food--;PL.hg=Math.min(100,PL.hg+35);toast('You ate.');return}
  for(let i=0;i<8;i++){const a=i/8*TAU;if(H(PL.x+Math.cos(a)*2.5,PL.z+Math.sin(a)*2.5)<.3){PL.th=Math.min(100,PL.th+40);toast('You drank.');return}}
  toast(PL.food>0?'Not hungry right now.':'Nothing to eat, and no water nearby.')}
function useAct(){const near=animals.find(a=>!a.pet&&!a.S.hostile&&a.hp>0&&Math.hypot(a.x-PL.x,a.z-PL.z)<3.2);
  if(near){if(PL.food<1){toast('Taming costs 1 food. Find more food first.');return}PL.food--;near.pet=1;near.pid=Math.random()*TAU;toast('You tamed the '+near.k+'. It will follow you.');return}for(const c of cabins){if(c.open||!c.lid||Math.hypot(c.cx-PL.x,c.cz-PL.z)>4.5)continue;c.open=1;c.lid.rotation.x=-1.4;
    if(Math.random()<.6){PL.food+=3;toast('The chest had 3 food.')}else{PL.hp=100;toast('The chest had a medkit.')}return}
  toast('Nothing to use here.')}
function tickAnimals(dt){const inRing=Math.hypot(PL.x-FX,PL.z-FZ)<SAFE;
  for(let i=animals.length-1;i>=0;i--){const A=animals[i],dx=PL.x-A.x,dz=PL.z-A.z,d=Math.hypot(dx,dz)||.01;
    if(A.hp<=0||(d>110&&!A.pet)){scene.remove(A.o.g);animals.splice(i,1);continue}
    let sp=0,hx=0,hz=0;
    if(A.pet){const ox=PL.x+Math.cos(A.pid)*2.2,oz=PL.z+Math.sin(A.pid)*2.2,ex=ox-A.x,ez=oz-A.z,ed=Math.hypot(ex,ez);if(petFollow&&ed>.6){hx=ex/ed;hz=ez/ed;sp=A.S.sp*.9}}
    else if(A.S.hostile&&d<(isNight?26:16)&&!inRing){hx=dx/d;hz=dz/d;sp=A.S.sp}
    else if(!A.S.hostile&&d<9){hx=-dx/d;hz=-dz/d;sp=A.S.sp*1.8}
    else{A.t-=dt;if(A.t<0){A.t=2+Math.random()*3;A.w=Math.random()*TAU;A.go=Math.random()<.5}if(A.go){hx=Math.sin(A.w);hz=Math.cos(A.w);sp=A.S.sp*.35}}
    const nx=A.x+hx*sp*dt,nz=A.z+hz*sp*dt;
    if(!blocked(nx,nz,.9)&&H(nx,nz)>.3&&Math.hypot(nx-FX,nz-FZ)>SAFE+1.2){A.x=nx;A.z=nz}else A.t=0;
    if(sp)A.o.g.rotation.y=lerpAng(A.o.g.rotation.y,Math.atan2(hx,hz),Math.min(1,dt*6));
    A.cd-=dt;if(A.S.hostile&&!A.pet&&d<2.2&&!inRing&&A.cd<=0){A.cd=1.2;hurt(A.S.dmg)}
    animAny(A.o,dt,sp,{atk:A.S.hostile&&d<3?1:0});lodBeast(A.o,d);
    A.o.g.position.set(A.x,H(A.x,A.z),A.z)}
  if(isNight&&spawnCd<=0&&animals.filter(a=>a.S.hostile).length<8){spawnCd=4;spawnAnimal(['wolf','wolf','bear','boar'][Math.random()*4|0],PL.x,PL.z,40,80)}
  spawnCd-=dt}
function tickPlayer(dt){
  const fx=-Math.sin(camYaw),fz=-Math.cos(camYaw),rx=Math.cos(camYaw),rz=-Math.sin(camYaw);
  let ix=(isDown('right')?1:0)-(isDown('left')?1:0)+(Math.hypot(...touchVec)>.15?touchVec[0]:0),iz=(isDown('back')?1:0)-(isDown('fwd')?1:0)+(Math.hypot(...touchVec)>.15?touchVec[1]:0);const moving=ix||iz;
  if(moving){const L=Math.hypot(ix,iz);ix/=L;iz/=L;camAuto=0}
  const dx=rx*ix+fx*-iz,dz=rz*ix+fz*-iz,sp=moving?(isDown('run')?7.5:4.2):0;
  if(moving){const nx=PL.x+dx*sp*dt,nz=PL.z+dz*sp*dt;
    if(!blocked(nx,nz,.45)&&Math.hypot(nx,nz)<R+40){PL.x=nx;PL.z=nz}else if(!blocked(nx,PL.z,.45))PL.x=nx;else if(!blocked(PL.x,nz,.45))PL.z=nz;
    PL.yaw=lerpAng(PL.yaw,Math.atan2(dx,dz),Math.min(1,dt*10))}
  const g=ground(PL.x,PL.z);
  if(wasTapped('jump')&&PL.on){PL.vy=6.2;PL.on=false}
  PL.vy-=24*dt;PL.y+=PL.vy*dt;if(PL.y<=g){PL.y=g;PL.vy=0;PL.on=true}else if(PL.y<=g+.05&&PL.vy<=0){PL.on=true}
  if(wasTapped('swing')){PH.sw=0;chop()}
  if(wasTapped('eat'))eat();if(wasTapped('use'))useAct();if(wasTapped('look'))camAuto=1;
  if(camAuto>0){camYaw=lerpAng(camYaw,PL.yaw+Math.PI,Math.min(1,dt*4));camAuto-=dt}
  PH.g.position.set(PL.x,PL.y,PL.z);PH.g.rotation.y=PL.yaw;PH.pose(dt,sp,{air:!PL.on});
  const cp=Math.cos(camPitch),dd=camDist*(PH.sw<1?.8:1);
  cam.position.set(PL.x+Math.sin(camYaw)*cp*dd,PL.y+2.2+Math.sin(camPitch)*dd,PL.z+Math.cos(camYaw)*cp*dd);
  cam.position.y=Math.max(cam.position.y,H(cam.position.x,cam.position.z)+1);cam.lookAt(PL.x,PL.y+1.5,PL.z)}
function survival(dt){const inRing=Math.hypot(PL.x-FX,PL.z-FZ)<SAFE;
  PL.hg=Math.max(0,PL.hg-dt*.32);PL.th=Math.max(0,PL.th-dt*.5);if(PL.hg<=0||PL.th<=0)hurt(dt*3);
  PL.hp=Math.min(100,PL.hp+dt*(inRing?8:.4));PL.hurtT=Math.max(0,PL.hurtT-dt)}
function hud(dt){hudT-=dt;if(hudT>0)return;hudT=.12;
  $('bh').style.width=PL.hp+'%';$('bg').style.width=PL.hg+'%';$('bt').style.width=PL.th+'%';$('wood').textContent=PL.wood;$('food').textContent=PL.food;
  $('hint').textContent=hintText();$('vig').style.opacity=Math.min(1,PL.hurtT*1.6)}
function update(dt){gameT+=dt;U.t.value=gameT;tt+=dt;setTime(tt,gameT);
  tickPlayer(dt);tickAnimals(dt);tickElements(dt);tickPuffs(dt);survival(dt);
  fireLight.intensity=40*(.85+Math.random()*.3);
  U.me.value.set(PL.x,PL.y,PL.z);U.camC.value.set(cam.position.x,cam.position.z);dome.position.copy(cam.position);aimShadow(PL.x,PL.y,PL.z);updateLOD(false)}
function draw(){if(window.__offscreen)return;post.render()}
function frame(){const now=performance.now()/1000,dt=Math.min(.05,now-lastT);lastT=now;
  if(wasTapped('menu')&&!capture)setPaused(!paused);
  if(wasTapped('hide'))document.body.classList.toggle('nohud');
  if(panelOpen==='map'){panelT-=dt;if(panelT<=0){panelT=.5;renderPanel()}}if(panelOpen==='bag'||panelOpen==='pets'){panelT-=dt;if(panelT<=0){panelT=.5;renderPanel()}}
  if(!paused&&!panelOpen&&!window.__still)update(dt);
  hud(dt);tapped.clear();draw();requestAnimationFrame(frame)}
// drag to look around, wheel to zoom
renderer.domElement.addEventListener('pointerdown',e=>{if(!paused&&!capture&&!panelOpen&&ptrs.size<2)drag={x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{if(!drag)return;camYaw-=(e.clientX-drag.x)*.006*sens;camPitch=clamp(camPitch+(e.clientY-drag.y)*.005*sens,.12,1.35);drag.x=e.clientX;drag.y=e.clientY;camAuto=0});
addEventListener('pointerup',()=>drag=null);addEventListener('pointercancel',()=>drag=null);
addEventListener('wheel',e=>{if(!paused)camDist=clamp(camDist+e.deltaY*.01,5,24)},{passive:true});
$('play').onclick=()=>{$('title').hidden=true;$('hud').hidden=false;$('hint').hidden=false};
for(let i=0;i<3;i++)spawnAnimal('deer',FX,FZ,30,200);for(let i=0;i<4;i++)spawnAnimal('rabbit',FX,FZ,30,200);spawnAnimal('fox',FX,FZ,40,200);spawnAnimal('goat',FX,FZ,40,200);spawnAnimal('cow',FX,FZ,60,220);for(let i=0;i<2;i++)spawnAnimal('boar',FX,FZ,50,220);spawnAnimal('bear',FX,FZ,70,240);
updateLOD(true);
$('load').style.opacity=0;setTimeout(()=>$('load').hidden=true,700);
frame();

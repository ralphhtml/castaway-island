/* ---------- elemental mobs: fire, water, ice, lightning, dust, and wind tornadoes ---------- */
const EL={
 fire:{c:[1,.42,.06],g:[1,.7,.2],e:1.7,sp:3.3,dmg:9,cd:1.1,hp:4,r:1.1,glow:'#ff7a1a',shape:'flame'},
 water:{c:[.12,.5,.95],g:[.6,.9,1],e:.45,sp:2.3,dmg:6,cd:1.3,hp:5,r:1.2,glow:'#3aa0ff',shape:'blob'},
 ice:{c:[.7,.94,1],g:[.95,1,1],e:.75,sp:2,dmg:7,cd:1.4,hp:6,r:1.2,glow:'#bdefff',shape:'spike'},
 lightning:{c:[1,.95,.35],g:[1,1,.9],e:2.4,sp:5,dmg:12,cd:1.6,hp:4,r:1,glow:'#fff27a',shape:'blob'},
 steam:{c:[.9,.93,.95],g:[1,1,1],e:.25,sp:2.2,dmg:4,cd:1.5,hp:3,r:1.3,glow:'#e8f4ff',shape:'cloud'},
 smoke:{c:[.22,.22,.24],g:[.42,.42,.44],e:.05,sp:2.5,dmg:5,cd:1.3,hp:4,r:1.4,glow:'#777777',shape:'cloud'},
 dust:{c:[.8,.66,.42],g:[.9,.75,.5],e:.12,sp:2.7,dmg:5,cd:1.2,hp:5,r:1.5,glow:'#d9b27a',shape:'cloud'}};
const hexOf=c=>new THREE.Color(...c).getHex();
const ELGEO={};
function elemGeo(k){if(ELGEO[k])return ELGEO[k];const S=EL[k],c=hexOf(S.c),g=hexOf(S.g);let p;
  if(S.shape==='flame')p=[[0,0,0,.1,0,.9,.1,.55,.38,c],[0,0,.5,0,0,1.5,0,.3,.05,g]];
  else if(S.shape==='spike')p=[[0,0,.5,0,0,1.1,0,.5,.42,c],[0,.35,.7,0,.85,1.2,0,.07,.02,c],[0,-.35,.7,0,-.8,1.1,0,.07,.02,c],[0,0,.7,.35,0,1.3,0,.07,.02,c],[0,0,.7,-.35,0,1.25,0,.07,.02,c],[0,0,1.2,0,0,1.6,0,.05,.01,g]];
  else if(S.shape==='cloud')p=[[0,0,.5,0,0,.5,0,.45,.45,c],[0,.4,.7,.3,.4,.6,.3,.35,.35,c],[0,-.4,.6,-.3,-.4,.7,-.2,.35,.35,c],[0,.1,.9,-.2,.2,.8,.2,.3,.3,g]];
  else p=[[0,0,.4,0,0,.8,0,.5,.45,c],[0,0,.9,0,0,1.25,0,.3,.25,g]];
  return ELGEO[k]=blob(p,{k:.22,cell:.07})}
const ELMAT={};
function elemMat(k){if(ELMAT[k])return ELMAT[k];const S=EL[k],m=new THREE.MeshStandardNodeMaterial({roughness:.35,metalness:0,transparent:k==='water'||k==='steam'||k==='smoke',opacity:k==='water'?.72:k==='steam'?.6:k==='smoke'?.8:1});
  const col=attribute('color','vec3');m.colorNode=col;m.emissiveNode=col.mul(S.e);return ELMAT[k]=m}
const GLOWTEX={};
function glowTex(k){if(GLOWTEX[k])return GLOWTEX[k];const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,EL[k].glow);g.addColorStop(.45,EL[k].glow+'55');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return GLOWTEX[k]=new THREE.CanvasTexture(c)}
const elems=[];let elemCd=3;
function tornado(){const g=new THREE.Group(),rings=[],m=new THREE.MeshStandardNodeMaterial({color:0xdfe9ef,transparent:true,opacity:.26,side:THREE.DoubleSide,depthWrite:false,roughness:.9});
  for(let i=0;i<10;i++){const r0=.25+i*.13,mm=new THREE.Mesh(new THREE.CylinderGeometry(r0*1.25,r0,.95,18,1,true),m);mm.position.y=.5+i*.9;g.add(mm);rings.push(mm)}
  const dust=new THREE.Mesh(new THREE.CylinderGeometry(2.6,1.3,1.4,22,1,true),new THREE.MeshStandardNodeMaterial({color:0xb8a27c,transparent:true,opacity:.45,side:THREE.DoubleSide,depthWrite:false}));dust.position.y=.5;g.add(dust);return{g,rings}}
function spawnElem(k,cx,cz,minD,maxD){if(k==='wind'){if(elems.filter(e=>e.k==='wind').length>=2)return;const a=Math.random()*TAU,d=minD+Math.random()*(maxD-minD),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,T=tornado();scene.add(T.g);elems.push({k:'wind',g:T.g,rings:T.rings,x,z,ang:Math.random()*TAU,life:40+Math.random()*25,cd:0,t:0,hp:1e9});return}
  const p=landPt(cx,cz,minD,maxD);if(!p)return;const S=EL[k],g=new THREE.Group(),m=new THREE.Mesh(elemGeo(k),elemMat(k));m.castShadow=true;g.add(m);
  const spr=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(k),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:.75}));spr.scale.setScalar(2.4);spr.position.y=.9;g.add(spr);
  scene.add(g);elems.push({k,g,spr,x:p[0],z:p[1],hp:S.hp,t:0,cd:0})}
function hitElems(){for(const E of elems){if(E.k==='wind'||E.hp<=0)continue;if(Math.hypot(E.x-PL.x,E.z-PL.z)>3.2)continue;E.hp-=1+(PL.wood>=5?1:0);if(E.hp<=0){PL.wood+=4;toast('Elemental defeated: +4 wood')}}}
function tickElements(dt){
  elemCd-=dt;const night=isNight;
  if(elemCd<=0){elemCd=night?4:8;if(elems.length<8){const r=Math.random();
    if(!night&&r<.22)spawnElem('wind',PL.x,PL.z,60,110);
    else spawnElem(['fire','water','ice','lightning','dust','steam','smoke'][Math.random()*7|0],PL.x,PL.z,40,100)}}
  for(let i=elems.length-1;i>=0;i--){const E=elems[i];E.t+=dt;
    if(E.k==='wind'){E.life-=dt;const dx=PL.x-E.x,dz=PL.z-E.z,d=Math.hypot(dx,dz)||.01;
      if(E.life<=0||d>150){scene.remove(E.g);elems.splice(i,1);continue}
      E.ang+=Math.sin(E.t*.23)*dt*.6;const sp=3.6;const nx=E.x+Math.cos(E.ang)*sp*dt,nz=E.z+Math.sin(E.ang)*sp*dt;if(H(nx,nz)>.2){E.x=nx;E.z=nz}else E.ang+=2;
      E.rings.forEach((r,j)=>r.rotation.y+=dt*(4+j*.35));E.g.position.set(E.x,H(E.x,E.z),E.z);E.cd-=dt;
      if(d<2.8&&E.cd<=0){E.cd=1.5;hurt(10);toast('A tornado threw you around!');PL.x+=dx/d*3.5;PL.z+=dz/d*3.5}
      continue}
    if(E.hp<=0){scene.remove(E.g);elems.splice(i,1);continue}
    const S=EL[E.k],dx=PL.x-E.x,dz=PL.z-E.z,d=Math.hypot(dx,dz)||.01,aggro=d<(night?26:15);
    let sp=0,hx=0,hz=0;if(aggro){hx=dx/d;hz=dz/d;sp=S.sp}else{E.wa=(E.wa??Math.random()*TAU)+dt*.2*Math.sin(E.t*.5);hx=Math.sin(E.wa);hz=Math.cos(E.wa);sp=S.sp*.25}
    if(d>110){scene.remove(E.g);elems.splice(i,1);continue}
    const nx=E.x+hx*sp*dt,nz=E.z+hz*sp*dt;if(!blocked(nx,nz,.9)&&H(nx,nz)>-.5){E.x=nx;E.z=nz}
    E.cd-=dt;if(aggro&&d<S.r+1.2&&E.cd<=0&&!(Math.hypot(FX-PL.x,FZ-PL.z)<SAFE)){E.cd=S.cd;hurt(S.dmg);toast(E.k==='fire'?'Burned!':E.k==='lightning'?'Struck by lightning!':E.k==='ice'?'Frozen hit!':E.k==='water'?'Soaked!':'Dust cloud!')}
    const bob=Math.sin(E.t*3)*.12+.3;E.g.position.set(E.x,H(E.x,E.z)+bob,E.z);E.g.rotation.y=Math.atan2(hx,hz);
    if(E.spr)E.spr.scale.setScalar(2.2+Math.sin(E.t*6)*.35);
    if(E.k==='lightning')E.g.children[0].material.emissiveIntensity=1+(Math.random()<.06?4:0)}
}
/* ---------- a flowing stream from the first pond down to the sea ---------- */
(()=>{const P=ponds[0];if(!P)return;let x=P[0],z=P[1],a=Math.atan2(z,x);const pts=[[x,z]];
  for(let i=0;i<90;i++){a+=Math.sin(i*.35)*.09;x+=Math.cos(a)*1.1;z+=Math.sin(a)*1.1;pts.push([x,z]);if(H(x,z)<.25&&i>8)break}
  const n=pts.length,pos=[],uv_=[],idx=[],W=1.3;
  for(let i=0;i<n;i++){const[x0,z0]=pts[i],[x2,z2]=pts[Math.min(n-1,i+1)],[x1,z1]=pts[Math.max(0,i-1)];let tx=x2-x1,tz=z2-z1;const L=Math.hypot(tx,tz)||1;tx/=L;tz/=L;const w=W*(.6+.4*Math.min(i,8)/8);
    for(const s of[-1,1]){const px=x0-tz*w*s,pz=z0+tx*w*s;pos.push(px,Math.max(H(px,pz),H(x0,z0))+.07,pz);uv_.push(s<0?0:1,i/6)}}
  for(let i=0;i<n-1;i++){const q=i*2;idx.push(q,q+1,q+2,q+1,q+3,q+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv_,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.MeshStandardNodeMaterial({color:0x2a7fb0,roughness:.08,metalness:0,transparent:true,opacity:.78,side:THREE.DoubleSide});
  const ft=N4(uv().mul(vec2(2,6)).add(vec2(0,U.t.mul(-.9)))).x;m.colorNode=mix(vec3(.12,.45,.62),vec3(.5,.85,.95),ft.mul(.6));m.emissiveNode=vec3(.02,.06,.08);
  const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;scene.add(mesh)})();
/* ---------- smoke and steam puffs rising from fire, dust, steam and smoke elementals ---------- */
const PUFF=[],puffTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const puffPool=[];for(let i=0;i<90;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex,color:0x555555,transparent:true,depthWrite:false,opacity:0}));s.visible=false;scene.add(s);puffPool.push(s)}
let puffCd=0;
function emitPuff(x,y,z,col,big){const s=puffPool.find(q=>!q.visible);if(!s)return;s.visible=true;s.material.color.setHex(col);s.position.set(x,y,z);PUFF.push({s,t:0,life:big?3.2:2.2,vy:.7+Math.random()*.6,drift:Math.random()*TAU,sc:big?1.4:.9})}
function tickPuffs(dt){puffCd-=dt;if(puffCd<=0){puffCd=.09;for(const E of elems){if(E.k==='fire')emitPuff(E.x+(Math.random()-.5)*.6,H(E.x,E.z)+1.4,E.z+(Math.random()-.5)*.6,0x444444,false);else if(E.k==='dust')emitPuff(E.x,H(E.x,E.z)+.8,E.z,0x9a8560,true);else if(E.k==='steam')emitPuff(E.x,H(E.x,E.z)+1.4,E.z,0xeef4f8,true);else if(E.k==='smoke')emitPuff(E.x,H(E.x,E.z)+1.5,E.z,0x333333,true)}}
  for(let i=PUFF.length-1;i>=0;i--){const p=PUFF[i];p.t+=dt;const f=p.t/p.life;if(f>=1){p.s.visible=false;PUFF.splice(i,1);continue}
    p.s.position.y+=p.vy*dt;p.drift+=dt;p.s.position.x+=Math.sin(p.drift)*.25*dt;p.s.scale.setScalar(p.sc*(.6+f*2.2));p.s.material.opacity=(1-f)*.45*(f<.1?f*10:1)}}

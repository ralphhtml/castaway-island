/* ---------- phones and tablets: stick, action buttons, map, bag, pets and settings ---------- */
const TOUCH=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window||/[?&]touch=1/.test(location.search);
document.body.classList.add('intitle');if(TOUCH)document.body.classList.add('touch');
let touchVec=[0,0],petFollow=true,panelOpen=null,panelT=0;
const mk=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};
function tbtn(id,label,cls,onDown){const b=mk('button','tb '+(cls||''),label);
  const dn=e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);b.classList.add('on');if(onDown)onDown();else{held.add('T:'+id);tapped.add('T:'+id)}};
  const up=()=>{b.classList.remove('on');if(!onDown)held.delete('T:'+id)};
  b.addEventListener('pointerdown',dn);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);return b}
/* top bar: always there once you are in the world */
const tops=mk('div','tops game');
tops.append(tbtn('map','Map','',()=>openPanel('map')),tbtn('bag','Bag','',()=>openPanel('bag')),tbtn('pets','Pets','',()=>openPanel('pets')),tbtn('menu','Settings','gold',()=>setPaused(!paused)));
document.body.append(tops);
/* action buttons and stick: touch devices */
const tbs=mk('div','tbs game');
for(const[id,label]of[['jump','Jump'],['run','Run'],['swing','Swing'],['eat','Eat'],['use','Use'],['look','Look']])tbs.append(tbtn(id,label));
const joy=mk('div','joy game'),knob=mk('i','knob');joy.append(knob);
let jid=null,jc={x:0,y:0};
function joyMove(e){const r=joy.getBoundingClientRect(),R=r.width/2;let dx=e.clientX-jc.x,dy=e.clientY-jc.y;const d=Math.hypot(dx,dy),k=d>R?R/d:1;dx*=k;dy*=k;knob.style.transform=`translate(${dx}px,${dy}px)`;touchVec=[dx/R,dy/R]}
joy.addEventListener('pointerdown',e=>{jid=e.pointerId;joy.setPointerCapture(e.pointerId);const r=joy.getBoundingClientRect();jc={x:r.left+r.width/2,y:r.top+r.height/2};joyMove(e)});
joy.addEventListener('pointermove',e=>{if(e.pointerId===jid)joyMove(e)});
const joyEnd=e=>{if(e.pointerId!==jid)return;jid=null;touchVec=[0,0];knob.style.transform=''};
joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
if(TOUCH)document.body.append(joy,tbs);
/* two-finger pinch zooms the camera */
const ptrs=new Map();let pinch0=0;const pd=()=>{const[a,b]=[...ptrs.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1};
renderer.domElement.addEventListener('pointerdown',e=>{ptrs.set(e.pointerId,e);if(ptrs.size===2){pinch0=pd();drag=null}});
addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,e);if(ptrs.size===2){const d=pd();camDist=clamp(camDist*pinch0/d,5,24);pinch0=d}});
const ptrEnd=e=>ptrs.delete(e.pointerId);addEventListener('pointerup',ptrEnd);addEventListener('pointercancel',ptrEnd);
/* panels: map, bag, pets */
const panel=mk('div','panel');panel.hidden=true;const card=mk('div','card');const ph=mk('div','ph');const pt=mk('h2','',''),px=mk('button','x','×');px.setAttribute('aria-label','Close');px.onclick=()=>closePanel();ph.append(pt,px);
const pb=mk('div','pb');card.append(ph,pb);panel.append(card);document.body.append(panel);
let mapImg=null;
function mapBase(){if(mapImg)return mapImg;const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),im=x.createImageData(S,S);
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const h=H((i/S*2-1)*R,(j/S*2-1)*R),o=(j*S+i)*4;let r,g,b;
    if(h<.4){r=30;g=90;b=130}else if(h<6){r=214;g=196;b=140}else if(h<18){r=70;g=130;b=60}else{r=40;g=95;b=45}
    im.data[o]=r;im.data[o+1]=g;im.data[o+2]=b;im.data[o+3]=255}
  x.putImageData(im,0,0);return mapImg=c}
function drawMap(c){const x=c.getContext('2d'),S=c.width,p=n=>(n/R*.5+.5)*S;x.drawImage(mapBase(),0,0,S,S);
  const dot=(wx,wz,col,rad)=>{x.fillStyle=col;x.beginPath();x.arc(p(wx),p(wz),rad,0,TAU);x.fill()};
  for(const q of cabins)dot(q.x,q.z,'#f4efd9',4);dot(FX,FZ,'#f2d27a',4);
  for(const a of animals){if(a.pet)dot(a.x,a.z,'#7fd38f',3);else if(a.S.hostile)dot(a.x,a.z,'#ff6b5a',2.5)}
  for(const E of elems)if(E.k!=='wind')dot(E.x,E.z,'#ffb14d',2.5);
  dot(PL.x,PL.z,'#ffffff',5);x.strokeStyle='#d9a93b';x.lineWidth=2;x.beginPath();x.arc(p(PL.x),p(PL.z),9,0,TAU);x.stroke()}
const row=(a,b)=>{const r=mk('div','prow');r.append(mk('span','',a),mk('b','',b));return r};
function renderPanel(){if(!panelOpen)return;pb.textContent='';
  if(panelOpen==='map'){pt.textContent='Map';const c=mk('canvas','mapc');c.width=c.height=360;pb.append(c);drawMap(c);pb.append(mk('p','hintp','White dot is you. Red: hostile animals. Green: pets. Orange: elementals.'))}
  else if(panelOpen==='bag'){pt.textContent='Bag';pb.append(row('Wood',PL.wood),row('Food',PL.food),row('Health',Math.round(PL.hp)+'%'),row('Hunger',Math.round(PL.hg)+'%'),row('Water',Math.round(PL.th)+'%'),row('Pets',animals.filter(a=>a.pet).length));pb.append(mk('p','hintp','Chop trees with Swing. Eat food when you are hungry. Open chests at the cabins with Use.'))}
  else{pt.textContent='Pets';const n=animals.filter(a=>a.pet).length;pb.append(row('Tamed animals',n));
    const b=mk('button','main',petFollow?'Pets follow you: on':'Pets follow you: off');b.onclick=()=>{petFollow=!petFollow;renderPanel()};pb.append(b);
    pb.append(mk('p','hintp','Stand next to a calm animal and press Use to tame it. It costs 1 food.'))}}
function openPanel(k){panelOpen=k;panel.hidden=false;panelT=0;document.body.classList.add('paused');renderPanel()}
function closePanel(){panelOpen=null;panel.hidden=true;document.body.classList.toggle('paused',paused)}
$('play').addEventListener('click',()=>document.body.classList.remove('intitle'));

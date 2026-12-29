/* ---------- controls: every action has its own list of keys or mouse buttons; set them in Settings ---------- */
const ACTIONS=[
  ['fwd','Walk forward',['KeyW','ArrowUp']],['back','Walk back',['KeyS','ArrowDown']],['left','Walk left',['KeyA','ArrowLeft']],['right','Walk right',['KeyD','ArrowRight']],
  ['run','Run',['ShiftLeft']],['jump','Jump',['Space']],['swing','Swing axe / strike',['Mouse0','KeyE']],['eat','Eat or drink',['KeyQ']],
  ['use','Open chests and use things',['KeyF']],['look','Camera behind you',['KeyC']],['hide','Hide the HUD',['KeyH']],['menu','Settings',['Escape']]];
const DEF_BIND=Object.fromEntries(ACTIONS.map(a=>[a[0],a[2].slice()]));
let BIND=(()=>{try{const s=JSON.parse(store.get('castawayKeys','null'));if(s&&typeof s==='object'){const o={};for(const[id]of ACTIONS)o[id]=Array.isArray(s[id])?s[id].filter(k=>typeof k==='string'&&k.length<24).slice(0,6):DEF_BIND[id].slice();return o}}catch(e){}return JSON.parse(JSON.stringify(DEF_BIND))})();
const saveBind=()=>store.set('castawayKeys',JSON.stringify(BIND));
const held=new Set(),tapped=new Set();
const LABEL={ArrowUp:'Up',ArrowDown:'Down',ArrowLeft:'Left',ArrowRight:'Right',Space:'Space',ShiftLeft:'Left Shift',ShiftRight:'Right Shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl',AltLeft:'Left Alt',AltRight:'Right Alt',Escape:'Esc',Enter:'Enter',Tab:'Tab',Backspace:'Backspace',Mouse0:'Left click',Mouse1:'Middle click',Mouse2:'Right click',Mouse3:'Mouse 4',Mouse4:'Mouse 5'};
const keyLabel=c=>LABEL[c]||c.replace(/^Key/,'').replace(/^Digit/,'').replace(/^Numpad/,'Num ');
const isDown=id=>BIND[id].some(c=>held.has(c))||held.has('T:'+id);
const wasTapped=id=>BIND[id].some(c=>tapped.has(c))||tapped.has('T:'+id);
let capture=null,paused=false;
function toast(t){const e=$('toast');e.textContent=t;e.style.opacity=1;clearTimeout(toast.i);toast.i=setTimeout(()=>e.style.opacity=0,2600)}
function setBind(code){const{id,slot}=capture;capture=null;
  if(code==='Backspace'&&slot!=null){BIND[id].splice(slot,1);saveBind();renderMenu();return}
  for(const[a]of ACTIONS)BIND[a]=BIND[a].filter(c=>c!==code||a===id);
  const L=BIND[id];if(slot==null){if(!L.includes(code))L.push(code)}else L[slot]=code;
  BIND[id]=[...new Set(L)].slice(0,6);saveBind();toast(keyLabel(code)+' is now '+ACTIONS.find(a=>a[0]===id)[1].toLowerCase());renderMenu()}
function cancelCapture(){capture=null;renderMenu()}
addEventListener('keydown',e=>{
  if(capture){e.preventDefault();if(e.code==='Escape'){cancelCapture();return}setBind(e.code);return}
  if(e.target.tagName==='INPUT')return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  if(!held.has(e.code)&&!e.repeat)tapped.add(e.code);held.add(e.code)});
addEventListener('keyup',e=>held.delete(e.code));
addEventListener('blur',()=>{held.clear()});
addEventListener('pointerdown',e=>{
  const code='Mouse'+e.button;
  if(capture){if(e.target.closest('#menu')||true){e.preventDefault();setBind(code)}return}
  if(e.target.closest('#menu,#title'))return;if(e.pointerType!=='mouse')return;
  if(!held.has(code))tapped.add(code);held.add(code)});
addEventListener('pointerup',e=>held.delete('Mouse'+e.button));
function setPaused(p){paused=p;$('menu').hidden=!p;document.body.classList.toggle('paused',p||!!panelOpen);if(p)renderMenu();else capture=null}
function el(t,c,txt){const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e}
function hintText(){if(TOUCH)return 'Drag the stick to walk. Buttons on the right act. Pinch to zoom.';const k=id=>BIND[id].length?keyLabel(BIND[id][0]):'unbound';return k('swing')+' swing  ·  '+k('eat')+' eat  ·  '+k('use')+' use  ·  '+k('menu')+' settings'}
function renderMenu(){
  const m=$('menu');m.textContent='';const card=el('div','card');m.append(card);
  card.append(el('h2','','Settings'));
  card.append(el('p','sub',capture?'Press a key or mouse button now. Esc cancels. Backspace clears this slot.':'Click a key to change it, or add more. Any key or mouse button works. Assigning a key that another action uses moves it.'));
  for(const[id,name]of ACTIONS){const row=el('div','row');row.append(el('span','nm',name));const chips=el('div','chips');
    BIND[id].forEach((c,i)=>{const waiting=capture&&capture.id===id&&capture.slot===i;const b=el('button','chip'+(waiting?' wait':''),waiting?'Press a key…':keyLabel(c));b.onclick=()=>{capture={id,slot:i};renderMenu()};
      const x=el('button','x','×');x.title='Remove this key';x.onclick=()=>{BIND[id].splice(i,1);saveBind();renderMenu()};const w=el('span','cw');w.append(b,x);chips.append(w)});
    const addWait=capture&&capture.id===id&&capture.slot==null;const add=el('button','chip add',addWait?'Press a key…':'+ Add key');add.onclick=()=>{capture={id,slot:null};renderMenu()};chips.append(add);row.append(chips);card.append(row)}
  const s=el('div','row');s.append(el('span','nm','Mouse look speed'));const r=el('input');r.type='range';r.min='.3';r.max='2.5';r.step='.05';r.value=sens;r.oninput=()=>{sens=+r.value;store.set('castawaySens',String(sens))};s.append(r);card.append(s);
  const q=el('div','row');q.append(el('span','nm','Graphics'));const qc=el('div','chips');
  for(const k of['lite','medium','high','ultra']){const b=el('button','chip'+(k===qName?' on':''),QUAL[k].name);b.onclick=()=>{if(k!==qName){store.set('castawayQuality',k);toast('Graphics set to '+QUAL[k].name+'. Reloading');setTimeout(()=>location.reload(),700)}};qc.append(b)}
  q.append(qc);card.append(q);
  const f=el('div','foot');const rs=el('button','ghost','Reset controls');rs.onclick=()=>{BIND=JSON.parse(JSON.stringify(DEF_BIND));saveBind();renderMenu();toast('Controls reset')};
  const dn=el('button','main','Done');dn.onclick=()=>setPaused(false);f.append(rs,dn);card.append(f)}
let sens=+store.get('castawaySens','1')||1;

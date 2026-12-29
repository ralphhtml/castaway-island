import * as THREE from 'three/webgpu';
import {Fn,If,Discard,uniform,attribute,texture,uv,vec2,vec3,vec4,float,mix,smoothstep,saturate,sin,cos,atan,fract,floor,abs,max,min,pow,exp,dot,cross,normalize,length,reflect,step,sqrt,
  positionLocal,positionWorld,positionGeometry,normalLocal,normalWorld,normalGeometry,cameraPosition,cameraViewMatrix,instanceIndex,hash,varying,transformNormalToView,screenUV,screenSize,pass,renderOutput,frontFacing,fog,normalView,select} from 'three/tsl';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import {ao} from 'three/addons/tsl/display/GTAONode.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- helpers ---------- */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const TAU=Math.PI*2,V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rand=rng(20260613);            // the world seed: every player gets the same island
const Q=new URLSearchParams(location.search);
const touch=matchMedia('(pointer:coarse)').matches;
const store={get(k,d){try{return localStorage.getItem(k)??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

/* ---------- quality ---------- */
const QUAL={lite:{name:'Lite',dpr:.65,grass:3000,gr:14,shadow:1024,near:12,mid:34,msaa:0,ao:0,shells:4,under:18},
  low:{name:'Low',dpr:.8,grass:9000,gr:20,shadow:1024,near:18,mid:48,msaa:4,ao:0,shells:4,under:26},
  medium:{name:'Medium',dpr:1,grass:26000,gr:28,shadow:2048,near:26,mid:70,msaa:4,ao:0,shells:7,under:38},
  high:{name:'High',dpr:1.35,grass:60000,gr:38,shadow:2048,near:36,mid:95,msaa:4,ao:0,shells:10,under:52},
  ultra:{name:'Ultra',dpr:1.75,grass:110000,gr:48,shadow:4096,near:46,mid:120,msaa:4,ao:1,shells:14,under:64}};
let qName=Q.get('q')||store.get('castawayQuality',null);if(!QUAL[qName])qName=touch?'low':'high';
const G=QUAL[qName];

/* ---------- packed assets ---------- */
const b64=id=>{const s=atob($(id).textContent.trim()),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
const GEO=JSON.parse($('geo-json').textContent),geoBin=b64('geo-bin').buffer;
const progress=(p,t)=>{$('lbar').style.width=p*100+'%';if(t)$('ltxt').textContent=t};
const breathe=()=>new Promise(r=>setTimeout(r,0));
function geo(name){const m=GEO[name],P=new Uint16Array(geoBin,m.P,m.n*4),N=new Int8Array(geoBin,m.N,m.n*4),U=new Uint16Array(geoBin,m.U,m.n*2);
  const p=new Float32Array(m.n*3),n=new Float32Array(m.n*3),u=new Float32Array(m.n*2),a=new Float32Array(m.n);
  for(let i=0;i<m.n;i++){for(let k=0;k<3;k++){p[i*3+k]=m.a[k]+P[i*4+k]/65535*(m.b[k]-m.a[k]);n[i*3+k]=N[i*4+k]/127}a[i]=N[i*4+3]/127;for(let k=0;k<2;k++)u[i*2+k]=m.u0[k]+U[i*2+k]/65535*(m.u1[k]-m.u0[k])}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));g.setAttribute('ao',new THREE.BufferAttribute(a,1));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(geoBin,m.I,m.i).slice(),1));
  if(m.J){g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(new Uint8Array(geoBin,m.J,m.n*4)),4));const w=new Float32Array(m.n*4),s=new Uint8Array(geoBin,m.W,m.n*4);for(let i=0;i<w.length;i++)w[i]=s[i]/255;g.setAttribute('skinWeight',new THREE.BufferAttribute(w,4))}
  return g}
const TX={};
async function loadTextures(aniso){const els=[...document.querySelectorAll('script[data-tex]')];let done=0;
  await Promise.all(els.map(async el=>{const n=el.dataset.tex,im=new Image();im.src='data:image/webp;base64,'+el.textContent.trim();await im.decode();
    const bmp=await createImageBitmap(im,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
    const t=new THREE.Texture(bmp);t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;t.colorSpace=n.endsWith('_n')?THREE.NoColorSpace:THREE.SRGBColorSpace;t.needsUpdate=true;TX[n]=t;el.remove();progress(.05+.4*++done/els.length,'Unpacking the island')}))}

/* ---------- noise ---------- */
const perm=(()=>{const r=rng(99),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=r()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}return new Uint8Array([...p,...p])})();
const G2=[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]];
function noise(x,y,per=256){const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10),m=a=>((a%per)+per)%per&255;
  const g=(i,j)=>{const h=G2[perm[perm[m(X+i)]+m(Y+j)]&7];return h[0]*(fx-i)+h[1]*(fy-j)};return lerp(lerp(g(0,0),g(1,0),u),lerp(g(0,1),g(1,1),u),v)*1.5}
const fbm=(x,y,o=4,per=256)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*noise(x,y,per);x=x*2+17;y=y*2+31;a*=.5;per=Math.min(256,per*2)}return s};

/* ---------- island layout (metres) ---------- */
const SIZE=920,GN=512,CELL=SIZE/(GN-1),R=400,FX=22,FZ=10,SAFE=8;
const ponds=[[-46,38,15],[96,-74,19],[-150,-150,16]];
const coastR=a=>R+fbm(Math.cos(a)*2.2+9,Math.sin(a)*2.2+5,4)*95;
function h0(x,z){const d=Math.hypot(x,z),e=coastR(Math.atan2(z,x))-d;let h;
  if(e<0)h=Math.max(-16,-.12*-e-1.1*(1-Math.exp(e*.05)));else{const b=sstep(18,95,e);h=2.1*(1-Math.exp(-e*.045))+b*(3+fbm(x*.011,z*.011,4)*13)+b*fbm(x*.05+7,z*.05,3)*2.2;
    const m=Math.hypot(x+150,z+60);h+=b*46*Math.exp(-m*m/(2*62*62))*(1+.5*fbm(x*.02,z*.02,4));if(e>12)h=Math.max(h,1.1)}
  for(const[px,pz,r]of ponds){const q=Math.hypot(x-px,z-pz)+fbm(x*.08,z*.08,2)*5;h=lerp(-1.5,h,sstep(r*.35,r*1.9,q))}
  return h}
const flats=[[FX,FZ,17,34,0]];flats[0][4]=clamp(h0(FX,FZ),2.6,6);
const cabins=[];
for(let t=0;cabins.length<14&&t<4000;t++){const a=rand()*TAU,d=45+rand()*310,x=Math.cos(a)*d,z=Math.sin(a)*d,y=h0(x,z);
  if(y<1.8||y>14||Math.hypot(x-FX,z-FZ)<42||cabins.some(c=>Math.hypot(x-c.x,z-c.z)<48)||ponds.some(p=>Math.hypot(x-p[0],z-p[1])<p[2]+16))continue;
  const s=Math.hypot(h0(x+3,z)-y,h0(x,z+3)-y)/3;if(s>.16)continue;cabins.push({x,z,y,r:rand()*TAU,v:cabins.length%3,open:0});flats.push([x,z,6,15,y])}
const hgt=new Float32Array(GN*GN);
for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const x=i*CELL-SIZE/2,z=j*CELL-SIZE/2;let h=h0(x,z);for(const f of flats){const d=Math.hypot(x-f[0],z-f[1]);if(d<f[3])h=lerp(f[4],h,sstep(f[2],f[3],d))}hgt[j*GN+i]=h}
// exact height of the rendered triangles
function H(x,z){const u=clamp((x+SIZE/2)/CELL,0,GN-1.001),v=clamp((z+SIZE/2)/CELL,0,GN-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*GN+i,h00=hgt[k],h10=hgt[k+1],h01=hgt[k+GN],h11=hgt[k+GN+1];
  return a+b<1?h00+(h10-h00)*a+(h01-h00)*b:h11+(h01-h11)*(1-a)+(h10-h11)*(1-b)}
const slope=(x,z)=>Math.hypot(H(x+1.5,z)-H(x-1.5,z),H(x,z+1.5)-H(x,z-1.5))/3;
const toLocal=(c,x,z)=>{const s=Math.sin(c.r),k=Math.cos(c.r),dx=x-c.x,dz=z-c.z;return[dx*k-dz*s,dx*s+dz*k]},toWorld=(c,x,z)=>{const s=Math.sin(c.r),k=Math.cos(c.r);return[c.x+x*k+z*s,c.z-x*s+z*k]};
const FLOOR=.32;
function ground(x,z){const h=H(x,z);for(const c of cabins)if(Math.abs(x-c.x)<6&&Math.abs(z-c.z)<6){const[a,b]=toLocal(c,x,z);if(Math.abs(a)<3.6&&Math.abs(b)<3.1)return Math.max(h,c.y+FLOOR);if(Math.abs(a)<.9&&b>0&&b<3.9)return Math.max(h,c.y+.16)}return h}
const HELI={x:FX+15,z:FZ-6};HELI.y=H(HELI.x,HELI.z);
const BENCH={x:FX-5.2,z:FZ+2.6};
/* things you bump into: a coarse grid of circles */
const solid=new Map(),sk=(x,z)=>(x>>3)+','+(z>>3);
const addSolid=(x,z,r)=>{const o={x,z,r},k=sk(x,z);(solid.get(k)||solid.set(k,[]).get(k)).push(o);return o};

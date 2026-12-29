/* ---------- renderer ---------- */
const renderer=new THREE.WebGPURenderer({antialias:false,powerPreference:'high-performance',forceWebGL:Q.has('webgl')});
await renderer.init();
const isGPU=renderer.backend.isWebGPUBackend===true;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);renderer.domElement.id='view';
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.08,4000);
progress(.03,'Unpacking the island');
await loadTextures(touch?4:8);

/* ---------- shared uniforms ---------- */
const U={t:uniform(0),sun:uniform(V3(0,1,0)),sunCol:uniform(new THREE.Color(1,1,1)),moon:uniform(V3(0,-1,0)),zen:uniform(new THREE.Color()),hor:uniform(new THREE.Color()),glow:uniform(new THREE.Color()),night:uniform(0),
  key:uniform(new THREE.Color()),keyDir:uniform(V3(0,1,0)),wind:uniform(1),me:uniform(V3()),camC:uniform(new THREE.Vector2()),fogD:uniform(.00075),ring:uniform(0),fire:uniform(1)};
const camp2=vec2(FX,FZ);
/* tiling noise: four independent fbm channels */
const NS=256,nd=new Uint8Array(NS*NS*4);
for(let j=0;j<NS;j++)for(let i=0;i<NS;i++)for(let c=0;c<4;c++){const f=[4,8,16,32][c]/NS;nd[(j*NS+i)*4+c]=clamp(fbm(i*f+c*0,j*f+0,5-(c>1),[4,8,16,32][c])*.5*1.25+.5,0,1)*255}
const nTex=new THREE.DataTexture(nd,NS,NS);nTex.wrapS=nTex.wrapT=THREE.RepeatWrapping;nTex.magFilter=THREE.LinearFilter;nTex.minFilter=THREE.LinearMipmapLinearFilter;nTex.generateMipmaps=true;nTex.needsUpdate=true;
const N4=(p)=>texture(nTex,p);
/* world map: height, canopy, clearing mask, grass mask */
const wd=new Uint16Array(GN*GN*4),half=THREE.DataUtils.toHalfFloat;
const wTex=new THREE.DataTexture(wd,GN,GN,THREE.RGBAFormat,THREE.HalfFloatType);wTex.magFilter=wTex.minFilter=THREE.LinearFilter;
const wUV=p=>p.add(SIZE/2).div(CELL).add(.5).div(GN);
const world=(p,lv)=>{const t=texture(wTex,wUV(p));return lv?t.level(0):t};

/* ---------- sky ---------- */
const skyBase=Fn(([d])=>{const y=max(d.y,0),g=pow(y,.42),s=max(dot(d,U.sun),0);
  let c=mix(U.hor,U.zen,g);c=c.add(U.glow.mul(pow(s,6).mul(.35).add(pow(s,48).mul(.6))).mul(exp(y.mul(-1.6))));
  const m=max(dot(d,U.moon),0);return c.add(vec3(.16,.2,.3).mul(pow(m,24)).mul(U.night).mul(.5))});
const skyFull=Fn(([dir])=>{const d=normalize(dir),up=max(d.y,0);let c=skyBase(d).toVar();
  const s=dot(d,U.sun);
  // stars and moon
  const sp=d.mul(210),cell=floor(sp),h=hash(cell.x.add(cell.y.mul(157)).add(cell.z.mul(1131)).add(9e4)),f=length(fract(sp).sub(.5));
  c.addAssign(vec3(.9,.95,1).mul(step(.9965,h)).mul(smoothstep(.42,.05,f)).mul(U.night).mul(hash(cell.x.add(cell.z).add(5e4)).mul(1.4).add(.25)).mul(smoothstep(.02,.25,d.y)));
  const m=dot(d,U.moon),mo=smoothstep(.99955,.99965,m);
  c.addAssign(vec3(1,.96,.86).mul(mo).mul(N4(d.xy.mul(14)).x.mul(.9).add(.5)).mul(U.night).mul(1.7));
  c.addAssign(U.sunCol.mul(smoothstep(.99962,.99985,s)).mul(22).mul(step(0,d.y)));
  // two cloud decks lit from the sun side
  const p=d.xz.div(up.add(.09)).mul(.055),w=vec2(U.t.mul(.00075),U.t.mul(.0003));
  const den=q=>N4(q).x.mul(.62).add(N4(q.mul(2.7).add(.3)).y.mul(.28)).add(N4(q.mul(7.1)).z.mul(.14));
  const n=den(p.add(w)),a=smoothstep(.5,.72,n),l=saturate(n.sub(den(p.add(w).add(U.keyDir.xz.mul(.022)))).mul(3.4).add(.55));
  const lit=mix(U.zen.mul(.5).add(U.hor.mul(.35)),U.sunCol.mul(1.15).add(U.hor.mul(.25)),l).add(U.glow.mul(pow(max(s,0),10)).mul(.9)).mul(mix(1,.12,U.night)).add(vec3(.012,.016,.026).mul(U.night));
  c.assign(mix(c,lit,a.mul(smoothstep(.015,.22,d.y)).mul(.93)));
  return max(c,0)});
const domeMat=new THREE.MeshBasicNodeMaterial({side:THREE.BackSide,depthWrite:false,fog:false});
domeMat.colorNode=skyFull(positionLocal);
const dome=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),domeMat);dome.scale.setScalar(3200);dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome);
const envScene=new THREE.Scene(),envMat=new THREE.MeshBasicNodeMaterial({side:THREE.BackSide,fog:false});
envMat.colorNode=Fn(()=>{const d=normalize(positionLocal),g=vec3(.10,.115,.05).mul(U.hor).mul(1.1);return mix(g,skyFull(d).min(6),smoothstep(-.06,.05,d.y))})();
envScene.add(new THREE.Mesh(new THREE.SphereGeometry(5,32,16),envMat));
const pmrem=new THREE.PMREMGenerator(renderer);let envRT=null;
function bakeEnv(){envRT=pmrem.fromScene(envScene,0,.1,20,{size:128,renderTarget:envRT});if(scene.environment!==envRT.texture)scene.environment=envRT.texture}

/* aerial perspective: haze takes the colour of the sky behind it */
{const v=positionWorld.sub(cameraPosition),l=length(v),d=v.div(l),hz=exp(max(positionWorld.y,0).mul(-.022));
 const f=float(1).sub(exp(l.mul(U.fogD).mul(hz.mul(.8).add(.2)).negate())).mul(.96);
 scene.fogNode=fog(skyBase(normalize(vec3(d.x,abs(d.y).mul(.4).add(.02),d.z))),f)}

/* ---------- lights ---------- */
const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(G.shadow,G.shadow);
const SR=touch?26:40;Object.assign(sun.shadow.camera,{left:-SR,right:SR,top:SR,bottom:-SR,near:1,far:240});sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;sun.shadow.radius=2.2;scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight(0xbfd8ff,0x5a5a34,.15);scene.add(hemi);
const fireLight=new THREE.PointLight(0xff8a3a,40,34,1.9);fireLight.position.set(FX,H(FX,FZ)+1.1,FZ);scene.add(fireLight);
const torch=new THREE.PointLight(0xffd9a0,0,26,1.8);scene.add(torch);

/* ---------- material helpers ---------- */
const unpackN=t=>{const x=t.x.mul(2).sub(1),y=t.y.mul(2).sub(1);return vec3(x,y,sqrt(saturate(float(1).sub(x.mul(x)).sub(y.mul(y)))))};
import {normalMap} from 'three/tsl';
function scan(name,o={}){const m=new THREE.MeshStandardNodeMaterial({metalness:0,...(o.p||{})});const k=o.rep||1,uvn=uv().mul(k),t=texture(TX[name],uvn),n=texture(TX[name+'_n'],uvn);
  m.colorNode=o.col?o.col(t):t.rgb;m.roughnessNode=o.rough!==undefined?float(o.rough):n.z.mul(.85).add(.12);m.normalNode=normalMap(vec3(n.xy,unpackN(n).z.mul(.5).add(.5)),vec2(o.ns||1));if(o.metal)m.metalnessNode=o.metal(t);return m}
const solidMat=(c,r=.7,o={})=>new THREE.MeshStandardNodeMaterial({color:c,roughness:r,...o});
const mesh=(g,m,o={})=>{const q=new THREE.Mesh(g,m);q.castShadow=o.cast!==false;q.receiveShadow=true;return q};

function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,2)*G.dpr/Math.max(1,Math.min(devicePixelRatio,2)));renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

/* ---------- trees are placed first so the ground knows where their shade falls ---------- */
progress(.48,'Planting the jungle');await breathe();
const trees=[],canopy=new Float32Array(GN*GN),clearM=new Float32Array(GN*GN);
const splat=(A,x,z,r,k)=>{const ci=(x+SIZE/2)/CELL,cj=(z+SIZE/2)/CELL,q=r/CELL;for(let j=Math.max(0,cj-q|0);j<=Math.min(GN-1,cj+q+1);j++)for(let i=Math.max(0,ci-q|0);i<=Math.min(GN-1,ci+q+1);i++){const d=Math.hypot(i-ci,j-cj)/q;if(d<1)A[j*GN+i]=Math.min(1,A[j*GN+i]+k*(1-d*d))}};
const tgrid=new Map();
function treeOK(x,z,g){const k=(x/12|0),l=(z/12|0);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const t of tgrid.get((k+i)*999+l+j)||[])if(Math.hypot(t.x-x,t.z-z)<g)return 0;return 1}
for(let n=0;n<40000&&trees.length<3300;n++){const a=rand()*TAU,d=Math.sqrt(rand())*(R+30),x=Math.cos(a)*d,z=Math.sin(a)*d,y=H(x,z);
  if(y<.9||y>34||slope(x,z)>.62||Math.hypot(x-FX,z-FZ)<13.5||Math.hypot(x-HELI.x,z-HELI.z)<9||cabins.some(c=>Math.hypot(x-c.x,z-c.z)<8.5)||ponds.some(p=>Math.hypot(x-p[0],z-p[1])<p[2]*.8))continue;
  const den=fbm(x*.014+40,z*.014,3);let sp;
  if(y<2.6){if(rand()>.5)continue;sp=2}else{if(den<-.16&&rand()>.12)continue;sp=rand()<.4?0:rand()<.8?1:2}
  const gap=sp===2?3.2:5.4;if(!treeOK(x,z,gap))continue;
  const s=(sp===2?.85:.8)+rand()*.45,t={i:trees.length,x,z,y:y-.12,s,r:rand()*TAU,sp,dead:0,fall:0};trees.push(t);const k=(x/12|0)*999+(z/12|0);(tgrid.get(k)||tgrid.set(k,[]).get(k)).push(t);
  t.col=addSolid(x,z,[.5,.75,.28][sp]*s);splat(canopy,x,z,[7,6,3.2][sp]*s,[.62,.75,.3][sp])}
splat(clearM,FX,FZ,13,1.7);splat(clearM,HELI.x,HELI.z,7,1.1);cabins.forEach(c=>splat(clearM,c.x,c.z,6.5,2));
for(let i=0;i<GN*GN;i++){wd[i*4]=half(hgt[i]);wd[i*4+1]=half(canopy[i]);wd[i*4+2]=half(clearM[i]);wd[i*4+3]=half(1)}wTex.needsUpdate=true;

/* ---------- ground shading: four scanned surfaces blended by height ---------- */
const layers=Fn(([p,h,sl,can,clr])=>{const n=N4(p.mul(.012)).x.add(N4(p.mul(.06)).y.mul(.5)).sub(.75);
  const rock=smoothstep(.2,.36,sl.add(n.mul(.16))),sand=float(1).sub(smoothstep(1.5,2.5,h.add(n.mul(1.6)))),leaf=saturate(smoothstep(.22,.7,can.add(n.mul(.5))).add(clr.mul(.5).mul(step(2.2,h))));
  const s=sand.mul(rock.oneMinus()),l=leaf.mul(s.oneMinus()).mul(rock.oneMinus());return vec4(s,l,rock,saturate(float(1).sub(s).sub(l).sub(rock)))});
const terrMat=new THREE.MeshStandardNodeMaterial({metalness:0});
{const P=positionWorld.xz,w=world(P),Nw=normalize(varying(normalLocal)),h=positionWorld.y,far=smoothstep(14,90,length(positionWorld.sub(cameraPosition)));
 const S={sand:[.21,V3(1.32,1.13,.86)],leaves:[.36,V3(1.12,1.0,.86)],cliff:[.13,V3(.74,.78,.8)],grass:[.3,V3(.5,.62,.33)]};
 const smp=n=>{const k=S[n][0],q=P.mul(k),a=texture(TX[n],q),b=texture(TX[n],q.mul(.137).add(.37)),nm=texture(TX[n+'_n'],q);const tint=S[n][1];
   return{c:mix(a.rgb,b.rgb,far.mul(.55).add(.12)).mul(vec3(tint.x,tint.y,tint.z)),n:nm.xy.mul(2).sub(1),d:nm.z}};
 const L=layers(P,h,Nw.y.oneMinus(),w.y,w.z).toVar(),A=smp('sand'),B=smp('leaves'),C=smp('cliff'),D=smp('grass');
 const e=vec4(L.x.add(A.d.mul(.35)),L.y.add(B.d.mul(.5)),L.z.add(C.d.mul(.45)),L.w.add(D.d.mul(.4))).mul(smoothstep(0,.12,L)),m=max(max(e.x,e.y),max(e.z,e.w)).sub(.22);
 const q=max(e.sub(m),0),W=q.div(q.x.add(q.y).add(q.z).add(q.w)).toVar();
 const wet=smoothstep(.75,.12,h.add(sin(U.t.mul(.45).add(P.x.mul(.07))).mul(.12))),macro=N4(P.mul(.0061)).x.mul(.5).add(N4(P.mul(.031)).y.mul(.35)).add(.55);
 let c=A.c.mul(W.x).add(B.c.mul(W.y)).add(C.c.mul(W.z)).add(D.c.mul(W.w)).mul(macro);
 c=c.mul(mix(1,.42,wet)).mul(mix(1,.72,saturate(w.y.mul(1.2))));
 // caustics under shallow water
 const ca=N4(P.mul(.21).add(U.t.mul(.021))).z.sub(N4(P.mul(.19).sub(U.t.mul(.017))).w).abs(),cz=smoothstep(.1,0,ca).mul(smoothstep(0,-.4,h)).mul(smoothstep(-5,-1,h));
 c=c.mul(cz.mul(.9).mul(U.night.oneMinus()).add(1));
 // the campfire's safe circle, a worn ring of warm light
 const rd=length(P.sub(camp2)),rg=smoothstep(.34,0,abs(rd.sub(SAFE).add(N4(P.mul(.3)).z.sub(.5).mul(.3))));
 terrMat.colorNode=mix(c,vec3(.06,.05,.045),smoothstep(2.1,.9,rd).mul(.85));
 terrMat.emissiveNode=vec3(1,.42,.1).mul(rg).mul(U.ring);
 terrMat.roughnessNode=mix(float(.96).sub(W.z.mul(.18)),.24,wet.mul(.85));
 const nn=A.n.mul(W.x.mul(.8)).add(B.n.mul(W.y.mul(1.1))).add(C.n.mul(W.z.mul(1.4))).add(D.n.mul(W.w)).mul(mix(1,.35,far)).mul(mix(1,.4,wet));
 const nw=normalize(vec3(Nw.x.add(nn.x.mul(.8)),Nw.y,Nw.z.sub(nn.y.mul(.8))));terrMat.normalNode=cameraViewMatrix.transformDirection(nw);
 terrMat.aoNode=mix(1,.55,saturate(w.y))}
const CH=32;
for(let cj=0;cj<GN-1;cj+=CH)for(let ci=0;ci<GN-1;ci+=CH){const w=Math.min(CH,GN-1-ci),d=Math.min(CH,GN-1-cj),p=[],n=[],I=[];let mx=-99;
  for(let j=0;j<=d;j++)for(let i=0;i<=w;i++){const a=ci+i,b=cj+j,h=(x,y)=>hgt[clamp(y,0,GN-1)*GN+clamp(x,0,GN-1)],y=h(a,b);mx=Math.max(mx,y);p.push(a*CELL-SIZE/2,y,b*CELL-SIZE/2);const v=V3(h(a-1,b)-h(a+1,b),2*CELL,h(a,b-1)-h(a,b+1)).normalize();n.push(v.x,v.y,v.z)}
  if(mx<-7)continue;for(let j=0;j<d;j++)for(let i=0;i<w;i++){const k=j*(w+1)+i;I.push(k,k+w+1,k+1,k+1,k+w+1,k+w+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(I);const m=new THREE.Mesh(g,terrMat);m.receiveShadow=true;m.renderOrder=1;scene.add(m)}

/* ---------- ocean ---------- */
const WAVES=[[1,.35,31,.22,1.05],[.75,-.7,19,.13,1.25],[-.3,1,11.5,.075,1.5],[.9,.6,6.2,.035,1.9]];
const seaMat=new THREE.MeshBasicNodeMaterial({transparent:true,fog:false,depthWrite:false});
{const wave=(p,amp)=>{let o=vec3(0),s=vec2(0);for(const[x,z,l,a,sp]of WAVES){const k=TAU/l,L=Math.hypot(x,z),dx=x/L,dz=z/L,f=p.x.mul(dx*k).add(p.y.mul(dz*k)).add(U.t.mul(sp*Math.sqrt(9.8*k)*.55)),A=amp.mul(a);o=o.add(vec3(cos(f).mul(A).mul(dx*.9),sin(f).mul(A),cos(f).mul(A).mul(dz*.9)));s=s.add(vec2(dx,dz).mul(cos(f)).mul(A).mul(k))}return[o,s]};
 const base=vec2(positionLocal.x.add(U.camC.x),positionLocal.z.add(U.camC.y)),dv=world(base,1).x.negate(),amp=smoothstep(.3,9,dv);
 const[o,s]=wave(base,amp);const vS=varying(s);seaMat.positionNode=vec3(base.x.add(o.x),o.y,base.y.add(o.z));
 const P=positionWorld.xz,dep=max(world(P).x.negate(),0),V=cameraPosition.sub(positionWorld),dist=length(V),vd=V.div(dist);
 const wn=(k,sx,sz)=>texture(TX.water_n,P.mul(k).add(vec2(U.t.mul(sx),U.t.mul(sz)))).xy.mul(2).sub(1);
 const rip=wn(.11,.013,.009).add(wn(.23,-.017,.012)).add(wn(.031,.004,-.005).mul(1.2)).mul(mix(.17,.075,smoothstep(10,320,dist))).mul(mix(.35,1,smoothstep(.1,2.5,dep)));
 const n=normalize(vec3(vS.x.negate().sub(rip.x),1,vS.y.negate().sub(rip.y))),nv=max(dot(n,vd),.02),fr=float(.02).add(pow(nv.oneMinus(),5).mul(.98));
 const r=reflect(vd.negate(),n),refl=skyBase(normalize(vec3(r.x,abs(r.y).add(.015),r.z)));
 const path=dep.div(max(vd.y,.22)),dayL=U.key.mul(max(U.keyDir.y,.08)).mul(.36).add(U.zen.mul(.55));
 const scat=mix(vec3(.035,.1,.07),mix(vec3(.04,.46,.45),vec3(.004,.085,.15),smoothstep(.2,8,dep)),smoothstep(230,310,length(P))).mul(dayL);
 const sss=vec3(.05,.42,.36).mul(U.key).mul(pow(max(dot(vd.negate(),U.keyDir),0),4)).mul(max(positionWorld.y,0)).mul(.55);
 const spec=pow(max(dot(r,U.keyDir),0),650).mul(26).add(pow(max(dot(r,U.keyDir),0),70).mul(.35));
 // surf: rolling sets that break as the bottom comes up, plus a lacy edge
 const fnz=N4(P.mul(.085).add(rip.mul(.4))).y.mul(.6).add(N4(P.mul(.33).add(U.t.mul(.01))).z.mul(.5)),ph=dep.mul(2.3).add(U.t.mul(.62)).add(N4(P.mul(.017)).x.mul(5));
 const set=pow(sin(ph).mul(.5).add(.5),5),surf=set.mul(smoothstep(2.4,.5,dep)).mul(smoothstep(.38,.72,fnz)).mul(step(.02,amp.add(smoothstep(.0,.4,length(P).sub(250)))));
 const edge=smoothstep(.24,.02,dep.add(sin(U.t.mul(.8).add(P.x.mul(.3))).mul(.05))).mul(smoothstep(.3,.6,fnz)).mul(smoothstep(200,260,length(P)).mul(.9).add(.12));
 const foam=saturate(surf.add(edge).add(smoothstep(.2,.34,positionWorld.y).mul(smoothstep(.55,.75,fnz)).mul(.55)));
 const foamC=vec3(.92,.96,.97).mul(U.key.mul(max(U.keyDir.y,.1)).mul(.27).add(U.hor.mul(.42)));
 const body=mix(scat.add(sss),refl,fr).add(U.key.mul(spec).mul(.4));
 let c=mix(body,foamC,foam);const f=float(1).sub(exp(dist.mul(U.fogD).negate())).mul(.97),hd=vd.negate();
 c=mix(c,skyBase(normalize(vec3(hd.x,.02,hd.z))),f);seaMat.colorNode=c;
 seaMat.opacityNode=saturate(max(max(float(1).sub(exp(path.mul(-.42))),fr),max(foam,f)).mul(smoothstep(0,.05,dep)))}
{const g=new THREE.BufferGeometry(),p=[],I=[],A=touch?96:160,B=touch?90:150;p.push(0,0,0);for(let j=1;j<=B;j++){const r=.7*j+Math.pow(j/B,5.2)*3300;for(let i=0;i<A;i++)p.push(Math.cos(i/A*TAU)*r,0,Math.sin(i/A*TAU)*r)}
 for(let i=0;i<A;i++)I.push(0,1+(i+1)%A,1+i);for(let j=0;j<B-1;j++)for(let i=0;i<A;i++){const a=1+j*A+i,b=1+j*A+(i+1)%A;I.push(a,b,a+A,b,b+A,a+A)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(I);const sea=new THREE.Mesh(g,seaMat);sea.frustumCulled=false;sea.renderOrder=5;scene.add(sea)}

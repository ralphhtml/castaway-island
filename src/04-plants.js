/* ---------- foliage ---------- */
const swayV=(k,flut)=>{const p=positionLocal,g=N4(p.xz.mul(.004).add(U.t.mul(.012))).x.sub(.35).mul(U.wind),hh=positionGeometry.y;
  const b=hh.mul(hh).mul(k).mul(g).mul(sin(U.t.mul(1.1).add(p.x.mul(.09)).add(p.z.mul(.07))).mul(.35).add(.75));const f=sin(U.t.mul(4.3).add(p.x.mul(2.1)).add(p.y.mul(1.7)).add(p.z.mul(1.3))).mul(flut).mul(g.add(.3));
  return p.add(vec3(b.add(f),f.mul(.6),b.mul(.6).add(f.mul(.7))))};
const flatN=()=>normalize(varying(transformNormalToView(normalLocal)));
const fill=a=>saturate(a.mul(1.7));/* scanned leaf sheets are sparse; boost coverage so canopies read solid */
const tintI=(a=.35)=>hash(instanceIndex).mul(a).add(1-a/2);
function leafMat(tex,o={}){const m=new THREE.MeshStandardNodeMaterial({side:THREE.DoubleSide,alphaTest:o.at||.42,roughness:.62,metalness:0});m.alphaToCoverage=true;const t=texture(TX[tex],uv()),A=attribute('ao','float');
  const c=(o.dead?mix(vec3(dot(t.rgb,vec3(.33))).mul(vec3(1.5,1.02,.6)),t.rgb,step(.452,A)):t.rgb).mul(o.tint?vec3(...o.tint):vec3(1)).mul(varying(tintI(.4))).mul(A.mul(.75).add(.25));m.colorNode=vec4(c,saturate(fill(t.a).mul(length(positionWorld.sub(cameraPosition)).mul(o.cov??.028).add(1))));m.normalNode=flatN();
  const back=pow(saturate(dot(normalize(positionWorld.sub(cameraPosition)),U.keyDir)),3).mul(.75).add(.16);
  m.emissiveNode=c.mul(vec3(1.15,1.25,.45)).mul(U.key).mul(back).mul(A.mul(A)).mul(.17);m.aoNode=A.mul(.8).add(.2);m.positionNode=swayV(o.k??.0012,o.fl??.025);return m}
const barkMat=(tex,rep=1,k=.0012,tint)=>{const m=scan(tex,{rep,ns:1.3,col:tint?t=>t.rgb.mul(vec3(...tint)):undefined});m.positionNode=swayV(k,0);return m};

/* coconut palm: curved trunk, drooping feather fronds */
function palmGeo(){const r=rng(5),tr=[],n=[],u=[],I=[],Hh=8.2,seg=14,rad=9;const cx=t=>1.5*t*t,cz=t=>.35*Math.sin(t*2.4);
  for(let i=0;i<=seg;i++){const t=i/seg,q=.21*(1-t*.42)+.13*Math.exp(-t*16)+(i%2?.008:0);for(let j=0;j<=rad;j++){const a=j/rad*TAU;tr.push(cx(t)+Math.cos(a)*q,t*Hh,cz(t)+Math.sin(a)*q);n.push(Math.cos(a),0,Math.sin(a));u.push(j/rad*1.2,t*7)}}
  for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const k=i*(rad+1)+j;I.push(k,k+rad+1,k+1,k+1,k+rad+1,k+rad+2)}
  const mk=(p,n,u,I,ao)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('ao',new THREE.Float32BufferAttribute(ao||new Array(p.length/3).fill(1),1));g.setIndex(I);return g};
  const p=[],nn=[],uu=[],ii=[],aa=[],top=V3(cx(1),Hh,cz(1));
  for(let f=0;f<21;f++){const dead=f>17,a=f*2.39996,e=dead?-.9:1.15-f*.075+r()*.15,L=(dead?2.2:3.5)+r()*.7,W=.78,S=9;let q=top.clone(),el=e;const b0=p.length/3,side=V3(-Math.sin(a),0,Math.cos(a));
    for(let s=0;s<=S;s++){const t=s/S,dir=V3(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)),up=V3().crossVectors(side,dir).multiplyScalar(-1);if(up.y<0&&!dead)up.negate();
      for(const m of[-1,0,1]){const v=q.clone().addScaledVector(side,m*W).addScaledVector(up,m?-.3-.16*t:0);p.push(v.x,v.y,v.z);const no=up.clone().addScaledVector(side,m*.45).normalize();nn.push(no.x,no.y,no.z);uu.push(.5+m*.5,1-t);aa.push(dead?.45:.45+.55*Math.min(1,t*1.6))}
      q.addScaledVector(dir,L/S);el-=(.08+.17*t)*(dead?.3:1)+.03}
    for(let s=0;s<S;s++)for(const m of[0,1]){const k=b0+s*3+m;ii.push(k,k+1,k+3,k+1,k+4,k+3)}}
  const co=[];for(let i=0;i<6;i++){const g=new THREE.SphereGeometry(.13,8,6),a=i*1.05;g.scale(1,1.2,1);g.translate(top.x+Math.cos(a)*.2,top.y-.2-(i%2)*.09,top.z+Math.sin(a)*.2);g.setAttribute('ao',new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(1),1));co.push(g)}
  return[mergeGeometries([mk(tr,n,u,I),...co.map(g=>{g.deleteAttribute;return g})]),mk(p,nn,uu,ii,aa)]}
const thin=(g,k)=>{const q=g.clone(),I=[...g.index.array],o=[];for(let i=0;i<I.length;i+=3*k)o.push(I[i],I[i+1],I[i+2]);q.setIndex(o);return q};

const [pTrunk,pLeaf]=palmGeo();
const M_={jb:barkMat('jbark',1),fb:barkMat('fbark',1),pb:barkMat('pbark',1,.0017,[.78,.72,.66]),jl:leafMat('jleaf',{tint:[.92,1.12,.7]}),fl:leafMat('twig',{tint:[.95,1.1,.8]}),pl:leafMat('frond',{k:.0017,fl:.045,at:.4,dead:1,tint:[1.05,1.1,.9]})};
const SP=[{near:[['jac_trunk',M_.jb],['jac_branch',M_.jb],['jac_leaf',M_.jl]],mid:[['jac_trunk',M_.jb],['jac_leaf2',M_.jl]],h:12.6,w:16},
  {near:[['fic_trunk',M_.fb],['fic_branch',M_.fb],['fic_leaf',M_.fl]],mid:[['fic_trunk',M_.fb],['fic_leaf2',M_.fl]],h:9.8,w:11},
  {near:[[pTrunk,M_.pb],[pLeaf,M_.pl]],mid:[[pTrunk,M_.pb],[pLeaf,M_.pl]],h:11,w:9.6}];
const gc={},gg=n=>typeof n==='string'?gc[n]||(gc[n]=geo(n)):n;

/* far trees are pictures of the near ones, taken once at start from four sides */
const IA=4,IT=512;
async function bakeImpostors(){const s=new THREE.Scene(),W=IA*20,Hh=SP.length*20,c=new THREE.OrthographicCamera(0,W,Hh,0,-60,60);
  const mk=(nrm)=>{const rt=new THREE.RenderTarget(IA*IT,SP.length*IT,{type:THREE.UnsignedByteType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,colorSpace:THREE.NoColorSpace,samples:4});rt.texture.anisotropy=4;s.clear();
    SP.forEach((sp,j)=>{for(let i=0;i<IA;i++)for(const[g,m]of sp.near){const tn=m===M_.jb?'jbark':m===M_.fb?'fbark':m===M_.pb?'pbark':m===M_.jl?'jleaf':m===M_.fl?'twig':'frond',leaf=!/bark/.test(tn),b=new THREE.MeshBasicNodeMaterial({side:THREE.DoubleSide,fog:false});
      const t=texture(TX[tn],uv()),A=attribute('ao','float'),tint=leaf?vec3(.95,1.1,.78):vec3(.9);b.colorNode=nrm?vec4(normalize(varying(transformNormalToView(normalLocal))).mul(.5).add(.5),leaf?fill(t.a):1):vec4(sqrt(t.rgb.mul(tint).mul(leaf?A.mul(.75).add(.25):float(.8))),leaf?fill(t.a):1);if(leaf)b.alphaTest=.4;
      const q=new THREE.Mesh(gg(g),b),k=18.6/Math.max(sp.h,sp.w);q.scale.setScalar(k);q.rotation.y=i*TAU/IA;q.position.set(i*20+10,j*20+.4,0);s.add(q)}});
    const cc=renderer.getClearColor(new THREE.Color()),ca=renderer.getClearAlpha(),tm=renderer.toneMapping;renderer.setClearColor(nrm?0x8080ff:0x1d2a10,0);renderer.toneMapping=THREE.NoToneMapping;renderer.setRenderTarget(rt);renderer.clear();renderer.render(s,c);renderer.setRenderTarget(null);renderer.setClearColor(cc,ca);renderer.toneMapping=tm;return rt.texture};
  return[mk(false),mk(true)]}
progress(.55,'Photographing trees');await breathe();
const [impC,impN]=await bakeImpostors();
const impGeo=new THREE.PlaneGeometry(1,1);impGeo.translate(0,.5,0);
function impMat(j){const sp=SP[j],m=new THREE.MeshStandardNodeMaterial({alphaTest:.36,roughness:.8,side:THREE.DoubleSide});m.alphaToCoverage=true;
  const d=attribute('imp','vec4'),yaw=attribute('impr','float'),to=cameraPosition.xz.sub(d.xz),a=atan(to.x,to.y),K=20/18.6*Math.max(sp.h,sp.w),r=vec3(cos(a),0,sin(a).negate()),f=vec3(sin(a),0,cos(a));
  const v=fract(a.sub(yaw).negate().div(TAU).add(1/(IA*2)).add(2)).mul(IA).floor();
  m.positionNode=vec3(d.x,d.y,d.z).add(r.mul(positionGeometry.x.mul(K).mul(d.w))).add(vec3(0,positionGeometry.y.sub(.02).mul(K).mul(d.w),0));
  const q=varying(vec2(uv().x.mul(.98).add(.01).add(v).div(IA),float(1).sub(uv().y.mul(.98).add(.01).add(j).div(SP.length)))),t=texture(impC,q),n=texture(impN,q).xyz.mul(2).sub(1);
  const w=normalize(varying(r).mul(n.x).add(vec3(0,1,0).mul(n.y.add(.12))).add(varying(f).mul(n.z)));
  const c=t.rgb.mul(t.rgb).mul(varying(hash(instanceIndex).mul(.35).add(.82)));m.colorNode=vec4(c,saturate(t.a.mul(1.7)));m.normalNode=cameraViewMatrix.transformDirection(w);
  m.emissiveNode=c.mul(vec3(1.1,1.2,.5)).mul(U.key).mul(pow(saturate(dot(normalize(positionWorld.sub(cameraPosition)),U.keyDir)),3).mul(.5).add(.12)).mul(.16);return m}

/* instance pools refilled by distance */
const pool=(g,m,n,cast)=>{const I=new THREE.InstancedMesh(g,m,n);I.frustumCulled=false;I.castShadow=!!cast;I.receiveShadow=true;I.count=0;I.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(I);return I};
const TP=SP.map((sp,j)=>{const ig=new THREE.InstancedBufferGeometry();ig.index=impGeo.index;ig.setAttribute('position',impGeo.attributes.position);ig.setAttribute('normal',impGeo.attributes.normal);ig.setAttribute('uv',impGeo.attributes.uv);
  const A=new THREE.InstancedBufferAttribute(new Float32Array(3400*4),4),B=new THREE.InstancedBufferAttribute(new Float32Array(3400),1);A.setUsage(THREE.DynamicDrawUsage);B.setUsage(THREE.DynamicDrawUsage);ig.setAttribute('imp',A);ig.setAttribute('impr',B);ig.instanceCount=0;
  const im=new THREE.Mesh(ig,impMat(j));im.frustumCulled=false;scene.add(im);
  return{near:sp.near.map(([g,m])=>pool(gg(g),m,220,1)),mid:sp.mid.map(([g,m])=>pool(gg(g),m,800,0)),A,B,ig}});
const mtx=new THREE.Matrix4(),qt=new THREE.Quaternion(),qe=new THREE.Euler(),ps=V3(),sc=V3();
const compose=(x,y,z,s,ry,rx=0,rz=0,sy=s)=>{qe.set(rx,ry,rz,'YXZ');return mtx.compose(ps.set(x,y,z),qt.setFromEuler(qe),sc.set(s,sy,s))};
/* undergrowth and rocks */
const under=[],UK=[['fern_a','fern',2.1],['fern_b','fern',2.3],['shrub_a','shrub',3.0],['shrub_b','shrub',3.0],['anth','anth',2.0]];
for(let n=0;n<14000&&under.length<5200;n++){const a=rand()*TAU,d=Math.sqrt(rand())*R,x=Math.cos(a)*d,z=Math.sin(a)*d,y=H(x,z);if(y<2.1||slope(x,z)>.5||Math.hypot(x-FX,z-FZ)<10||Math.hypot(x-HELI.x,z-HELI.z)<5||cabins.some(c=>Math.hypot(x-c.x,z-c.z)<5))continue;
  const k=canopy[((z+SIZE/2)/CELL|0)*GN+((x+SIZE/2)/CELL|0)];if(rand()>.2+k*.9)continue;const s=UK[0];const t=rand()*UK.length|0;under.push({x,y:y-.03,z,k:t,s:UK[t][2]*(.6+rand()*.7),r:rand()*TAU})}
const UM={fern:leafMat('fern',{k:.05,fl:.012,tint:[.85,1.05,.6]}),shrub:leafMat('shrub',{k:.05,fl:.012,tint:[.62,.86,.5]}),anth:leafMat('anth',{k:.05,fl:.01,tint:[1.1,1.35,.95]})};
const UP=UK.map(([g,m])=>pool(geo(g),UM[m],700,G.shadow>1024));
const rocks=[],rockM=scan('rock',{ns:1.2,col:t=>t.rgb.mul(.92)});
for(let n=0;n<9000&&rocks.length<620;n++){const a=rand()*TAU,d=Math.sqrt(rand())*(R+45),x=Math.cos(a)*d,z=Math.sin(a)*d,y=H(x,z);if(y<-2.2||Math.hypot(x-FX,z-FZ)<SAFE+3||Math.hypot(x-HELI.x,z-HELI.z)<6||cabins.some(c=>Math.hypot(x-c.x,z-c.z)<6.5))continue;if(slope(x,z)<.28&&rand()>.35)continue;
  const s=.25+Math.pow(rand(),3)*2.3;rocks.push({x,y:y-s*.12,z,k:rand()*6|0,s,r:rand()*TAU,t:rand()*.5-.25});if(s>.6)addSolid(x,z,s*.85)}
const RP=[0,1,2,3,4,5].map(i=>pool(geo('rock'+i),rockM,220,1));

const lodAt=V3(1e9,0,0);let lodYaw=9;
function updateLOD(force){const px=cam.position.x,pz=cam.position.z,e=cam.matrixWorld.elements,fx=-e[8],fz=-e[10],yw=Math.atan2(fx,fz);
  if(!force&&Math.hypot(px-lodAt.x,pz-lodAt.z)<2.5&&Math.abs(Math.atan2(Math.sin(yw-lodYaw),Math.cos(yw-lodYaw)))<.16)return;lodAt.set(px,0,pz);lodYaw=yw;
  const fl=Math.hypot(fx,fz)||1,steep=fl<.6,half_=Math.min(1.5,Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect)+.42),cs=Math.cos(half_);
  const see=(dx,dz,d,m)=>steep||d<m||(dx*fx+dz*fz)/fl>cs*d;
  const nc=[0,0,0],mc=[0,0,0],ic=[0,0,0];
  for(const t of trees){if(t.dead)continue;const dx=t.x-px,dz=t.z-pz,d=Math.hypot(dx,dz);const T=TP[t.sp];
    if(d<G.near&&nc[t.sp]<220){compose(t.x,t.y,t.z,t.s,t.r,0,t.fall);for(const p of T.near)p.setMatrixAt(nc[t.sp],mtx);nc[t.sp]++}
    else if(!see(dx,dz,d,14))continue;
    else if(d<G.mid&&mc[t.sp]<800){compose(t.x,t.y,t.z,t.s,t.r,0,t.fall);for(const p of T.mid)p.setMatrixAt(mc[t.sp],mtx);mc[t.sp]++}
    else{const i=ic[t.sp]++;T.A.setXYZW(i,t.x,t.y,t.z,t.s);T.B.setX(i,t.r)}}
  TP.forEach((T,i)=>{T.near.forEach(p=>{p.count=nc[i];p.visible=nc[i]>0;p.instanceMatrix.needsUpdate=true});T.mid.forEach(p=>{p.count=mc[i];p.visible=mc[i]>0;p.instanceMatrix.needsUpdate=true});T.ig.instanceCount=ic[i];T.A.needsUpdate=T.B.needsUpdate=true});
  const uc=UK.map(()=>0);for(const o of under){const dx=o.x-px,dz=o.z-pz,d=Math.hypot(dx,dz);if(d>G.under||!see(dx,dz,d,8)||uc[o.k]>=700)continue;const f=sstep(G.under,G.under*.8,d);UP[o.k].setMatrixAt(uc[o.k]++,compose(o.x,o.y,o.z,o.s*f,o.r))}
  UP.forEach((p,i)=>{p.count=uc[i];p.visible=uc[i]>0;p.instanceMatrix.needsUpdate=true});
  const rc=[0,0,0,0,0,0];for(const o of rocks){const dx=o.x-px,dz=o.z-pz,d=Math.hypot(dx,dz);if(d>40+o.s*110||!see(dx,dz,d,20)||rc[o.k]>=220)continue;RP[o.k].setMatrixAt(rc[o.k]++,compose(o.x,o.y,o.z,o.s,o.r,o.t,0,o.s*1.15))}
  RP.forEach((p,i)=>{p.count=rc[i];p.visible=rc[i]>0;p.instanceMatrix.needsUpdate=true})}

/* ---------- grass: blades live on the GPU and wrap around the camera ---------- */
{const p=[],u=[],I=[],r=rng(3);for(let b=0;b<6;b++){const a=r()*TAU,o=[r()*.34-.17,r()*.34-.17],w=.013+r()*.009,h=.55+r()*.5,ln=.12+r()*.3,k=p.length/3,c=Math.cos(a),s=Math.sin(a);
   for(let i=0;i<3;i++){const t=i/3,W=w*(1-t*.55),l=ln*t*t;p.push(o[0]+c*W+s*l,t*h,o[1]-s*W+c*l,o[0]-c*W+s*l,t*h,o[1]+s*W+c*l);u.push(1,t,-1,t)}p.push(o[0]+s*ln,h,o[1]+c*ln);u.push(0,1);
   I.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4,k+4,k+5,k+6)}
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Array(p.length).fill(0).map((_,i)=>i%3===1?1:0),3));g.setIndex(I);
 const side=Math.floor(Math.sqrt(G.grass)),W=G.gr*2,cs=W/side;g.instanceCount=side*side;
 const m=new THREE.MeshStandardNodeMaterial({side:THREE.DoubleSide,roughness:.72});
 const id=float(instanceIndex),cx=id.mod(side),cz=floor(id.div(side)),jx=hash(id.add(17)),jz=hash(id.add(9e3));
 const b=vec2(cx.add(jx),cz.add(jz)).mul(cs),wr=b.sub(U.camC).div(W),P=b.sub(floor(wr.add(.5)).mul(W)); // nearest copy of this clump to the camera
 const wv=world(P,1),e=1.4,hx=world(P.add(vec2(e,0)),1).x,hz=world(P.add(vec2(0,e)),1).x,Nr=normalize(vec3(wv.x.sub(hx),e,wv.x.sub(hz)));
 const n=texture(nTex,P.mul(.012)).level(0).x.add(texture(nTex,P.mul(.06)).level(0).y.mul(.5)).sub(.75),dist=length(P.sub(U.camC));
 const dens=smoothstep(2.1,3.1,wv.x.add(n.mul(1.6))).mul(smoothstep(.34,.2,Nr.y.oneMinus().add(n.mul(.16)))).mul(float(1).sub(smoothstep(.3,.95,wv.y.add(n.mul(.5))).mul(.8))).mul(saturate(wv.z.mul(1.5)).oneMinus());
 const S=dens.mul(hash(id.add(77)).mul(.75).add(.4)).mul(smoothstep(G.gr,G.gr*.72,dist)).mul(step(hash(id.add(333)),dens.mul(1.25))).mul(smoothstep(.1,.32,texture(nTex,P.mul(.021)).level(0).z).mul(.45).add(.55)),yaw=hash(id.add(5)).mul(TAU);
 const c=cos(yaw),s=sin(yaw),L=positionGeometry,x=L.x.mul(c).add(L.z.mul(s)),z=L.z.mul(c).sub(L.x.mul(s)),hh=L.y.mul(S).mul(.82);
 const gust=texture(nTex,P.mul(.011).add(U.t.mul(.035))).level(0).x.sub(.3).mul(U.wind),bd=uv().y.mul(uv().y).mul(S),push=P.sub(U.me.xz),pl=length(push),pk=smoothstep(.9,.15,pl).mul(.45).mul(step(abs(U.me.y.sub(wv.x)),1.2));
 const off=vec2(gust.mul(.55),gust.mul(.35)).add(vec2(sin(U.t.mul(3).add(P.x.mul(1.7))),cos(U.t.mul(2.6).add(P.y.mul(1.9)))).mul(.035)).add(push.div(pl.add(.01)).mul(pk)).mul(bd);
 m.positionNode=vec3(P.x.add(x.mul(S.mul(.5).add(.5))).add(off.x),wv.x.add(hh.mul(pk.oneMinus())).sub(.05).sub(step(S,.05).mul(50)),P.y.add(z.mul(S.mul(.5).add(.5))).add(off.y));
 const t=uv().y,hu=varying(hash(id.add(41))),dry=varying(texture(nTex,P.mul(.03)).level(0).y),gc_=mix(vec3(.034,.062,.014),mix(vec3(.13,.2,.045),vec3(.27,.25,.09),smoothstep(.5,.85,dry.add(hu.mul(.25)))),t).mul(hu.mul(.5).add(.75));
 const wn=varying(Nr);m.colorNode=gc_;m.normalNode=cameraViewMatrix.transformDirection(normalize(wn.add(vec3(uv().x.mul(.3),0,uv().x.mul(.18)))));m.aoNode=t.mul(.7).add(.3);
 m.emissiveNode=gc_.mul(vec3(1.2,1.3,.4)).mul(U.key).mul(pow(saturate(dot(normalize(positionWorld.sub(cameraPosition)),U.keyDir)),3).mul(.9).add(.1)).mul(t).mul(.24);
 const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.receiveShadow=true;scene.add(q)}

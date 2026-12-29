/* ---------- organic modelling: smooth-blended capsules turned into a mesh (surface nets) ----------
   prim: [bone, ax,ay,az, bx,by,bz, ra, rb, colour, fur] */
function blob(prims,{k=.05,cell=.03,skin=false,sx=1}={}){
  let a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(const p of prims){const r=Math.max(p[7],p[8]);for(let i=0;i<3;i++){a[i]=Math.min(a[i],p[1+i]-r,p[4+i]-r);b[i]=Math.max(b[i],p[1+i]+r,p[4+i]+r)}}
  a=a.map(v=>v-cell*2);const n=[0,1,2].map(i=>Math.ceil((b[i]-a[i])/cell)+3),[nx,ny,nz]=n,F=new Float32Array(nx*ny*nz);
  const one=(p,x,y,z)=>{const bx=p[4]-p[1],by=p[5]-p[2],bz=p[6]-p[3],l=bx*bx+by*by+bz*bz,ax=x-p[1],ay=y-p[2],az=z-p[3],t=l?clamp((ax*bx+ay*by+az*bz)/l,0,1):0;return Math.hypot(ax-bx*t,ay-by*t,az-bz*t)-(p[7]+(p[8]-p[7])*t)};
  F.fill(1);const kk=k*1.02+cell*2;
  for(const p of prims){const r=Math.max(p[7],p[8])+kk,lo=[0,1,2].map(i=>Math.max(0,Math.floor((Math.min(p[1+i],p[4+i])-r-a[i])/cell))),hi=[0,1,2].map(i=>Math.min(n[i]-1,Math.ceil((Math.max(p[1+i],p[4+i])+r-a[i])/cell)));
    for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){const d=one(p,a[0]+x*cell,a[1]+y*cell,a[2]+z*cell),i=(z*ny+y)*nx+x,e=F[i],kq=Math.min(k,Math.min(p[7],p[8])*1.4),h=Math.max(kq-Math.abs(d-e),0)/kq;F[i]=Math.min(d,e)-h*h*kq*.25}}
  const P=[],I=[],vid=new Int32Array(nx*ny*nz).fill(-1),at=(x,y,z)=>F[(z*ny+y)*nx+x];
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){let m=0,c=[0,0,0],q=0;const v=[];for(let i=0;i<8;i++){const f=at(x+(i&1),y+(i>>1&1),z+(i>>2));v.push(f);if(f<0)m|=1<<i}if(!m||m===255)continue;
    for(const[i,j]of[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]])if((v[i]<0)!==(v[j]<0)){const t=v[i]/(v[i]-v[j]);for(let s=0;s<3;s++)c[s]+=(i>>s&1)+((j>>s&1)-(i>>s&1))*t;q++}
    vid[(z*ny+y)*nx+x]=P.length/3;P.push(a[0]+(x+c[0]/q)*cell,a[1]+(y+c[1]/q)*cell,a[2]+(z+c[2]/q)*cell)}
  const V=(x,y,z)=>vid[(z*ny+y)*nx+x],quad=(p,q,r,s,f)=>f?I.push(p,q,r,p,r,s):I.push(p,r,q,p,s,r);
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const f=at(x,y,z)<0;if(f!==at(x+1,y,z)<0)quad(V(x,y-1,z-1),V(x,y,z-1),V(x,y,z),V(x,y-1,z),f);if(f!==at(x,y+1,z)<0)quad(V(x-1,y,z-1),V(x-1,y,z),V(x,y,z),V(x,y,z-1),f);if(f!==at(x,y,z+1)<0)quad(V(x-1,y-1,z),V(x,y-1,z),V(x,y,z),V(x-1,y,z),f)}
  const N=P.length/3,C=new Float32Array(N*3),Fu=new Float32Array(N),SI=new Uint16Array(N*4),SW=new Float32Array(N*4),col=prims.map(p=>new THREE.Color(p[9]));
  for(let i=0;i<N;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];let w=0,r=0,g=0,bb=0,f=0;const B={};prims.forEach((p,j)=>{const d=one(p,x,y,z);if(d>k*3+.05)return;const e=Math.exp(-d/(k*.45+.006));w+=e;r+=col[j].r*e;g+=col[j].g*e;bb+=col[j].b*e;f+=(p[10]??1)*e;const q=Math.exp(-d/(k*.8+.01));B[p[0]]=Math.max(B[p[0]]||0,q)});w=w||1;C.set([r/w,g/w,bb/w],i*3);Fu[i]=f/w;
    if(skin){const e=Object.entries(B).sort((a,b)=>b[1]-a[1]).slice(0,4),t=e.reduce((s,v)=>s+v[1],0)||1;e.forEach(([o,q],j)=>{SI[i*4+j]=+o;SW[i*4+j]=q/t});if(!e.length)SW[i*4]=1}}
  const geo_=new THREE.BufferGeometry();geo_.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo_.setAttribute('color',new THREE.BufferAttribute(C,3));geo_.setAttribute('fur',new THREE.BufferAttribute(Fu,1));if(skin){geo_.setAttribute('skinIndex',new THREE.BufferAttribute(SI,4));geo_.setAttribute('skinWeight',new THREE.BufferAttribute(SW,4))}
  geo_.setIndex(I);geo_.computeVertexNormals();return geo_}

/* boxes with texture coordinates in metres */
function box(w,h,d,x=0,y=0,z=0,rx=0,ry=0,rz=0,k=.45){const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv,n=g.attributes.normal,long=h>w&&h>d?1:w>=d?0:2,o=Math.random()*3;
  for(let i=0;i<u.count;i++){const p=[g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i)],oth=[0,1,2].filter(q=>q!==long);u.setXY(i,p[long]*k+o,(p[oth[0]]+p[oth[1]])*k*1.3+o*1.7)}
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).setPosition(x,y,z));return g}
const cylG=(r0,r1,h,x=0,y=0,z=0,rx=0,rz=0,s=10)=>{const g=new THREE.CylinderGeometry(r0,r1,h,s);g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,0,rz)).setPosition(x,y,z));return g};

/* ---------- abandoned cabins: weathered boards, gaps, sagging reed roof ---------- */
const PM={plank:scan('plank',{ns:1.4,col:t=>t.rgb.mul(.8)}),reed:scan('reed',{ns:1.3,p:{side:THREE.DoubleSide}}),log:scan('log',{ns:1.2}),table:scan('table'),crate:scan('crate'),chest:scan('chest',{ns:1.2}),pit:scan('firepit',{ns:1.2}),axe:scan('axe',{col:t=>t.rgb.mul(1.6).add(.012),metal:t=>smoothstep(.1,.02,abs(t.r.sub(t.b))).mul(.35)}),hammer:scan('hammer',{metal:t=>smoothstep(.12,.02,abs(t.r.sub(t.b))).mul(.8)}),iron:solidMat(0x8b9096,.38,{metalness:.9}),dark:solidMat(0x1b1d20,.6,{metalness:.4}),wood:scan('jbark',{rep:2})};
function cabinGeo(v){const r=rng(40+v),w=[],rf=[];const wall=(x0,z0,x1,z1,gap)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/.235),a=Math.atan2(-(z1-z0),x1-x0);for(let i=0;i<n;i++){const t=(i+.5)/n,p=t*L;if(r()<.05+v*.02)continue;let y0=0,h=2.55;const g=gap.find(g=>p>g[0]&&p<g[1]);const add=(b,h)=>{if(h<.15)return;w.push(box(.222,h,.05,x0+(x1-x0)*t,FLOOR+b+h/2,z0+(z1-z0)*t,(r()-.5)*.02,a+(r()-.5)*.05,(r()-.5)*.025))};
      if(g){add(0,g[2]);add(g[3],h-g[3])}else add(r()<.1?r()*.5:0,h-(r()<.16?r()*1.1:r()*.08))}};
  wall(-3.5,-3,3.5,-3,[[4.4,5.7,.95,1.9]]);wall(-3.5,-3,-3.5,3,[[2.3,3.6,.95,1.9]]);wall(3.5,-3,3.5,3,v?[[2.4,3.7,.95,1.9]]:[]);wall(-3.5,3,3.5,3,[[2.75,4.25,0,2.1]]);
  for(let i=0;i<26;i++)if(r()>.04)w.push(box(.262,.05,6.1,-3.4+i*.272,FLOOR-.03+(r()-.5)*.012,0,0,0,(r()-.5)*.02));
  for(const x of[-3.5,3.5])for(const z of[-3,3])w.push(box(.18,3.1,.18,x,1.1,z,(r()-.5)*.04,0,(r()-.5)*.04));for(const z of[-3,3])w.push(box(7.3,.15,.13,0,2.92,z));for(const x of[-3.5,3.5]){w.push(box(.13,.15,6.3,x,2.9,0));w.push(box(.13,1.5,.13,x,3.6,0))}w.push(box(7.9,.16,.16,0,4.35,0,0,0,(r()-.5)*.03));
  for(const s of[-1,1])for(let i=0;i<7;i++)w.push(box(.09,.1,3.85,-3.6+i*1.2,3.56,s*1.72,s*.43,0,0));
  w.push(box(1.8,.16,1,0,.08,3.6),box(1.1,.06,.12,.75,FLOOR+1.05,3.62,0,-1.9,0),box(.7,2.05,.05,1.05,FLOOR+1.03,3.35,0,-1.15,.03));
  for(const s of[-1,1]){const g=new THREE.PlaneGeometry(8.1,4.2,18,9),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,noise(x*.8+v*9,y*.8+s*4)*.13-.07*Math.exp(-((x-1.5)**2+y*y)*.6)+(y<-1.9?-.12:0))}
    const I=[...g.index.array],o=[];const hx=(r()-.5)*5,hy=(r()-.5)*1.6;for(let i=0;i<I.length;i+=6){let cx=0,cy=0;for(let j=0;j<6;j++){cx+=p.getX(I[i+j])/6;cy+=p.getY(I[i+j])/6}if(Math.hypot(cx-hx,(cy-hy)*1.2)<.62+r()*.4&&s>0)continue;o.push(...I.slice(i,i+6))}g.setIndex(o);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*3.4,.32+(1-u.getY(i))*1.35*.66);g.computeVertexNormals();
    const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(s>0?-Math.PI/2+.43:-Math.PI/2-.43,0,0)).setPosition(0,3.68,s*1.8);if(s<0){for(let i=0;i<u.count;i++)u.setY(i,.32+u.getY(i)*0+(g.parameters.height/2+p.getY(i))/4.2*.89)}g.applyMatrix4(m);rf.push(g)}
  return[mergeGeometries(w),mergeGeometries(rf)]}
const CG=[0,1,2].map(cabinGeo),chestG=geo('chest_base'),lidG=geo('chest_lid'),tableG=geo('table'),crateG=geo('crate');
const WALLS=[[-3.5,-3,3.5,-3],[-3.5,-3,-3.5,3],[3.5,-3,3.5,3],[-3.5,3,-.75,3],[.75,3,3.5,3]];
for(const c of cabins){const g=new THREE.Group();g.position.set(c.x,c.y,c.z);g.rotation.y=c.r;g.add(mesh(CG[c.v][0],PM.plank),mesh(CG[c.v][1],PM.reed));
  const ch=new THREE.Group();ch.position.set(-1.6,FLOOR,-2.3);ch.rotation.y=.12;const lid=mesh(lidG,PM.chest);lid.position.set(0,.42,-.24);ch.add(mesh(chestG,PM.chest),lid);ch.scale.setScalar(1.12);g.add(ch);c.lid=lid;[c.cx,c.cz]=toWorld(c,-1.6,-1.9);
  const tb=mesh(tableG,PM.table);tb.position.set(1.7,FLOOR,-.6);tb.rotation.y=1.4;const cr=mesh(crateG,PM.crate);cr.position.set(2.7,FLOOR,1.9);cr.rotation.y=.5;const c2=mesh(crateG,PM.crate);c2.position.set(-2.8,FLOOR,1.6);c2.rotation.y=1.7;g.add(tb,cr,c2);
  scene.add(g);c.g=g}

/* ---------- camp ---------- */
const camp=new THREE.Group();scene.add(camp);const put=(m,x,z,ry=0,dy=0,s=1)=>{m.position.set(x,H(x,z)+dy,z);m.rotation.y=ry;m.scale.setScalar(s);camp.add(m);return m};
put(mesh(geo('firepit'),PM.pit),FX,FZ,.4,.14,1.15);addSolid(FX,FZ,.85);
{const lg=geo('log');for(const[a,s]of[[.5,.5],[2.7,.55],[4.6,.46]]){const x=FX+Math.cos(a)*2.5,z=FZ+Math.sin(a)*2.5;put(mesh(lg,PM.log),x,z,-a+Math.PI/2,.12,s);addSolid(x,z,.45)}
 const b=put(mesh(tableG,PM.table),BENCH.x,BENCH.z,.5,0,1.15);const hm=mesh(geo('hammer'),PM.hammer);hm.position.set(.12,.83,.05);hm.rotation.set(Math.PI/2,0,.8);b.add(hm);const ax=mesh(geo('axe'),PM.axe);ax.position.set(-.25,.83,0);ax.rotation.set(0,.3,Math.PI/2);b.add(ax);addSolid(BENCH.x,BENCH.z,.7);
 put(mesh(crateG,PM.crate),BENCH.x-1.1,BENCH.z+.5,.9);put(mesh(crateG,PM.crate),BENCH.x-1.15,BENCH.z+.5,.6,.33,.9);
 // lean-to shelter
 const sh=new THREE.Group(),w=[],rr=rng(8);for(const x of[-1.5,1.5]){w.push(cylG(.05,.06,2.2,x,1.05,.9),cylG(.045,.05,3,x,1.05,-.35,.98))}w.push(cylG(.05,.05,3.5,0,2.1,.9,0,Math.PI/2));sh.add(mesh(mergeGeometries(w),PM.wood));
 const g=new THREE.PlaneGeometry(3.6,3,14,8),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,noise(p.getX(i)*1.2,p.getY(i)*1.2)*.12);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*1.6,.33+(1-u.getY(i))*.62);g.computeVertexNormals();g.rotateX(-Math.PI/2+.62);g.translate(0,1.25,-.32);sh.add(mesh(g,PM.reed));
 for(let i=0;i<9;i++){const b=mesh(cylG(.05,.05,1.9,-.9+i*.2,.06+rr()*.03,-.2,Math.PI/2),PM.wood);sh.add(b)}put(sh,FX+4.6,FZ+4.6,-2.4)}

/* ---------- fire, smoke, embers, torches ---------- */
const flameTex=Fn(([q,sd])=>{const y=q.y,x=q.x.sub(.5).mul(2),n=N4(vec2(q.x.mul(.32).add(sd),y.mul(.3).sub(U.t.mul(.62)))).y.sub(.5).add(N4(vec2(q.x.mul(.21).sub(sd),y.mul(.17).sub(U.t.mul(.36)))).x.sub(.5));
  const w=pow(y.oneMinus(),.75).mul(smoothstep(-.12,.16,y)).mul(.78),d=w.sub(abs(x.add(n.mul(y).mul(1.6)))).add(n.mul(.5).mul(y));const a=smoothstep(0,.42,d);
  return vec4(mix(vec3(1,.12,.01),mix(vec3(1,.42,.06),vec3(1,.82,.42),smoothstep(.3,.75,d)),smoothstep(.06,.4,d)).mul(a).mul(3.6),a)});
const bill=(pos,w,h)=>{const to=normalize(vec3(cameraPosition.x.sub(pos.x),0,cameraPosition.z.sub(pos.z))),r=vec3(to.z,0,to.x.negate());return pos.add(r.mul(positionGeometry.x.mul(w))).add(vec3(0,positionGeometry.y.mul(h),0)).add(to.mul(.05))};
const flameM=(pos,w,h,sd)=>{const m=new THREE.MeshBasicNodeMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});m.positionNode=bill(pos,w,h);m.colorNode=flameTex(uv(),sd).mul(U.fire);return m};
const upPlane=new THREE.PlaneGeometry(1,1);upPlane.translate(0,.5,0);const cy=H(FX,FZ);
for(const[dx,dz,w,h,s]of[[0,0,1.35,1.9,.1],[.22,.15,.9,1.35,.43],[-.2,-.1,.95,1.2,.71]]){const f=new THREE.Mesh(upPlane,flameM(vec3(FX+dx,cy+.12,FZ+dz),w,h,s));f.frustumCulled=false;f.renderOrder=8;scene.add(f)}
const parts=(n,fn)=>{const m=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});const g=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1));g.instanceCount=n;fn(m,float(instanceIndex));const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=9;scene.add(q);return q};
const camR=vec3(cameraViewMatrix[0].x,cameraViewMatrix[1].x,cameraViewMatrix[2].x),camU=vec3(cameraViewMatrix[0].y,cameraViewMatrix[1].y,cameraViewMatrix[2].y);
const face=(p,s)=>p.add(camR.mul(positionGeometry.x.mul(s))).add(camU.mul(positionGeometry.y.mul(s)));
parts(46,(m,i)=>{m.blending=THREE.AdditiveBlending;const t=fract(U.t.mul(hash(i).mul(.25).add(.28)).add(hash(i.add(9)))),a=hash(i.add(4)).mul(TAU).add(t.mul(3));m.positionNode=face(vec3(cos(a).mul(t.mul(.7).add(.15)).add(FX),t.mul(3.6).add(cy+.4),sin(a.mul(1.3)).mul(t.mul(.7).add(.15)).add(FZ)),float(.035).mul(t.oneMinus()));m.colorNode=vec4(vec3(5,1.6,.3).mul(varying(t).oneMinus()).mul(smoothstep(.5,.1,length(uv().sub(.5)))),1)});
const smokeAt=(x,y,z,n,k,dark)=>parts(n,(m,i)=>{const t=fract(U.t.mul(.085*k).add(i.div(n))),vt=varying(t);m.positionNode=face(vec3(t.mul(2.6).mul(U.wind).add(sin(i.mul(2.4)).mul(.2)).add(x),t.mul(7).add(y),t.mul(1.3).add(cos(i.mul(1.7)).mul(.2)).add(z)),t.mul(2.6).add(.45));const q=uv().sub(.5),n_=N4(uv().mul(.22).add(varying(hash(i))).sub(vec2(0,U.t.mul(.02)))).y;
  m.colorNode=vec4(mix(U.hor.mul(.8).add(U.key.mul(.05)),vec3(.02),dark),smoothstep(.5,.08,length(q)).mul(smoothstep(.3,.75,n_)).mul(smoothstep(0,.12,vt)).mul(vt.oneMinus()).mul(dark*.5+.24))});
smokeAt(FX,cy+1.3,FZ,14,1,.25);const wreckSmoke=smokeAt(HELI.x,HELI.y+1.6,HELI.z,16,.8,.85);
{const pole=cylG(.035,.05,1.7,0,.85,0),cup=cylG(.1,.06,.2,0,1.72,0),g=mergeGeometries([pole,cup]),I=new THREE.InstancedMesh(g,PM.wood,8);I.castShadow=true;for(let i=0;i<8;i++){const a=i/8*TAU+.2,x=FX+Math.cos(a)*SAFE,z=FZ+Math.sin(a)*SAFE,y=H(x,z)-.1;I.setMatrixAt(i,compose(x,y,z,1,a,.05*Math.sin(i*3),.05*Math.cos(i*5)));const f=new THREE.Mesh(upPlane,flameM(vec3(x,y+1.72,z),.36,.62,i*.17));f.frustumCulled=false;f.renderOrder=8;scene.add(f);addSolid(x,z,.12)}scene.add(I)}

/* ---------- helicopter ---------- */
const heli=new THREE.Group(),rotor=new THREE.Group(),tailR=new THREE.Group();
{const O=0xd8d6cf,Rr=0xb3321f,D=0x2a2d31,g=blob([[0,0,1.25,.2,0,1.3,1.35,.82,.62,O],[0,0,1.35,-.9,0,1.3,.3,.8,.85,O],[0,0,1.02,1.5,0,1.0,1.75,.42,.32,O],[0,0,1.85,-.9,0,1.9,.1,.38,.32,Rr],[0,0,1.6,-1.2,0,1.75,-4.6,.42,.13,Rr],[0,0,1.75,-4.4,0,2.55,-4.95,.13,.09,O],[0,-.62,1.72,-4.2,.62,1.72,-4.2,.05,.05,O],[0,-.35,.72,-.7,-.35,.72,.9,.3,.28,D],[0,.35,.72,-.7,.35,.72,.9,.3,.28,D],[0,0,2.1,-.35,0,2.55,-.35,.12,.09,D]],{k:.28,cell:.075});
 const pm=new THREE.MeshStandardNodeMaterial({metalness:.25});const P=positionGeometry,C=attribute('color','vec3'),sc_=N4(vec2(P.x.add(P.y),P.z).mul(.23)),ch=smoothstep(.55,.75,sc_.x.add(sc_.y.mul(.3)).sub(.15).add(P.z.mul(-.04)));
 const win=smoothstep(.03,0,abs(P.z.sub(.15)).sub(.42)).mul(smoothstep(.03,0,abs(P.y.sub(1.55)).sub(.28))).max(smoothstep(.95,1.0,P.z.add(P.y.sub(1.35).mul(.35))).mul(smoothstep(1.22,1.28,P.y))).mul(step(.0,P.z.add(1)));
 const stripe=smoothstep(.02,0,abs(P.y.sub(1.13)).sub(.09)).mul(step(P.z,1.2));let cc=mix(C,vec3(.42,.05,.03),stripe);cc=mix(cc,vec3(.05,.045,.04),ch.mul(.75));pm.colorNode=mix(cc,vec3(.015,.02,.025),win);pm.roughnessNode=mix(mix(float(.34),.85,ch),.06,win);
 heli.add(mesh(g,pm));const w=[];for(const m of[-1,1]){w.push(cylG(.045,.045,3.1,m*.95,.08,.15,Math.PI/2));for(const z of[-.7,.8])w.push(cylG(.035,.035,.85,m*.78,.45,z,0,m*.45))}heli.add(mesh(mergeGeometries(w),PM.dark));
 const bl=[];for(let i=0;i<4;i++){const q=box(.24,.03,4.4,0,0,2.3);q.rotateY(i*Math.PI/2);bl.push(q)}bl.push(cylG(.16,.2,.22));rotor.add(mesh(mergeGeometries(bl),PM.dark));rotor.position.set(0,2.6,-.35);heli.add(rotor);
 tailR.add(mesh(mergeGeometries([box(.03,1.3,.11),box(.03,.11,1.3)]),PM.dark));tailR.position.set(.16,2.35,-4.85);heli.add(tailR);heli.scale.setScalar(1.15);scene.add(heli);
 for(let i=0;i<3;i++)addSolid(HELI.x+(i-1)*.9*Math.sin(.7),HELI.z+(i-1)*.9*Math.cos(.7),1.25)}
const wreck=()=>{heli.position.set(HELI.x,HELI.y-.18,HELI.z);heli.rotation.set(.1,.7,.32);rotor.rotation.set(.16,.4,.05)};wreck();

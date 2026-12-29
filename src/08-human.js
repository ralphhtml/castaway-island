/* ---------- people: a dressed survivor on a 19 bone rig, posed by aiming each bone ---------- */
progress(.8,'Finding survivors');await breathe();
const HB=GEO.bones,hi=Object.fromEntries(HB.map((b,i)=>[b.n,i])),HG={};for(const n of['outfit','skin','hair','brow','eyes'])HG[n]=geo('h_'+n);
const dirOf=(a,b)=>V3(...HB[hi[b]].t).sub(V3(...HB[hi[a]].t)).normalize();
const REST={};for(const s of['L','R']){REST['arm'+s]=dirOf('arm'+s,'fore'+s);REST['fore'+s]=dirOf('fore'+s,'hand'+s);REST['leg'+s]=dirOf('leg'+s,'shin'+s);REST['shin'+s]=dirOf('shin'+s,'foot'+s)}
const skinM=new THREE.MeshPhysicalNodeMaterial({roughness:.5,sheen:.25,sheenRoughness:.6});{const t=texture(TX.skin,uv());skinM.colorNode=t.rgb.mul(vec3(.9,.8,.74));skinM.roughnessNode=t.r.mul(.25).add(.36);skinM.emissiveNode=t.rgb.mul(vec3(.5,.1,.05)).mul(U.key).mul(.022)}
const hairM=new THREE.MeshStandardNodeMaterial({side:THREE.DoubleSide,alphaTest:.35,roughness:.55});hairM.alphaToCoverage=true;{const t=texture(TX.hair,uv());hairM.colorNode=vec4(t.rgb.mul(.62),t.a)}
const browM=new THREE.MeshStandardNodeMaterial({alphaTest:.3,roughness:.8,side:THREE.DoubleSide});{const t=texture(TX.brow,uv());browM.colorNode=vec4(t.rgb.mul(.5),t.a)}
const eyeM=new THREE.MeshStandardNodeMaterial({roughness:.08});eyeM.colorNode=texture(TX.eye,uv()).rgb;
function outfitM(c){const m=new THREE.MeshStandardNodeMaterial({roughness:.88}),t=texture(TX.outfit,uv()),n=texture(TX.outfit_n,uv()),f=attribute('ao','float'),l=dot(t.rgb,vec3(.33)).mul(7.5);m.colorNode=mix(t.rgb,vec3(uniform(new THREE.Color(c))).mul(l.min(1.6)),smoothstep(.4,.6,f)).mul(N4(uv().mul(3)).y.mul(.5).add(.72));m.normalNode=normalMap(vec3(n.xy,unpackN(n).z.mul(.5).add(.5)),vec2(1.1));return m}
const SHIRTS=[0x3f5f86,0x9c3b2e,0x4e7a4a,0xb98a35,0x6a4d80,0x2f7f86,0xa65a7a,0x77736a];
/* tools held in the right hand, handle along +y, business end up */
const TOOLG=[()=>{const g=new THREE.Group(),m=mesh(geo('axe'),PM.axe);m.scale.setScalar(1.15);m.position.y=.13;g.add(m);return g},
  ()=>{const g=new THREE.Group();g.add(mesh(cylG(.014,.019,1.75,0,.25,0),PM.wood));const t=mesh(new THREE.ConeGeometry(.045,.24,4).scale(1,1,.35).translate(0,1.22,0),solidMat(0x4a4d50,.45));g.add(t,mesh(cylG(.024,.024,.09,0,1.08,0),PM.dark));return g},
  ()=>{const g=new THREE.Group(),b=new THREE.CylinderGeometry(.008,.036,.82,4,1).scale(1,1,.2).translate(0,.52,0);g.add(mesh(b,PM.iron),mesh(box(.2,.03,.045,0,.1,0),PM.dark),mesh(cylG(.016,.018,.2,0,0,0),PM.wood),mesh(new THREE.SphereGeometry(.028,10,8).translate(0,-.11,0),PM.iron));return g},
  ()=>{const g=new THREE.Group(),m=mesh(geo('hammer'),PM.hammer);m.scale.setScalar(3.1);m.position.y=.28;g.add(m);return g}];
class Human{constructor(color){this.g=new THREE.Group();const b=this.b=HB.map(()=>new THREE.Bone());HB.forEach((d,i)=>{const q=d.p<0?[0,0,0]:HB[d.p].t;b[i].position.set(d.t[0]-q[0],d.t[1]-q[1],d.t[2]-q[2]);if(d.p>=0)b[d.p].add(b[i])});this.g.add(b[0]);this.g.updateMatrixWorld(true);const sk=new THREE.Skeleton(b);this.m={};
   for(const[n,m]of[['outfit',outfitM(color)],['skin',skinM],['hair',hairM],['brow',browM],['eyes',eyeM]]){const q=new THREE.SkinnedMesh(HG[n],m);q.bind(sk,new THREE.Matrix4());q.castShadow=n!=='brow'&&n!=='eyes';q.receiveShadow=true;q.frustumCulled=false;this.g.add(q);this.m[n]=q}
   this.hold=new THREE.Group();b[hi.handR].add(this.hold);this.hold.position.set(-.055,-.075,.035);this.tool=-1;this.setTool(0);this.ph=Math.random()*6;this.sp=0;this.sw=1;this.air=0;this.wave=0;this.crouch=0;scene.add(this.g);this.q={}}
  setTool(i){if(this.tool===i)return;this.tool=i;this.hold.clear();const t=TOOLG[clamp(i|0,0,3)]();this.hold.add(t)}
  aim(n,x,y,z,k){const B=this.b[hi[n]],d=tv.set(x,y,z).normalize(),q=this.q[n]||(this.q[n]=new THREE.Quaternion());const w=Human.w.setFromUnitVectors(REST[n],d);q.slerp(w,k);const p=HB[hi[n]].p,pn=HB[p].n;const par=this.q[pn]||Human.id;B.quaternion.copy(par).invert().multiply(q);if(!this.q[pn])B.quaternion.copy(q)}
  pose(dt,speed,o={}){const k=1-Math.exp(-dt*16),t=U.t.value;this.sp=lerp(this.sp,speed,1-Math.exp(-dt*9));const s=this.sp,run=clamp((s-2)/4,0,1),mv=clamp(s/1.2,0,1);this.ph+=dt*TAU*s/(1.15+s*.27);const f=this.ph,A=(.42+run*.42)*mv;this.air=lerp(this.air,o.air?1:0,1-Math.exp(-dt*12));const a=this.air;
   const br=Math.sin(t*1.5)*.012,B=this.b,hp=B[0];hp.position.y=HB[0].t[1]-(.015+.05*run)*mv+Math.abs(Math.cos(f))*(.03+.045*run)*mv+br*.2;hp.rotation.set(0,Math.sin(f)*.09*mv,0);
   let sw=0;if(this.sw<1){this.sw=Math.min(1,this.sw+dt*2.3);const q=this.sw;sw=q<.38?sstep(0,.38,q):1-sstep(.38,.58,q)*2+sstep(.62,1,q)}
   const act=this.sw<1;B[hi.spine1].rotation.set(.04+run*.13+(act?-sw*.16:0)+br,-Math.sin(f)*.08*mv+(act?-sw*.3:0),0);B[hi.spine2].rotation.set(run*.08+br+(act?-sw*.12:0),-Math.sin(f)*.11*mv+(act?-sw*.25:0),0);B[hi.neck].rotation.set(-run*.08,Math.sin(f)*.06*mv,0);B[hi.head].rotation.set(-run*.09+(o.look||0),(o.turn||0)+Math.sin(t*.4)*.1*(1-mv),0);
   for(const[S,m,p]of[['L',1,0],['R',-1,Math.PI]]){const q=Math.sin(f+p),c=Math.cos(f+p);let th=q*A+run*.16*mv+.02,kn=.09+Math.max(0,c)*(.75+run*1.0)*mv+Math.max(0,-q)*run*.25*mv;th=lerp(th,m>0?.75:.1,a);kn=lerp(kn,m>0?1.25:.65,a);
     this.aim('leg'+S,m*.075,-Math.cos(th),Math.sin(th),k);this.aim('shin'+S,m*.03,-Math.cos(th-kn),Math.sin(th-kn),k);B[hi['foot'+S]].rotation.x=clamp(kn*.55-th*.75,-.6,.7)*mv+a*.5;
     let u=-q*(.36+run*.42)*mv+.04,e=.28+run*1.15*mv,ox=.33,fx=.05;if(a>.02){u=lerp(u,.35,a);ox=lerp(.33,.85,a);e=lerp(e,.7,a)}
     if(S==='R'){if(!act){u=u*.7+.16;e=Math.max(e,.95)}if(act){u=.55+sw*2.25;e=lerp(.35,1.35,Math.max(0,sw));ox=.18;fx=-.18}}
     else if(this.wave>0){this.wave-=dt;u=2.4;ox=1.1;e=.3;fx=.4+Math.sin(t*9)*.5}else if(act){u=.4+sw*1.2;e=1.1;fx=-.5}
     const kk=act||this.wave>0?1-Math.exp(-dt*28):k;this.aim('arm'+S,m*ox,-Math.cos(u),Math.sin(u),kk);this.aim('fore'+S,m*fx,-Math.cos(u+e),Math.sin(u+e),kk)}
   // keep the tool pointing up and forward from the fist
   B[hi.handR].rotation.set(0,0,0);this.hold.rotation.set(act?.95-Math.max(0,sw)*.5:1.15,0,-.12)}}
Human.w=new THREE.Quaternion();Human.id=new THREE.Quaternion();

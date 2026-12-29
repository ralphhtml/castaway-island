/* ---------- time of day ---------- */
const DAY=740;let tt=40,isNight=false,envT=-1e9;
const K_=(a,b,c)=>new THREE.Color(a,b,c),mixC=(o,a,b,t)=>o.setRGB(lerp(a.r,b.r,t),lerp(a.g,b.g,t),lerp(a.b,b.b,t));
const PAL={nz:K_(.004,.008,.022),nh:K_(.012,.02,.042),dz:K_(.13,.33,.78),dh:K_(.5,.68,.92),sz:K_(.15,.2,.42),sh:K_(.95,.48,.24),g0:K_(0,0,0),gd:K_(.42,.38,.3),gs:K_(1.7,.62,.18),sd:K_(1,.94,.84),ss:K_(1,.46,.17),mn:K_(.32,.44,.75)};
const tc=new THREE.Color(),tv=V3();let dayF=1;
function setTime(t,now,force){const a=t/DAY*TAU+.32,sy=Math.sin(a),v=U.sun.value.set(Math.cos(a)*.86,sy*.92,.34+.1*sy).normalize(),y=v.y;
  dayF=sstep(-.12,.16,y);const low=sstep(.34,.02,y)*sstep(-.22,-.02,y),nt=1-sstep(-.2,.02,y);
  mixC(U.zen.value,PAL.nz,PAL.dz,sstep(-.14,.3,y));U.zen.value.lerp(PAL.sz,low*.55);
  mixC(U.hor.value,PAL.nh,PAL.dh,sstep(-.16,.24,y));U.hor.value.lerp(PAL.sh,low*.72*sstep(-.2,0,y));
  mixC(U.glow.value,PAL.g0,PAL.gd,sstep(-.05,.3,y));U.glow.value.lerp(PAL.gs,low);
  U.night.value=nt;mixC(tc,PAL.ss,PAL.sd,sstep(.02,.36,y));U.sunCol.value.copy(tc).multiplyScalar(sstep(-.14,.12,y)*1.1);
  U.moon.value.set(-v.x*.8,Math.max(.25,-v.y*.9+.1),-.5).normalize();
  const useSun=y>-.03,I=useSun?4.6*sstep(-.03,.24,y):.75*sstep(-.03,-.16,y);const d=useSun?tv.copy(v).setY(Math.max(v.y,.09)).normalize():U.moon.value;
  U.keyDir.value.copy(d);sun.color.copy(useSun?tc:PAL.mn);sun.intensity=I;U.key.value.copy(sun.color).multiplyScalar(I);
  hemi.intensity=.08+.3*dayF+.07;scene.environmentIntensity=.95;
  U.ring.value=lerp(.1,.75,nt);isNight=y<-.06;
  if(force||now-envT>7){envT=now;bakeEnv()}}
const shRight=V3(),shUp=V3(),shC=V3();
function aimShadow(x,y,z){const d=U.keyDir.value,tex=SR*2/G.shadow;shRight.crossVectors(V3(0,1,0),d).normalize();shUp.crossVectors(d,shRight);shC.set(x,y,z);
  const a=Math.round(shC.dot(shRight)/tex)*tex,b=Math.round(shC.dot(shUp)/tex)*tex,c=shC.dot(d);sun.target.position.set(0,0,0).addScaledVector(shRight,a).addScaledVector(shUp,b).addScaledVector(d,c);sun.position.copy(sun.target.position).addScaledVector(d,120)}

/* ---------- final image: ambient occlusion (ultra), bloom, tone map, then the photo grade ---------- */
const GR={exp:uniform(1),sat:uniform(1.1),con:uniform(1.1),temp:uniform(0),tint:uniform(new THREE.Color(1,1,1)),fade:uniform(0),vig:uniform(.13),grain:uniform(.014),mono:uniform(0),bars:uniform(0),hurt:uniform(0),focus:uniform(8),dof:uniform(0)};
const post=new THREE.RenderPipeline(renderer);post.outputColorTransform=false;
const scenePass=pass(scene,cam,{samples:G.msaa});
{let col=scenePass.getTextureNode();
 if(G.ao&&isGPU){const g=ao(scenePass.getTextureNode('depth'),null,cam);g.resolutionScale=.5;g.radius.value=.5;col=vec4(col.rgb.mul(mix(1,g.getTextureNode().r,.8)),col.a)}
 const bl=bloom(col,.22,.55,1.0);
 const lin=col.rgb.add(bl.rgb).mul(GR.exp).mul(GR.tint),o=renderOutput(vec4(lin,1),THREE.ACESFilmicToneMapping,THREE.SRGBColorSpace);
 post.outputNode=Fn(()=>{let c=o.rgb.toVar();const l=dot(c,vec3(.2126,.7152,.0722));c.assign(mix(vec3(l),c,GR.sat.mul(GR.mono.oneMinus())));c.assign(c.sub(.5).mul(GR.con).add(.5));
   c.assign(c.add(vec3(.07,.012,-.07).mul(GR.temp)));c.assign(mix(c,c.mul(.8).add(.12),GR.fade));
   const q=screenUV.sub(.5),v=smoothstep(.25,.85,length(q).mul(1.12));c.mulAssign(float(1).sub(v.mul(v).mul(GR.vig).mul(2)));c.assign(mix(c,vec3(.45,.02,.02),v.mul(GR.hurt)));
   c.addAssign(hash(screenUV.x.mul(1931).add(screenUV.y.mul(7129)).mul(97).add(fract(U.t).mul(1e4))).sub(.5).mul(GR.grain).mul(2));
   c.mulAssign(step(abs(q.y),float(.5).sub(GR.bars.mul(.115))));return vec4(saturate(c),1)})()}

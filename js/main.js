// PiggyLand: the game loop. Player, camera, light, rules. World, animals, missions and UI live in their own files.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {clamp,lerp,smooth,damp,angDiff,pick,PLACES as P,EDGE,polyDist,RIVER,STOP} from './util.js';
import * as City from './city.js';
import * as W from './world.js';
import {U,height,normal,collide,surface,near} from './world.js';
import {spawn,prepare,wear,HATS,glow} from './animals.js';
import {Pantry,FOOD} from './food.js';
import {Predator} from './predators.js';
import {NPCS,MISSIONS} from './missions.js';
import {ui,minimap,bigmap,paintMap,paintCity,PIN} from './ui.js';
import * as snd from './audio.js';
const {sfx}=snd,{$}=ui,V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),touch=matchMedia('(pointer:coarse)').matches;

/* ---------- renderer ---------- */
const canvas=$('view');let R;
try{R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch(e){$('loadt').textContent='This game needs WebGL 2, which this browser has switched off.';throw e}
R.toneMapping=THREE.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.info.autoReset=false;
const scene=new THREE.Scene(),cam3=new THREE.PerspectiveCamera(58,1,.12,900);scene.fog=new THREE.FogExp2(0xffffff,.0042);
const forest=new THREE.Group();scene.add(forest);
const sun=new THREE.DirectionalLight(0xffffff,3),hemi=new THREE.HemisphereLight(0xffffff,0x404020,.5);scene.add(sun,sun.target,hemi);
const SH=34;Object.assign(sun.shadow.camera,{left:-SH,right:SH,top:SH,bottom:-SH,near:10,far:260});sun.castShadow=true;sun.shadow.bias=-.0004;sun.shadow.normalBias=.045;
const lampL=[0,1].map(()=>{const l=new THREE.PointLight(0xffa050,0,17,1.6);scene.add(l);return l});
const QL=[{n:'Low',pr:1,grass:9000,R:24,sh:1024,post:false},{n:'Medium',pr:1.25,grass:24000,R:34,sh:2048,post:true},{n:'High',pr:2,grass:46000,R:44,sh:4096,post:true}];const QKEY='hogwood-graphics';
let ql=touch?1:2,auto=true,grass,comp,bloom,fin;
const FIN={uniforms:{tDiffuse:{value:null},sunP:{value:new THREE.Vector2()},ray:{value:0},trip:{value:0},sniff:{value:0},grey:{value:0},t:{value:0},asp:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform vec2 sunP;uniform float ray,trip,sniff,grey,t,asp;
  void main(){vec2 p=u;if(trip>0.){p+=trip*.018*vec2(sin(p.y*13.+t*2.3),cos(p.x*11.+t*1.9));}
   vec3 c=texture2D(tDiffuse,p).rgb;
   if(trip>0.){vec2 o=vec2(.008*trip*sin(t),.006*trip);c.r=texture2D(tDiffuse,p+o).r;c.b=texture2D(tDiffuse,p-o).b;float a=trip*(.9+.6*sin(t*.8));vec3 k=vec3(.57735);c=c*cos(a)+cross(k,c)*sin(a)+k*dot(k,c)*(1.-cos(a));c=max(c,0.);}
   if(ray>.01){vec2 d=(sunP-p)/22.;float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);vec2 q=p+d*j;vec3 s=vec3(0.);float w=1.;for(int i=0;i<22;i++){if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;vec3 x=texture2D(tDiffuse,q).rgb;s+=min(max(x-.85,0.),vec3(2.5))*w;w*=.955;q+=d;}c+=s*ray*.042*vec3(1.,.88,.66);}
   float l=dot(c,vec3(.25,.6,.15));c=mix(vec3(l),c,1.09);c=mix(c,mix(vec3(l)*vec3(.55,.80,.62),c,.28),sniff*.8);c=mix(c,vec3(l)*vec3(.9,.86,.84),grey);
   vec2 v=(u-.5)*vec2(1.05,.95);float vg=1.-dot(v,v)*(.62+sniff*.9);c*=clamp(vg,0.,1.);gl_FragColor=vec4(c,1.);}`};
// One bad pixel (NaN or infinity) would be blurred into a black box by the bloom, so catch them first.
const SAFE={uniforms:{tDiffuse:{value:null}},vertexShader:FIN.vertexShader,fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;
  bool ok(vec3 c){return c.r>=0.&&c.r<1e4&&c.g>=0.&&c.g<1e4&&c.b>=0.&&c.b<1e4;}
  void main(){vec3 c=texture2D(tDiffuse,u).rgb;if(!ok(c)){vec2 e=2./vec2(textureSize(tDiffuse,0));vec3 s=vec3(0.);float n=0.;for(int i=0;i<4;i++){vec2 o=i==0?vec2(e.x,0.):i==1?vec2(-e.x,0.):i==2?vec2(0.,e.y):vec2(0.,-e.y);vec3 q=texture2D(tDiffuse,u+o).rgb;if(ok(q)){s+=q;n+=1.;}}c=n>0.?s/n:vec3(0.);}gl_FragColor=vec4(min(c,vec3(60.)),1.);}`};
function resize(){const w=innerWidth,h=innerHeight,q=QL[ql];R.setPixelRatio(Math.min(devicePixelRatio||1,q.pr));R.setSize(w,h,false);cam3.aspect=w/h;cam3.fov=w<h?72:58;cam3.updateProjectionMatrix();if(comp){comp.setPixelRatio(R.getPixelRatio());comp.setSize(w,h)}}
function quality(i){ql=i;const q=QL[i];if(grass){grass.removeFromParent();grass.geometry.dispose();grass.material.dispose()}grass=W.makeGrass(forest,q.grass,q.R);sun.shadow.mapSize.set(q.sh,q.sh);sun.shadow.map?.dispose();sun.shadow.map=null;
  comp?.dispose();comp=null;if(q.post){const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4});comp=new EffectComposer(R,rt);comp.addPass(new RenderPass(scene,cam3));comp.addPass(new ShaderPass(SAFE));bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.16,.5,.95);comp.addPass(bloom);fin=new ShaderPass(FIN);comp.addPass(fin);comp.addPass(new OutputPass())}resize();$('q').textContent='Graphics: '+q.n}
addEventListener('resize',resize);

/* ---------- state ---------- */
const KEYSAVE='hogwood-save-1',S={done:[],truf:0,fat:.22,hats:[],hat:'',gold:[],eaten:0,kos:0,zone:'city'};
const pl={p:V3(0,8,9),vy:0,v:0,yaw:Math.PI,hp:100,stam:100,food:62,mud:0,wet:0,air:false,sneak:false,hidden:false,ram:0,rcool:0,eatT:0,trip:0,dead:0,stepT:0,rig:null,rollT:0};
const cam={yaw:Math.PI,pitch:.20,dist:4.7,d:4.7,shake:0,p:V3(0,10,-6),look:V3()};
const G={zone:'forest',crime:0,crowd:false,S,pl,cam,preds:[],npcs:[],piglets:[],mode:'load',time:0,tod:8.6,night:0,heat:0,safe:true,onFarm:false,thief:0,cur:null};
const load=()=>{let d=null;try{d=JSON.parse(localStorage.getItem(KEYSAVE))}catch{}d??=window.claude?.hot?.data?.save;if(d&&Array.isArray(d.done)){for(const k in S)if(k in d&&typeof d[k]===typeof S[k])S[k]=d[k];if(!d.zone)S.zone='forest';if(d.tod>=0)G.tod=d.tod;return true}return false};
const pack=()=>({...S,tod:G.tod}),save=()=>{try{localStorage.setItem(KEYSAVE,JSON.stringify(pack()))}catch{}};
window.claude?.hot?.snapshot?.(()=>({save:pack()}));
const RANK=[[0,'Peckish'],[.15,'Chubby'],[.35,'Plump'],[.55,'Hefty'],[.75,'Absolute unit'],[.95,'Legendary lard']],rank=f=>RANK.filter(r=>f>=r[0]).pop()[1],kg=f=>Math.round(110+f*240);

/* ---------- pieces of the world the game owns ---------- */
const beamM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{t:{value:0}},vertexShader:'varying float h;varying vec2 q;void main(){h=uv.y;q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;varying vec2 q;uniform float t;void main(){float a=pow(clamp(1.-h,0.,1.),2.2)*(.62+.38*sin(q.x*50.+t*2.))*(.8+.2*sin(h*22.-t*4.));gl_FragColor=vec4(vec3(1.,.70,.16)*a*.85,1.);}'});
const beams=[...Array(8)].map(()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,36,1,true).translate(0,.5,0),beamM);m.visible=false;m.renderOrder=5;scene.add(m);return m});
// puffs, drops, leaves, fireflies and scent: one point cloud
class Points{constructor(n,o){this.n=n;this.i=0;this.a=[];const g=this.g=new THREE.BufferGeometry();this.P=new Float32Array(n*3);this.C=new Float32Array(n*4);this.Z=new Float32Array(n);g.setAttribute('position',new THREE.BufferAttribute(this.P,3));g.setAttribute('col',new THREE.BufferAttribute(this.C,4));g.setAttribute('size',new THREE.BufferAttribute(this.Z,1));
    this.m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:!o.xray,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{s:{value:700}},vertexShader:'attribute vec4 col;attribute float size;varying vec4 c;uniform float s;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(90.,size*s/max(.3,-p.z));gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec4 c;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.08,d)*c.a;if(a<.01)discard;gl_FragColor=vec4(c.rgb,a);\n#include <colorspace_fragment>\n}'}));this.m.frustumCulled=false;this.m.renderOrder=o.xray?9:4;scene.add(this.m);for(let i=0;i<n;i++)this.a.push({l:0})}
  add(x,y,z,vx,vy,vz,l,size,c,o={}){const q=this.a[this.i=(this.i+1)%this.n];Object.assign(q,{x,y,z,vx,vy,vz,l,L:l,size,c,g:0,grow:0,drag:0},o)}
  update(dt){for(let i=0;i<this.n;i++){const q=this.a[i];if(q.l>0){q.l-=dt;q.vy-=q.g*dt;const k=1-q.drag*dt;q.vx*=k;q.vz*=k;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.size+=q.grow*dt;this.P.set([q.x,q.y,q.z],i*3);const t=q.l/q.L;this.C.set([...q.c,Math.min(1,t*2.5)*Math.min(1,(1-t)*8)*(q.al??1)],i*4);this.Z[i]=q.size}else this.Z[i]=0}for(const k of['position','col','size'])this.g.attributes[k].needsUpdate=true}}
let dust,glowP,scent,goldM=[];
const rnd=(a=1)=>(Math.random()-.5)*2*a,puff=(x,y,z,n,c,s=.35,v=1)=>{for(let i=0;i<n;i++)dust.add(x+rnd(.35),y+Math.random()*.2,z+rnd(.35),rnd(v),.4+Math.random()*v,rnd(v),.5+Math.random()*.5,s*(.5+Math.random()),c,{grow:.8,drag:2,al:.4})},
 drops=(x,y,z,n,c,v=3)=>{for(let i=0;i<n;i++)dust.add(x+rnd(.4),y,z+rnd(.4),rnd(v*.6),v*(.5+Math.random()),rnd(v*.6),.7,.05+Math.random()*.07,c,{g:9})};

class Pig{ // villagers and piglets
  constructor(d,x,z){this.d=d;this.id=d.id;this.name=d.name;this.p=V3(x,height(x,z),z);this.home={x,z};this.yaw=d.yaw??0;this.rig=spawn('pig',{...d.o,fat:d.fat,size:d.size});if(d.hat)wear(this.rig,d.hat);scene.add(this.rig.g);this.v=0;this.t=Math.random()*5;this.eat=false;this.goal=null;this.talk=0;this.n=V3(0,1,0)}
  gone(){this.rig.g.removeFromParent();G.piglets=G.piglets.filter(q=>q!==this)}
  update(dt){const dx=pl.p.x-this.p.x,dz=pl.p.z-this.p.z,d=Math.hypot(dx,dz);this.rig.g.visible=d<120;if(d>120&&!this.race)return;let want=0,ty=this.yaw,look=0;this.t-=dt;
    if(this.race?.home&&Math.hypot(this.race.x-this.p.x,this.race.z-this.p.z)<1.2)this.race=null;
    if(this.race){if(this.race.on){ty=Math.atan2(this.race.x-this.p.x,this.race.z-this.p.z);want=this.race.v}}
    else if(this.follow){const b=this.slot*1.25,x=pl.p.x-Math.sin(pl.yaw)*b+Math.cos(pl.yaw)*.5*(this.slot%2?1:-1),z=pl.p.z-Math.cos(pl.yaw)*b,e=Math.hypot(x-this.p.x,z-this.p.z);if(e>.5){ty=Math.atan2(x-this.p.x,z-this.p.z);want=Math.min(10,e*2.4)}if(e>40){this.p.x=x;this.p.z=z}}
    else if(G.mode==='talk'&&G.who===this)ty=Math.atan2(dx,dz);
    else{if(this.t<0){this.t=3+Math.random()*7;this.eat=this.d.mood==='eat'?Math.random()<.7:Math.random()<.3;this.goal=this.d.mood!=='sit'&&Math.random()<.4?{x:this.home.x+rnd(2.4),z:this.home.z+rnd(2.4)}:null}if(this.goal){const gx=this.goal.x-this.p.x,gz=this.goal.z-this.p.z;if(Math.hypot(gx,gz)<.4)this.goal=null;else{ty=Math.atan2(gx,gz);want=this.d.piglet?2:.8;this.eat=false}}if(d<5&&!this.goal)look=angDiff(this.yaw,Math.atan2(dx,dz))}
    this.yaw+=clamp(angDiff(this.yaw,ty),-1,1)*Math.min(1,dt*(this.race?11:6));this.v=damp(this.v,want,5,dt);this.p.x+=Math.sin(this.yaw)*this.v*dt;this.p.z+=Math.cos(this.yaw)*this.v*dt;if(this.v>.1)collide(this.p,.4);this.p.y=Math.max(height(this.p.x,this.p.z),-.5);
    this.talk-=dt;this.rig.place(this.p.x,this.p.y,this.p.z,this.yaw,normal(this.p.x,this.p.z,this.n),dt);this.rig.update(dt,{speed:this.v,eating:this.eat&&this.v<.2&&this.talk<0&&!(G.who===this),sit:this.d.mood==='sit'&&this.v<.2,talk:this.talk>0,look})}
}
Object.assign(G,{
  npc:id=>G.npcs.find(n=>n.id===id),say:(w,t)=>{ui.sub(w,t);snd.oink(w==='Fenrick'?.5:1.1,.25)},tip:t=>ui.tip(t),flash:t=>ui.flash(t),
  addPred(k,x,z,o){const q=new Predator(scene,k,x,z,o);G.preds.push(q);if(o?.hunt)sfx.howl();return q},
  addPiglet(n,x,z){const q=new Pig({name:n,piglet:1,fat:.35,size:.42,mood:'idle',o:{tone:[1.12,1,1],spots:n==='Kevin'?.5:0,spot:[.05,.04,.04]}},x,z);G.piglets.push(q);return q},
  alarmFarm(){G.thief=60;for(const q of G.preds)if((q.kind==='dog'||q.kind==='farmer')&&q.state!=='flee'){q.state='chase';q.aware=1;q.lost=0}sfx.bark();sfx.shout();ui.sub('Farmer Giles','Oi! Get your snout out of my pumpkins!')},
  spotted(q){ui.tip(q.kind==='officer'?'Animal control has seen you. Run home, or hide in a hedge.':q.kind==='farmer'?'The farmer has seen you. Leave the farm and lose them.':`${q.k.name} has your scent. Sprint for the Sty, jump in a bush, swim, or ram it.`)},escaped(){},
  hurt(d,q){if(pl.dead||pl.ram>0)return;pl.hp-=d;sfx.hurt();cam.shake=.5;$('hurt').style.opacity=1;setTimeout(()=>$('hurt').style.opacity=0,180);const a=Math.atan2(pl.p.x-q.p.x,pl.p.z-q.p.z);pl.kx=Math.sin(a)*6;pl.kz=Math.cos(a)*6;if(pl.hp<=0)die(q.kind==='officer'?'Animal control took you to the pound':q.kind==='farmer'?'Farmer Giles had a fry-up':`${q.k.name} ate well tonight`)},
  beaten(q){S.kos++;sfx.coin();ui.tip(`${q.k.name} has had enough and is running away.`,3);G.cur?.m.on?.(G,G.cur,'beaten',q)},
  callOfficers(n){const have=G.preds.filter(q=>q.kind==='officer').length;for(let i=have;i<n;i++){let x,z,t=0;do{const a=Math.random()*6.28;x=pl.p.x+Math.cos(a)*30;z=pl.p.z+Math.sin(a)*30;t++}while(t<30&&(W.boxes.some(b=>x>b.x0-1&&x<b.x1+1&&z>b.z0-1&&z<b.z1+1)||x<City.CX-125||x>City.CX+325||z<-155||z>158));G.preds.push(new Predator(scene,'officer',x,z,{temp:true,hunt:true,rig:City.officer()}))}sfx.shout();ui.sub('Animal control','Code pink! We have a loose hog!')},
  carHit(v,dir,side){const d=Math.round(v*3.1);sfx.thud();pl.hp-=d;sfx.hurt();cam.shake=.9;pl.kx=dir*v*1.3;pl.kz=side*5;pl.vy=4.5;pl.air=true;ui.flash('Splat!');G.cur?.m.on?.(G,G.cur,'car');if(pl.hp<=0)die('Look both ways next time')},
  trainHit(){sfx.thud();cam.shake=1;pl.hp=0;pl.kz=14;die('The 5:15 was on time')},
  fail(why){if(!G.cur)return;const m=G.cur;m.m.end?.(G,m,false);G.cur=null;pl.lock=false;if(!pl.dead){ui.big('bad','Mission failed',why);sfx.failed()}},
  blips(){const b=[];for(const q of G.preds)if(q.rig.g.visible&&(q.state==='chase'||Math.hypot(q.p.x-pl.p.x,q.p.z-pl.p.z)<45))b.push({x:q.p.x,z:q.p.z,c:q.state==='chase'?PIN.wolf:'#c9786c',big:q.boss});
    if(G.cur){if(G.cur.back){const n=G.npc(G.cur.m.giver);b.push({x:n.p.x,z:n.p.z,c:PIN.mission,big:1,keep:1})}else for(const m of G.cur.marks||[])b.push({x:m.x,z:m.z,c:PIN.go,big:!m.small,keep:!m.small,r:m.area?m.r:0})}else for(const m of open()){const n=G.npc(m.giver);b.push({x:n.p.x,z:n.p.z,c:PIN.mission,big:1,keep:1,t:n.name.replace(/^(Old|Madame|Mama|Grandpa|Speedy) /,'')[0]})}
    if(pl.sniff)goldM.forEach(g=>g.visible&&b.push({x:g.position.x,z:g.position.z,c:PIN.gold}));return b},
});
const open=()=>MISSIONS.filter(m=>!!m.city===(G.zone==='city')&&!S.done.includes(m.id)&&m.needs.every(n=>S.done.includes(n)));

/* ---------- talking, missions, shop ---------- */
function talkTo(n){G.mode='talk';G.who=n;unlock();pl.v=0;K.KeyW=K.KeyA=K.KeyS=K.KeyD=false;
  {const a=Math.atan2(pl.p.x-n.p.x,pl.p.z-n.p.z),r=3.0;pl.p.x=n.p.x+Math.sin(a)*r;pl.p.z=n.p.z+Math.cos(a)*r;pl.p.y=height(pl.p.x,pl.p.z);pl.yaw=a+Math.PI;pl.rig.place(pl.p.x,pl.p.y,pl.p.z,pl.yaw,normal(pl.p.x,pl.p.z,V3()),9)}const c=G.cur,back=()=>{G.mode='play';G.who=null;relock()};
  const say=(l,ch,d)=>{ui.talk(n.name,l,ch,d);ui.t&&(ui.t.babble=b)},b=l=>{n.talk=l.length*.045;for(let i=0;i<Math.min(7,l.length/13);i++)snd.oink(n.d.pitch*(.88+Math.random()*.3),.36,i*.24,i%4===3?.3:.11,false)};
  const lines=(l,ch,d)=>{say(l,ch,d);b(l[0])};
  if(c&&c.back&&c.m.giver===n.id)return lines(c.m.done,null,()=>{back();finish()});
  if(c&&c.m.giver===n.id)return lines([c.goal?'Still at it? '+c.goal+'.':'Off you go, then.'],[['On my way',back],['Give up the mission',()=>{back();G.fail('You gave up')}]]);
  const m=!c&&open().find(m=>m.giver===n.id),ch=[];if(m)ch.push([`Start "${m.title}"`,()=>{back();begin(m)}]);if(n.d.shop)ch.push(['Look at the hats',()=>{G.who=null;shop()}]);ch.push(['Chat',()=>lines([pick(n.d.chat)],null,back)],['Trot off',back]);
  lines(m?m.offer:[pick(n.d.chat)],ch)}
function begin(m){G.cur={m,marks:[],goal:''};m.start(G,G.cur);ui.big('new',m.title,'',2.6);sfx.check()}
function finish(){const c=G.cur,m=c.m;m.end?.(G,c,true);G.cur=null;S.done.push(m.id);S.truf+=m.pay;let ex=`+${m.pay} truffle${m.pay>1?'s':''}`;if(m.gift&&!S.hats.includes(m.gift)){S.hats.push(m.gift);S.hat=m.gift;wear(pl.rig,m.gift);ex+=`, and you got: ${HATS[m.gift].name}`}pl.hp=100;ui.big('good','Mission passed',ex,6);sfx.passed();save();
  if(m.id==='wolf')setTimeout(()=>ui.tip('You finished the forest story. Hunt golden acorns, get fatter, or take the bus from the Sty to Mountain View.',14),7000)}
function shop(){G.mode='shop';const L=$('hats');L.replaceChildren();ui.set('purse',`You have ${S.truf} truffle${S.truf===1?'':'s'}`);const add=(n,s,f,d)=>{const b=document.createElement('button'),a=document.createElement('b'),c=document.createElement('span');a.textContent=n;c.textContent=s;b.append(a,c);b.disabled=!!d;b.onclick=()=>{f();sfx.coin();save();shop()};L.append(b)};
  for(const k in HATS){const h=HATS[k],own=S.hats.includes(k),on=S.hat===k;add(h.name,on?'Take off':own?'Wear':`${h.cost} truffles`,()=>{if(!own){S.truf-=h.cost;S.hats.push(k)}S.hat=on?'':k;wear(pl.rig,S.hat)},!own&&S.truf<h.cost)}ui.show('shop',1)}
$('shopx').onclick=()=>{ui.show('shop',0);G.mode='play';relock()};
function die(why){pl.dead=.01;pl.hp=0;pl.lock=false;sfx.failed();const l=Math.floor(S.truf*.15);S.truf-=l;ui.big('dead','Bacon',why+(l?`. You dropped ${l} truffle${l>1?'s':''}`:''),4.4);if(G.cur)G.fail('')}
// moving between the forest and the city
function enter(zone,x,z,yaw){G.zone=S.zone=zone;const c=zone==='city';forest.visible=!c;City.show(c);G.preds=G.preds.filter(q=>q.temp?(q.gone(),false):true);G.thief=G.crime=0;pl.p.set(x,height(x,z),z);pl.yaw=cam.yaw=yaw;pl.v=0;pl.vy=0;pl.air=false;pl.kx=pl.kz=0;cam.d=2;cam.pitch=.2;cam.p.set(x-Math.sin(yaw)*3,pl.p.y+2,z-Math.cos(yaw)*3);cam.look.set(x,pl.p.y+1,z);G.pantry.t=0;pl.rig.place(x,pl.p.y,z,yaw,V3(0,1,0),9);envT=-9}
function travel(zone,[x,z,yaw]){if(G.cur){ui.tip('Finish your mission first, or talk to whoever gave it to you to give up.');G.mode='play';return relock()}G.mode='travel';const f=$('fade');f.style.opacity=1;sfx.bus();setTimeout(()=>{enter(zone,x,z,yaw);G.tod=(G.tod+.4)%24;save();f.style.opacity=0;G.mode='play';relock();ui.big('new',zone==='city'?'Mountain View':'The forest','',2.6)},900)}
function bus(){G.mode='talk';G.who=null;unlock();pl.v=0;const go=(z,s)=>()=>travel(z,s),c=[];if(G.zone==='city'&&pl.p.x>City.CX+100||G.zone==='forest')c.push(['Villa Street, for home',go('city',City.SPOT.bus)]);if(G.zone==='forest'||pl.p.x<City.CX+100)c.push(['Castro Street, downtown',go('city',City.SPOT.castro)]);if(G.zone==='city')c.push(['The Sty, in the forest',go('forest',[STOP[0],STOP[1]+1.5,2.2])]);c.push(['Stay here',()=>{G.mode='play';relock()}]);ui.talk('Bus stop',['Pigs ride free. Where to?'],c)}
function sleep(){G.mode='travel';const f=$('fade');f.style.opacity=1;snd.pig('snort',{rate:.8,vol:.6});snd.pig('snort',{rate:.75,vol:.6,at:1.1});setTimeout(()=>{G.tod=G.tod>6&&G.tod<18?20.5:7.5;pl.hp=pl.stam=100;S.ate=0;pl.food=Math.max(20,pl.food-12);envT=-9;save();f.style.opacity=0;G.mode='play';ui.tip(G.tod<12?'Good morning. You slept like a pig. Game saved.':'You napped until evening. Game saved.',5)},1900)}
function respawn(){if(G.zone==='city'){Object.assign(pl,{dead:0,hp:100,stam:100,food:Math.max(50,pl.food),mud:0,trip:0});enter('city',...City.SPOT.home);return ui.tip('You wake up at home with a sore bottom and no memory of the way back.')}
  Object.assign(pl,{dead:0,hp:100,stam:100,food:Math.max(50,pl.food),mud:0,v:0,vy:0,trip:0,yaw:0});pl.p.set(0,height(0,-14.6),-14.6);cam.yaw=0;for(const q of G.preds){if(q.temp)q.gone();else{q.state='back';q.aware=0;q.hp=q.k.hp}}G.preds=G.preds.filter(q=>!q.dead);G.thief=0;ui.tip('Grandpa Gammon dragged you home by the tail. Again.')}

/* ---------- input ---------- */
const K={},J={x:0,y:0,on:false};let locked=false,dragging=false;
const relock=()=>{if(!touch&&G.mode==='play')try{canvas.requestPointerLock()?.catch?.(()=>{})}catch{}},unlock=()=>{if(document.pointerLockElement)document.exitPointerLock()};
document.addEventListener('pointerlockchange',()=>{const w=locked;locked=document.pointerLockElement===canvas;if(w&&!locked&&G.mode==='play')pause(true)});
const look=(x,y,k=.0024)=>{cam.yaw-=x*k;cam.pitch=clamp(cam.pitch+y*k,-.32,1.15);cam.idle=0};
addEventListener('mousemove',e=>{if(G.mode==='play'&&(locked||dragging))look(e.movementX,e.movementY,locked?.0024:.0045)});
canvas.addEventListener('mousedown',e=>{if(touch)return;if(G.mode==='talk')return ui.next();if(G.mode!=='play')return;if(!locked){dragging=true;G.dragAt=[e.clientX,e.clientY];relock()}else if(e.button===0)ram()});
addEventListener('mouseup',e=>{if(dragging&&!locked&&G.dragAt&&Math.hypot(e.clientX-G.dragAt[0],e.clientY-G.dragAt[1])<4&&G.lockTried)ram();G.lockTried=true;dragging=false});
canvas.addEventListener('wheel',e=>{e.preventDefault();cam.dist=clamp(cam.dist+e.deltaY*.004,2.6,9)},{passive:false});
addEventListener('keydown',e=>{const k=e.code;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(k))e.preventDefault();if(e.repeat)return;K[k]=true;
  if(G.mode==='talk'){if(/^Digit[1-9]$/.test(k))ui.pick(+k[5]-1);else if(k==='KeyE'||k==='Space'||k==='Enter'){if(document.activeElement?.tagName!=='BUTTON'||k==='KeyE'){e.preventDefault();ui.next()}}return}
  if(k==='Escape'||k==='KeyP'){if(G.mode==='shop')$('shopx').click();else if(G.mode==='map')map();else if(G.mode==='play')pause(true);else if(G.mode==='pause')pause(false);return}
  if(k==='KeyM'||k==='Tab')return map();if(G.mode!=='play')return;if(k==='KeyE')act();if(k==='KeyF')ram();if(k==='Space')jump();if(k==='KeyG')snd.oink(.9+Math.random()*.3,.6)});
addEventListener('keyup',e=>K[e.code]=false);addEventListener('blur',()=>{for(const k in K)K[k]=false;J.x=J.y=0});
function pause(b){if(b&&G.mode!=='play')return;G.mode=b?'pause':'play';ui.show('pause',b);snd.suspend(b);if(b){unlock();stats();save()}else relock()}
function map(){if(G.mode==='map'){G.mode='play';ui.show('bigmap',0);relock()}else if(G.mode==='play'){G.mode='map';unlock();ui.show('bigmap',1);bigmap(G)}}
$('mapx').onclick=map;$('resume').onclick=()=>pause(false);$('vol').oninput=e=>snd.setVol(+e.target.value/100);$('q').onclick=()=>{auto=false;quality((ql+1)%3);try{localStorage.setItem(QKEY,ql)}catch{}};
let sure=0;$('wipe').onclick=e=>{if(!sure){sure=1;e.target.textContent='Press again to erase everything';return}try{localStorage.removeItem(KEYSAVE)}catch{}Object.assign(S,{done:[],truf:0,fat:.22,hats:[],hat:'',gold:[],eaten:0,kos:0,ate:0,zone:G.zone});if(G.cur)G.fail('');sure=0;e.target.textContent='Start over';wear(pl.rig,'');goldM.forEach(g=>g.visible=true);save();respawn();pause(false)};
function stats(){ui.set('stats',`${kg(S.fat)} kg (${rank(S.fat)}). ${S.eaten} things eaten. ${S.done.length} of ${MISSIONS.length} missions. ${S.gold.length} of ${GOLD.length} golden acorns. ${S.kos} predators seen off.`)}
if(touch){document.body.classList.add('touch');const st=$('stick'),kn=$('knob');let id=null,lk=null,lx,ly;const mv=t=>{const r=st.getBoundingClientRect(),x=(t.clientX-r.left-r.width/2)/(r.width*.42),y=(t.clientY-r.top-r.height/2)/(r.width*.42),l=Math.max(1,Math.hypot(x,y));J.x=x/l;J.y=y/l;kn.style.transform=`translate(${J.x*38}px,${J.y*38}px)`};
  st.addEventListener('touchstart',e=>{e.preventDefault();id=e.changedTouches[0].identifier;mv(e.changedTouches[0])},{passive:false});
  canvas.addEventListener('touchstart',e=>{e.preventDefault();if(G.mode==='talk')return ui.next();const t=e.changedTouches[0];lk=t.identifier;lx=t.clientX;ly=t.clientY},{passive:false});
  addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===id)mv(t);if(t.identifier===lk){look(t.clientX-lx,t.clientY-ly,.006);lx=t.clientX;ly=t.clientY}}},{passive:true});
  const end=e=>{for(const t of e.changedTouches){if(t.identifier===id){id=null;J.x=J.y=0;kn.style.transform=''}if(t.identifier===lk)lk=null}};addEventListener('touchend',end);addEventListener('touchcancel',end);
  const hold=(b,k)=>{const e=$(b);e.addEventListener('touchstart',v=>{v.preventDefault();K[k]=true},{passive:false});for(const q of['touchend','touchcancel'])e.addEventListener(q,()=>K[k]=false)},tap=(b,f)=>$(b).addEventListener('touchstart',v=>{v.preventDefault();if(G.mode==='play')f()},{passive:false});
  hold('bS','ShiftLeft');hold('bQ','KeyQ');hold('bC','KeyC');tap('bE',()=>act());tap('bF',()=>ram());tap('bJ',()=>jump());$('bM').onclick=()=>pause(true);$('miniw').onclick=map}

/* ---------- the player ---------- */
let target=null;
function findTarget(){target=null;if(pl.dead||pl.eatT>0||pl.swim)return;const fx=pl.p.x+Math.sin(pl.yaw)*.9,fz=pl.p.z+Math.cos(pl.yaw)*.9;
  const near2=(q,r)=>Math.hypot(pl.p.x-q[0],pl.p.z-q[1])<r;let best=2.7;for(const n of G.npcs){const d=Math.hypot(n.p.x-pl.p.x,n.p.z-pl.p.z);if(d<best&&(!n.race||n.race.home)&&!G.heat){best=d;target={n}}}if(target)return;
  if(!G.heat&&(G.zone==='city'?City.STOPS.some(s=>near2(s,2.6)):near2(STOP,2.4)))return target={bus:1};
  if(G.zone==='city'&&pl.p.y>2){if(near2(City.BED,2.3))return target={bed:1};if(near2(City.FRIDGE,2))return target={fridge:1};return}
  if(G.cur?.m.id==='opera'&&!G.cur.back&&near2(City.STAGE,3.8))return target={sing:1};
  const f=G.pantry.nearest(fx,fz,1.35,o=>!o.hid&&!(FOOD[o.t].dig&&o.k<.9));if(f)return target={f};const t=G.pantry.nearest(fx,fz,1.7,o=>o.hid);if(t)return target={d:t};
  if(Math.hypot(pl.p.x-P.wallow.x,pl.p.z-P.wallow.z)<8&&pl.mud<.99)target={mud:1};else if(Math.hypot(pl.p.x+173,pl.p.z-180)<7)target={road:1}}
function act(){if(!target||pl.eatT>0||pl.air||pl.lock)return;const t=target;if(t.n)return talkTo(t.n);if(t.road)return travel('city',City.SPOT.castro);if(t.bus)return bus();if(t.bed)return sleep();
  if(t.fridge){if(S.ate)return ui.sub('You','Empty. Someone ate it all. It was me.');S.ate=1;pl.eatT=.9;sfx.crunch();sfx.munch();pl.food=Math.min(100,pl.food+35);pl.hp=100;return ui.sub('You','Leftover lasagne. The good stuff.')}
  if(t.sing){pl.eatT=1;pl.rollT=0;pl.song=1;snd.pig('oink',{rate:1.2,vol:1});snd.pig('squeal',{rate:.8,vol:.35,at:.35});cam.shake=.2;return G.cur.m.on(G,G.cur,'sang')}if(t.mud){pl.rollT=1.7;pl.eatT=1.7;sfx.step('mud',1.5);snd.oink(1.2,.4,.4);return}
  const o=t.f||t.d;pl.yaw=Math.atan2(o.x-pl.p.x,o.z-pl.p.z);pl.eatT=t.d?1.15:.85;pl.v=0;pl.job=t;t.d?sfx.dig():(sfx.crunch(),sfx.munch())}
function doneEating(){const t=pl.job;pl.job=null;pl.song=0;if(!t)return;if(t.d){G.pantry.dig(t.d);puff(t.d.x,t.d.y+.1,t.d.z,10,[.12,.07,.04],.4);snd.oink(1.3,.5);S.truf++;sfx.coin();G.cur?.m.on?.(G,G.cur,'dug');ui.flash('+1 truffle');setTimeout(()=>G.pantry.eat(t.d),900);save();return}
  const o=t.f,f=FOOD[o.t];if(!o.on)return;G.pantry.eat(o);S.eaten++;pl.food=Math.min(100,pl.food+f.fill);pl.hp=clamp(pl.hp+f.hp,1,100);pl.stam=Math.min(100,pl.stam+f.fill*1.2);const r=rank(S.fat);S.fat=Math.min(1.2,S.fat+f.fat);if(rank(S.fat)!==r){ui.tip(`You have grown to ${kg(S.fat)} kg. New rank: ${rank(S.fat)}. Heavier pigs hit harder and tire faster.`);sfx.gold()}
  if(Math.random()<.35)snd.oink(1,.4);if(o.t==='toadstool'){pl.trip=14;ui.sub('You','Why is the grass singing?')}if(f.farm&&G.onFarm)G.thief=25;if(G.zone==='city'&&(f.city||o.x>City.CX+158&&o.x<City.CX+206&&o.z<-108)&&City.witnesses(pl.p)){G.crime+=o.t==='bin'?.5:1;if(G.crime>=3){G.callOfficers(G.crime>=7?3:G.crime>=5?2:1);G.crime=Math.max(G.crime,3)}else if(G.crime>=2&&!G.heat)ui.tip('People are staring. Keep stealing food and someone will call animal control.')}G.cur?.m.on?.(G,G.cur,'ate',o.t)}
function jump(){if(pl.dead||pl.air||pl.eatT>0||pl.lock||pl.swim||pl.stam<8)return;pl.vy=5.6-S.fat*.8;pl.air=true;pl.stam-=8;snd.oink(1.5,.25,0,.12)}
function ram(){if(pl.dead||pl.eatT>0||pl.rcool>0||pl.swim||pl.lock)return;if(pl.stam<16)return ui.tip('Out of puff. Slow down or eat something.',2.5);pl.stam-=16;pl.ram=.5;pl.rcool=.85;pl.rh=new Set();sfx.whoosh();snd.pig('oink',{rate:1.25,vol:.6})}
const N1=V3(),N2=V3();
function player(dt){const p=pl.p,fat=S.fat;
  if(pl.dead){pl.dead+=dt;pl.v=0;pl.rig.update(dt,{down:true,kick:pl.dead<1.2?1:0});if(pl.dead>4.4)respawn();return}
  let ix=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+J.x,iy=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)-J.y,l=Math.hypot(ix,iy);if(l>1){ix/=l;iy/=l;l=1}
  const g=height(p.x,p.z),dep=-g;pl.swim=dep>.62&&!pl.air;const sprint=(K.ShiftLeft||K.ShiftRight)&&l>.3&&pl.stam>1&&!pl.puffed;pl.sneak=!!(K.KeyC||K.ControlLeft)&&!sprint&&!pl.swim;pl.sniff=!!K.KeyQ;
  if(pl.eatT>0){pl.eatT-=dt;l=0;if(pl.rollT>0){pl.rollT-=dt;pl.mud=Math.min(1,pl.mud+dt*.40);if(Math.random()<dt*22)drops(p.x,p.y+.3,p.z,2,[.10,.06,.03])}if(pl.eatT<=0)doneEating()}if(pl.lock)l=0;
  let max=pl.swim?2.9:pl.sneak?1.5:sprint?9.0-fat*.75:3.7;if(pl.sniff)max=Math.min(max,2.6);if(dep>.15&&!pl.swim)max*=.72;if(pl.food<=0)max*=.75;
  if(sprint){pl.stam-=dt*(7.6+fat*2.6);if(pl.stam<=1)pl.puffed=true}else{pl.stam=Math.min(100,pl.stam+dt*(l<.1?17:10)*(pl.food>15?1:.5));if(pl.stam>18)pl.puffed=false}
  if(l>.05){const a=cam.yaw+Math.atan2(-ix,iy);pl.yaw+=clamp(angDiff(pl.yaw,a),-1.2,1.2)*Math.min(1,dt*(sprint?6:9));const t=clamp(angDiff(pl.yaw,a),-1,1);pl.rig.lean=-t*.16*smooth(3,8,pl.v)}else pl.rig.lean=0;
  pl.v=damp(pl.v,l*max,pl.air?1.2:l*max>pl.v?3.6:6.5,dt);if(pl.ram>0){pl.ram-=dt;pl.v=Math.max(pl.v,11.5)}pl.rcool-=dt;
  // steep ground stops even a determined pig
  const nx=p.x+Math.sin(pl.yaw)*pl.v*dt+(pl.kx||0)*dt,nz=p.z+Math.cos(pl.yaw)*pl.v*dt+(pl.kz||0)*dt;pl.kx=(pl.kx||0)*(1-6*dt);pl.kz=(pl.kz||0)*(1-6*dt);
  normal(p.x,p.z,N1);const up=(height(nx,nz)-g);let k=1;if(N1.y<.80&&up>0)k=smooth(.62,.80,N1.y);p.x+=(nx-p.x)*k;p.z+=(nz-p.z)*k;if(N1.y<.66&&!pl.air){p.x+=N1.x*4*dt;p.z+=N1.z*4*dt}
  collide(p,.38+fat*.12);
  const h=height(p.x,p.z),fl=Math.max(h,-.62);if(pl.air){pl.vy-=14.5*dt;p.y+=pl.vy*dt;if(p.y<=fl){p.y=fl;pl.air=false;if(h<-.3){sfx.splash();drops(p.x,0,p.z,26,[.5,.6,.6],4)}else{sfx.step('dirt',1.6);puff(p.x,p.y,p.z,6,[.35,.28,.2]);pl.rig.jv-=2.4+fat*2;cam.shake=Math.max(cam.shake,.10+fat*.12)}pl.vy=0}}else if(p.y-fl>.38&&pl.v>4){pl.air=true;pl.vy=0}else p.y=damp(p.y,fl,22,dt);
  if(dep>.3){pl.mud=Math.max(0,pl.mud-dt*(dep>.6?.35:.12));if(pl.v>1&&Math.random()<dt*14)drops(p.x,.02,p.z,2,[.55,.62,.6],1.6)}else pl.mud=Math.max(0,pl.mud-dt*.0022);
  const sf=surface(p.x,p.z),inW=Math.hypot(p.x-P.wallow.x,p.z-P.wallow.z)<8.2;if(inW&&pl.v>.5)pl.mud=Math.min(1,pl.mud+dt*.05);
  pl.hidden=false;for(const b of W.spots.bush)if(Math.abs(b.x-p.x)<2&&Math.hypot(b.x-p.x,b.z-p.z)<b.r){pl.hidden=pl.v<2.2;break}
  pl.stepT-=dt*pl.v;if(pl.stepT<0&&!pl.air&&pl.v>.4){pl.stepT=pl.v>6?1.5:.72;sfx.step(dep>.05?'water':inW?'mud':sf==='dirt'?'dirt':'grass',pl.sneak?.4:1);if(pl.v>6&&dep<0)puff(p.x-Math.sin(pl.yaw)*.6,p.y+.05,p.z-Math.cos(pl.yaw)*.6,2,sf==='dirt'?[.42,.33,.22]:[.26,.24,.14],.28,.5)}
  if(pl.ram>0)for(const q of G.preds){if(pl.rh.has(q)||q.state==='down')continue;const dx=q.p.x-p.x,dz=q.p.z-p.z,d=Math.hypot(dx,dz);if(d<1.75+q.k.r&&(dx*Math.sin(pl.yaw)+dz*Math.cos(pl.yaw))/d>.15){pl.rh.add(q);q.hit(24+fat*24,dx/d,dz/d);cam.shake=.6;pl.v*=.3;pl.ram=.05;puff(q.p.x,q.p.y+.5,q.p.z,12,[.5,.45,.38],.5,2);ui.flash(pick(['Wham!','Oof!','Pork power!','Boing!']))}}
  // body
  pl.food=Math.max(0,pl.food-dt*(sprint?.38:.17));if(pl.food<=0){pl.hp-=dt*1.1;if(pl.hp<=0)die('Starved, of all things')}else if(pl.food>35)pl.hp=Math.min(100,pl.hp+dt*(G.heat?.5:2.2));pl.trip=Math.max(0,pl.trip-dt);
  pl.rig.fat=damp(pl.rig.fat,fat,3,dt);pl.rig.u.uMud.value=pl.mud;normal(p.x,p.z,N2,.6);if(pl.air||pl.swim)N2.set(0,1,0);pl.rig.place(p.x,p.y,p.z,pl.yaw,N2,dt);const roll=pl.rollT>0;
  pl.rig.update(dt,{speed:pl.v,air:pl.air&&!pl.swim,sneak:pl.sneak,swim:pl.swim,eating:pl.eatT>0&&!roll&&!pl.song||pl.sniff&&pl.v<3&&!pl.swim,ram:pl.ram>0,down:roll,kick:roll?1:0,pant:pl.puffed,look:l<.05?clamp(angDiff(pl.yaw,cam.yaw),-.7,.7)*.6:0});
  if(pl.sniff)sniff(dt)}
let snT=0;function sniff(dt){snT-=dt;if(snT>0)return;snT=.07;const p=pl.p,A=[.16,.95,.32];const t=G.pantry.nearest(p.x,p.z,75,o=>o.hid);
  if(t){const d=Math.hypot(t.x-p.x,t.z-p.z);for(let i=0;i<3;i++){const k=Math.random()*Math.min(1,16/d),x=lerp(p.x,t.x,k)+Math.sin(k*9+G.time*2)*.35,z=lerp(p.z,t.z,k)+Math.cos(k*8+G.time*2)*.35;scent.add(x,height(x,z)+.25+Math.random()*.3,z,(t.x-p.x)/d*1.6,.12,(t.z-p.z)/d*1.6,1.3,.30,A,{al:.55})}for(let i=0;i<2;i++)scent.add(t.x+rnd(.3),t.y+.1,t.z+rnd(.3),0,.9,0,1.7,.4,A,{al:.6})}
  for(let i=0;i<7;i++){const o=pick(G.pantry.items);if(o.on&&!o.hid&&Math.hypot(o.x-p.x,o.z-p.z)<42)scent.add(o.x,o.y+.35,o.z,0,.4,0,1.2,.26,o.t==='toadstool'?[1,.12,.05]:[1,.62,.2],{al:.7})}}

/* ---------- camera ---------- */
const T1=V3(),T2=V3();
function camera(dt){if(G.mode==='talk'&&G.who){const n=G.who.p,tall=innerWidth<innerHeight,a=Math.atan2(pl.p.x-n.x,pl.p.z-n.z)+.95,r=tall?3.9:3.1;T1.set(n.x+Math.sin(a)*r,n.y+1.05,n.z+Math.cos(a)*r);T1.y=Math.max(T1.y,height(T1.x,T1.z)+.6);T2.set(n.x*.86+pl.p.x*.14,n.y+(tall?.15:.42),n.z*.86+pl.p.z*.14);const k=1-Math.exp(-5*dt);cam.p.lerp(T1,k);cam.look.lerp(T2,k)}
  else{const run=smooth(5,9,pl.v),hy=1.02+S.fat*.12;if(locked||touch||1){cam.idle=(cam.idle||0)+dt;if(cam.idle>2.4&&pl.v>2&&!K.KeyS&&!pl.lock)cam.yaw+=angDiff(cam.yaw,pl.yaw)*Math.min(1,dt*.9)}
    let D=cam.dist+run*.9-(pl.sniff?1.2:0)-(pl.hidden?.8:0);const cp=Math.cos(cam.pitch),dx=-Math.sin(cam.yaw)*cp,dy=Math.sin(cam.pitch),dz=-Math.cos(cam.yaw)*cp;T2.set(pl.p.x,pl.p.y+hy,pl.p.z);
    // pull in for walls and trunks
    for(let d=1.2;d<D;d+=.25){const x=T2.x+dx*d,z=T2.z+dz*d,y=T2.y+dy*d;let hit=false;for(const c of near(x,z))if(c.r>.15&&y<c.top&&Math.hypot(x-c.x,z-c.z)<c.r+.12&&c.r>.3){hit=true;break}if(!hit)for(const b of W.boxes)if(b.top>20&&y<13&&x>b.x0-.2&&x<b.x1+.2&&z>b.z0-.2&&z<b.z1+.2){hit=true;break}if(hit){D=d-.15;break}}
    cam.d=D<cam.d?damp(cam.d,D,16,dt):damp(cam.d,D,3,dt);T1.set(T2.x+dx*cam.d,T2.y+dy*cam.d,T2.z+dz*cam.d);T1.y=Math.max(T1.y,Math.max(height(T1.x,T1.z),0)+.38);
    const k=1-Math.exp(-16*dt);cam.p.lerp(T1,k);T2.addScaledVector(T3.set(Math.sin(cam.yaw),0,Math.cos(cam.yaw)),.8);cam.look.lerp(T2,1-Math.exp(-20*dt));const f=(innerWidth<innerHeight?72:58)+run*9+(pl.ram>0?6:0);if(Math.abs(cam3.fov-f)>.05){cam3.fov=damp(cam3.fov,f,5,dt);cam3.updateProjectionMatrix()}}
  cam.shake=Math.max(0,cam.shake-dt*1.6);const s=cam.shake*.14;cam3.position.copy(cam.p);cam3.lookAt(cam.look);cam3.position.x+=rnd(s);cam3.position.y+=rnd(s)}
const T3=V3();
function titleCam(){const t=G.time*.05,a=2.45+Math.sin(t)*.22,wide=innerWidth>820;cam3.position.set(pl.p.x+Math.sin(a)*3.1,pl.p.y+.95,pl.p.z+Math.cos(a)*3.1);T1.set(pl.p.x,pl.p.y+.72,pl.p.z);T2.set(Math.cos(a),0,-Math.sin(a)).multiplyScalar(wide?-1.05:0);T1.add(T2);if(!wide)T1.y-=.55;cam3.lookAt(T1);cam.p.copy(cam3.position);cam.look.copy(T1)}

/* ---------- light and air ---------- */
const envS=new THREE.Scene();let pm,envRT,envT=-9,sky;const C=(r,g,b)=>new THREE.Color(r,g,b),mixC=(o,a,b,k)=>o.copy(a).lerp(b,k);
const DAYZ=C(.085,.21,.50),DAYH=C(.50,.64,.76),DUSZ=C(.10,.13,.30),DUSH=C(.80,.42,.24),NIZ=C(.004,.008,.022),NIH=C(.014,.024,.044),tmpC=C(0,0,0),up=V3(0,1,0),sd=V3();
function light(dt,force){const h=G.tod,a=h>=5&&h<20.5?(h-5)/15.5*Math.PI:Math.PI+((h<5?h+24:h)-20.5)/8.5*Math.PI;sd.set(Math.cos(a)*.92,Math.sin(a)*.86,.42).normalize();const y=sd.y;
  const day=smooth(-.10,.24,y),dusk=smooth(-.22,.02,y)*(1-smooth(.10,.46,y));G.night=1-day;U.uSun.value.copy(sd);mixC(U.uZen.value,NIZ,DAYZ,day);U.uZen.value.lerp(DUSZ,dusk*.6);mixC(U.uHor.value,NIH,DAYH,day);U.uHor.value.lerp(DUSH,dusk*.72);U.uGlow.value.setRGB(1,lerp(.86,.46,dusk),lerp(.60,.15,dusk)).multiplyScalar(smooth(-.2,.04,y)*lerp(.55,1.25,dusk));U.uNight.value=smooth(.35,1,G.night);
  const moon=y<-.02;sun.color.setRGB(1,lerp(.93,.60,dusk),lerp(.80,.32,dusk));if(moon)sun.color.setRGB(.50,.66,1);sun.intensity=moon?smooth(.02,.2,-y)*1.5:smooth(-.02,.12,y)*4.1;hemi.intensity=lerp(G.zone==='city'?.8:.42,1.0,day);hemi.color.copy(U.uZen.value).lerp(U.uHor.value,.6).addScalar(lerp(.13,.03,day));hemi.groundColor.setRGB(.10,.085,.05).multiplyScalar(day+.12);
  U.uTrans.value=moon?.12:sun.intensity/4.1;glow.value=day;const L=moon?T1.copy(sd).negate():T1.copy(sd);scene.fog.color.copy(U.uHor.value).lerp(tmpC.setRGB(.30,.40,.36).multiplyScalar(day+.03),.28);scene.fog.density=lerp(.0034,.0068,Math.max(G.night*.7,dusk*.8))*(G.zone==='city'?.55:1);City.night(smooth(.35,.8,G.night));
  // shadow box follows the pig, snapped to texels so edges do not crawl
  const f=G.mode==='title'?pl.p:T2.copy(pl.p).addScaledVector(T3.set(Math.sin(cam.yaw),0,Math.cos(cam.yaw)),17),tx=2*SH/QL[ql].sh*4;sun.target.position.set(Math.round(f.x/tx)*tx,Math.round(f.y),Math.round(f.z/tx)*tx);sun.position.copy(sun.target.position).addScaledVector(L,130);
  U.uSunV.value.copy(L).transformDirection(cam3.matrixWorldInverse);R.toneMappingExposure=lerp(.92,1.75,G.night);
  if(U.glow)U.glow.emissiveIntensity=smooth(.35,.8,G.night)*3.2+.05;const ls=[...W.lamps].sort((p,q)=>Math.hypot(p[0]-pl.p.x,p[2]-pl.p.z)-Math.hypot(q[0]-pl.p.x,q[2]-pl.p.z));lampL.forEach((l,i)=>{l.position.set(...ls[i]);l.color.set(City.inHome(pl.p)?0xffe0ba:0xffa050);l.intensity=Math.max(smooth(.35,.8,G.night)*16,City.inHome(pl.p)&&!i?13:0)});
  if(force||Math.abs(G.tod-envT)>.3){envT=G.tod;U.uDisc.value=0;const rt=pm.fromScene(envS,0,.1,10);U.uDisc.value=1;envRT?.dispose();envRT=rt;scene.environment=rt.texture}scene.environmentIntensity=lerp(.85,.72,day)}
let airT=0;function air(dt){airT-=dt;if(airT>0)return;airT=.09;const a=Math.random()*6.28,r=4+Math.random()*16,x=pl.p.x+Math.cos(a)*r,z=pl.p.z+Math.sin(a)*r,y=height(x,z);if(G.night>.6)glowP.add(x,y+.3+Math.random()*1.6,z,rnd(.35),rnd(.2),rnd(.35),3,.085,[.75,1,.25]);else{if(G.zone==='forest'&&W.forest(x,z)>.4&&Math.random()<.4)dust.add(x,y+7+Math.random()*3,z,.4+rnd(.4),-.9-Math.random()*.5,rnd(.4),8,.085,pick([[.55,.32,.08],[.42,.40,.10],[.60,.22,.06]]));glowP.add(x,y+.4+Math.random()*2.5,z,rnd(.12),.04,rnd(.12),4,.028,[.9,.75,.45],{al:.5*(1-G.night)})}}

/* ---------- golden acorns ---------- */
const GOLD=[[0,-26],[80,-102],[-125,-139],[150,121],[-122,132.5],[42,105],[-60,-95],[118,20],[-205,40],[20,190],[-30,-200],[195,-60]];
function golds(){const g1=new THREE.SphereGeometry(.2,20,14).scale(1,1.35,1),g2=new THREE.SphereGeometry(.225,20,10,0,7,0,1.5).translate(0,.06,0),g3=new THREE.CylinderGeometry(.02,.03,.16,8).translate(0,.34,0),m=new THREE.MeshStandardMaterial({color:0xffc021,metalness:1,roughness:.2,emissive:0x7a4a00,emissiveIntensity:.7}),m2=new THREE.MeshStandardMaterial({color:0xa86a10,metalness:1,roughness:.4,emissive:0x3a2000});
  GOLD.forEach(([x,z],i)=>{const g=new THREE.Group();g.add(new THREE.Mesh(g1,m),new THREE.Mesh(g2,m2),new THREE.Mesh(g3,m2));g.position.set(x,Math.max(height(x,z),-.3)+.75,z);g.visible=!S.gold.includes(i);scene.add(g);goldM.push(g)})}

/* ---------- each frame ---------- */
let hudT=0,nightHunt=false,fps=60,slow=0,saveT=0;const lab=$('label'),proj=V3();
function rules(dt){const city=G.zone==='city';G.crime=Math.max(0,G.crime-dt*.025);G.safe=city?City.inHome(pl.p):Math.hypot(pl.p.x,pl.p.z)<31;if(!city&&pl.p.z>187&&pl.p.x<-150&&!G.cur)return travel('city',City.SPOT.castro);G.onFarm=Math.hypot(pl.p.x-P.farm.x,pl.p.z-P.farm.z)<62;G.thief=Math.max(0,G.thief-dt);
  G.heat=Math.min(5,G.preds.reduce((n,q)=>n+(q.state==='chase'?q.boss?3:q.kind==='bear'?3:q.kind==='farmer'?2:1:0),0));
  if(!city&&G.night>.8&&!nightHunt&&!G.safe&&!G.cur){nightHunt=true;const a=Math.random()*6.28;for(let i=0;i<2;i++){const x=pl.p.x+Math.cos(a+i*.1)*60,z=pl.p.z+Math.sin(a+i*.1)*60;if(height(x,z)>.5&&Math.hypot(x,z)<EDGE)G.addPred('wolf',x,z,{temp:true,hunt:true})}ui.tip('Night falls and the wolves are out. The Sty is safe.')}if(G.night<.2)nightHunt=false;
  goldM.forEach((g,i)=>{if(!g.visible)return;g.rotation.y=G.time*1.6;g.position.y+=Math.sin(G.time*2)*.0016;if(Math.hypot(g.position.x-pl.p.x,g.position.z-pl.p.z)<1.3&&Math.abs(g.position.y-pl.p.y)<2.2){g.visible=false;S.gold.push(i);S.truf+=2;sfx.gold();ui.big('new','Golden acorn',`${S.gold.length} of ${GOLD.length} found. +2 truffles`,3);save()}});
  const c=G.cur;if(c&&!pl.dead){if(!c.back){const r=c.m.tick(G,c,dt);if(G.cur&&r==='back'){c.back=true;c.boss=null;c.marks=[];sfx.check()}}if(c.back){const n=G.npc(c.m.giver);c.goal=`Go back to ${n.name}`;c.marks=[{x:n.p.x,z:n.p.z,r:1.5}]}}
  const mk=G.cur?G.cur.marks.filter(m=>!m.area):open().map(m=>{const n=G.npc(m.giver);return{x:n.p.x,z:n.p.z,r:1.25}});beams.forEach((b,i)=>{const m=mk[i];b.visible=!!m;if(m){const r=m.small?.35:m.r||1.5;b.position.set(m.x,Math.max(height(m.x,m.z),0)-.1,m.z);b.scale.set(r,m.small?1.6:r>3?3.2:3,r)}})}
function hud(){ui.bar('hp',pl.hp);ui.bar('st',pl.stam);ui.bar('fd',pl.food);ui.bar('mdb',pl.mud*100);$('fdw').classList.toggle('low',pl.food<18);$('hpw').classList.toggle('low',pl.hp<30);ui.set('truf',String(S.truf));ui.set('kg',kg(S.fat)+' kg');const h=Math.floor(G.tod),m=Math.floor(G.tod%1*6)*10;ui.set('clock',`${h}:${String(m).padStart(2,'0')}`);ui.stars(G.heat);
  ui.set('goal',G.cur?.goal||'');ui.show('goalw',!!G.cur?.goal);const b=G.cur?.boss;ui.show('boss',!!b);if(b){ui.set('bossn',b.name);ui.bar('bossb',b.k*100)}
  let st='';if(pl.hidden)st='Hidden';else if(pl.sneak)st='Sneaking';else if(pl.swim)st='Swimming';else if(G.safe)st=G.zone==='city'?'Home, safe and carpeted':'Safe in the Sty';const e=G.preds.find(q=>q.rig.g.visible&&q.aware>.25&&q.state!=='chase'&&q.state!=='flee');if(e&&!G.heat)st=`${e.k.name} is sniffing the air`;ui.set('state',st);ui.show('state',!!st);
  findTarget();const t=target;let s='';if(t)s=t.n?`Talk to ${t.n.name}`:t.f?`Eat ${FOOD[t.f.t].name}`:t.d?'Dig here':t.mud?'Roll in the mud':t.bus?'Take the bus':t.bed?'Sleep':t.fridge?'Raid the fridge':t.sing?'Oink for the crowd':'Walk to Mountain View';ui.prompt('E',G.mode==='play'?s:'');minimap(G);
  // name over the nearest pig
  let n=null,bd=11;for(const q of[...G.npcs,...G.piglets]){const d=q.p.distanceTo(pl.p);if(d<bd){bd=d;n=q}}if(n&&G.mode==='play'){proj.copy(n.p);proj.y+=1.35*(n.d.size||1);proj.project(cam3);if(proj.z<1){lab.hidden=false;lab.textContent=n.name;lab.style.transform=`translate(-50%,-100%) translate(${(proj.x*.5+.5)*innerWidth}px,${(-proj.y*.5+.5)*innerHeight}px)`}else lab.hidden=true}else lab.hidden=true}
function draw(){R.info.reset();document.body.classList.toggle('talking',G.mode==='talk');if(G.mode==='talk')for(const b of beams)b.visible=false;U.uCam.value.copy(cam3.position);cam3.updateMatrixWorld();W.lod(cam3.position.x,cam3.position.z,QL[ql].post?1:.75);
  if(comp){const u=fin.uniforms;proj.copy(cam3.position).addScaledVector(U.uSun.value,500).project(cam3);const on=proj.z<1&&G.mode!=='map'?smooth(1.7,.7,Math.max(Math.abs(proj.x),Math.abs(proj.y)))*smooth(-.05,.08,U.uSun.value.y):0;u.sunP.value.set(proj.x*.5+.5,proj.y*.5+.5);u.ray.value=on;u.t.value=G.time;u.trip.value=damp(u.trip.value,pl.trip>0?Math.min(1,pl.trip/3):0,2,.03);u.sniff.value=damp(u.sniff.value,pl.sniff?1:0,6,.03);u.grey.value=pl.dead?Math.min(1,pl.dead):0;comp.render()}else R.render(scene,cam3)}
// pigs mutter to themselves all day
let mutT=3;function mutter(dt){mutT-=dt;if(mutT>0)return;mutT=2.5+Math.random()*4;snd.setFat(S.fat);if(Math.random()<.45)return snd.pig(pl.v>5?'snort':'grunt',{rate:1.1-S.fat*.22,vol:.26});
  const near=[...G.npcs,...G.piglets].map(n=>[n,n.p.distanceTo(pl.p)]).filter(q=>q[1]<24);if(!near.length)return;const[n,d]=pick(near),a=angDiff(cam.yaw,Math.atan2(n.p.x-pl.p.x,n.p.z-pl.p.z));snd.pig(pick(['grunt','grunt','snort','oink']),{rate:n.d.piglet?1.6:Math.pow(n.d.pitch,.65),vol:.5/(1+d*.22),pan:clamp(-Math.sin(a)*.8,-1,1)})}
function sim(dt){if(G.mode==='play'&&!pl.dead)mutter(dt);const play=G.mode==='play'||G.mode==='talk'||G.mode==='shop';G.time+=dt;U.uTime.value=G.time;beamM.uniforms.t.value=G.time;
  if(play){G.tod=(G.tod+dt*24/900)%24;if(G.mode==='play')player(dt);else pl.rig.update(dt,{look:.0,chew:true});for(const q of G.preds)q.update(dt,G);if(G.preds.some(q=>q.dead))G.preds=G.preds.filter(q=>!q.dead);if(G.mode==='play')rules(dt)}else if(G.mode==='title')pl.rig.update(dt,{eating:Math.sin(G.time*.35)>.55,look:Math.sin(G.time*.4)*.4});
  if(G.zone==='city')City.update(dt,G,ui);for(const n of G.npcs)n.update(dt);for(const n of[...G.piglets])n.update(dt);G.pantry.update(dt,pl.p.x,pl.p.z);air(dt);dust.update(dt);glowP.update(dt);scent.update(dt);const dep=-height(pl.p.x,pl.p.z);U.uPig.value.set(pl.p.x,dep>.02||Math.hypot(pl.p.x-P.wallow.x,pl.p.z-P.wallow.z)<8.4?Math.min(1,.25+pl.v*.2):0,pl.p.z);
  G.mode==='title'?titleCam():camera(dt);light(dt);
  const wd=Math.min(Math.abs(Math.hypot(pl.p.x-P.lake.x,pl.p.z-P.lake.z)-30),polyDist(pl.p.x,pl.p.z,RIVER));snd.ambience(dt,{night:G.night,water:1-smooth(8,45,wd),wind:.5+.5*Math.sin(G.time*.13),heat:G.mode==='play'?G.heat:0});
  hudT-=dt;if(hudT<0&&G.mode!=='title'){hudT=.05;hud()}saveT+=dt;if(saveT>20&&play){saveT=0;save()}}
let last=0;function loop(t){requestAnimationFrame(loop);const real=(t-last)/1000;last=t;if(document.hidden)return;const dt=Math.min(.05,Math.max(.001,real));
  if(G.mode==='pause'||G.mode==='map')return;sim(pl.dead?dt*.45:dt);draw();
  // step graphics down if the machine is struggling
  if(auto&&real<.5){fps=lerp(fps,1/real,.03);slow=fps<22?slow+real:0;if(slow>6&&ql>0){quality(ql-1);slow=0;fps=60}}}

/* ---------- start ---------- */
(async()=>{const total=15;let n=0;const step=async t=>{n++;$('loadt').textContent=t;$('loadb').style.width=n/total*100+'%';await new Promise(r=>setTimeout(r,20))};
  const had=load();try{const q=localStorage.getItem(QKEY);if(q!==null&&QL[+q]){ql=+q;auto=false}}catch{}await step('Fattening pigs');prepare('pig');await step('Sharpening teeth');prepare('wolf');await step('Waking the bear');prepare('bear');await step('Hiring a farmer');prepare('dog');prepare('farmer');
  await Promise.race([document.fonts.load('40px "Alfa Slab One"'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
  const w=await W.create(forest,step);const stock=await City.create(scene,step);paintCity();sky=w.sky;scene.add(sky);await step('Dropping acorns');G.pantry=new Pantry(scene,stock);dust=new Points(420,{});glowP=new Points(160,{add:1});scent=new Points(420,{add:1,xray:1});golds();paintMap(w.mask,w.maskSize);
  await step('Inviting the neighbours');pl.rig=spawn('pig',{fat:S.fat});scene.add(pl.rig.g);wear(pl.rig,S.hat);for(const d of NPCS)G.npcs.push(new Pig(d,d.x,d.z));
  for(const[k,x,z,o]of[['wolf',146,110],['wolf',156,120],['wolf',142,124],['wolf',-62,-178],['wolf',-54,-184],['wolf',178,-8],['wolf',-205,-20],['wolf',30,170],['bear',P.cave.x+1,P.cave.z+1,{range:16}],['dog',-138,104,{range:12}],['farmer',-134,99,{range:9}]])G.addPred(k,x,z,o);
  envS.add(sky.clone(),new THREE.Mesh(new THREE.CircleGeometry(8,24).rotateX(-Math.PI/2).translate(0,-.5,0),new THREE.MeshBasicMaterial({color:0x1c2412})));pm=new THREE.PMREMGenerator(R);
  pl.p.set(1.5,height(1.5,11.5),13.4);pl.yaw=2.9;pl.p.y=height(pl.p.x,pl.p.z);pl.rig.place(pl.p.x,pl.p.y,pl.p.z,pl.yaw,V3(0,1,0),9);await step('Lighting the sun');quality(ql);G.mode='title';sim(.02);light(0,true);R.compile(scene,cam3);await step('Ready');draw();
  ui.show('load',0);ui.show('title',1);$('play').textContent=had&&S.done.length?'Carry on eating':'Start eating';$('play').focus({preventScroll:true});
  $('play').onclick=()=>{snd.start();ui.show('title',0);ui.show('hud',1);G.mode='play';if(S.zone==='city')enter('city',...City.SPOT.home);else cam.yaw=pl.yaw;relock();snd.oink(1,.6);ui.tip((touch?'Use the stick to trot and drag to look. ':'WASD to trot, mouse to look, E to use things. ')+(S.zone==='city'?'This is home. Go out by the front door and down the stairs. Byte is by the pool, and the bus on Villa Street goes to the forest.':'Find Hamlet at the yellow light and talk to him.'),14)};
  requestAnimationFrame(t=>{last=t;loop(t)});window.READY=true;window.HOG={enter,City,travel,get comp(){return comp},G,S,pl,cam,sim,draw,K,W,MISSIONS,quality,talkTo,begin,ui,light,act,ram,R,noauto(){auto=false}}})();

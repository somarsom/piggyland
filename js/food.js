// Everything a pig might eat. Each kind is one instanced mesh; eaten ones shrink away and grow back.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rng,PLACES as P,clamp} from './util.js';
import {height,spots,forest,FIELD,surface,U} from './world.js';
import {foliage} from './textures.js';
const col=(g,c)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),q=new THREE.Color(c);for(let i=0;i<n;i++)a.set([q.r,q.g,q.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
const S=(r,x,y,z,c,sx=1,sy=1,sz=1)=>col(new THREE.SphereGeometry(r,r<.04?6:10,r<.04?5:7).scale(sx,sy,sz).translate(x,y,z),c),C=(a,b,h,x,y,z,c,n=10)=>col(new THREE.CylinderGeometry(a,b,h,n).translate(x,y,z),c);
const lathe=(pts,c,x=0,y=0,z=0,s=1)=>col(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),20).scale(s,s,s).translate(x,y,z),c);
const cap=[[.001,.0],[.06,-.012],[.105,-.004],[.112,.012],[.095,.045],[.055,.07],[.001,.08]];
const shroom=(c,st,x,z,s)=>[lathe(cap,c,x,.10*s,z,s),lathe([[.001,0],[.036,0],[.026,.05],[.024,.11],[.001,.11]],st,x,0,z,s)];
const G={
  acorn(){const g=[];for(let i=0;i<6;i++){const a=i*2.4,r=.05+i*.026,x=Math.cos(a)*r,z=Math.sin(a)*r,b=[S(.03,0,0,0,'#a5682a',1,1.35,1),S(.034,0,.022,0,'#5a3a1c',1,.7,1),C(.004,.005,.03,0,.055,0,'#4a2f16',5)];const m=mergeGeometries(b);m.rotateX(1.1+i*.4).rotateY(a).translate(x,.032,z);g.push(m)}return g},
  mushroom:()=>[...shroom('#8a5a34','#d8c9a8',0,0,1.25),...shroom('#9c6a40','#d8c9a8',.13,.06,.8),...shroom('#7c4e2c','#d8c9a8',-.07,.12,.65)],
  toadstool(){const g=shroom('#c01a10','#efe8d8',0,0,1.6);for(let i=0;i<12;i++){const a=i*2.4,r=.03+.012*i;const y=.16+.128*(1-(r/.18)**2*.75);g.push(S(.014,Math.cos(a)*r,y,Math.sin(a)*r,'#fff6e6',1,.5,1))}return g},
  apple:()=>[S(.062,0,.055,0,'#b4231a',1,.92,1),C(.004,.005,.04,0,.122,0,'#4a3018',5),S(.058,.17,.05,.07,'#c2532a',1,.92,1),S(.055,.03,.05,.19,'#9fae35',1,.92,1)],
  berry(){const g=[];const r=rng(3);for(let i=0;i<46;i++){const a=r()*6.28,e=r()*1.2,R=1.02;g.push(S(.030,Math.cos(a)*Math.cos(e)*R*1.1,.35+Math.sin(e)*.85,Math.sin(a)*Math.cos(e)*R*1.1,r()<.7?'#a01030':'#5a1036'))}return g},
  grub(){const g=[];for(let k=0;k<3;k++)for(let i=0;i<5;i++)g.push(S(.023-.003*Math.abs(i-2),k*.09-.09+i*.018,.025+Math.sin(i*.8)*.012,k*.07*(k%2?1:-1)+i*.012,'#ddc79c'));return g},
  truffle:()=>[S(.075,0,.05,0,'#1a120d',1,.85,1),S(.05,.045,.05,.03,'#241911'),S(.045,-.04,.06,-.02,'#1f150f'),S(.13,0,-.02,0,'#4a3422',1.5,.4,1.5)],
  pumpkin(){const g=new THREE.SphereGeometry(.30,40,20),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),k=1-.10*Math.pow(Math.abs(Math.sin(a*5)),.5)*0-.09*(1-Math.abs(Math.sin(a*5)))**1.5;p.setXYZ(i,p.getX(i)*k,p.getY(i)*.76-(Math.hypot(p.getX(i),p.getZ(i))<.09?.04:0),p.getZ(i)*k)}g.computeVertexNormals();return[col(g.translate(0,.22,0),'#d0600e'),C(.022,.04,.13,0,.47,0,'#55632a',7),S(.2,.32,.04,.1,'#3f5a22',1,.1,.8),S(.18,-.28,.05,-.15,'#486628',1,.1,.8)]},
  cabbage(){const g=[S(.14,0,.14,0,'#9dbb62')];for(let i=0;i<9;i++){const a=i*2.4,m=new THREE.SphereGeometry(.17,10,6,0,1.7,.5,1.3).rotateX(-.35).translate(0,.02,.015).rotateY(a);g.push(col(m,i%2?'#5e8a3c':'#79a34a'))}return g},
};
Object.assign(G,{
  donut(){const g=[];for(const[x,z,c]of[[0,0,'#e87aa0'],[.2,.09,'#5a2f1a'],[.05,.22,'#f2e6c8']]){g.push(col(new THREE.TorusGeometry(.062,.034,8,18).rotateX(1.57).translate(x,.035,z),'#c98a45'),col(new THREE.TorusGeometry(.062,.032,8,18).rotateX(1.57).scale(1,.7,1).translate(x,.052,z),c))}return g},
  pizza(){const t=new THREE.CylinderGeometry(.24,.24,.022,20).translate(0,.03,0),g=[col(new THREE.BoxGeometry(.56,.02,.56).translate(0,.01,0),'#b98f5c'),col(new THREE.BoxGeometry(.56,.5,.02).rotateX(-.35).translate(0,.24,-.36),'#a87e4e'),col(t,'#d99a3c'),col(new THREE.TorusGeometry(.235,.022,6,22).rotateX(1.57).translate(0,.035,0),'#a8662a')];for(let i=0;i<8;i++){const a=i*2.4,r=.05+i*.018;g.push(C(.034,.034,.008,Math.cos(a)*r,.045,Math.sin(a)*r,'#a02a18',10))}return g},
  burrito:()=>[col(new THREE.CapsuleGeometry(.06,.18,4,12).rotateZ(1.57).translate(0,.06,0),'#d9b887'),col(new THREE.CylinderGeometry(.066,.066,.15,14).rotateZ(1.57).translate(-.07,.06,0),'#b9bec4'),S(.05,.13,.06,0,'#6f8a2e',.5,1,1)],
  boba(){const g=[C(.055,.042,.17,0,.085,0,'#c99a6a',16),C(.058,.058,.012,0,.175,0,'#f4eee4',16),C(.008,.008,.16,.012,.23,0,'#e8508a',8)];for(let i=0;i<9;i++)g.push(S(.012,Math.cos(i*2.4)*.034,.02+(i%3)*.014,Math.sin(i*2.4)*.034,'#1a0f0a'));return g},
  orange:()=>[S(.055,0,.052,0,'#e07a10'),S(.055,.15,.052,.06,'#e58a18'),S(.05,.04,.05,.17,'#d86f0c')],
  bin(){const g=[C(.30,.25,.86,0,.43,0,'#2f5a3c',18),C(.32,.32,.05,0,.86,0,'#1d3a27',18),C(.24,.24,.04,0,.89,0,'#0a0d0b',16),S(.15,.05,.95,.03,'#d9d4c6',1.2,.6,1),S(.1,-.12,.94,-.05,'#b98f5c'),S(.07,.12,.96,-.12,'#c0392b')];return g},
});
export const FOOD={ // food value, fat gained, health, what the prompt says
  acorn:{name:'acorns',fill:7,fat:.010,hp:2},mushroom:{name:'mushrooms',fill:9,fat:.012,hp:4},toadstool:{name:'the suspicious red mushroom',fill:3,fat:.004,hp:-12},apple:{name:'fallen apples',fill:12,fat:.016,hp:6},berry:{name:'berries',fill:10,fat:.010,hp:8},grub:{name:'juicy grubs',fill:8,fat:.013,hp:4},
  truffle:{name:'truffle',fill:4,fat:.004,hp:10,dig:1},pumpkin:{name:'pumpkin',fill:30,fat:.045,hp:12,farm:1},cabbage:{name:'cabbage',fill:14,fat:.018,hp:8,farm:1},corn:{name:'sweetcorn',fill:13,fat:.022,hp:6,farm:1},
  donut:{name:'doughnuts',fill:18,fat:.035,hp:6,city:1},pizza:{name:'a whole pizza',fill:28,fat:.045,hp:10,city:1},burrito:{name:'a burrito',fill:22,fat:.035,hp:10,city:1},boba:{name:'boba tea',fill:12,fat:.022,hp:5,city:1},orange:{name:'oranges',fill:11,fat:.012,hp:8},bin:{name:'everything in this bin',fill:20,fat:.03,hp:3,city:1}};
export class Pantry{
  constructor(scene,extra){this.items=[];const r=rng(55),L={},add=(t,x,z,o={})=>(L[t]??=[]).push({t,x,z,y:height(x,z),s:.95+r()*.4,ry:r()*6.28,on:true,k:1,back:0,...o});
    const ok=(x,z)=>height(x,z)>1&&Math.hypot(x,z)<250;
    const oaks=spots.oak.filter(o=>Math.hypot(o.x,o.z)<230).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z));
    oaks.forEach((o,i)=>{if(i>40&&i%4)return;const a=r()*6.28,d=1+r()*2;add('acorn',o.x+Math.cos(a)*d,o.z+Math.sin(a)*d)});
    for(let i=0;i<7;i++){const a=i*.9+.4;add('acorn',Math.cos(a)*(17+r()*6),Math.sin(a)*(17+r()*6))}
    const put=(t,n,test,R=225)=>{for(let i=0,k=0;i<n*60&&k<n;i++){const x=(r()-.5)*2*R,z=(r()-.5)*2*R;if(ok(x,z)&&surface(x,z)==='grass'&&test(x,z)){add(t,x,z);k++}}};
    put('mushroom',95,(x,z)=>forest(x,z)>.6);put('toadstool',36,(x,z)=>forest(x,z)>.6&&Math.hypot(x,z)>30);put('truffle',34,(x,z)=>forest(x,z)>.55&&Math.hypot(x,z)>34);
    // three truffles close to home so the nose lesson is short
    for(const[x,z]of[[-34,-30],[-47,-12],[-24,-46]])add('truffle',x,z);
    for(const o of spots.apple)for(let i=0;i<3;i++){const a=r()*6.28,d=.9+r()*1.8;add('apple',o.x+Math.cos(a)*d,o.z+Math.sin(a)*d)}
    for(const o of spots.log)add('grub',o.x+.75,o.z+.75);spots.bush.forEach((b,i)=>{if(i%4===0)add('berry',b.x,b.z,{s:b.s,reach:1.2})});
    const f=FIELD;for(let i=0;i<5;i++)for(let j=0;j<6;j++)add('pumpkin',f.x0+4+i*2.7+r()*.5,f.z0+3.5+j*2.5+r()*.5,{s:.9+r()*.7,reach:.3});for(let i=0;i<6;i++)for(let j=0;j<6;j++)add('cabbage',f.x0+19+i*2.1,f.z0+3+j*2.1);
    for(let i=0;i<19;i++)for(let j=0;j<7;j++)add('corn',f.x0+2.5+i*1.5,f.z0+20.5+j*1.3+r()*.3,{s:1.0+r()*.25});
    extra?.(add);
    const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5});this.M={};
    for(const t in L){let g,mat=m;if(t==='corn'){const q=[];for(let i=0;i<3;i++)q.push(new THREE.PlaneGeometry(1.25,2.1).translate(0,1,0).rotateY(i*1.05));g=mergeGeometries(q);mat=new THREE.MeshStandardMaterial({map:foliage('corn'),alphaTest:.4,side:THREE.DoubleSide,roughness:.8})}else g=mergeGeometries(G[t]().map(a=>{a=a.index?a.toNonIndexed():a;a.deleteAttribute('uv');return a}));
      const I=new THREE.InstancedMesh(g,mat,L[t].length);I.castShadow=I.receiveShadow=true;L[t].forEach((o,i)=>{o.i=i;if(FOOD[t].dig){o.on=true;o.hid=true}this.set(I,o)});I.frustumCulled=false;scene.add(I);this.M[t]=I;this.items.push(...L[t])}
    this.L=L;this.t=0
  }
  set(I,o){if(o.i<0)return;const k=o.hid?.0001:o.s*Math.max(.0001,o.k);D.position.set(o.x,o.y,o.z);D.rotation.y=o.ry;D.scale.setScalar(k);D.updateMatrix();I.setMatrixAt(o.i,D.matrix);I.instanceMatrix.needsUpdate=true}
  // only what is close enough to see goes to the graphics card
  cull(x,z){for(const t in this.L){const I=this.M[t],R=t==='corn'||t==='pumpkin'||t==='bin'?130:t==='berry'?80:42;let n=0;for(const o of this.L[t]){if(o.hid||o.k<=0||Math.hypot(o.x-x,o.z-z)>R){o.i=-1;continue}o.i=n++;this.set(I,o)}I.count=n;I.visible=n>0}}
  eat(o){o.on=false;o.dying=true;o.back=o.t==='truffle'?260:150}
  dig(o){o.hid=false;o.k=.02;this.t=0}
  nearest(x,z,R,f){let b=null,m=R;for(const o of this.items){if(!o.on||f&&!f(o))continue;const d=Math.hypot(o.x-x,o.z-z)-(o.reach||0);if(d<m){m=d;b=o}}return b}
  update(dt,px,pz){this.t-=dt;if(this.t<0){this.t=.4;this.cull(px,pz)}for(const o of this.items){if(o.dying){o.k-=dt*2.2;if(o.k<=0){o.k=0;o.dying=false}this.set(this.M[o.t],o)}else if(!o.on){o.back-=dt;if(o.back<0&&Math.hypot(o.x-px,o.z-pz)>25){o.on=true;o.k=1;if(FOOD[o.t].dig)o.hid=true;this.set(this.M[o.t],o)}}else if(!o.hid&&o.k<1){o.k=Math.min(1,o.k+dt*2);this.set(this.M[o.t],o)}}}
}
const D=new THREE.Object3D();

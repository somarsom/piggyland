// Mountain View. Loosely based on the real one, with everything squeezed closer so a pig can walk it.
// Local coordinates: x runs along Villa Street, -z goes towards the railway. Everything is shifted east by CX.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rng,lerp,clamp,smooth,fbm,pick,angDiff,damp} from './util.js';
import * as W from './world.js';
import * as T from './textures.js';
import {spawn} from './animals.js';
import {sfx} from './audio.js';
import {HOME} from './place.js';

export const CX=1500,GY=.25,F2=GY+3.25;
const DX=HOME.dx; // the home block is described around one spot, then slid to its plot
export const NORTH=[-.454,-.891];
export const SPOT={home:[CX+DX-77,-100,Math.PI],bus:[CX-8,12.5,Math.PI],castro:[CX+228,10.5,Math.PI/2]};
export const STOPS=[[CX-12,12.2],[CX+224,12.2]];
export const BED=[CX+DX-74.6,-97.2],FRIDGE=[CX+DX-80.6,-95.9],STAGE=[CX+267,128];
export const PLACES=[[HOME.label,DX-77,-100],['Castro Street',240,-70],['Train station',245,-162],['City Hall',217,140],['Arts centre',270,146],['Farmers market',182,-128],['Bus stop',-12,14],['Villa Street',90,0],['Pool',10,-105]];
const U0={x0:-82,x1:-72,z0:-104.5,z1:-95}; // the flat: second floor, north-west corner
const inR=(x,z,a,b,c,d)=>x>=a&&x<=c&&z>=b&&z<=d;
const POOL=[2,-111,18,-101];
function h(X0,z){let x=X0-CX-DX;
  if(x<-60&&x>-90&&z<-90&&z>-108){if(inR(x,z,-71,-106.8,-64,-104.5))return lerp(F2,GY,(x+71)/7);if(inR(x,z,-80.2,-106.8,-71,-104.5)||inR(x,z,U0.x0,U0.z0,U0.x1,U0.z1)||inR(x,z,-84.3,-102.6,-82,-97.4))return F2}
  x+=DX;
  if(inR(x,z,...POOL)){const e=Math.min(x-POOL[0],POOL[2]-x,z-POOL[1],POOL[3]-z);return lerp(GY,-1.25,smooth(0,3.2,e))}
  return GY}
W.city.h=h;
W.city.n=(x,z,o)=>{const X=x-CX;if(inR(X-DX,z,-71,-106.8,-64,-104.5))return o.set(.42,.907,0);if(inR(X,z,...POOL))return o.set(h(x-.3,z)-h(x+.3,z),.6,h(x,z-.3)-h(x,z+.3)).normalize();return o.set(0,1,0)};
W.city.bound=p=>{const a=p.x,b=p.z;p.x=clamp(p.x,CX-128,CX+328);p.z=clamp(p.z,-179,162);return a!==p.x||b!==p.z};
export const inHome=p=>inR(p.x-CX-DX,p.z,U0.x0-2.3,U0.z0-.1,U0.x1,U0.z1)&&p.y>F2-.6;

export const plan=[]; // rectangles for the map
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const RED=[.72,.05,.04],LOOK=[
  {id:0,skin:[.62,.36,.26],top:[.12,.22,.42],leg:[.10,.11,.14],hair:[.05,.03,.02]},{id:1,skin:[.30,.16,.10],top:[.75,.72,.66],leg:[.16,.19,.28],hair:[.015,.012,.01]},{id:2,skin:[.68,.44,.33],top:[.48,.10,.14],leg:[.30,.26,.20],hair:[.32,.16,.05]},{id:3,skin:[.52,.31,.20],top:[.14,.36,.26],leg:[.05,.05,.06],hair:[.02,.015,.012]},{id:4,skin:[.66,.42,.32],top:[.62,.46,.12],leg:[.12,.16,.30],hair:[.42,.40,.38]}],
  OFFICER={id:'o',skin:[.55,.33,.23],top:[.36,.33,.18],leg:[.10,.11,.09],hair:[.03,.02,.02]};
let group,mats,top=[],train,trainX=-999,trainT=12,cars,carP,carD,peds=[],glow,warm;

export async function create(scene,step){
  group=new THREE.Group();scene.add(group);await step('Driving to Mountain View');
  const tex=(t,c=0xffffff,ro=.93)=>new THREE.MeshStandardMaterial({map:t.map,normalMap:t.normal,color:c,roughness:ro}),plain=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const st=T.grain([236,230,218],.045,{k:.7}),brick=T.grain([146,96,78],.10,{brick:1,k:2}),sh=T.grain([104,86,76],.10,{shingle:1,k:2}),wood=T.planks([168,124,82]);
  const M=mats={cream:tex(st,0xe9dcc3),tan:tex(st,0xc9b08c),sage:tex(st,0xa9b09a),rose:tex(st,0xcf9f88),white:tex(st,0xf4f0e8),blue:tex(st,0x8ea3b4),mustard:tex(st,0xd6b05e),brick:tex(brick),slate:tex(st,0x6e747c),roof:tex(sh),tile:tex(sh,0xe08a62),
    asph:tex(T.grain([74,75,78],.22),0xc8c8c8),conc:tex(T.grain([186,182,174],.10,{joint:2}),0xe4e0d8),pave:tex(T.grain([158,134,116],.10,{brick:1,k:1.4}),0xe8dccf),lawn:new THREE.MeshStandardMaterial({map:W.U.tG.value,normalMap:W.U.nG.value,roughness:1,color:0xffe9b8}),gravel:tex(T.grain([120,112,102],.35),0xffffff),
    wood:tex(wood,0xffffff,.55),inner:plain(0xf6e7cf,.9),maple:tex(wood,0xffd9a4,.5),dark:plain(0x2a2622,.7),trim:plain(0xf3efe6,.6),glass:new THREE.MeshStandardMaterial({color:0x1c2a33,roughness:.06,metalness:.2,envMapIntensity:1.6}),lit:new THREE.MeshStandardMaterial({color:0x35424a,roughness:.1,emissive:0xffb45e,emissiveIntensity:0}),
    steel:plain(0x9aa0a5,.35,.8),black:plain(0x121314,.6),line:plain(0xe9e6dc,.8),yellow:plain(0xe2b13a,.8),red:plain(0xb3241c,.55),green:plain(0x2d6b45,.7),teal:plain(0x1f7f86,.7),orange:plain(0xd9772b,.7),navy:plain(0x24375c,.7),cloth:plain(0xd9d2c4,1),rug:plain(0x9b3a34,1),straw:tex(T.straw()),screen:new THREE.MeshStandardMaterial({color:0x0a0c10,emissive:0x5a86c8,emissiveIntensity:.8,roughness:.2}),glow:new THREE.MeshStandardMaterial({color:0xffdfae,emissive:0xffa648,emissiveIntensity:0}),pool:new THREE.MeshStandardMaterial({color:0x2fa7b8,roughness:.05,transparent:true,opacity:.62,envMapIntensity:1.5}),tilep:tex(T.grain([150,205,214],.05,{joint:8}))};
  glow=[M.glow,M.lit];['asph','conc','pave'].forEach((k,i)=>{M[k].polygonOffset=true;M[k].polygonOffsetFactor=M[k].polygonOffsetUnits=-1-i});M.line.polygonOffset=M.yellow.polygonOffset=true;M.line.polygonOffsetFactor=M.yellow.polygonOffsetFactor=-5;M.line.polygonOffsetUnits=M.yellow.polygonOffsetUnits=-5;
  let OX=0;let G=new Map();const Gm=G,Gt=new Map();
  const put=(g,m,x,y,z,ry=0,rx=0,rz=0)=>{g=g.index?g.toNonIndexed():g;g.applyMatrix4(new THREE.Matrix4().compose(V(CX+OX+x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),V(1,1,1)));(G.get(m)||G.set(m,[]).get(m)).push(g)};
  const box=(m,w,hh,d,x,y,z,ry,rx,rz)=>{const g=new THREE.BoxGeometry(w,hh,d),u=g.attributes.uv,D=[[d,hh],[d,hh],[w,d],[w,d],[w,hh],[w,hh]];for(let i=0;i<24;i++){const q=D[i>>2];u.setXY(i,u.getX(i)*q[0]*.33,u.getY(i)*q[1]*.33)}put(g,m,x,y,z,ry,rx,rz)};
  const cyl=(m,a,b,hh,x,y,z,n=10,rx=0,rz=0)=>put(new THREE.CylinderGeometry(a,b,hh,n),m,x,y,z,0,rx,rz);
  const slab=(m,x0,z0,x1,z1,y=0,k)=>{const g=new THREE.PlaneGeometry(x1-x0,z1-z0),u=g.attributes.uv;g.rotateX(-Math.PI/2);for(let i=0;i<4;i++)u.setXY(i,(u.getX(i)*(x1-x0)+x0)*.25,(u.getY(i)*(z1-z0)+z0)*.25);put(g,m,(x0+x1)/2,GY+y,(z0+z1)/2);if(k)plan.push([k,x0,z0,x1,z1])};
  const solid=(x0,z0,x1,z1,t=99)=>W.addBox(CX+OX+x0,z0,CX+OX+x1,z1,t);
  const hip=(m,x,z,w,d,y,hh,o=.6)=>{const a=w/2+o,b=d/2+o,r=Math.max(0,Math.abs(a-b)),X=a>b?r:0,Z=a>b?0:r,P=[],c=[[-a,0,-b],[a,0,-b],[a,0,b],[-a,0,b]],t1=[-X,hh,-Z],t2=[X,hh,Z],tri=(...q)=>{for(const p of q)P.push(...p)};
    if(a>b){tri(c[3],c[2],t2,c[3],t2,t1);tri(c[1],c[0],t1,c[1],t1,t2);tri(c[2],c[1],t2);tri(c[0],c[3],t1)}else{tri(c[2],c[1],t1,c[2],t1,t2);tri(c[0],c[3],t2,c[0],t2,t1);tri(c[3],c[2],t2);tri(c[1],c[0],t1)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();const n=g.attributes.normal,uv=[];for(let i=0;i<P.length/3;i++)uv.push((Math.abs(n.getX(i))>Math.abs(n.getZ(i))?P[i*3+2]:P[i*3])*.3,P[i*3+1]*.62);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));put(g,m,x,y,z);box(M.trim,w+o*2,.16,d+o*2,x,y-.06,z)};
  const R=rng(77);
  /* a window or balcony on a wall. side: 0 south(+z) 1 north 2 east 3 west */
  const ON=[[0,1],[0,-1],[1,0],[-1,0]];
  const win=(sd,x,y,z,w,hh,bal,wall)=>{const[nx,nz]=ON[sd],ns=sd<2,b=(m,W1,H1,D1,o,dx=0,dy=0)=>box(m,ns?W1:D1,H1,ns?D1:W1,x+nx*o+(ns?dx:0),y+dy,z+nz*o+(ns?0:dx));
    if(bal){b(M.glass,w*.95,2.1,.06,.02,0,-.25);b(M.trim,.07,2.1,.1,.03,0,-.25);b(wall,w+.9,.16,1.3,.65,0,-1.42);b(M.dark,w+.9,.06,.06,1.27,0,-.42);for(let i=0;i<=8;i++)b(M.dark,.035,.95,.035,1.27,(i/8-.5)*(w+.8),-.9);for(const s of[-1,1]){b(M.dark,.05,.06,1.2,.65,s*(w+.84)/2,-.42);b(wall,.09,.9,1.2,.65,s*(w+.84)/2,-.9)}}
    else{b(R()<.42?M.lit:M.glass,w,hh,.06,.02);b(M.trim,w+.22,.1,.12,.04,0,-hh/2-.05);b(M.trim,w+.22,.1,.12,.04,0,hh/2+.05);for(const s of[-1,0,1])b(M.trim,s?.09:.05,hh,.1,.04,s*(w/2+.05))}};
  const face=(sd,x,z,len,f0,fl,wall,o={})=>{const n=Math.max(1,Math.floor(len/4.1));for(let f=f0;f<fl;f++)for(let i=0;i<n;i++){const t=((i+.5)/n-.5)*len;win(sd,sd<2?x+t:x,GY+f*3.15+1.75,sd<2?z:z+t,1.75,1.35,f>0&&(i+(o.k||0))%2===0&&!o.flat,wall)}};
  // the complex: three storeys, stucco, balconies, hipped roofs
  const apt=(x,z,w,d,c,k=0)=>{const H=3.15*3+.3;plan.push(['bld',x-w/2,z-d/2,x+w/2,z+d/2]);box(M[c],w,H,d,x,GY+H/2,z);box(M.tan,w+.12,.9,d+.12,x,GY+.45,z);box(M.trim,w+.1,.14,d+.1,x,GY+3.2,z);solid(x-w/2,z-d/2,x+w/2,z+d/2);face(0,x,z+d/2,w,0,3,M[c],{k});face(1,x,z-d/2,w,0,3,M[c],{k:k+1});face(2,x+w/2,z,d,0,3,M[c],{k});face(3,x-w/2,z,d,0,3,M[c],{k:k+1});hip(M.roof,x,z,w,d,GY+H,2.6)};

  /* ---- ground ---- */
  slab(M.lawn,-420,-162,-86,420,-.05);slab(M.lawn,-86,-420,520,-111,-.05);slab(M.lawn,-420,-420,-86,-162,-.05);slab(M.lawn,-86,-101,520,420,-.05);slab(M.lawn,-86,-111,2,-101,-.05);slab(M.lawn,18,-111,520,-101,-.05);
  const road=(x0,z0,x1,z1,y=0)=>slab(M.asph,x0,z0,x1,z1,y,'road');
  road(-420,-7,520,7);road(-3.5,7,9.5,420);road(-420,62,520,70);road(130,-154,520,-146);
  for(const s of[-1,1]){slab(M.conc,-128,s>0?7:-10,-3.5,s>0?10:-7,.015);slab(M.conc,s>0?9.5:9.5,s>0?7:-10,330,s>0?10:-7,.015);slab(M.conc,-128,s>0?70:59.5,-3.5,s>0?72.5:62,.015);slab(M.conc,9.5,s>0?70:59.5,330,s>0?72.5:62,.015)}slab(M.conc,-5.8,10,-3.5,59.5,.015);slab(M.conc,9.5,10,11.8,59.5,.015);
  for(let x=-126;x<330;x+=7)if(!inR(x,0,-7,-9,13,9)){box(M.yellow,3.4,.01,.14,x,GY+.012,0);if(x%14<7)box(M.line,2.4,.01,.12,x,GY+.012,66)}for(let i=0;i<8;i++){box(M.line,.55,.012,3.2,-3+i*1.7,GY+.013,8.8);box(M.line,3.2,.012,.6,-6,GY+.013,-5.6+i*1.6)}
  for(let z=14;z<160;z+=7)box(M.yellow,.14,.01,3.2,3,GY+.012,z);
  // drives through the complex
  const dr=(...a)=>road(...a,.004);dr(0,-23,6,-7);dr(0,-23,115,-17);dr(101,-17,107,-7);dr(-6,-62,-1,-20);dr(8,-62,13,-20);dr(-96,-65,13,-59);dr(-96,-141,-90,-59);dr(-96,-141,-34,-135);dr(13,-141,129,-135);dr(123,-141,129,-20);dr(107,-23,129,-17);slab(M.conc,-34,-139.2,13,-137.4,.02);
  slab(M.conc,-20,-116,41,-111,.012);slab(M.conc,-20,-101,41,-94,.012);slab(M.conc,-20,-111,2,-101,.012);slab(M.conc,18,-111,41,-101,.012);slab(M.conc,-61,-110.5,-20,-107.4,.012);slab(M.conc,-84,-111,-61,-106.9,.012);slab(M.conc,-61.5,-107.4,-59,-65,.012);slab(M.conc,-1,-94,3.5,-65,.012);slab(M.conc,41,-94,87,-91.5,.012);slab(M.conc,82,-135,86.5,-23,.012);
  /* ---- apartments ---- */
  apt(-64.6,-122,40,18,'cream');apt(-30,-106.5,17,17,'sage',1);apt(-30.6,-127.2,16.5,13.5,'tan');apt(-29.6,-84,55,16,'cream',1);apt(12.4,-126.5,48,15,'tan');apt(12.6,-81,16,17,'rose');apt(52.7,-115.5,16,40,'sage');apt(89,-121.5,33,17,'cream');apt(52.5,-82,55,17,'tan',1);apt(55.5,-50,56,18,'cream');for(const a of HOME.blocks)apt(...a);
  // leasing office on the end of the last block
  box(M.brick,20,4.2,10,97,GY+2.1,-45.4);hip(M.tile,97,-45.4,20,10,GY+4.2,1.8);solid(87,-50.4,107,-40.4);plan.push(['bld',87,-50.4,107,-40.4]);for(let i=0;i<4;i++)win(0,90+i*4.6,GY+1.9,-40.4,2.4,2);
  /* ---- the home block ---- */
  {OX=DX;const x=-72.75,z=-85,w=18.5,d=39,c=M.cream;plan.push(['home',DX+U0.x0,U0.z0,DX+U0.x1,U0.z1],['bld',DX-72,-104.5,DX-63.5,-95],['bld',DX-82,-95,DX-63.5,-65.5]);slab(M.conc,-84,-111,-61,-106.9,.013);
    const B=(m,x0,y0,z0,x1,y1,z1)=>box(m,x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2),t=.24,y2=F2,y3=F2+2.95;
    B(c,-82,GY,-95,-63.5,y3,-65.5);B(c,-72,GY,-104.5,-63.5,y3,-95);B(c,-82,GY,-104.5,-72,F2-.05,-95);solid(-82,-95,-63.5,-65.5);solid(-72,-104.5,-63.5,-95);
    B(M.tan,-82.06,GY,-95,-63.44,GY+.9,-65.44);
    // the flat's outer walls with a front door, a window and the balcony door
    const wx=(z,x0,x1)=>{B(c,x0,y2,z-t/2,x1,y3,z+t/2);solid(x0,z-t/2,x1,z+t/2)},wz=(x,z0,z1)=>{B(c,x-t/2,y2,z0,x+t/2,y3,z1);solid(x-t/2,z0,x+t/2,z1)};
    wx(-104.4,-82,-78.6);wx(-104.4,-76.4,-72);B(c,-78.6,y2+2.15,-104.52,-76.4,y3,-104.28);B(M.trim,-78.7,y2,-104.55,-78.55,y2+2.2,-104.25);B(M.trim,-76.45,y2,-104.55,-76.3,y2+2.2,-104.25);B(M.trim,-78.7,y2+2.12,-104.55,-76.3,y2+2.25,-104.25);
    wz(-81.9,-104.5,-101.4);wz(-81.9,-98.6,-95);B(c,-82.02,y2+2.2,-101.4,-81.78,y3,-98.6);B(M.trim,-82.05,y2,-101.5,-81.75,y2+2.25,-101.38);B(M.trim,-82.05,y2,-98.62,-81.75,y2+2.25,-98.5);
    win(1,-74.2,y2+1.6,-104.52,1.7,1.25);win(3,-82.02,y2+1.6,-96.6,1.5,1.25);
    face(0,x,-65.5,w,0,2,c,{k:1});face(2,-63.5,-85,38,0,2,c);face(3,-82,-80,28,0,2,c);face(3,-82,-100,8,0,1,c);
    // balcony, landing, stairs
    B(M.conc,-84.2,F2-.18,-102.5,-82,F2,-97.5);for(const q of[-102.2,-97.8])B(M.tan,-84.1,GY,q-.15,-83.8,F2-.1,q+.15);B(M.conc,-80.2,F2-.18,-106.8,-71,F2,-104.5);for(const q of[-80,-75.5,-71.2])B(M.tan,q-.12,GY,-106.75,q+.12,F2-.1,-106.5);
    for(let i=0;i<18;i++){const X=-64-i*.389;B(M.conc,X-.42,GY+i*.1806,-106.7,X,GY+(i+1)*.1806,-104.55)}
    const rail=(a,b,e,f,y0,y1)=>{const n=Math.round(Math.hypot(e-a,f-b)/.28);for(let i=0;i<=n;i++){const k=i/n;box(M.dark,.035,1,.035,lerp(a,e,k),lerp(y0,y1,k)+.5,lerp(b,f,k))}const L=Math.hypot(e-a,f-b,y1-y0);box(M.dark,Math.abs(f-b)>.1?.07:L,.07,Math.abs(f-b)>.1?L:.07,(a+e)/2,(y0+y1)/2+1,(b+f)/2,0,0,Math.abs(f-b)>.1?0:Math.atan2(y1-y0,e-a));solid(Math.min(a,e)-.06,Math.min(b,f)-.06,Math.max(a,e)+.06,Math.max(b,f)+.06,12)};
    rail(-84.2,-102.5,-84.2,-97.5,F2,F2);rail(-84.2,-102.5,-82,-102.5,F2,F2);rail(-84.2,-97.5,-82,-97.5,F2,F2);rail(-80.1,-106.8,-80.1,-104.5,F2,F2);rail(-80.1,-106.8,-71,-106.8,F2,F2);rail(-71,-106.8,-64,-106.8,F2,GY);
    // ---- inside
    B(M.wood,-82,F2-.05,-104.4,-72,F2+.012,-95);B(M.inner,-81.75,F2,-95.1,-72,y3,-95.0);B(M.inner,-72.1,F2,-104.4,-72,y3,-95);B(M.inner,-81.78,F2,-104.28,-81.74,y3,-101.5);B(M.inner,-81.78,F2,-98.5,-81.74,y3,-95);B(M.inner,-81.75,F2,-104.28,-78.7,y3,-104.24);B(M.inner,-76.3,F2,-104.28,-72.1,y3,-104.24);B(M.inner,-78.7,F2+2.25,-104.28,-76.3,y3,-104.24);B(M.inner,-81.78,F2+2.25,-101.5,-81.74,y3,-98.5);
    put(new THREE.CircleGeometry(1.9,32),M.rug,-77.2,F2+.022,-99.4,0,-Math.PI/2);put(new THREE.CircleGeometry(1.5,32),M.cloth,-77.2,F2+.026,-99.4,0,-Math.PI/2);
    {const g=new THREE.TorusGeometry(1.35,.3,10,32),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*9,u.getY(i)*2);put(g,M.straw,-74,F2+.14,-96.8,0,Math.PI/2);put(new THREE.CylinderGeometry(1.3,1.3,.16,28),M.navy,-74,F2+.12,-96.8);put(new THREE.CapsuleGeometry(.2,.7,4,12),M.cloth,-73.2,F2+.34,-96.4,.6,0,Math.PI/2)}
    B(M.maple,-79.8,F2,-95.75,-76.2,F2+.9,-95.1);B(M.trim,-79.85,F2+.9,-95.8,-76.15,F2+.96,-95.1);B(M.maple,-79.8,F2+1.55,-95.5,-76.2,F2+2.35,-95.1);for(let i=0;i<5;i++)B(M.dark,-79.75+i*.72,F2+.7,-95.79,-79.55+i*.72,F2+.73,-95.75);B(M.steel,-78.6,F2+.93,-95.7,-77.8,F2+.975,-95.25);cyl(M.steel,.02,.02,.3,-78.2,F2+1.1,-95.2);solid(-79.9,-95.85,-76.1,-95);
    B(M.steel,-81.2,F2,-95.85,-80.2,F2+1.95,-95.1);B(M.black,-81.2,F2+1.2,-95.87,-80.2,F2+1.22,-95.84);solid(-81.3,-95.9,-80.1,-95);
    B(M.teal,-75.3,F2,-104.1,-72.6,F2+.42,-103.1);B(M.teal,-75.3,F2+.3,-104.2,-72.6,F2+.95,-103.95);for(const s of[-75.3,-72.75])B(M.teal,s,F2,-104.1,s+.2,F2+.62,-103.05);solid(-75.4,-104.2,-72.4,-103);
    B(M.dark,-72.5,F2,-101.6,-72.15,F2+.5,-99.4);B(M.screen,-72.24,F2+.7,-101.5,-72.16,F2+1.65,-99.5);solid(-72.6,-101.7,-72,-99.3);
    cyl(M.orange,.22,.17,.4,-81.2,F2+.2,-103.7,14);for(let i=0;i<7;i++){const a=i*.9;box(M.green,.1,1,.02,-81.2+Math.cos(a)*.2,F2+.85,-103.7+Math.sin(a)*.2,a,.3)}W.addCircle(CX+DX-81.2,-103.7,.25,12);
    W.lamps.push([CX+DX-77,F2+2.4,-99.7]);
    const pic=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.75),new THREE.MeshStandardMaterial({map:T.sign(['Home, sweet sty'],'#f3e3c8','#8a2f28',512,256),roughness:.9}));pic.position.set(CX+DX-74,F2+1.75,-95.13);pic.rotation.y=Math.PI;group.add(pic);
    // third floor and roof go in their own batch, so they can turn invisible while you are inside
    G=Gt;const u=k=>top[k]??=Object.assign(M[k].clone(),{});const sv={...M};for(const k of['cream','roof','trim','glass','lit','dark'])M[k]=u(k);const c3=M.cream;
    B(c3,-82,y3,-104.5,-63.5,GY+9.75,-65.5);B(M.trim,-82.05,y3-.02,-104.55,-63.45,y3+.12,-65.45);face(0,x,-65.5,w,2,3,c3);face(1,x,-104.5,w,2,3,c3,{k:1});face(2,-63.5,-85,38,2,3,c3,{k:1});face(3,-82,-85,38,2,3,c3);hip(M.roof,x,z,w,d,GY+9.75,2.6);glow.push(M.lit);Object.assign(M,sv);G=Gm;OX=0}
  // pool, loungers, hedges
  {const n=18,g=new THREE.PlaneGeometry(POOL[2]-POOL[0],POOL[3]-POOL[1],n,n).rotateX(-Math.PI/2),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){p.setY(i,h(CX+p.getX(i)+10,p.getZ(i)-106)-GY);u.setXY(i,p.getX(i)*.5,p.getZ(i)*.5)}g.computeVertexNormals();put(g,M.tilep,10,GY,-106);const w=new THREE.Mesh(new THREE.PlaneGeometry(16,10).rotateX(-Math.PI/2),M.pool);w.position.set(CX+10,.06,-106);group.add(w);plan.push(['water',...POOL]);
    for(let i=0;i<5;i++){box(M.cloth,.7,.1,1.7,3+i*3,GY+.35,-98.6);box(M.cloth,.7,.1,.8,3+i*3,GY+.6,-97.4,0,-.7);solid(2.6+i*3,-99.4,3.4+i*3,-97,1.2)}for(const x of[5,14]){cyl(M.trim,.04,.04,2.6,x,GY+1.3,-97.8);put(new THREE.ConeGeometry(1.6,.6,8),M.teal,x,GY+2.6,-97.8)}}
  // carports with cars
  const parked=[],port=(x,z,w,d,ry)=>{box(M.white,w,.18,d,x,GY+2.5,z);const n=Math.floor((ry?w:d)/2.7);for(const s of[-1,1])for(let i=0;i<=n;i+=2){const k=(i/n-.5);ry?cyl(M.steel,.06,.06,2.4,x+k*(w-.3),GY+1.2,z+s*(d/2-.3)):cyl(M.steel,.06,.06,2.4,x+s*(w/2-.3),GY+1.2,z+k*(d-.3))}for(let i=0;i<n;i++)if(R()<.72){const k=((i+.5)/n-.5);parked.push(ry?[x+k*w,z,R()<.5?0:Math.PI]:[x,z+k*d,Math.PI/2*(R()<.5?1:-1)])}};
  port(-100,-85,6,26);port(-100,-119,6,22);port(-87,-85,5,32);port(-70,-145,26,6,1);port(-42,-145,20,6,1);port(35,-145,26,6,1);port(70,-145,26,6,1);port(103,-145,24,6,1);port(-50,-55,22,6,1);port(-22,-55,22,6,1);port(34,-26.5,26,5.6,1);port(64,-26.5,26,5.6,1);port(40,-13,24,5,1);port(72,-13,24,5,1);port(119,-65,5,28);port(119,-105,5,26);
  /* ---- railway, fence, expressway ---- */
  slab(M.gravel,-420,-178.5,520,-164,.01,'rail');for(const z of[-168.5,-174]){for(const s of[-.72,.72])box(M.steel,900,.14,.08,50,GY+.12,z+s);for(let x=-130;x<332;x+=1.5)box(M.dark,.24,.1,2.6,x,GY+.05,z)}
  const fence=(x0,x1,z)=>{for(let x=x0;x<=x1;x+=3)cyl(M.steel,.04,.04,2.1,x,GY+1.05,z,6);for(const y of[.3,1.1,2])box(M.steel,x1-x0,.04,.04,(x0+x1)/2,GY+y,z);solid(x0,z-.1,x1,z+.1,2.4)};fence(-130,198,-160);fence(292,330,-160);
  slab(M.asph,-420,-216,520,-200,.0,'road');slab(M.asph,-420,-197,520,-184,.0,'road');for(let x=-250;x<400;x+=9)for(const z of[-188.3,-192.6,-205.3,-210.6])box(M.line,3,.01,.14,x,GY+.012,z);
  // the big old airship hangar across the expressway
  {const g=new THREE.CylinderGeometry(42,42,190,28,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),z=p.getZ(i);p.setXYZ(i,p.getX(i),Math.abs(z)*0+Math.max(0,y)*1,z)}const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,20,0,Math.PI*2,0,Math.PI/2).scale(120,48,40),M.white);m.position.set(CX+130,-2,-520);group.add(m)}
  // hills all round
  {const n=150,P=[],I=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,sx=Math.sin(a),cz=Math.cos(a),big=lerp(34,92,smooth(-.3,.8,cz));for(const[r,k]of[[430,0],[520,.45],[640,1],[760,.6]]){const x=100+sx*r,z=cz*r,hh=k*big*(1+.75*fbm(sx*4+k*3+9,cz*4,4));P.push(CX+x,hh-6,z)}if(i<n)for(let j=0;j<3;j++){const q=i*4+j;I.push(q,q+1,q+4,q+1,q+5,q+4)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x6f7a45,roughness:1,side:THREE.DoubleSide}));group.add(m)}
  /* ---- houses south of Villa, offices to the east ---- */
  await step('Moving in');
  const cols=['cream','sage','blue','white','mustard','rose','tan'];
  const house=(x,z,f,i)=>{const w=11,d=9,c=M[cols[i%7]],hh=3.2;plan.push(['bld',x-w/2,z-d/2,x+w/2,z+d/2]);box(c,w,hh,d,x,GY+hh/2,z);hip(i%3?M.roof:M.tile,x,z,w,d,GY+hh,2.1,.7);solid(x-w/2,z-d/2,x+w/2,z+d/2);const s=f>0?0:1,zf=z+f*d/2;for(const k of[-3.4,3.2])win(s,x+k,GY+1.8,zf,1.9,1.3);box(M[['red','teal','navy','green'][i%4]],1.1,2.15,.1,x-.4,GY+1.15,zf+f*.03);box(M.conc,2,.16,1.4,x-.4,GY+.08,zf+f*.7);
    slab(M.conc,x-1,Math.min(zf,zf+f*7),x+.2,Math.max(zf,zf+f*7),.01);slab(M.conc,x+3.4,Math.min(zf,zf+f*7),x+6.2,Math.max(zf,zf+f*7),.01);if(i%2)parked.push([x+4.8,zf+f*3.6,f>0?-Math.PI/2:Math.PI/2])};
  let hi=0;const HX=[];for(let x=-116;x<200;x+=17)if(x<-12||x>18)HX.push(x);for(const x of HX){house(x,21.5,-1,hi++);if(x<195)house(x,48,1,hi++);house(x,84,-1,hi++)}
  for(const x of[-112,-95,-78,-61,-44,-27]){house(x,-21,1,hi++);house(x+3,-41,-1,hi++)}
  const office=(x,z,w,d,fl,c)=>{const H=fl*3.6;plan.push(['bld',x-w/2,z-d/2,x+w/2,z+d/2]);box(M[c],w,H,d,x,GY+H/2,z);for(let f=0;f<fl;f++){box(M.glass,w+.06,1.9,d+.06,x,GY+f*3.6+1.9,z);for(let i=0;i<=w/3;i++)for(const s of[-1,1])box(M[c],.25,1.95,.1,x-w/2+i*3,GY+f*3.6+1.9,z+s*(d/2+.05));for(let i=0;i<=d/3;i++)for(const s of[-1,1])box(M[c],.1,1.95,.25,x+s*(w/2+.05),GY+f*3.6+1.9,z-d/2+i*3)}box(M.trim,w+.5,.4,d+.5,x,GY+H+.1,z);solid(x-w/2,z-d/2,x+w/2,z+d/2)};
  office(168,-90,54,26,3,'slate');office(170,-52,40,16,2,'brick');slab(M.asph,138,-40,204,-12,.004,'road');for(let i=0;i<20;i++){box(M.line,.1,.01,5,142+i*3,GY+.012,-34);if(R()<.55)parked.push([143.5+i*3,-34,Math.PI/2]);if(R()<.5)parked.push([143.5+i*3,-18,-Math.PI/2])}
  /* ---- Castro Street ---- */
  slab(M.pave,227,-146,253,-7,.02,'mall');slab(M.pave,227,7,253,62,.02,'mall');slab(M.pave,227,70,253,162,.02,'mall');slab(M.pave,200,118,290,162,.018,'mall');slab(M.conc,205,-160,292,-154,.02,'mall');
  const shops=['Ramen Boar','Snout Coffee','Dough Sow','Trotter Tacos','Truffle Books','The Swine Bar','Pho Pig','Hog & Hound','Boba Hog','Curly Tail Curry','Bacon Free Deli','Piggy Bank','Sushi Sow','Pizza Porcina','Wallow Wellness','Mudslide Gelato','Crumb & Crackling','Oink Optical','The Fat Fig','Sty & Co','Grunt Gym','Chop Shop Barber','Noodle Snoot','Hamlet Theatre','Trough & Table','Porcine Wine'];
  const sw=['brick','cream','sage','mustard','rose','blue','white','tan'],aw=['red','green','navy','teal','orange'];let si=0;
  const shop=(s,z,len)=>{const d=17,x=240+s*(13+d/2),fl=R()<.45?3:2,H=.6+fl*3.7,c=M[sw[(si*3+(s>0?2:0))%8]],xf=240+s*13,sd=s>0?3:2,name=shops[si%26];plan.push(['shop',x-d/2,z-len/2,x+d/2,z+len/2]);box(c,d,H,len-.1,x,GY+H/2,z);solid(x-d/2,z-len/2,x+d/2,z+len/2);box(M.trim,.5,.45,len,xf-s*.1,GY+H-.1,z);box(M.trim,.24,.25,len-.2,xf-s*.06,GY+3.75,z);
    for(let i=0;i<3;i++){const q=z+(i-1)*len/3;if(i===1){box(M.dark,.12,2.6,1.7,xf,GY+1.3,q);box(M.glass,.16,2.2,1.4,xf-s*.02,GY+1.3,q)}else{box(R()<.7?M.lit:M.glass,.12,2.1,len/3-1,xf-s*.02,GY+1.65,q);box(M.trim,.18,.12,len/3-.8,xf-s*.03,GY+.55,q)}for(let f=1;f<fl;f++)win(sd,xf,GY+.6+f*3.7+1.5,q,1.6,1.7)}
    box(M[aw[si%5]],1.7,.09,len-1.4,xf-s*.85,GY+3.02,z,0,0,s*.3);const m=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(7,len-3),.95),new THREE.MeshStandardMaterial({map:T.sign([name],['#2a1c16','#123a34','#3a1220','#14233f'][si%4],'#fff3dc',512,70),roughness:.7}));m.position.set(CX+xf-s*.14,GY+4.4,z);m.rotation.y=-s*Math.PI/2;group.add(m);
    si++};
  for(let i=0;i<8;i++)for(const s of[-1,1])shop(s,-132+i*16,15.6);
  for(const z of[17.5,34,50.5,81,97])for(const s of[-1,1])shop(s,z,16);
  // tables, umbrellas, planters, lights
  const plates=[],bins=[],hedge=[];for(const s of[-1,1])for(let z=-138;z<112;z+=8.5){if(Math.abs(z)<11||Math.abs(z-66)<9)continue;const x=240+s*5.4;if((z*10|0)%3){cyl(M.steel,.04,.04,.7,x,GY+.35,z);cyl(M.trim,.55,.55,.05,x,GY+.72,z,16);cyl(M.trim,.03,.03,2.4,x,GY+1.2,z);put(new THREE.ConeGeometry(1.5,.55,8),M[aw[Math.abs(z|0)%5]],x,GY+2.5,z);for(const q of[-1,1]){box(M.dark,.42,.05,.42,x,GY+.45,z+q*1);box(M.dark,.42,.5,.05,x,GY+.7,z+q*1.2);cyl(M.dark,.03,.03,.45,x,GY+.22,z+q*1)}W.addCircle(CX+x,z,.45,1.6);plates.push([x-s*1.0,z])}else{box(M.conc,1.3,.6,3.4,x,GY+.3,z);solid(x-.65,z-1.7,x+.65,z+1.7,1.1);hedge.push([x,z,.62,.45])}}
  for(let z=-134;z<110;z+=20){if(Math.abs(z)<10||Math.abs(z-66)<8)continue;for(const s of[-1,1]){const x=240+s*8.6;cyl(M.dark,.06,.1,4.2,x,GY+2.1,z,8);put(new THREE.SphereGeometry(.24,12,10),M.glow,x,GY+4.3,z);W.addCircle(CX+x,z,.14);W.lamps.push([CX+x,GY+4,z]);bins.push([x+s*1.4,z+2.2])}for(let i=0;i<14;i++){const k=i/13;put(new THREE.SphereGeometry(.07,6,5),M.glow,240+(k-.5)*17.2,GY+4.4-Math.sin(k*Math.PI)*.9,z)}}
  for(const[x,z]of[[-20,-10.6],[40,-9],[80,10.8],[-70,10.8],[130,10.8],[190,-9],[-40,-90.5],[30,-96],[-58,-109]]){bins.push([x,z])}for(const[x,z]of[[-24,-9],[30,9],[70,-9],[-60,9],[110,9],[160,-9],[210,9],[-100,-9],[3+8,40],[-7,100]]){cyl(M.steel,.07,.1,6.4,x,GY+3.2,z,8);box(M.steel,.1,.1,1.8,x,GY+6.3,z-Math.sign(z)*.8);box(M.glow,.3,.12,.7,x,GY+6.2,z-Math.sign(z)*1.6);W.addCircle(CX+x,z,.16);W.lamps.push([CX+x,GY+5.8,z-Math.sign(z)*1.6])}
  /* ---- civic centre ---- */
  {const col=(x,z,hh)=>{cyl(M.white,.5,.55,hh,x,GY+hh/2,z,20);W.addCircle(CX+x,z,.6)};
    box(M.rose,24,11,28,213,GY+5.5,143);box(M.glass,.2,7,22,225.05,GY+4.5,143);for(let i=0;i<8;i++)box(M.white,.5,8,.5,225.3,GY+4.3,133+i*2.9);box(M.white,26,.8,30,213,GY+11.2,143);cyl(M.rose,4.5,4.5,15,225,GY+7.5,128,28);cyl(M.white,4.9,4.9,.6,225,GY+15,128,28);solid(201,129,225.6,157);W.addCircle(CX+225,128,4.6);plan.push(['bld',201,129,225.6,157]);
    box(M.cream,34,13,24,272,GY+6.5,150);box(M.glass,24,8,.2,270,GY+4.4,137.95);for(let i=0;i<7;i++)col(258+i*4.2,135.2,9);box(M.white,31,1,5,270.6,GY+9.4,135.6);box(M.teal,14,7,14,276,GY+16,152);solid(255,138,289,162);plan.push(['bld',255,138,289,162]);
    const s1=(t,x,y,z,ry,w,hh,bg,fg)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,hh),new THREE.MeshStandardMaterial({map:T.sign(t,bg,fg,1024,Math.round(1024*hh/w)),roughness:.7}));m.position.set(CX+x,y,z);m.rotation.y=ry;group.add(m)};
    s1(['Centre for the Performing Hogs'],270.6,GY+9.4,133.05,Math.PI,22,.95,'#f1ede3','#8a2f28');s1(['Mountain View City Hall'],225.66,GY+9.2,143,Math.PI/2,14,1,'#f1ede3','#24375c');
    cyl(M.wood,4,4.1,.12,267,GY+.03,128,36);for(const s of[-1,1]){box(M.black,.5,1.2,.5,267+s*4.6,GY+.6,130);cyl(M.steel,.03,.03,2.4,267+s*4.6,GY+1.2,131.5);put(new THREE.SphereGeometry(.14,10,8),M.glow,267+s*4.6,GY+2.4,131.5)}W.lamps.push([CX+267,GY+3.4,130]);
    // station
    box(M.conc,86,.02,5,248,GY+.03,-161.6);box(M.yellow,86,.02,.4,248,GY+.05,-164.1);for(let i=0;i<8;i++)cyl(M.teal,.12,.14,3.6,212+i*10.4,GY+1.8,-159.4,10);box(M.trim,80,.22,4.6,248,GY+3.7,-160.4);box(M.brick,16,4.2,6,262,GY+2.1,-157);hip(M.tile,262,-157,16,6,GY+4.2,1.9);solid(254,-160,270,-154);plan.push(['bld',254,-160,270,-154]);for(let i=0;i<8;i++)W.addCircle(CX+212+i*10.4,-159.4,.16);
    s1(['Mountain View'],232,GY+3.1,-161,Math.PI,6,.8,'#24375c','#ffffff');s1(['Mountain View'],232,GY+3.1,-159.8,0,6,.8,'#24375c','#ffffff');
    s1([HOME.sign],12.2,GY+1.35,-11.8,0,5,1.1,'#26443a','#f6ead2');box(M.brick,5.6,1.9,.5,12.2,GY+.95,-12.1);solid(9.4,-12.4,15,-11.8,2.2);hedge.push([18,-12.2,2,.8]);
    s1(['Villa St'],-5.2,GY+3,9.35,0,1.6,.4,'#0f5a38','#ffffff');s1([HOME.avenue],-5.6,GY+3.45,9.9,Math.PI/2,1.6,.4,'#0f5a38','#ffffff');cyl(M.steel,.05,.05,3.6,-5.6,GY+1.8,9.3);
    s1(['Castro St'],226.2,GY+3,8.4,0,1.6,.4,'#0f5a38','#ffffff');cyl(M.steel,.05,.05,3.4,226.2,GY+1.7,8.3);
    s1(['Farmers market'],182,GY+3.2,-109.8,0,8,1,'#2d6b45','#fff3dc');for(const s of[-1,1])cyl(M.wood,.1,.1,3.8,182+s*4,GY+1.9,-109.9);
    for(const[X,Z]of STOPS){const x=X-CX,z=Z+1.2;box(M.steel,3.4,.1,1.6,x,GY+2.5,z);for(const s of[-1.5,1.5])cyl(M.steel,.05,.05,2.5,x+s,GY+1.25,z+.6);box(M.glass,3,1.5,.05,x,GY+1.4,z+.7);box(M.wood,2.2,.1,.45,x,GY+.5,z+.35);solid(x-1.6,z+.1,x+1.6,z+.8,2.6);s1(['Bus'],x+2.3,GY+2.4,z-.5,Math.PI,.8,.5,'#0d4a7a','#ffffff');s1(['Bus'],x+2.3,GY+2.4,z-.48,0,.8,.5,'#0d4a7a','#ffffff');cyl(M.steel,.04,.04,2.7,x+2.3,GY+1.35,z-.44)}}
  // market stalls
  const stalls=[];slab(M.asph,160,-142,204,-111,.004,'road');for(let i=0;i<10;i++){const x=165+(i%5)*8.6,z=i<5?-121:-134;stalls.push([x,z]);box(M.wood,4,.08,1.5,x,GY+.35,z);for(const s of[-1,1])for(const q of[-1,1])cyl(M.steel,.03,.03,2.6,x+s*2.1,GY+1.3,z+q*1.3);const g=new THREE.ConeGeometry(3.1,1,4,1).rotateY(Math.PI/4).scale(1,1,.68);put(g,M[aw[i%5]],x,GY+3,z)}
  /* ---- cars ---- */
  const mkCar=()=>{const ex=(pts,w,b)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))),g=new THREE.ExtrudeGeometry(s,{depth:w-b*2,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:4});g.translate(0,0,-w/2+b);return g},cl=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
    const body=mergeGeometries([cl(ex([[-2.15,.38],[-2.18,.78],[-1.95,.92],[-1.2,.97],[1.05,.95],[1.95,.80],[2.2,.62],[2.18,.36]],1.84,.09),[1,1,1]),cl(ex([[-1.05,1.40],[-.95,1.45],[.25,1.45],[.42,1.40]],1.42,.03),[1,1,1])]);
    const g=[cl(ex([[-1.62,.93],[-1.0,1.42],[.36,1.42],[1.12,.93]],1.52,.05),[.015,.02,.025])];for(const x of[-1.32,1.36])for(const s of[-1,1]){g.push(cl(new THREE.CylinderGeometry(.34,.34,.24,18).rotateX(Math.PI/2).translate(x,.34,s*.84),[.012,.012,.012]),cl(new THREE.CylinderGeometry(.2,.2,.26,10).rotateX(Math.PI/2).translate(x,.34,s*.84),[.45,.46,.48]))}for(const s of[-1,1]){g.push(cl(new THREE.BoxGeometry(.1,.14,.4).translate(2.2,.66,s*.62),[1.6,1.5,1.2]),cl(new THREE.BoxGeometry(.1,.14,.4).translate(-2.2,.76,s*.62),[.7,.02,.02]))}g.push(cl(new THREE.BoxGeometry(4.3,.12,1.7).translate(0,.3,0),[.02,.02,.02]));return[body,mergeGeometries(g)]};
  const lanes=[[-3,1,9.5,5],[3,-1,9.5,5],[64,1,8,3],[68,-1,8,3],[-186.2,-1,24,5],[-190.4,-1,20,5],[-194.6,-1,22,4],[-203,1,22,5],[-208,1,25,5],[-213,1,20,4]];cars=[];
  for(const[z,dir,v,n]of lanes)for(let i=0;i<n;i++)cars.push({x:-150+(i+R()*.6)*500/n,z,dir,v0:v*(.9+R()*.2),v,move:1});for(const[x,z,ry]of parked)cars.push({x,z,ry});
  const[g1,g2]=mkCar(),pc=[[.75,.75,.76],[.05,.05,.06],[.30,.31,.33],[.45,.03,.03],[.05,.12,.32],[.85,.84,.80],[.12,.24,.18],[.22,.23,.25]];carP=new THREE.InstancedMesh(g1,new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.32,metalness:.35,clearcoat:1,clearcoatRoughness:.08}),cars.length);carD=new THREE.InstancedMesh(g2,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35}),cars.length);const K=new THREE.Color();
  cars.forEach((c,i)=>{carP.setColorAt(i,K.setRGB(...pc[R()*8|0]));setCar(c,i);if(!c.move){const f=Math.abs(Math.cos(c.ry))>.5;solid(c.x-(f?2.2:.95),c.z-(f?.95:2.2),c.x+(f?2.2:.95),c.z+(f?.95:2.2),1.5)}});for(const m of[carP,carD]){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;group.add(m)}
  /* ---- train ---- */
  train=new THREE.Group();const tb=(w,hh,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),m);o.position.set(x,y,z);o.castShadow=true;train.add(o)};for(let i=0;i<5;i++){const x=-i*24;tb(23,3.6,2.9,M.trim,x,2.6,0);tb(23.04,.9,2.94,M.red,x,1.25,0);tb(21,1,2.96,M.glass,x,3.1,0);tb(21,.8,2.96,M.glass,x,1.95,0);tb(22,.3,2.5,M.steel,x,4.55,0);for(const s of[-8,8])tb(3,.7,2,M.black,x+s,.5,0)}tb(.1,1.4,2.3,M.glass,11.55,3.1,0);tb(.12,.3,.4,M.glow,11.6,1.6,.9);tb(.12,.3,.4,M.glow,11.6,1.6,-.9);train.position.set(CX-999,GY,-168.5);group.add(train);
  /* ---- trees and hedges ---- */
  const L=[[],[],[],[]],tree=(k,x,z,s=1,r=.4)=>{const c=new THREE.Color().setRGB(.85+R()*.4,.88+R()*.3,.8+R()*.3);L[k].push({x:CX+x,y:GY-.08,z,s:s*(.85+R()*.3),ry:R()*6.28,c});W.addCircle(CX+x,z,r*s)};
  for(let x=-122;x<205;x+=13){if(x>-8&&x<16)continue;tree(x%2?0:3,x,12.4,.62,.32);if(x<-10||x>16)if(!(x>28&&x<86)&&!(x>98&&x<110))tree(3,x,-11.6,.8,.2)}for(let x=-120;x<200;x+=15)tree((x/15|0)%2?0:1,x,34.8,.7);for(let i=0;i<60;i++){const x=-122+R()*310,z=104+R()*54;if(Math.abs(x-3)>9)tree(R()<.6?1:R()<.5?0:2,x,z,.75)}
  for(const[x,z]of[[-15,-97],[-15,-113],[24,-113],[36,-99],[24,-97.5],[-43.5,-97],[-51,-100],[-45,-110],[-54,-72],[-10,-69],[24,-68],[70,-98],[74,-109],[38,-104],[-104,-60],[-108,-100],[-112,-130],[-118,-145],[-122,-112],[-110,-75],[-120,-88],[-106,-150],[20,-34],[22,-46],[-14,-40],[-15,-27],[-104,-31],[-70,-31],[-36,-31],[132,-60],[133,-90],[133,-120],[210,-15]])tree(R()<.4?0:R()<.5?3:1,x,z,.72);
  for(let x=-125;x<195;x+=9)tree(2,x+R()*3,-156.5,.55,.2);for(const s of[-1,1])for(let z=-126;z<110;z+=20)if(Math.abs(z)>12&&Math.abs(z-66)>9)tree(3,240+s*8.6,z,.72,.18);for(const[x,z]of[[232,120],[248,118],[232,156],[248,156]])tree(0,x,z,.6);
  W.kit.trees.forEach((t,i)=>{if(!L[i].length)return;W.scatter(group,L[i],[[t.h.trunk,t.b],[t.h.leaf,t.g]],{far:120});W.scatter(group,L[i],[[t.l.trunk,t.b],[t.l.leaf,t.g]],{near:120,cast:false})});
  // orange trees by the front doors drop oranges
  const hs=[],hd=(x,z,s,y=GY-.1,hide=1)=>{hs.push({x:CX+x,y,z,s,sy:.85,ry:R()*6,c:new THREE.Color(.85,1,.8)});if(hide)W.spots.bush.push({x:CX+x,z,r:1.15*s,s})};for(const[x,z,s,y]of hedge)hd(x,z,s,GY+(y||0)-.1,0);
  for(const[x0,z0,n]of[[-18,-92,5],[24,-94,5],[-60,-63.5,9],[20,-62,6],[-58,-112,5],[-86.3,-112,1],[88,-111.6,3],[140,-10.8,8],[-120,-10.8,6]])for(let i=0;i<n;i++)hd(x0+i*2.1,z0,.95+R()*.3);for(const x of HX)for(const k of[-4.6,-2.8,2])hd(x+k,16.2,.6);
  W.scatter(group,hs,[W.kit.bush],{far:170});
  for(const g of[Gm,Gt])for(const[m,a]of g){for(const q of a)for(const k of Object.keys(q.attributes))if(!['position','normal','uv'].includes(k))q.deleteAttribute(k);const o=new THREE.Mesh(mergeGeometries(a),m);o.castShadow=!['asph','conc','pave','lawn','gravel','line','yellow'].some(k=>M[k]===m);o.receiveShadow=true;group.add(o)}
  /* ---- people ---- */
  const walk=[[236,-130,244,108],[236,-130,244,108],[236,-130,244,108],[236,-130,244,108],[236,-130,244,108],[236,20,244,108],[236,-130,244,-20],[-18,-99,38,-95],[-60,-109.5,-22,-108.2],[-100,8.6,-8,9.4],[14,-9.4,120,-8.6],[210,-157,250,-155.5],[164,-129,202,-126],[164,-129,202,-126],[232,120,250,132]];
  walk.forEach((w,i)=>{const r=spawn('human',{look:LOOK[i%5],free:1,size:.94+R()*.12});group.add(r.g);const x=CX+lerp(w[0],w[2],R()),z=lerp(w[1],w[3],R());peds.push({r,w,p:V(x,GY,z),yaw:R()*6,v:0,t:R()*5,goal:null,scare:0,n:V(0,1,0)})});
  group.visible=false;
  // where the food is
  return add=>{for(const[x,z]of bins){add('bin',CX+x,z,{s:1,reach:.35});W.addCircle(CX+x,z,.3,1.2)}plates.forEach(([x,z],i)=>{if(i%5<4)add(['pizza','donut','burrito','boba'][i%4],CX+x,z)});stalls.forEach(([x,z],i)=>{const t=['apple','cabbage','pumpkin','orange','corn'][i%5];if(t==='corn')for(let k=0;k<3;k++)add('orange',CX+x-1+k,z+1.5);else for(let k=0;k<4;k++)add(t,CX+x-1.4+k*.95,z+1.25+(k%2)*.4,{s:t==='pumpkin'?.8:1.1})});
    for(const x of HX)for(const k of[-2,1.4])add('orange',CX+x+k,14.4);for(const[x,z]of[[-52,-101],[-46,-98],[-9,-70],[25,-66],[37,-101],[-110,-101],[-93,-44]])add('orange',CX+x,z);for(let i=0;i<16;i++)add(i%4?'acorn':'mushroom',CX-110+R()*280,108+R()*45)}
}
const D=new THREE.Object3D();
function setCar(c,i){D.position.set(CX+c.x,GY,c.z);D.rotation.y=c.move?(c.dir>0?0:Math.PI):c.ry;D.updateMatrix();carP.setMatrixAt(i,D.matrix);carD.setMatrixAt(i,D.matrix)}
export function show(b){group.visible=b}
export function officer(){const r=spawn('human',{look:OFFICER}),m=(g,c,x,y,z,b)=>{const o=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,roughness:.7}));o.position.set(x,y,z);o.castShadow=true;r.B[b].add(o);return o};
  m(new THREE.CylinderGeometry(.115,.112,.09,18),0x3a3a20,0,.265,-.01,'head');m(new THREE.CylinderGeometry(.1,.1,.012,18),0x3a3a20,0,.225,.07,'head').scale.z=1.25;m(new THREE.CylinderGeometry(.014,.014,1.7,6).rotateX(Math.PI/2),0x8a6a3a,-.01,-.24,.7,'a2R');m(new THREE.TorusGeometry(.32,.014,6,24),0x9aa0a5,-.01,-.24,1.8,'a2R');const n=m(new THREE.SphereGeometry(.32,12,8,0,7,0,1.57).rotateX(-1.57),0xdedbd0,-.01,-.24,1.8,'a2R');n.material.wireframe=true;return r}
const SAY=['Is that a pig?!','Only in Mountain View.','Is it... wearing something?','That is a very large dog.','Aww. Emotional support pig.','Should I call someone?','It is probably a startup.','Hey! That was mine!','He looks like he pays rent.'];
let sayT=0,hornT=0;
export function update(dt,G,ui){const pl=G.pl,px=pl.p.x-CX,pz=pl.p.z,low=pl.p.y<GY+1.4;
  sayT-=dt;hornT-=dt;
  cars.forEach((c,i)=>{if(!c.move)return;const ahead=(px-c.x)*c.dir,side=Math.abs(pz-c.z),block=low&&!pl.dead&&side<1.75&&ahead>0&&ahead<16;let want=c.v0;
    if(block&&c.v0<15){want=ahead<6.2?0:c.v0*(ahead-5)/12;if(ahead<9&&hornT<0){hornT=1.6;sfx.horn()}}for(const o of cars)if(o!==c&&o.move&&o.z===c.z){let g=(o.x-c.x)*c.dir;if(g>0&&g<9)want=Math.min(want,g<6?0:o.v)}
    c.v+=(want-c.v)*Math.min(1,dt*(want<c.v?2.6:.9));c.x+=c.v*c.dir*dt;if(c.x>345)c.x=-150;if(c.x<-150)c.x=345;setCar(c,i);
    if(low&&!pl.dead&&side<1.35+.3&&Math.abs(px-c.x)<2.6){if(c.v>3.2&&!pl.carT){G.carHit(c.v,c.dir,Math.sign(pz-c.z)||1);pl.carT=1.2}else{pl.p.z=c.z+(Math.sign(pz-c.z)||1)*1.7}}});pl.carT=Math.max(0,(pl.carT||0)-dt);
  carP.instanceMatrix.needsUpdate=carD.instanceMatrix.needsUpdate=true;
  trainT-=dt;if(trainT<0&&trainX<-900){trainX=-330;if(G.mode!=='title')sfx.train(clamp(1-Math.abs(pz+168)/260,.12,1))}if(trainX>-900){trainX+=dt*24;if(trainX>560){trainX=-999;trainT=38}}train.position.x=CX+trainX;
  if(trainX>-900&&low&&!pl.dead&&Math.abs(pz+168.5)<1.9&&px<trainX+12&&px>trainX-108)G.trainHit();
  for(const q of peds){const dx=pl.p.x-q.p.x,dz=pl.p.z-q.p.z,d=Math.hypot(dx,dz);q.r.g.visible=d<120;if(d>120)continue;q.t-=dt;q.scare-=dt;let want=0,ty=q.yaw;
    const show=G.crowd&&Math.hypot(pl.p.x-STAGE[0],pl.p.z-STAGE[1])<16;
    if(show&&q.w[0]>200){const i=peds.indexOf(q),x=STAGE[0]-7+(i%5)*3.4,z=STAGE[1]-7.5-(i/5|0)*1.8,e=Math.hypot(x-q.p.x,z-q.p.z);if(e>40){q.p.x=x;q.p.z=z}else if(e>.5){ty=Math.atan2(x-q.p.x,z-q.p.z);want=2.6}else ty=Math.atan2(dx,dz)}
    else{if(d<4.5&&(pl.v>5||pl.ram>0)&&q.scare<0){q.scare=2.4;if(sayT<0&&G.mode==='play'){sayT=5;ui.sub('Passer-by',pick(SAY));sfx.gasp()}}
      if(q.scare>0){ty=Math.atan2(-dx,-dz);want=4.4}else if(d<4){ty=Math.atan2(dx,dz);if(sayT<0&&G.mode==='play'&&Math.random()<dt*.5){sayT=9;ui.sub('Passer-by',pick(SAY))}}
      else{if(!q.goal&&q.t<0)q.goal={x:CX+lerp(q.w[0],q.w[2],Math.random()),z:lerp(q.w[1],q.w[3],Math.random())};if(q.goal){const gx=q.goal.x-q.p.x,gz=q.goal.z-q.p.z;if(Math.hypot(gx,gz)<.8||q.t<-25){q.goal=null;q.t=2+Math.random()*6}else{ty=Math.atan2(gx,gz);want=1.3}}}}
    q.yaw+=clamp(angDiff(q.yaw,ty),-1,1)*Math.min(1,dt*5);q.v=damp(q.v,want,5,dt);q.p.x+=Math.sin(q.yaw)*q.v*dt;q.p.z+=Math.cos(q.yaw)*q.v*dt;if(q.v>.1)W.collide(q.p,.3);if(d<.9){q.p.x-=dx/d*(.9-d);q.p.z-=dz/d*(.9-d)}q.r.place(q.p.x,GY,q.p.z,q.yaw,q.n,dt);q.r.update(dt,{speed:q.v,wave:q.scare>0||show&&q.v<.3})}
  // hide the ceiling while you are in the flat, but keep its shadow
  const inn=inHome(pl.p)&&G.mode!=='title';if(inn!==warm){warm=inn;for(const m of Object.values(top)){m.colorWrite=m.depthWrite=!inn}}
}
export const witnesses=p=>peds.filter(q=>Math.hypot(q.p.x-p.x,q.p.z-p.z)<15).length;
export function night(k){if(!glow)return;for(const m of glow)m.emissiveIntensity=k*(m===glow[0]?3:1.1)+.02}
export const carList=()=>cars;

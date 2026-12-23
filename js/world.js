// The forest of PiggyLand: ground, water, sky, plants, buildings. Exports what the game needs to walk on it.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rng,noise,fbm,lerp,clamp,smooth,polyDist,HALF,EDGE,PLACES as P,ROAD,RIVER,TRAILS} from './util.js';
import * as T from './textures.js';

export const WATER=0;
const N=320,STEP=HALF*2/N,H=new Float32Array((N+1)*(N+1));
const flat={village:8,farm:9,orchard:9,den:12,cave:13,gate:9.5};
function shape(x,z){
  let h=7.5+fbm(x*.0085+3,z*.0085)*15+fbm(x*.03,z*.03)*3.2+fbm(x*.11,z*.11,2)*.5;h=h>3?h:3-(3-h)*.18;
  const e=Math.hypot(x,z);h+=Math.pow(smooth(222,325,e),1.25)*78*(1+.45*fbm(x*.02,z*.02))+smooth(230,300,e)*fbm(x*.06,z*.06)*14;
  const road=polyDist(x,z,ROAD);h=lerp(9.5+Math.max(0,z-240)*.02,h,smooth(5,30+34*smooth(190,250,e),road));
  for(const k in flat){const p=P[k],d=Math.hypot(x-p.x,z-p.z);if(d<p.r*2.1)h=lerp(flat[k]+(k==='farm'||k==='village'?0:fbm(x*.1,z*.1,2)*.6),h,smooth(p.r*.95,p.r*2,d))}
  const L=Math.hypot(x-P.lake.x,z-P.lake.z)+fbm(x*.04,z*.04)*18;h=lerp(-5,h,smooth(P.lake.r*.45,P.lake.r*1.5,L));
  const R=polyDist(x+fbm(x*.03,z*.03)*14,z+fbm(z*.03,x*.03)*14,RIVER);h=lerp(-1.9,h,smooth(3,19+38*smooth(205,265,e),R));
  const w=Math.hypot(x-P.wallow.x,z-P.wallow.z);if(w<24)h=lerp(7.2-.62*(1-clamp(w/9)**2),h,smooth(9.5,22,w));
  return h}
export let WALLOW_Y=7.03;
function build(){for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)H[j*(N+1)+i]=shape(i*STEP-HALF,j*STEP-HALF)}
// the city lives far to the east (x > 1000) and plugs its own ground in here
export const city={};
export function height(x,z){if(x>1000)return city.h?city.h(x,z):0;const u=clamp((x+HALF)/STEP,0,N-.001),v=clamp((z+HALF)/STEP,0,N-.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*(N+1)+i,a=H[k],b=H[k+1],c=H[k+N+1],d=H[k+N+2];
  return f+g<1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g)}
export function normal(x,z,o,e=.7){if(x>1000)return city.n(x,z,o);return o.set(height(x-e,z)-height(x+e,z),2*e,height(x,z-e)-height(x,z+e)).normalize()}
// r trail or dirt, g mud, b leaf litter, a ploughed field
const M=512,MASK=new Uint8Array(M*M*4);
const mask=(x,z,c)=>{const i=clamp((x+HALF)/(2*HALF)*M|0,0,M-1),j=clamp((z+HALF)/(2*HALF)*M|0,0,M-1);return MASK[(j*M+i)*4+c]/255};
export const surface=(x,z)=>x>1000?'dirt':mask(x,z,1)>.5?'mud':mask(x,z,0)>.4?'dirt':'grass';
export const FIELD={x0:-172,x1:-140,z0:112,z1:142};
export const forest=(x,z)=>smooth(-.22,.12,fbm(x*.016+40,z*.016));
function paintMask(){for(let j=0;j<M;j++)for(let i=0;i<M;i++){const x=(i+.5)/M*2*HALF-HALF,z=(j+.5)/M*2*HALF-HALF,k=(j*M+i)*4;
  const X=x+fbm(x*.05,z*.05)*9,Z=z+fbm(z*.05,x*.05+9)*9;let t=1e9;for(const q of TRAILS)t=Math.min(t,polyDist(X,Z,q));t=Math.min(t,polyDist(x,z,ROAD)-1.5);
  const v=Math.hypot(x-P.village.x,z-P.village.z)+fbm(x*.09,z*.09)*14,rough=fbm(x*.2,z*.2)*1.4;
  const w=Math.hypot(x-P.wallow.x,z-P.wallow.z)+rough*1.6,h=height(x,z);
  const f=x>FIELD.x0&&x<FIELD.x1&&z>FIELD.z0&&z<FIELD.z1?1:0,yard=1-smooth(9,17,Math.hypot(x+134,z-94)+rough*2),den=1-smooth(8,16,Math.hypot(x-P.den.x,z-P.den.z)+rough*3);
  MASK[k]=255*Math.max(1-smooth(.9,2.6,t+rough),(1-smooth(9,15,v))*.95,yard,den*.8,1-smooth(.5,1.6,h));MASK[k+1]=255*Math.max(1-smooth(7,11,w),h<.9?1-smooth(0,.7,h):0);MASK[k+2]=255*forest(x,z)*(1-f);MASK[k+3]=255*f}}

/* ---------- colliders ---------- */
const CELL=8,hash=new Map(),key=(x,z)=>Math.floor(x/CELL)*4096+Math.floor(z/CELL);
export const boxes=[];
export function addCircle(x,z,r,top=99){const c={x,z,r,top:top};for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const k=key(x+i*CELL,z+j*CELL);(hash.get(k)||hash.set(k,[]).get(k)).push(c)}}
export const near=(x,z)=>hash.get(key(x,z))||[];
export const addBox=(x0,z0,x1,z1,top=99)=>boxes.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1),top});
export function collide(p,r){let hit=false;
  for(const c of near(p.x,p.z)){if(p.y>c.top)continue;const dx=p.x-c.x,dz=p.z-c.z,R=c.r+r,d=dx*dx+dz*dz;if(d<R*R&&d>1e-6){const l=Math.sqrt(d);p.x=c.x+dx/l*R;p.z=c.z+dz/l*R;hit=true}}
  for(const b of boxes){if(p.y>b.top||p.x<b.x0-r||p.x>b.x1+r||p.z<b.z0-r||p.z>b.z1+r)continue;const cx=clamp(p.x,b.x0,b.x1),cz=clamp(p.z,b.z0,b.z1),dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);
    if(d>1e-5){if(d<r){p.x=cx+dx/d*r;p.z=cz+dz/d*r;hit=true}}else{const o=[p.x-b.x0,b.x1-p.x,p.z-b.z0,b.z1-p.z],m=o.indexOf(Math.min(...o));if(m===0)p.x=b.x0-r;if(m===1)p.x=b.x1+r;if(m===2)p.z=b.z0-r;if(m===3)p.z=b.z1+r;hit=true}}
  if(p.x>1000)return city.bound(p)||hit;
  const e=Math.hypot(p.x,p.z);if(e>EDGE){p.x*=EDGE/e;p.z*=EDGE/e;hit=true}
  if(p.z>206&&p.x<-150){p.z=206;hit=true}
  return hit}

/* ---------- shared uniforms ---------- */
export const U={uTime:{value:0},uSunV:{value:new THREE.Vector3(0,0,1)},uTrans:{value:.6},uCam:{value:new THREE.Vector3()},uHeights:{value:null},uMask:{value:null},uPig:{value:new THREE.Vector3()},
  uSun:{value:new THREE.Vector3(0,1,0)},uZen:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uGlow:{value:new THREE.Color()},uNight:{value:0},uDisc:{value:1}};
const NOI=`float hs(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.;a*=.5;}return s;}`;
const patch=(m,name,v,f)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);for(const[a,b]of v)s.vertexShader=s.vertexShader.replace(a,b);for(const[a,b]of f)s.fragmentShader=s.fragmentShader.replace(a,b)};m.customProgramCacheKey=()=>name;return m};

function terrain(tex){
  const n=N+1,pos=new Float32Array(n*n*3),nor=new Float32Array(n*n*3),uv=new Float32Array(n*n*2),idx=new Uint32Array(N*N*6),v=new THREE.Vector3();let q=0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,x=i*STEP-HALF,z=j*STEP-HALF;pos.set([x,H[k],z],k*3);normal(x,z,v,STEP);nor.set([v.x,v.y,v.z],k*3);uv.set([i/N,j/N],k*2);if(i<N&&j<N){idx[q++]=k;idx[q++]=k+n;idx[q++]=k+1;idx[q++]=k+1;idx[q++]=k+n;idx[q++]=k+n+1}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(idx,1));
  const m=new THREE.MeshStandardMaterial({roughness:.95});
  Object.assign(U,{tG:{value:tex.grass.map},tL:{value:tex.litter.map},tD:{value:tex.dirt.map},tR:{value:tex.rock.map},nG:{value:tex.grass.normal},nL:{value:tex.litter.normal},nD:{value:tex.dirt.normal},nR:{value:tex.rock.normal}});
  patch(m,'terrain',[['#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vWN;'],['#include <begin_vertex>','#include <begin_vertex>\nvW=position;vWN=normal;']],
  [['#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vWN;uniform sampler2D tG,tL,tD,tR,nG,nL,nD,nR,uMask;vec3 gN;float gR;\n'+NOI],
   ['#include <map_fragment>',`
    vec2 p=vW.xz;vec4 mk=texture2D(uMask,p/${(HALF*2).toFixed(1)}+.5);float big=vn(p*.045),mid=vn(p*.31);
    vec2 a=p*.30,b=mat2(.8,-.6,.6,.8)*p*.083;
    #define TT(t) mix(texture2D(t,a),texture2D(t,b),.42)
    vec3 cg=TT(tG).rgb*mix(vec3(.82,.92,.72),vec3(1.28,1.14,.82),big),cl=TT(tL).rgb,cd=TT(tD).rgb;
    vec2 rx=vW.zy*.17,rz=vW.xy*.17;vec3 bw=pow(abs(normalize(vWN)),vec3(4.));bw/=bw.x+bw.y+bw.z;
    vec3 cr=texture2D(tR,rx).rgb*bw.x+texture2D(tR,p*.17).rgb*bw.y+texture2D(tR,rz).rgb*bw.z;
    float hl=dot(cl,vec3(.6)),lit=smoothstep(.35,.62,mk.b*.75+(mid-.5)*.55+hl*.25);
    vec3 c=mix(cg,cl,lit);vec3 nn=mix(texture2D(nG,a).xyz,texture2D(nL,a).xyz,lit);
    float dt=smoothstep(.34,.60,mk.r+(mid-.5)*.45+(dot(cd,vec3(.33))-.25)*.5);c=mix(c,cd,dt);nn=mix(nn,texture2D(nD,a).xyz,dt);
    float fr=sin(p.x*4.2)*.5+.5;c=mix(c,cd*mix(.34,.72,fr),mk.a);
    float st=1.-normalize(vWN).y;float rk=smoothstep(.20,.34,st+(mid-.5)*.16);c=mix(c,cr*.92,rk);nn=mix(nn,texture2D(nR,p*.17).xyz,rk);
    float hi=smoothstep(52.,70.,vW.y+mid*10.)*(1.-rk*.7);c=mix(c,vec3(.75,.79,.85),hi);
    float md=smoothstep(.42,.62,mk.g+(mid-.5)*.4);c=mix(c,cd*vec3(.36,.29,.24),md);gR=mix(.96,.34,md*smoothstep(.65,.35,vn(p*2.3)));
    if(vW.y<0.)c*=mix(vec3(1.),vec3(.25,.42,.40),clamp(-vW.y*.45,0.,1.));
    gN=nn*2.-1.;diffuseColor.rgb*=c*1.12;`],
   ['#include <roughnessmap_fragment>','float roughnessFactor=gR;'],
   ['#include <normal_fragment_maps>','{vec3 wn=normalize(vWN+vec3(gN.x,0.,-gN.y)*.9);normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}']]);
  const o=new THREE.Mesh(g,m);o.receiveShadow=true;return o}

function sky(){const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;uniform vec3 uSun,uZen,uHor,uGlow;uniform float uTime,uNight,uDisc;${NOI}
  void main(){vec3 v=normalize(d);float h=max(v.y,0.),s=dot(v,uSun);vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.75,h),.62));
   c+=uGlow*(pow(max(s,0.),5.)*.45+pow(max(s,0.),48.)*.9);
   if(uNight>.01){vec2 g=v.xz/(1.+v.y)*150.;vec2 i=floor(g);float r=hs(i);vec2 f=fract(g)-.5-(vec2(hs(i+3.),hs(i+7.))-.5)*.6;c+=uNight*step(.965,r)*smoothstep(.16,.0,length(f))*(1.5+sin(uTime*2.+r*900.))*smoothstep(0.,.2,v.y);
     float mo=dot(v,-uSun);c+=uNight*uDisc*vec3(.95,1.,1.1)*(smoothstep(.9993,.9995,mo)*(2.2-1.1*fb(v.xy*60.))+pow(max(mo,0.),300.)*.25);}
   vec2 q=v.xz/(v.y+.16)*1.15+uTime*.004;float n=fb(q+fb(q*1.7)*.35),cl=smoothstep(.50,.80,n)*smoothstep(.0,.16,v.y);float sh=smoothstep(.45,.95,fb(q+uSun.xz*.14));
   vec3 cc=mix(uHor*1.15+uGlow*(.35+.9*pow(max(s,0.),4.)),uHor*.62+uZen*.22,sh);c=mix(c,cc,cl*.88);
   c+=uDisc*uGlow*24.*smoothstep(.99945,.9997,s)*(1.-cl*.9)*smoothstep(-.02,.01,uSun.y);
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});const o=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),m);o.frustumCulled=false;o.renderOrder=-1;return o}

function water(){
  const g=new THREE.PlaneGeometry(HALF*2,HALF*2,1,1);g.rotateX(-Math.PI/2);
  const m=new THREE.MeshStandardMaterial({color:0x16302a,roughness:.07,metalness:0,transparent:true,envMapIntensity:1.5});
  patch(m,'water',[['#include <common>','#include <common>\nvarying vec3 vW;'],['#include <begin_vertex>','#include <begin_vertex>\nvW=position;']],
   [['#include <common>','#include <common>\nvarying vec3 vW;uniform float uTime;uniform sampler2D uHeights;uniform vec3 uPig;\n'+NOI],
    ['#include <map_fragment>',`float dep=max(0.,-texture2D(uHeights,vW.xz/${(HALF*2).toFixed(1)}+.5).r);float foam=smoothstep(.22,.0,dep-.05+.1*sin(uTime*1.3+vn(vW.xz*1.5)*9.))*smoothstep(.42,.7,vn(vW.xz*5.+uTime*.3));
     diffuseColor.rgb=mix(vec3(.075,.12,.085),vec3(.012,.045,.05),clamp(dep*.35,0.,1.))+foam*.35;diffuseColor.a=clamp(.28+dep*.42,0.,.95)*smoothstep(0.,.10,dep);`],
    ['#include <normal_fragment_maps>',`{vec2 p=vW.xz;float t=uTime;vec2 e=vec2(.09,0.);
      #define WV(q) (vn((q)*.9+vec2(t*.5,t*.32))*.5+vn((q)*2.3-vec2(t*.6,-t*.4))*.24+vn((q)*6.+t)*.07)
      float w0=WV(p);vec2 dw=vec2(WV(p+e.xy)-w0,WV(p+e.yx)-w0)/e.x*.17;vec2 r=p-uPig.xz;float l=length(r);dw+=normalize(r+.001)*cos(l*7.-t*9.)*.22*exp(-l*.65)*uPig.y;dw*=mix(.12,1.,exp(-length(vViewPosition)*.035));
      normal=normalize((viewMatrix*vec4(-dw.x,1.,-dw.y,0.)).xyz);}`]]);
  const o=new THREE.Mesh(g,m);o.position.y=WATER;o.receiveShadow=true;return o}

/* ---------- plants ---------- */
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export function tube(pts,rad,sides){const c=new THREE.CatmullRomCurve3(pts),n=pts.length*2,P=[],Q=[],W=[],I=[],t=V(0,0,0),s=V(0,0,0),b=V(0,0,0);let len=0,pr=c.getPoint(0);s.set(1,0,0);
  for(let i=0;i<=n;i++){const p=c.getPoint(i/n);c.getTangent(i/n,t);len+=p.distanceTo(pr);pr=p;s.addScaledVector(t,-s.dot(t)).normalize();b.crossVectors(t,s);const r=rad(i/n);
    for(let j=0;j<=sides;j++){const a=j/sides*Math.PI*2,x=Math.cos(a),y=Math.sin(a),nx=s.x*x+b.x*y,ny=s.y*x+b.y*y,nz=s.z*x+b.z*y;P.push(p.x+nx*r,p.y+ny*r,p.z+nz*r);Q.push(nx,ny,nz);W.push(j/sides*2,len*.35)}}
  for(let i=0;i<n;i++)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,d=a+sides+1;I.push(a,a+1,d,a+1,d+1,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(W,2));g.setIndex(I);return g}
export class Cards{constructor(){this.P=[];this.Q=[];this.W=[];this.C=[];this.I=[]}
  add(c,u,v,shade,nor){const n=this.P.length/3;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=V(c.x+u.x*a+v.x*b,c.y+u.y*a+v.y*b,c.z+u.z*a+v.z*b);this.P.push(p.x,p.y,p.z);const q=nor(p);this.Q.push(q.x,q.y,q.z);this.W.push(a*.5+.5,b*.5+.5);const s=shade(p);this.C.push(s,s,s)}this.I.push(n,n+1,n+2,n,n+2,n+3)}
  geo(){const g=new THREE.BufferGeometry();for(const[k,a,n]of[['position',this.P,3],['normal',this.Q,3],['uv',this.W,2],['color',this.C,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));g.setIndex(this.I);return g}}
const rv=(r)=>V(r()*2-1,r()*2-1,r()*2-1).normalize();
function broadleaf(seed,o,lo){const r=rng(seed),tr=[],C=new Cards(),tips=[],bend=V((r()-.5)*.9,0,(r()-.5)*.9),H0=o.trunk;
  const tp=[0,.3,.65,1].map(t=>V(bend.x*t*t+Math.sin(t*5+seed)*.08,-.5+t*(H0+.5),bend.z*t*t));tr.push(tube(tp,t=>o.r*(1-t*.42)*(1+.75*Math.exp(-t*13)),lo?5:9));
  const top=tp[3];
  for(let i=0;i<o.limbs;i++){const a=i/o.limbs*6.283+r()*.6,e=i===0?1.35:.35+r()*.75,L=o.limb*(.8+r()*.4),b=V(top.x,H0*(i===0?1:.72+r()*.28)-.15,top.z),d=V(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e));
    const m=b.clone().addScaledVector(d,L*.5);m.y-=.2;const q=b.clone().addScaledVector(d,L);q.y+=L*.16;if(!lo)tr.push(tube([b,m,q],t=>o.r*.5*(1-t*.8),6));tips.push(q);
    const mid=b.clone().lerp(q,.62);for(let k=0;k<(lo?1:3);k++){const s=mid.clone().add(rv(r).multiplyScalar(L*.55));s.y+=.6;if(!lo)tr.push(tube([mid,mid.clone().lerp(s,.5),s],t=>o.r*.16*(1-t*.7),4));tips.push(s)}}
  const cen=V(0,0,0);for(const t of tips)cen.add(t);cen.multiplyScalar(1/tips.length);let R=0;for(const t of tips)R=Math.max(R,t.distanceTo(cen));R+=.8;
  const nor=p=>p.clone().sub(cen).multiplyScalar(1/R).add(V(0,.38,0)).normalize(),sh=p=>{const d=p.distanceTo(cen)/R;return clamp(.34+.55*d*d+.22*(p.y-cen.y)/R,.28,1.05)};
  for(const t of tips)for(let k=0;k<(lo?2:o.cards);k++){const c=t.clone().add(rv(r).multiplyScalar(lo?.7:1.05)),n=rv(r),u=n.clone().cross(rv(r)).normalize(),v=u.clone().cross(n),s=o.size*(lo?1.65:1)*(.8+r()*.4);C.add(c,u.multiplyScalar(s),v.multiplyScalar(s),sh,nor)}
  return{trunk:mergeGeometries(tr),leaf:C.geo()}}
function pine(seed,lo){const r=rng(seed),C=new Cards(),HT=15.5,tr=[tube([V(0,-.5,0),V(.06,5,.04),V(-.05,10,0),V(0,HT,0)],t=>.34*(1-t*.93)*(1+.6*Math.exp(-t*16)),lo?5:8)],n=lo?8:19;
  if(!lo)for(let i=0;i<9;i++){const a=r()*6.28,y=1.5+r()*2.2;tr.push(tube([V(0,y,0),V(Math.cos(a)*.6,y+.05,Math.sin(a)*.6),V(Math.cos(a)*1.1,y-.1,Math.sin(a)*1.1)],t=>.035*(1-t*.7),4))}
  for(let i=0;i<n;i++){const t=i/(n-1),y=2.9+t*(HT-2.9),L=lerp(3.5,.45,Math.pow(t,.85)),m=Math.round(lerp(lo?5:8,lo?3:4,t));for(let k=0;k<m;k++){const a=k/m*6.283+i*1.3+r()*.4,dr=lerp(lo?.62:.50,-.25,t)+r()*.12,d=V(Math.cos(a)*Math.cos(dr),-Math.sin(dr),Math.sin(a)*Math.cos(dr)),s=V(-Math.sin(a),0,Math.cos(a)),l=L*(.82+r()*.3),c=d.clone().multiplyScalar(l*.5).add(V(0,y,0));
     const sh=p=>clamp(.32+.7*Math.hypot(p.x,p.z)/(L+.3),.3,1.02),no=p=>V(p.x,.8*L+.4,p.z).normalize();
     C.add(c,d.clone().multiplyScalar(l*.55),s.clone().multiplyScalar(l*(lo?.62:.42)),sh,no);if(lo||k%2)C.add(c,d.clone().multiplyScalar(l*.54),V(s.x*.45*(k%2?1:-1),-.9,s.z*.45*(k%2?1:-1)).multiplyScalar(l*(lo?.62:.30)),sh,no)}}
  return{trunk:mergeGeometries(tr),leaf:C.geo()}}
function bush(seed){const r=rng(seed),C=new Cards(),c0=V(0,.5,0);for(let i=0;i<46;i++){const c=rv(r);c.multiplyScalar(.75*Math.cbrt(r()));c.y=Math.abs(c.y)*1.0+.3;c.x*=1.25;c.z*=1.25;const n=rv(r),u=n.clone().cross(rv(r)).normalize(),v=u.clone().cross(n),s=.5+r()*.22;C.add(c,u.multiplyScalar(s),v.multiplyScalar(s),p=>clamp(.25+p.y*.55+.1*p.length(),.2,1.05),p=>p.clone().sub(c0).add(V(0,.5,0)).normalize())}return C.geo()}
function fern(seed){const r=rng(seed),C=new Cards();for(let i=0;i<9;i++){const a=i/9*6.28+r()*.4,L=.55+r()*.35,d=V(Math.cos(a),0,Math.sin(a)),s=V(-Math.sin(a),0,Math.cos(a));
    const n=C.P.length/3;for(let k=0;k<=3;k++){const t=k/3,p=d.clone().multiplyScalar(t*L*.95);p.y=Math.sin(t*2.1)*L*.55;for(const q of[-1,1]){C.P.push(p.x+s.x*q*.17,p.y,p.z+s.z*q*.17);C.Q.push(d.x*.3,.9,d.z*.3);C.W.push(t,q*.5+.5);const g=.4+t*.6;C.C.push(g,g,g)}if(k<3)C.I.push(n+k*2,n+k*2+1,n+k*2+2,n+k*2+1,n+k*2+3,n+k*2+2)}}return C.geo()}
function rock(seed){const g=new THREE.IcosahedronGeometry(1,4),p=g.attributes.position,uv=[],q=[];for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);let s=1+fbm(x*1.3+seed*7,z*1.3+y*1.7)*.7;const f=Math.round((x*.7+y*.5+z*.6+seed)*2.4)/2.4-(x*.7+y*.5+z*.6+seed);s+=f*.3+fbm(x*5+seed,z*5+y*4,3)*.12;p.setXYZ(i,x*s,y*s*.72,z*s);uv.push((x+y*.6)*1.1,(z+y*.6)*1.1)}g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  // weld by position so shading is smooth
  g.computeVertexNormals();const m=new Map(),n=g.attributes.normal;for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*500)).join();const a=m.get(k)||[0,0,0,[]];a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);a[3].push(i);m.set(k,a)}for(const a of m.values()){const l=Math.hypot(a[0],a[1],a[2]);for(const i of a[3])n.setXYZ(i,a[0]/l,a[1]/l,a[2]/l)}return g}

export const kit={trees:[]};
export const leafMat=(tex,name,sway)=>patch(new THREE.MeshStandardMaterial({map:tex,vertexColors:true,alphaTest:.42,side:THREE.DoubleSide,roughness:.72}),'leaf'+name,
  [['#include <common>','#include <common>\nuniform float uTime;'],['#include <begin_vertex>',`#include <begin_vertex>
   {vec3 ip=vec3(0.);
   #ifdef USE_INSTANCING
   ip=instanceMatrix[3].xyz;
   #endif
   float w=sin(uTime*1.1+ip.x*.13+ip.z*.17)*.6+sin(uTime*2.7+position.x*.9+ip.z)*.4;transformed.xz+=vec2(w,w*.6)*${sway.toFixed(3)}*max(0.,position.y);transformed.y+=sin(uTime*3.1+position.x*2.+position.z*2.)*${(sway*1.4).toFixed(3)};}`]],
  [['#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=.35;material.specularF90=.12;'],['#include <common>','#include <common>\nuniform vec3 uSunV;uniform float uTrans;'],['#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'],
   ['#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat bk=pow(clamp(dot(-normalize(vViewPosition),uSunV),0.,1.),2.5);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.25,1.15,.45)*(bk*.60+.09)*uTrans;']]);

export const chunks=[];
export function scatter(scene,list,parts,{size=80,far=1e9,near:nr=0,cast=true,recv=true}={}){const by=new Map();for(const o of list){const k=Math.floor(o.x/size)+','+Math.floor(o.z/size);(by.get(k)||by.set(k,[]).get(k)).push(o)}
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  for(const[k,a]of by){const[ci,cj]=k.split(',').map(Number),ms=[];for(const[g,mat]of parts){const I=new THREE.InstancedMesh(g,mat,a.length);a.forEach((o,i)=>{e.set(o.rx||0,o.ry||0,o.rz||0);q.setFromEuler(e);I.setMatrixAt(i,m.compose(V(o.x,o.y,o.z),q,V(o.s*(o.sx||1),o.s*(o.sy||1),o.s*(o.sx||1))));if(o.c&&mat.vertexColors)I.setColorAt(i,o.c)});I.castShadow=cast;I.receiveShadow=recv;I.computeBoundingSphere();scene.add(I);ms.push(I)}
    chunks.push({x:(ci+.5)*size,z:(cj+.5)*size,near:nr,far,ms})}}
export function lod(x,z,k=1){for(const c of chunks){const d=Math.hypot(c.x-x,c.z-z),v=d>=c.near*k&&d<c.far*k;for(const m of c.ms)m.visible=v}}

export const spots={bush:[],oak:[],log:[],shroom:[],apple:[]};
const clear=(x,z,m)=>{for(const k in P){const p=P[k];if(Math.hypot(x-p.x,z-p.z)<p.r*(k==='lake'?.8:1)+m)return false}return polyDist(x,z,ROAD)>7+m&&mask(x,z,0)<.35&&height(x,z)>1.1};
function plants(scene,r){
  const bk={oak:T.bark('oak'),pine:T.bark('pine'),birch:T.bark('birch')},bm=k=>new THREE.MeshStandardMaterial({map:bk[k].map,normalMap:bk[k].normal,normalScale:new THREE.Vector2(1.3,1.3),roughness:.95});
  const mats={oak:[bm('oak'),leafMat(T.foliage('oak'),'o',.007)],pine:[bm('pine'),leafMat(T.foliage('pine'),'p',.004)],birch:[bm('birch'),leafMat(T.foliage('birch'),'b',.010)]};
  const O={trunk:3.9,r:.40,limbs:7,limb:3.7,cards:4,size:1.12},O2={trunk:4.6,r:.5,limbs:8,limb:4.5,cards:4,size:1.25},B={trunk:6.4,r:.17,limbs:7,limb:2.5,cards:4,size:.85};
  const kinds=[['oak',lo=>broadleaf(3,O,lo),.40],['oak',lo=>broadleaf(11,O2,lo),.52],['pine',lo=>pine(5,lo),.34],['birch',lo=>broadleaf(8,B,lo),.2]],L=[[],[],[],[]];
  const taken=new Set();let n=0;
  for(let i=0;i<9000&&n<1750;i++){const a=r()*6.283,R=Math.sqrt(r())*300,x=Math.cos(a)*R,z=Math.sin(a)*R;if(!clear(x,z,5))continue;const f=forest(x,z);if(r()>f*.95+.05)continue;const c=Math.round(x/4.2)+','+Math.round(z/4.2);if(taken.has(c))continue;taken.add(c);
    const h=height(x,z);if(h>58)continue;const pz=smooth(-.1,.25,fbm(x*.012+90,z*.012)+(h-14)*.02),bz=fbm(x*.02-50,z*.02);const k=r()<pz*.92?2:bz>.12&&r()<.8?3:r()<.5?0:1,s=.72+r()*.62;n++;
    const c0=new THREE.Color();if(k===3)c0.setRGB(1+r()*.5,.95+r()*.15,.7);else if(k<2&&r()<.16)c0.setRGB(1.75,.95,.5);else c0.setRGB(.82+r()*.4,.85+r()*.3,.8+r()*.3);
    L[k].push({x,y:h-.1,z,s,sy:.9+r()*.25,ry:r()*6.28,rx:(r()-.5)*.07,rz:(r()-.5)*.07,c:c0});addCircle(x,z,kinds[k][2]*s*1.1);if(k<2&&R<250)spots.oak.push({x,z})}
  for(let i=0;i<14;i++){const a=i/14*6.28+r()*.3,R=6+(i%3)*4.8,x=P.orchard.x+Math.cos(a)*R,z=P.orchard.z+Math.sin(a)*R;L[0].push({x,y:height(x,z)-.1,z,s:.52+r()*.1,ry:r()*6,c:new THREE.Color(1.05,1.1,.9)});addCircle(x,z,.25);spots.apple.push({x,z})}
  kinds.forEach(([k,f],i)=>{const h=f(false),l=f(true),[b,g]=mats[k];kit.trees.push({h,l,b,g});scatter(scene,L[i],[[h.trunk,b],[h.leaf,g]],{far:105});scatter(scene,L[i],[[l.trunk,b],[l.leaf,g]],{near:105,cast:false})});
  const bL=[[],[]],bmats=leafMat(T.foliage('bush'),'u',.02);for(let i=0,k=0;i<4000&&k<330;i++){const x=(r()-.5)*500,z=(r()-.5)*500;if(!clear(x,z,1)||forest(x,z)<.12||height(x,z)>48)continue;const s=1+r()*.75;k++;bL[k%2].push({x,y:height(x,z)-.12,z,s,ry:r()*6,c:new THREE.Color(.8+r()*.4,.85+r()*.3,.8)});spots.bush.push({x,z,r:1.15*s,s})}
  kit.bush=[bush(2),bmats];bL.forEach((b,i)=>scatter(scene,b,[[bush(i+2),bmats]],{far:150}));
  const fL=[],fm=leafMat(T.foliage('fern'),'f',.03);for(let i=0;i<9000&&fL.length<1500;i++){const x=(r()-.5)*500,z=(r()-.5)*500;if(!clear(x,z,0)||forest(x,z)<.45||fbm(x*.06,z*.06)<-.05)continue;fL.push({x,y:height(x,z)-.03,z,s:.7+r()*.8,ry:r()*6,c:new THREE.Color(.8+r()*.4,.9+r()*.3,.8)})}
  kit.fern=[fern(1),fm];scatter(scene,fL,[[fern(1),fm]],{size:50,far:85});
  const tx=U.rock,rm=new THREE.MeshStandardMaterial({map:tx.map,normalMap:tx.normal,roughness:.93}),rL=[[],[],[]];
  for(let i=0,k=0;i<4000&&k<430;i++){const a=r()*6.28,R=Math.sqrt(r())*290,x=Math.cos(a)*R,z=Math.sin(a)*R;const water=height(x,z)<1.6;if(!water&&!clear(x,z,1.5))continue;if(!water&&r()<.35)continue;const s=r()<.12?1.5+r()*1.9:.22+r()*.75;k++;rL[k%3].push({x,y:height(x,z)-s*.18,z,s,sy:.7+r()*.6,sx:.8+r()*.5,ry:r()*6,rx:r()*.4});if(s>.45)addCircle(x,z,s*.92,height(x,z)+s*.55)}
  // the bear cave is a horseshoe of boulders, the wolf den a rocky ring
  const big=(x,z,s,sy=1,y=0)=>{rL[Math.floor(r()*3)].push({x,y:height(x,z)+y,z,s,sy,ry:r()*6});if(!y)addCircle(x,z,s*.9)};
  for(let i=0;i<9;i++){const a=2.6+i/8*4.2;big(P.cave.x+Math.cos(a)*7.5,P.cave.z+Math.sin(a)*7.5,3.1+r()*.9,1.5)}big(P.cave.x-3,P.cave.z-3,5.4,.5,5.1);
  for(let i=0;i<13;i++){const a=i/13*6.28;if(Math.abs(a-3.4)<.5)continue;big(P.den.x+Math.cos(a)*15,P.den.z+Math.sin(a)*15,1.5+r()*1.7,1.1)}
  rL.forEach((l,i)=>scatter(scene,l,[[rock(i+1),rm]],{size:100,far:240}));
  const lg=tube([V(-2.2,0,0),V(-.8,.06,.05),V(.8,0,-.06),V(2.2,.03,0)],()=>.34,10),cap=new THREE.CircleGeometry(.34,14),c1=cap.clone().rotateY(-Math.PI/2).translate(-2.2,0,0),c2=cap.clone().rotateY(Math.PI/2).translate(2.2,.03,0),lL=[];
  for(let i=0;i<2000&&lL.length<80;i++){const x=(r()-.5)*470,z=(r()-.5)*470;if(!clear(x,z,2)||forest(x,z)<.4)continue;const ry=r()*6.28,s=.75+r()*.5;lL.push({x,y:height(x,z)+.2*s,z,s,ry});for(let k=-2;k<=2;k++)addCircle(x+Math.cos(ry)*k*.95*s,z-Math.sin(ry)*k*.95*s,.33*s,height(x,z)+.42*s);spots.log.push({x,z})}
  scatter(scene,lL,[[lg,mats.oak[0]],[mergeGeometries([c1,c2]),new THREE.MeshStandardMaterial({color:0x9a7648,roughness:.9})]],{size:100,far:160});
}
export function makeGrass(scene,count,R){
  const g=new THREE.InstancedBufferGeometry(),r=rng(77),P=[],W=[],I=[],Q=[];
  for(let b=0;b<6;b++){const a=r()*6.283,ox=(r()-.5)*.46,oz=(r()-.5)*.46,h=.55+r()*.6,w=.014+r()*.012,lean=.10+r()*.22,n=P.length/3,ca=Math.cos(a),sa=Math.sin(a);for(let k=0;k<=2;k++){const t=k/2,ww=w*(1-t*.75);for(const s of[-1,1]){P.push(ox+ca*s*ww-sa*lean*t*t,h*t,oz+sa*s*ww+ca*lean*t*t);W.push(s,t);Q.push(0,1,0)}}P.push(ox-sa*lean*1.25,h*1.12,oz+ca*lean*1.25);W.push(0,1.1);Q.push(0,1,0);I.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+3,n+4,n+3,n+5,n+4,n+4,n+5,n+6)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(W,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));g.setIndex(I);
  const o=new Float32Array(count*4);for(let i=0;i<count;i++)o.set([r()*2*R,r()*2*R,r()*6.283,r()],i*4);g.setAttribute('off',new THREE.InstancedBufferAttribute(o,4));g.instanceCount=count;
  const m=patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.75}),'grass'+R,[['#include <common>',`#include <common>\nattribute vec4 off;uniform float uTime;uniform vec3 uCam,uPig;uniform sampler2D uHeights,uMask;varying vec3 vCol;varying float vT;\n${NOI}`],
   ['#include <begin_vertex>',`const float R=${R.toFixed(1)};const float WS=${(HALF*2).toFixed(1)};vec2 c=mod(off.xy-uCam.xz+R,2.*R)-R+uCam.xz;vec2 huv=c/WS+.5;vec4 mk=texture2D(uMask,huv);
    float d=length(c-uCam.xz),big=vn(c*.045),pat=vn(c*.22);float keep=(1.-smoothstep(.22,.5,mk.r+(pat-.5)*.3))*(1.-smoothstep(.2,.5,mk.g))*(1.-mk.a)*mix(1.,.30,smoothstep(.45,.9,mk.b));keep*=step(off.w,.35+keep);
    float gy=texture2D(uHeights,huv).r;float sl=abs(texture2D(uHeights,huv+vec2(.003,0.)).r-gy)+abs(texture2D(uHeights,huv+vec2(0.,.003)).r-gy);keep*=1.-smoothstep(1.3,2.2,sl);keep*=step(.35,gy);
    float sc=keep*(1.-smoothstep(R*.62,R,d))*(.34+.62*pat*off.w+.20*big);float sa=sin(off.z),ca=cos(off.z);vec3 q=position;q.xz=mat2(ca,sa,-sa,ca)*q.xz*(.8+.5*off.w);q.y*=sc;
    float wd=(sin(uTime*1.7+c.x*.35+c.y*.22)+.5*sin(uTime*3.9+c.x*1.3))*.10*sc;q.xz+=vec2(wd,wd*.6)*uv.y*uv.y;vec2 aw=c+q.xz-uPig.xz;float pl=length(aw);float ps=smoothstep(1.05,.25,pl);q.xz+=aw/(pl+.01)*ps*.38*uv.y;q.y*=1.-ps*.6;
    vec3 transformed=vec3(c.x+q.x,gy+q.y-.02,c.y+q.z);if(sc<.04)transformed=vec3(0.,-90.,0.);vT=uv.y;
    vec3 tip=mix(vec3(.115,.165,.032),vec3(.26,.235,.070),smoothstep(.35,.85,big*.7+off.w*.45));vCol=mix(vec3(.022,.034,.009),tip,smoothstep(0.,1.05,uv.y))*(.8+.4*off.w);`]],
   [['#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=.35;material.specularF90=.12;'],['#include <common>','#include <common>\nvarying vec3 vCol;varying float vT;uniform vec3 uSunV;uniform float uTrans;'],['#include <map_fragment>','diffuseColor.rgb=vCol;'],['#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'],
    ['#include <emissivemap_fragment>','float bk=pow(clamp(dot(-normalize(vViewPosition),uSunV),0.,1.),3.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.2,1.1,.4)*(bk*.75+.10)*uTrans*vT;']]);
  const o3=new THREE.Mesh(g,m);o3.frustumCulled=false;o3.receiveShadow=true;scene.add(o3);return o3}

/* ---------- buildings ---------- */
export const lamps=[];
function buildings(scene){
  const mk=(t,c=0xffffff,ro=.9)=>new THREE.MeshStandardMaterial({map:t.map,normalMap:t.normal,color:c,roughness:ro}),plain=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const tW=T.planks([128,92,60]),M={wood:mk(tW),red:mk(T.planks([142,38,28])),dark:mk(T.planks([72,52,38])),white:mk(T.planks([206,198,180])),brick:mk(T.brick()),straw:mk(T.straw()),stone:mk(U.rock),tin:plain(0x8a9094,.45,.7),blk:plain(0x0c0a09,1),glass:plain(0x151d22,.08),rub:plain(0x161616,.95),green:plain(0x1f5a2a,.4),asph:plain(0x2a2b2d,.96),wht:plain(0xe8e4da),redp:plain(0xb01c14,.6),glow:new THREE.MeshStandardMaterial({color:0xffc070,emissive:0xff9a30,emissiveIntensity:0})};
  const G=new Map(),put=(g,mat,x,y,z,ry=0,rx=0,rz=0)=>{g=g.index?g.toNonIndexed():g;g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),V(1,1,1)));(G.get(mat)||G.set(mat,[]).get(mat)).push(g)};
  const box=(mat,w,h,d,x,y,z,ry,rx,rz)=>{const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv,D=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let i=0;i<24;i++){const q=D[i>>2|0];u.setXY(i,u.getX(i)*q[0]*.42,u.getY(i)*q[1]*.42)}put(g,mat,x,y,z,ry,rx,rz)};
  const cyl=(mat,a,b,h,x,y,z,n=14,rx=0,rz=0,ry=0)=>{const g=new THREE.CylinderGeometry(a,b,h,n),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*Math.max(1,Math.round(b*3)),u.getY(i)*Math.max(.4,h*.42));put(g,mat,x,y,z,ry,rx,rz)};
  const gable=(mat,w,h,d,x,y,z,ry=0)=>{const s=new THREE.Shape([new THREE.Vector2(-w/2,0),new THREE.Vector2(w/2,0),new THREE.Vector2(0,h)]),g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.42,u.getY(i)*.42);put(g,mat,x,y,z,ry)};
  const roof=(mat,w,h,d,x,y,z,t=.12)=>{const L=Math.hypot(w/2,h),a=Math.atan2(h,w/2);box(mat,L+.45,t,d+.7,x-w/4-.05,y+h/2,z,0,0,a);box(mat,L+.45,t,d+.7,x+w/4+.05,y+h/2,z,0,0,-a)};
  const Y=8;// village level
  { // House of straw: a round thatched hut
    const x=-13,z=-9;for(let i=0;i<14;i++){const a=i/14*6.283;if(Math.abs(a-.62)<.35)continue;cyl(M.straw,.62,.66,2,x+Math.cos(a)*2.6,Y+1,z+Math.sin(a)*2.6,9);addCircle(x+Math.cos(a)*2.6,z+Math.sin(a)*2.6,.6)}const c=new THREE.ConeGeometry(4,2.7,26,4);const u=c.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*7,u.getY(i)*2);put(c,M.straw,x,Y+3.2,z);cyl(M.dark,.09,.09,1.2,x,Y+4.7,z,6)}
  { // House of sticks
    const x=13.5,z=-10;const r=rng(4);for(let s=0;s<4;s++)for(let i=0;i<17;i++){const t=(i/16-.5)*5;if(s===2&&Math.abs(t)<.85)continue;const q=[[t,-2.5],[-2.5,t],[t,2.5],[2.5,t]][s];cyl(M.dark,.1,.14,2.2+r()*.5,x+q[0],Y+1.1,z+q[1],6,(r()-.5)*.12,(r()-.5)*.12)}gable(M.wood,5,1.8,4.8,x,Y+2.2,z);for(let i=0;i<11;i++){const t=(i/10-.5)*5.8;for(const s of[1,-1])cyl(M.dark,.12,.12,3.7,x+s*1.4,Y+3.15,z+t,6,0,s*.94)}
    addBox(x-2.7,z-2.7,x+2.7,z-2.3);addBox(x-2.7,z-2.7,x-2.3,z+2.7);addBox(x+2.3,z-2.7,x+2.7,z+2.7);addBox(x-2.7,z+2.3,x-.85,z+2.7);addBox(x+.85,z+2.3,x+2.7,z+2.7)}
  { // House of bricks, with a chimney
    const x=0,z=-19,w=7,d=5.4,h=2.9;box(M.brick,w,h,.3,x,Y+h/2,z-d/2);box(M.brick,.3,h,d,x-w/2,Y+h/2,z);box(M.brick,.3,h,d,x+w/2,Y+h/2,z);box(M.brick,2.55,h,.3,x-2.22,Y+h/2,z+d/2);box(M.brick,2.55,h,.3,x+2.22,Y+h/2,z+d/2);box(M.brick,2,.9,.3,x,Y+h-.45,z+d/2);put(new THREE.PlaneGeometry(w,d),M.straw,x,Y+.04,z,0,-Math.PI/2);
    const g=new THREE.Shape([new THREE.Vector2(-d/2,0),new THREE.Vector2(d/2,0),new THREE.Vector2(0,2)]);for(const s of[1,-1]){const e=new THREE.ExtrudeGeometry(g,{depth:.3,bevelEnabled:false});const u=e.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.42,u.getY(i)*.42);put(e,M.brick,x+s*(w/2)-.15,Y+h,z,Math.PI/2)}
    const a=Math.atan2(2,d/2),L=Math.hypot(2,d/2)+.6;box(M.dark,w+.9,.14,L,x,Y+h+.95,z+d/4+.12,0,a);box(M.dark,w+.9,.14,L,x,Y+h+.95,z-d/4-.12,0,-a);box(M.brick,.8,2.6,.8,x+2.2,Y+h+1.6,z-1.1);
    for(const s of[-2.2,2.2]){box(M.white,1.05,1,.1,x+s,Y+1.75,z+d/2+.17);box(M.glow,.82,.78,.12,x+s,Y+1.75,z+d/2+.18);box(M.white,.06,.8,.14,x+s,Y+1.75,z+d/2+.19);box(M.white,.84,.06,.14,x+s,Y+1.75,z+d/2+.19)}
    addBox(x-w/2-.15,z-d/2-.2,x+w/2+.15,z-d/2+.2);addBox(x-w/2-.15,z-d/2,x-w/2+.2,z+d/2);addBox(x+w/2-.2,z-d/2,x+w/2+.15,z+d/2);addBox(x-w/2,z+d/2-.2,x-1,z+d/2+.2);addBox(x+1,z+d/2-.2,x+w/2,z+d/2+.2)}
  // straw beds, trough, lantern posts
  for(const[x,z,s]of[[-6,-6,1.3],[7,-3,1.2],[-9,6,1.4],[9,8,1.25],[-12,13,1.2]]){const t=new THREE.TorusGeometry(s,.34,8,24);const u=t.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*8,u.getY(i)*2);put(t,M.straw,x,Y+.08,z,0,Math.PI/2);put(new THREE.CircleGeometry(s,20),M.straw,x,Y+.12,z,0,-Math.PI/2)}
  box(M.wood,3.4,.12,.9,-1,Y+.2,4);for(const s of[1,-1])box(M.wood,3.4,.5,.1,-1,Y+.4,4+s*.45);for(const s of[1,-1])box(M.wood,.1,.5,.9,-1+s*1.7,Y+.4,4);box(M.blk,3.3,.05,.8,-1,Y+.45,4);addBox(-2.7,3.5,.7,4.5,Y+.6);
  for(const[x,z]of[[-4.5,-14.5],[5,-14],[-14,3],[14,4],[-3,16]]){cyl(M.dark,.07,.1,2.6,x,Y+1.3,z,7);box(M.dark,.7,.08,.08,x+.25,Y+2.5,z);box(M.glow,.2,.28,.2,x+.52,Y+2.2,z);addCircle(x,z,.12);lamps.push([x+.52,Y+2.2,z])}
  const board=(x,y,z,ry,w,h,lines,bg,fg)=>{const s=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:T.sign(lines,bg,fg,512,Math.round(512*h/w)),roughness:.8}));s.position.set(x,y,z).add(V(Math.sin(ry)*.06,0,Math.cos(ry)*.06));s.rotation.y=ry;scene.add(s);box(M.wood,w+.12,h+.12,.08,x,y,z,ry);for(const q of[-1,1])cyl(M.dark,.08,.1,y-height(x,z)+h/2+.3,x+Math.cos(ry)*q*w*.42-Math.sin(ry)*.1,(y+h/2+height(x,z))/2,z-Math.sin(ry)*q*w*.42-Math.cos(ry)*.1,7);addCircle(x,z,.6)};
  board(-7,Y+1.55,19,.35,3,1.3,['The Sty','Population: large']);board(-36,height(-36,30)+1.4,30,.8,2.2,1,['Mud spa','Please do not rinse']);board(P.cave.x+15,height(P.cave.x+15,P.cave.z+15)+1.3,P.cave.z+15,.8,2,1,['Bear','Seriously, a bear']);board(P.lake.x-41,height(P.lake.x-41,P.lake.z+22)+1.3,P.lake.z+22,-.9,2.2,.9,['Trotter Lake','No bellyflops']);
  // ---- farm
  const F=9;{const x=-122,z=128,w=10,d=14,h=4.6;box(M.red,w,h,.25,x,F+h/2,z+d/2);box(M.red,.25,h,d,x-w/2,F+h/2,z);box(M.red,.25,h,d,x+w/2,F+h/2,z);box(M.red,3,h,.25,x-3.5,F+h/2,z-d/2);box(M.red,3,h,.25,x+3.5,F+h/2,z-d/2);box(M.red,4,1.1,.25,x,F+h-.55,z-d/2);gable(M.red,w,3.4,d,x,F+h,z);roof(M.dark,w,3.4,d,x,F+h,z,.16);
    for(const s of[1,-1]){box(M.white,.25,h,.1,x+s*2.05,F+h/2,z-d/2-.16);box(M.white,.25,h,.1,x+s*4.95,F+h/2,z-d/2-.16);box(M.red,2,3.3,.12,x+s*3.1,F+1.75,z-d/2-.25);box(M.white,.16,3.7,.1,x+s*3.1,F+1.75,z-d/2-.33,0,0,.54);box(M.white,.16,3.7,.1,x+s*3.1,F+1.75,z-d/2-.33,0,0,-.54)}box(M.white,4.3,.25,.1,x,F+3.55,z-d/2-.16);box(M.blk,1.4,1.4,.1,x,F+5.5,z-d/2-.05);box(M.white,1.7,.14,.12,x,F+6.25,z-d/2-.1);box(M.white,1.7,.14,.12,x,F+4.75,z-d/2-.1);
    addBox(x-w/2-.2,z+d/2-.2,x+w/2+.2,z+d/2+.2);addBox(x-w/2-.2,z-d/2,x-w/2+.2,z+d/2);addBox(x+w/2-.2,z-d/2,x+w/2+.2,z+d/2);addBox(x-w/2,z-d/2-.2,x-2,z-d/2+.2);addBox(x+2,z-d/2-.2,x+w/2,z-d/2+.2);
    for(const[a,b,c]of[[-3,3,.7],[-1,4,.7],[2,3.4,.7],[3.2,1.4,.7],[-2,3.6,1.9],[2.6,2.4,1.9]])cyl(M.straw,.7,.7,1.3,x+a,F+c,z+b,16,0,Math.PI/2);addBox(x-4,z+2.4,x+4,z+5)}
  {const x=-112,z=117;cyl(M.tin,1.9,1.9,9,x,F+4.5,z,28);const s=new THREE.SphereGeometry(1.95,24,10,0,7,0,1.57);put(s,M.tin,x,F+9,z);for(let i=1;i<9;i++){const t=new THREE.TorusGeometry(1.91,.05,5,28);put(t,M.tin,x,F+i,z,0,Math.PI/2)}addCircle(x,z,2)}
  {const x=-135,z=78,w=9,d=6.5,h=3.3;box(M.white,w,h,d,x,F+h/2+.3,z);box(M.stone,w+.3,.6,d+.3,x,F+.2,z);roof(M.dark,w,2.5,d,x,F+h+.3,z,.16);gable(M.white,w,2.5,d,x,F+h+.3,z);box(M.redp,1.1,2.1,.1,x,F+1.35,z+d/2+.04);for(const s of[-2.8,2.8]){box(M.redp,1.7,1.5,.06,x+s,F+2,z+d/2+.03);box(M.glow,1.1,1.3,.1,x+s,F+2,z+d/2+.05);box(M.wht,.06,1.3,.14,x+s,F+2,z+d/2+.05);box(M.wht,1.1,.06,.14,x+s,F+2,z+d/2+.05)}box(M.brick,.8,3,.8,x-2.6,F+5.8,z);box(M.wood,w,.18,2.2,x,F+.25,z+d/2+1.1);for(const s of[-4.3,-1.5,1.5,4.3])box(M.wht,.14,2.5,.14,x+s,F+1.5,z+d/2+2);box(M.dark,w+.4,.12,2.7,x,F+2.85,z+d/2+1.15,0,.12);addBox(x-w/2-.15,z-d/2-.15,x+w/2+.15,z+d/2+.15);lamps.push([x,F+2.4,z+d/2+1])}
  {const x=-128,z=106;box(M.green,.9,.8,2.6,x,F+1.25,z);box(M.green,1.5,.2,1.5,x,F+1.2,z-1.4);box(M.dark,.6,.7,.15,x,F+1.7,z-1.8);cyl(M.blk,.05,.06,1,x+.2,F+2.1,z+.7,8);for(const s of[1,-1]){cyl(M.rub,.8,.8,.42,x+s*.95,F+.8,z-1.2,22,0,Math.PI/2);cyl(M.redp,.4,.4,.45,x+s*.95,F+.8,z-1.2,14,0,Math.PI/2);cyl(M.rub,.42,.42,.28,x+s*.72,F+.42,z+1,18,0,Math.PI/2);cyl(M.redp,.2,.2,.31,x+s*.72,F+.42,z+1,12,0,Math.PI/2)}addBox(x-1.1,z-2.1,x+1.1,z+1.5,F+1.9)}
  {const x=-156,z=127;cyl(M.wood,.06,.07,2.4,x,F+1.2,z,7);cyl(M.wood,.04,.04,1.9,x,F+1.65,z,6,0,Math.PI/2);box(M.redp,.6,.75,.25,x,F+1.45,z);box(M.redp,1.7,.2,.2,x,F+1.67,z);put(new THREE.SphereGeometry(.21,12,10),M.straw,x,F+2.1,z);cyl(M.dark,.36,.38,.03,x,F+2.25,z,16);cyl(M.dark,.16,.2,.25,x,F+2.38,z,14);addCircle(x,z,.2)}
  // fence round the field, with gaps where pigs have been
  const rail=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/2.6),a=Math.atan2(-(z1-z0),x1-x0);for(let i=0;i<=n;i++){const t=i/n;box(M.wood,.15,1.25,.15,lerp(x0,x1,t),F+.6,lerp(z0,z1,t),a)}for(const y of[.45,.95])box(M.wood,L,.13,.06,(x0+x1)/2,F+y,(z0+z1)/2,a);addBox(Math.min(x0,x1)-.1,Math.min(z0,z1)-.1,Math.max(x0,x1)+.1,Math.max(z0,z1)+.1,F+1.1)};
  const f=FIELD;rail(f.x0-1,f.z0-1,f.x0+13,f.z0-1);rail(f.x0+18,f.z0-1,f.x1+1,f.z0-1);rail(f.x1+1,f.z0-1,f.x1+1,f.z0+11);rail(f.x1+1,f.z0+15,f.x1+1,f.z1+1);rail(f.x0-1,f.z1+1,f.x1+1,f.z1+1);rail(f.x0-1,f.z0-1,f.x0-1,f.z0+17);rail(f.x0-1,f.z0+21,f.x0-1,f.z1+1);
  // ---- the road to the city
  {const c=new THREE.CatmullRomCurve3(ROAD.map(p=>V(p[0],0,p[1]))),A=[],B=[],n=90,w=3.4,D=[],E=[];for(let i=0;i<=n;i++){const p=c.getPoint(i/n),t=c.getTangent(i/n),s=V(-t.z,0,t.x).normalize();for(const q of[-1,1]){const x=p.x+s.x*q*w,z=p.z+s.z*q*w;A.push(x,Math.max(height(x,z),height(p.x,p.z))+.07,z);D.push(x-p.x>0?1:0,i)}if(i<n){const k=i*2;B.push(k,k+1,k+2,k+1,k+3,k+2);if(i%4<2)for(const q of[0]){const e=c.getPoint((i+.9)/n);E.push([p,e,t])}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A,3));g.setIndex(B);g.computeVertexNormals();if(g.attributes.normal.getY(20)<0){for(let i=0;i<B.length;i+=3)[B[i],B[i+1]]=[B[i+1],B[i]];g.setIndex(B);g.computeVertexNormals()}const m=new THREE.Mesh(g,M.asph);m.receiveShadow=true;scene.add(m);for(const[p,e,t]of E)box(M.wht,.14,.02,p.distanceTo(e),(p.x+e.x)/2,height(p.x,p.z)+.10,(p.z+e.z)/2,Math.atan2(t.x,t.z));
    const y=9.5;for(let i=0;i<0;i++){const x=-177+i*1.5;box(i%2?M.wht:M.redp,1.5,.36,.12,x,y+1,186);box(i%2?M.redp:M.wht,1.5,.36,.12,x,y+.5,186)}board(-164.5,y+2.3,182,3.6,4.2,2,['Mountain View 12 km','Watch for traffic, and dinner'],'#0d5a34','#ffffff')}
  {const x=-19,z=15;box(M.tin,3.2,.1,1.6,x,Y+2.5,z);for(const s of[-1.5,1.5])cyl(M.tin,.05,.05,2.5,x+s,Y+1.25,z-.7,8);box(M.glass,3,1.5,.05,x,Y+1.4,z-.75);box(M.wood,2.2,.1,.5,x,Y+.5,z-.4);box(M.wood,.1,.5,.4,x-.9,Y+.25,z-.4);box(M.wood,.1,.5,.4,x+.9,Y+.25,z-.4);addBox(x-1.6,z-.85,x+1.6,z-.1);board(x+2.6,Y+1.7,z,0,1.3,.9,['Bus','to the city'],'#0d4a7a','#ffffff')}
  for(const[m,g]of G){for(const q of g)for(const k of Object.keys(q.attributes))if(!['position','normal','uv'].includes(k))q.deleteAttribute(k);const o=new THREE.Mesh(mergeGeometries(g),m);o.castShadow=o.receiveShadow=true;scene.add(o)}
  U.glow=M.glow;
  const mud=new THREE.Mesh(new THREE.CircleGeometry(8.4,48),patch(new THREE.MeshStandardMaterial({color:0x2a190d,roughness:.16,transparent:true}),'mud',[['#include <common>','#include <common>\nvarying vec3 vW;'],['#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;']],[['#include <common>','#include <common>\nvarying vec3 vW;uniform float uTime;uniform vec3 uPig;\n'+NOI],['#include <map_fragment>','float mh=fb(vW.xz*1.3);diffuseColor.rgb*=.65+.9*mh;'],['#include <roughnessmap_fragment>','float roughnessFactor=mix(.10,.55,smoothstep(.4,.65,mh));'],['#include <normal_fragment_maps>',`{vec2 p=vW.xz;vec2 e=vec2(.08,0);float a=fb(p*1.3);vec2 d=vec2(fb((p+e.xy)*1.3)-a,fb((p+e.yx)*1.3)-a)*5.;vec2 r=p-uPig.xz;float l=length(r);d+=normalize(r+.001)*cos(l*8.-uTime*5.)*.18*exp(-l*1.1);d*=mix(.10,1.,exp(-length(vViewPosition)*.09));normal=normalize((viewMatrix*vec4(-d.x,1.,-d.y,0.)).xyz);}`]]));
  mud.rotation.x=-Math.PI/2;mud.position.set(P.wallow.x,WALLOW_Y,P.wallow.z);mud.receiveShadow=true;scene.add(mud);
}
/* ---------- build it all ---------- */
export async function create(scene,step){
  await step('Raising hills');build();paintMask();
  const hf=new Uint16Array((N+1)**2);for(let i=0;i<hf.length;i++)hf[i]=THREE.DataUtils.toHalfFloat(H[i]);
  const ht=new THREE.DataTexture(hf,N+1,N+1,THREE.RedFormat,THREE.HalfFloatType);ht.minFilter=ht.magFilter=THREE.LinearFilter;ht.needsUpdate=true;U.uHeights.value=ht;
  const mt=new THREE.DataTexture(MASK,M,M);mt.minFilter=mt.magFilter=THREE.LinearFilter;mt.needsUpdate=true;U.uMask.value=mt;
  await step('Scattering leaves');const tex=T.ground();Object.defineProperty(U,'rock',{value:tex.rock,enumerable:false});
  scene.add(terrain(tex));const S=sky();scene.add(S);scene.add(water());
  await step('Growing trees');Object.defineProperty(U,'glow',{value:null,writable:true,enumerable:false});plants(scene,rng(2024));
  await step('Building the Sty');buildings(scene);
  return{sky:S,mask:MASK,maskSize:M}
}

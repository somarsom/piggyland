// Shared maths, noise and the layout of the world.
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const angDiff=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
export const pick=(a,r=Math.random)=>a[Math.floor(r()*a.length)];
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export function noise(x,y){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)*2-1}
export function fbm(x,y,o=4){let s=0,a=.5;for(let i=0;i<o;i++){s+=a*noise(x,y);x=x*2.03+17.1;y=y*2.03+9.7;a*=.5}return s}
export const segDist=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)};
export const polyDist=(x,z,p)=>{let d=1e9;for(let i=1;i<p.length;i++)d=Math.min(d,segDist(x,z,p[i-1],p[i]));return d};

export const HALF=320, EDGE=258; // terrain half size, and how far from the centre anyone can walk
export const PLACES={
  village:{name:'The Sty',x:0,z:0,r:30},
  wallow:{name:'Mud spa',x:-44,z:40,r:9},
  lake:{name:'Trotter Lake',x:80,z:-60,r:42},
  farm:{name:"Farmer Giles' farm",x:-150,z:105,r:46},
  den:{name:'Wolf den',x:150,z:115,r:20},
  cave:{name:'Bear cave',x:-125,z:-135,r:17},
  orchard:{name:'Old orchard',x:42,z:85,r:19},
  gate:{name:'Road to Mountain View',x:-172,z:176,r:9},
};
export const STOP=[-19,16.6]; // the bus stop in the Sty
export const ROAD=[[-172,152],[-172,185],[-180,230],[-200,330]];
export const RIVER=[[80,-60],[112,-110],[102,-165],[140,-225],[165,-330]];
export const TRAILS=[
  [[0,0],[-20,24],[-44,40]],[[0,0],[28,-22],[52,-38]],[[-44,40],[-80,70],[-112,92],[-150,105]],
  [[0,0],[22,44],[42,85]],[[42,85],[88,92],[128,105],[150,115]],[[0,0],[-34,-44],[-80,-84],[-125,-135]],[[-150,105],[-172,152]],
];

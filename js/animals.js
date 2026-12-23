// Every living thing: pigs, piglets, wolves, bear, dog and farmer. Shape, skin, and movement.
import * as THREE from 'three';
import {sculpt,assemble} from './sculpt.js';
import {clamp,lerp,damp,noise,smooth} from './util.js';

const sph=(x,y,z,r,sx=1,sy=1,sz=1)=>{const g=new THREE.SphereGeometry(r,28,20);g.scale(sx,sy,sz);g.translate(x,y,z);return g};
const flipX=g=>{const h=g.clone();h.scale(-1,1,1);const n=h.toNonIndexed(),p=n.attributes.position,q=n.attributes.normal;
  for(let i=0;i<p.count;i+=3)for(const a of[p,q]){const t=[a.getX(i+1),a.getY(i+1),a.getZ(i+1)];a.setXYZ(i+1,a.getX(i+2),a.getY(i+2),a.getZ(i+2));a.setXYZ(i+2,...t)}return n};
// A cupped ear: u runs base to tip, v across
function ear(at,len,wid,dir,cup,droop,thick=.012,face){
  const P=[],I=[],nu=9,nv=8,D=new THREE.Vector3(...dir).normalize(),S=(face?D.clone().cross(new THREE.Vector3(...face)):new THREE.Vector3(0,1,0).cross(D)).normalize(),F=(face?S.clone().cross(D):D.clone().cross(S)).normalize();
  if(S.lengthSq()<.1)S.set(1,0,0);
  for(const side of[1,-1])for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv*2-1,w=wid*Math.sin(Math.PI*Math.min(1,.22+u*.78))**.75*(u>.99?.03:1);
    const q=new THREE.Vector3(...at).addScaledVector(D,u*len).addScaledVector(S,v*w).addScaledVector(F,cup*v*v*w+side*thick*(1-u*.6)*(1-v*v*.7));q.y-=droop*u*u*len;q.z+=droop*u*u*len*.35;P.push(q.x,q.y,q.z)}
  const n=(nu+1)*(nv+1);for(let s=0;s<2;s++)for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=s*n+i*(nv+1)+j,b=a+1,c=a+nv+1,d=c+1;s?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  // keep both sides facing outwards
  return g;
}
const tube=(pts,r0,r1)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(c,32,1,7),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const s=Math.floor(i/8)/32,o=c.getPointAt(Math.min(1,s)),r=lerp(r0,r1,s);p.setXYZ(i,o.x+(p.getX(i)-o.x)*r,o.y+(p.getY(i)-o.y)*r,o.z+(p.getZ(i)-o.z)*r)}return g};

/* ---------- shapes ---------- */
const PINK=[.74,.39,.32],ROSE=[.62,.26,.22],PALE=[.80,.49,.41],HOOF=[.10,.075,.06];
function pigDef(){
  const curl=[];for(let i=0;i<=26;i++){const t=i/26,a=t*Math.PI*4.2;curl.push([Math.sin(a)*.05*Math.min(1,t*4),.80+Math.cos(a)*.05*Math.min(1,t*4)+t*.10,-.80-t*.11])}
  const e1=ear([.118,.945,.80],.30,.125,[.72,.80,.12],1.6,.42,.012,[.45,.1,1]);
  const eyeAt=[.150,.862,1.005];
  return{cell:.0215,lo:[-.56,-.03,-.96],hi:[.56,1.12,1.42],sharp:.05,
    bones:{root:{p:[0,.62,0]},hips:{p:[0,.66,-.4],parent:'root'},belly:{p:[0,.56,0],parent:'root'},chest:{p:[0,.64,.36],parent:'root'},head:{p:[0,.74,.68],parent:'chest'},jaw:{p:[0,.66,.86],parent:'head'},
      earL:{p:[.125,.955,.80],parent:'head'},earR:{p:[-.125,.955,.80],parent:'head'},tail:{p:[0,.8,-.78],parent:'hips'},
      flL:{p:[.2,.5,.42],parent:'root'},fl2L:{p:[.2,.27,.43],parent:'flL'},flR:{p:[-.2,.5,.42],parent:'root'},fl2R:{p:[-.2,.27,.43],parent:'flR'},
      blL:{p:[.21,.55,-.42],parent:'root'},bl2L:{p:[.21,.29,-.5],parent:'blL'},blR:{p:[-.21,.55,-.42],parent:'root'},bl2R:{p:[-.21,.29,-.5],parent:'blR'}},
    parts:[
      {c:[0,.67,-.40],r:[.335,.33,.40],b:'hips',col:PINK},{c:[0,.565,-.02],r:[.40,.375,.50],b:'belly',col:PALE,k:.16},{c:[0,.68,.33],r:[.335,.335,.36],b:'chest',col:PINK,k:.14},
      {c:[0,.86,-.03],r:[.2,.13,.55],b:'belly',col:PINK,k:.14},
      {a:[0,.72,.50],e:[0,.76,.76],r:[.29,.235],b:'chest',col:PINK,k:.12},
      {c:[0,.80,.86],r:[.205,.205,.215],b:'head',col:PINK,k:.09},
      {c:[.115,.68,.86],r:[.105,.115,.15],b:'head',col:PALE,k:.08,m:1},                       // cheeks
      {c:[0,.555,.72],r:[.16,.10,.19],b:'chest',col:PALE,k:.10},                               // double chin
      {a:[0,.755,.98],e:[0,.71,1.215],r:[.138,.105],b:'head',col:PINK,k:.09},                  // snout
      {a:[0,.752,1.03],e:[0,.79,1.0],r:[.10,.09],b:'head',col:ROSE,k:.06},
      {c:[0,.718,1.265],r:[.122,.102,.034],rx:-.12,b:'head',col:ROSE,k:.022},                  // nose disc
      {a:[0,.635,.92],e:[0,.622,1.15],r:[.085,.058],b:'jaw',col:PALE,k:.03},
      {c:[.13,.905,.965],r:[.062,.036,.052],rz:-.35,b:'head',col:PINK,k:.035,m:1},             // brow
      {c:[.142,.826,.985],r:[.05,.026,.045],b:'head',col:PALE,k:.03,m:1},                      // lower lid
      {c:[.13,.955,.79],r:[.05,.05,.04],b:'head',col:PINK,k:.05,m:1},
      {a:[.205,.62,.38],e:[.20,.34,.43],r:[.145,.078],b:'flL',col:PINK,k:.07,m:1},{a:[.20,.31,.43],e:[.20,.10,.425],r:[.07,.056],b:'fl2L',col:PINK,k:.03,m:1},
      {c:[.23,.62,-.42],r:[.165,.25,.24],b:'blL',col:PINK,k:.08,m:1},{a:[.22,.46,-.40],e:[.21,.30,-.5],r:[.125,.072],b:'blL',col:PINK,k:.06,m:1},{a:[.21,.30,-.5],e:[.21,.10,-.455],r:[.07,.056],b:'bl2L',col:PINK,k:.03,m:1},
      {a:[.174,.09,.435],e:[.172,.03,.475],r:[.036,.034],b:'fl2L',col:HOOF,k:.012,m:1},{a:[.228,.09,.435],e:[.230,.03,.475],r:[.036,.034],b:'fl2L',col:HOOF,k:.008,m:1},
      {a:[.184,.09,-.45],e:[.182,.03,-.41],r:[.036,.034],b:'bl2L',col:HOOF,k:.012,m:1},{a:[.238,.09,-.45],e:[.240,.03,-.41],r:[.036,.034],b:'bl2L',col:HOOF,k:.008,m:1},
      {c:[.046,.722,1.300],r:[.021,.032,.036],rz:-.2,b:'head',col:[.13,.035,.03],k:.012,sub:1,m:1},
      {a:[0,.655,1.22],e:[.10,.668,1.05],r:[.007,.007],b:'head',col:[.25,.08,.07],k:.012,sub:1,m:1},{a:[.10,.668,1.05],e:[.150,.708,.95],r:[.007,.005],b:'head',col:[.25,.08,.07],k:.012,sub:1,m:1},
      {c:[.158,.862,1.0],r:[.026,.022,.026],b:'head',col:[.42,.17,.15],k:.012,sub:1,m:1},
    ],
    tint(x,y,z,c,nx,ny){const n=.93+.12*noise(x*9+z*5,y*9+z*3)+.05*noise(x*40,z*40+y*31),ao=.72+.28*smooth(-.9,.2,ny);return[c[0]*n*ao*1.02,c[1]*n*ao*(ao*.2+.8),c[2]*n*ao*(ao*.2+.8)]},
    extras:[{geo:e1,b:'earL',colFn:(x,y,z)=>[.76,.40,.35]},{geo:flipX(e1),b:'earR',colFn:()=>[.76,.40,.35]},{geo:tube(curl,.026,.010),b:'tail',col:PINK}],
    gloss:[1,-1].flatMap(s=>[{geo:sph(eyeAt[0]*s-.003*s,eyeAt[1],eyeAt[2]-.008,.0285),b:'head',colFn:(x,y,z)=>{const dx=(x-eyeAt[0]*s)*s,dy=y-eyeAt[1],dz=z-eyeAt[2]+.008,f=(dx*.62+dy*.1+dz*.77)/.0285;return f>.90?[.006,.004,.004]:f>.52?[.13,.055,.02]:[.42,.34,.30]}}]),
    hair:{n:5200,up:.55,w:.0016,tip:1.5,root:1.1,len:(x,y,z,n)=>z>1.12||y<.1?0:(n[1]>.45?.055:.03)*(z>.9?.5:1)},
  };
}
function caninedef(kind){
  const dog=kind==='dog',G=dog?[.42,.24,.12]:[.30,.285,.27],D=dog?[.16,.08,.04]:[.085,.08,.08],L=dog?[.75,.68,.58]:[.60,.56,.50],NOSE=[.015,.013,.013];
  const e=dog?ear([.08,1.045,.655],.17,.06,[.62,-.75,.12],2,0,.01,[1,.6,.2]):ear([.07,1.05,.66],.155,.058,[.28,1,-.08],.6,0);
  const fang=(s,z,y,l)=>{const g=new THREE.ConeGeometry(.008,l,6);g.rotateX(Math.PI);g.translate(s*.036,y,z);return g};
  return{cell:.021,lo:[-.34,-.03,-1.35],hi:[.34,1.26,1.25],sharp:.045,
    bones:{root:{p:[0,.74,0]},hips:{p:[0,.76,-.42],parent:'root'},belly:{p:[0,.7,-.05],parent:'root'},chest:{p:[0,.74,.3],parent:'root'},head:{p:[0,.94,.55],parent:'chest'},jaw:{p:[0,.90,.76],parent:'head'},earL:{p:[.07,1.04,.66],parent:'head'},earR:{p:[-.07,1.04,.66],parent:'head'},tail:{p:[0,.8,-.62],parent:'hips'},tail2:{p:[0,.62,-.9],parent:'tail'},
      flL:{p:[.12,.62,.32],parent:'root'},fl2L:{p:[.12,.34,.31],parent:'flL'},flR:{p:[-.12,.62,.32],parent:'root'},fl2R:{p:[-.12,.34,.31],parent:'flR'},blL:{p:[.12,.68,-.44],parent:'root'},bl2L:{p:[.12,.36,-.58],parent:'blL'},blR:{p:[-.12,.68,-.44],parent:'root'},bl2R:{p:[-.12,.36,-.58],parent:'blR'}},
    parts:[
      {c:[0,.76,-.42],r:[.165,.18,.25],b:'hips',col:G},{c:[0,.72,-.06],r:[.165,.175,.36],b:'belly',col:G,k:.12},{c:[0,.72,.28],r:[.19,.24,.27],b:'chest',col:G,k:.12},{c:[0,.90,-.02],r:[.09,.07,.5],b:'belly',col:D,k:.1},
      {a:[0,.80,.36],e:[0,.96,.58],r:[.185,.125],b:'chest',col:G,k:.1},{c:[0,.80,.44],r:[.12,.15,.12],b:'chest',col:L,k:.08},
      {c:[0,.97,.65],r:[.112,.098,.13],b:'head',col:G,k:.06},{c:[.07,.93,.66],r:[.06,.07,.09],b:'head',col:L,k:.05,m:1},
      {a:[0,.955,.74],e:[0,.925,.965],r:[.066,.044],b:'head',col:G,k:.05},{c:[0,.94,.992],r:[.024,.019,.02],b:'head',col:NOSE,k:.01},{a:[0,.888,.74],e:[0,.882,.93],r:[.044,.028],b:'jaw',col:L,k:.015},
      {c:[.062,1.012,.735],r:[.032,.018,.03],rz:-.35,b:'head',col:D,k:.025,m:1},
      {a:[0,.8,-.60],e:[0,.62,-.9],r:[.055,.085],b:'tail',col:G,k:.06},{a:[0,.62,-.9],e:[0,.48,-1.14],r:[.085,.03],b:'tail2',col:D,k:.05},
      {a:[.12,.70,.30],e:[.12,.36,.30],r:[.095,.046],b:'flL',col:G,k:.07,m:1},{a:[.12,.35,.31],e:[.12,.07,.32],r:[.041,.032],b:'fl2L',col:L,k:.03,m:1},{c:[.12,.035,.355],r:[.046,.034,.066],b:'fl2L',col:L,k:.025,m:1},
      {c:[.125,.67,-.43],r:[.085,.18,.14],b:'blL',col:G,k:.07,m:1},{a:[.12,.55,-.40],e:[.12,.37,-.57],r:[.075,.04],b:'blL',col:G,k:.05,m:1},{a:[.12,.36,-.58],e:[.12,.07,-.5],r:[.038,.031],b:'bl2L',col:L,k:.03,m:1},{c:[.12,.035,-.465],r:[.044,.034,.064],b:'bl2L',col:L,k:.025,m:1},
      {a:[.03,.9,.95],e:[.062,.91,.80],r:[.006,.006],b:'head',col:[.03,.015,.015],k:.01,sub:1,m:1},
    ],
    tint(x,y,z,c,nx,ny){const back=smooth(.2,.9,ny)*smooth(.55,.85,y)*(z<.6?1:.3)*.75,bel=smooth(-.2,-.9,ny)*.6,n=.85+.3*noise(x*22,z*14+y*18);return[0,1,2].map(i=>lerp(lerp(c[i],D[i],back),L[i],bel)*n*(.75+.25*smooth(-1,.3,ny)))},
    extras:[{geo:e,b:'earL',col:dog?D:G},{geo:flipX(e),b:'earR',col:dog?D:G}],
    gloss:[1,-1].flatMap(s=>[{geo:sph(.060*s,.985,.752,.0185),b:'head',colFn:(x,y,z)=>{const f=((x*s-.06)*.55+(z-.752)*.83)/.0185;return f>.9?[.005,.005,.005]:f>.45?(dog?[.12,.05,.02]:[.95,.55,.06]):[.05,.04,.03]}},{geo:fang(s,.93,.89,.045),b:'head',col:[.8,.76,.65]},{geo:fang(s*.9,.90,.90,.025).rotateX(0),b:'head',col:[.8,.76,.65]}]),
    hair:{n:dog?8000:17000,up:.42,w:.0042,tip:1.35,root:.75,len:(x,y,z,n)=>y<.3?.018:z>.72?.018:z>.35&&y>.6?.085:z<-.6&&y>.4?.085:.055},
  };
}
function bearDef(){
  const B=[.115,.062,.032],D=[.05,.028,.018],T=[.30,.19,.11],e=ear([.15,1.62,1.02],.13,.075,[.5,1,0],.4,0,.02);
  return{cell:.038,lo:[-.72,-.05,-1.15],hi:[.72,1.9,1.75],sharp:.09,
    bones:{root:{p:[0,1,0]},hips:{p:[0,1,-.55],parent:'root'},belly:{p:[0,.92,-.05],parent:'root'},chest:{p:[0,1.05,.42],parent:'root'},head:{p:[0,1.28,.85],parent:'chest'},jaw:{p:[0,1.22,1.18],parent:'head'},earL:{p:[.15,1.6,1.02],parent:'head'},earR:{p:[-.15,1.6,1.02],parent:'head'},tail:{p:[0,1.1,-.95],parent:'hips'},
      flL:{p:[.3,.9,.5],parent:'root'},fl2L:{p:[.3,.45,.52],parent:'flL'},flR:{p:[-.3,.9,.5],parent:'root'},fl2R:{p:[-.3,.45,.52],parent:'flR'},blL:{p:[.3,.9,-.6],parent:'root'},bl2L:{p:[.3,.42,-.62],parent:'blL'},blR:{p:[-.3,.9,-.6],parent:'root'},bl2R:{p:[-.3,.42,-.62],parent:'blR'}},
    parts:[{c:[0,1.02,-.55],r:[.46,.46,.5],b:'hips',col:B},{c:[0,.94,-.05],r:[.49,.46,.65],b:'belly',col:B,k:.2},{c:[0,1.06,.42],r:[.45,.48,.44],b:'chest',col:B,k:.2},{c:[0,1.42,.42],r:[.26,.19,.34],b:'chest',col:D,k:.2},
      {a:[0,1.15,.6],e:[0,1.34,.98],r:[.36,.25],b:'chest',col:B,k:.15},{c:[0,1.42,1.06],r:[.235,.215,.23],b:'head',col:B,k:.1},{c:[.13,1.32,1.06],r:[.12,.13,.15],b:'head',col:B,k:.1,m:1},{a:[0,1.36,1.22],e:[0,1.31,1.48],r:[.125,.086],b:'head',col:T,k:.08},{c:[0,1.355,1.55],r:[.055,.04,.035],b:'head',col:[.012,.01,.01],k:.02},{a:[0,1.235,1.2],e:[0,1.22,1.44],r:[.085,.055],b:'jaw',col:T,k:.03},{c:[.11,1.50,1.21],r:[.06,.035,.05],b:'head',col:B,k:.05,m:1},
      {c:[0,1.12,-1.0],r:[.09,.09,.09],b:'tail',col:B},
      {a:[.32,.98,.46],e:[.31,.48,.5],r:[.24,.155],b:'flL',col:B,k:.14,m:1},{a:[.31,.46,.52],e:[.31,.13,.53],r:[.145,.12],b:'fl2L',col:D,k:.06,m:1},{c:[.31,.08,.62],r:[.14,.085,.19],b:'fl2L',col:D,k:.05,m:1},
      {c:[.31,.88,-.58],r:[.24,.36,.33],b:'blL',col:B,k:.14,m:1},{a:[.31,.7,-.52],e:[.31,.44,-.62],r:[.2,.14],b:'blL',col:B,k:.1,m:1},{a:[.31,.42,-.62],e:[.31,.12,-.6],r:[.135,.115],b:'bl2L',col:D,k:.06,m:1},{c:[.31,.075,-.49],r:[.135,.08,.2],b:'bl2L',col:D,k:.05,m:1}],
    tint(x,y,z,c,nx,ny){const n=.8+.4*noise(x*12,z*8+y*10);return c.map(q=>q*n*(.7+.3*smooth(-1,.3,ny)))},
    extras:[{geo:e,b:'earL',col:B},{geo:flipX(e),b:'earR',col:B},...[1,-1].flatMap(s=>[0,1,2,3].map(i=>{const g=new THREE.ConeGeometry(.018,.11,5);g.rotateX(2);g.translate(s*.31+(i-1.5)*.06,.055,.84);return{geo:g,b:s>0?'fl2L':'fl2R',col:[.32,.27,.2]}}))],
    gloss:[1,-1].flatMap(s=>[{geo:sph(.108*s,1.462,1.238,.027),b:'head',col:[.02,.01,.006]},...[1.42,1.36].map(z=>{const g=new THREE.ConeGeometry(.013,.06,6);g.rotateX(Math.PI);g.translate(s*.055,1.25,z);return{geo:g,b:'head',col:[.75,.7,.55]}})]),
    hair:{n:20000,up:.5,w:.007,tip:1.6,root:.75,len:(x,y,z)=>z>1.25?.02:y<.2?.04:y>1.1?.13:.10}};
}
function farmerDef(){
  const SK=[.62,.34,.24],DN=[.06,.11,.22],SH=[.42,.05,.035],BT=[.06,.035,.02],HAT=[.58,.42,.18];
  const brim=new THREE.CylinderGeometry(.27,.29,.022,24);brim.translate(0,1.735,.01);const crown=new THREE.CylinderGeometry(.115,.145,.13,20);crown.translate(0,1.80,.01);
  const fork=[];const st=new THREE.CylinderGeometry(.014,.014,1.5,6);st.rotateX(Math.PI/2);st.translate(-.29,.86,.55);fork.push({geo:st,b:'a2R',col:[.3,.18,.09]});
  for(let i=-1;i<=1;i++){const t=new THREE.CylinderGeometry(.005,.008,.3,5);t.rotateX(Math.PI/2);t.translate(-.29+i*.06,.86,1.42);fork.push({geo:t,b:'a2R',col:[.25,.25,.26]})}
  const bar=new THREE.BoxGeometry(.14,.015,.02);bar.translate(-.29,.86,1.28);fork.push({geo:bar,b:'a2R',col:[.25,.25,.26]});
  return{cell:.022,lo:[-.5,-.03,-.35],hi:[.5,1.9,.35],sharp:.04,
    bones:{root:{p:[0,.92,0]},chest:{p:[0,1.12,0],parent:'root'},head:{p:[0,1.5,0],parent:'chest'},aL:{p:[.22,1.38,0],parent:'chest'},a2L:{p:[.28,1.1,0],parent:'aL'},aR:{p:[-.22,1.38,0],parent:'chest'},a2R:{p:[-.28,1.1,0],parent:'aR'},lL:{p:[.1,.88,0],parent:'root'},l2L:{p:[.11,.48,.01],parent:'lL'},lR:{p:[-.1,.88,0],parent:'root'},l2R:{p:[-.11,.48,.01],parent:'lR'}},
    parts:[{c:[0,.95,0],r:[.185,.15,.14],b:'root',col:DN},{c:[0,1.06,.05],r:[.195,.19,.18],b:'root',col:DN,k:.08},{c:[0,1.27,0],r:[.2,.2,.13],b:'chest',col:SH,k:.06},{a:[.08,1.2,.13],e:[.09,1.42,.09],r:[.025,.02],b:'chest',col:DN,k:.01,m:1},{a:[0,1.42,0],e:[0,1.53,.01],r:[.065,.058],b:'chest',col:SK,k:.04},
      {c:[0,1.65,.015],r:[.095,.125,.11],b:'head',col:SK,k:.03},{c:[0,1.57,.055],r:[.082,.075,.07],b:'head',col:[.42,.38,.34],k:.03},{c:[0,1.645,.135],r:[.02,.03,.03],b:'head',col:[.68,.28,.2],k:.02},{c:[.1,1.64,.01],r:[.018,.034,.024],b:'head',col:SK,k:.01,m:1},{c:[.04,1.685,.105],r:[.03,.01,.018],b:'head',col:[.4,.36,.3],k:.01,m:1},
      {a:[.21,1.38,0],e:[.275,1.12,0],r:[.07,.05],b:'aL',col:SH,k:.05,m:1},{a:[.28,1.1,0],e:[.29,.9,.04],r:[.047,.038],b:'a2L',col:SK,k:.02,m:1},{c:[.29,.85,.05],r:[.035,.055,.045],b:'a2L',col:SK,k:.02,m:1},
      {a:[.1,.88,0],e:[.11,.5,.01],r:[.105,.075],b:'lL',col:DN,k:.05,m:1},{a:[.11,.48,.01],e:[.115,.16,0],r:[.072,.062],b:'l2L',col:DN,k:.03,m:1},{a:[.115,.22,0],e:[.115,.09,0],r:[.075,.065],b:'l2L',col:BT,k:.01,m:1},{c:[.115,.05,.055],r:[.055,.05,.13],b:'l2L',col:BT,k:.02,m:1}],
    tint(x,y,z,c){const n=.88+.24*noise(x*30+z*9,y*30);return c.map(q=>q*n)},
    extras:[{geo:brim,b:'head',col:HAT},{geo:crown,b:'head',col:HAT},...fork],gloss:[1,-1].map(s=>({geo:sph(.037*s,1.665,.112,.012),b:'head',colFn:(x,y,z)=>z>.121?[.02,.02,.03]:[.8,.78,.75]}))};
}
// A person in marker colours: red skin, green top, blue trousers, black hair and shoes. look() swaps in real ones.
function humanDef(){const d=farmerDef(),R=[1,0,0],G=[0,1,0],B=[0,0,1],K=[0,0,0];
  d.parts=[{c:[0,.95,0],r:[.165,.14,.12],b:'root',col:B},{c:[0,1.08,.01],r:[.16,.17,.12],b:'root',col:G,k:.07},{c:[0,1.27,0],r:[.195,.2,.125],b:'chest',col:G,k:.07},{a:[0,1.42,0],e:[0,1.53,.01],r:[.058,.052],b:'chest',col:R,k:.03},
    {c:[0,1.65,.015],r:[.088,.12,.105],b:'head',col:R,k:.03},{c:[0,1.70,-.022],r:[.102,.105,.105],b:'head',col:K,k:.012},{c:[0,1.638,.125],r:[.016,.026,.024],b:'head',col:R,k:.02},{c:[.093,1.64,.01],r:[.016,.03,.022],b:'head',col:R,k:.01,m:1},{c:[.038,1.688,.10],r:[.026,.007,.014],b:'head',col:K,k:.008,m:1},
    ...d.parts.filter(p=>/^a|^l/.test(p.b)).map(p=>({...p,col:p.b==='aL'?G:p.b==='a2L'?R:p.col[2]>.2?B:K}))];
  delete d.tint;d.extras=[];return d}
const LOOKS={};
function look(L){return LOOKS[L.id]??=(()=>{const m=prepare('human'),g=m.body.clone(),c=g.attributes.color.clone(),p=g.attributes.position;for(let i=0;i<c.count;i++){const r=c.getX(i),q=c.getY(i),b=c.getZ(i),k=Math.max(0,1-r-q-b),n=.88+.24*noise(p.getX(i)*30+p.getZ(i)*9,p.getY(i)*30);c.setXYZ(i,...[0,1,2].map(j=>(r*L.skin[j]+q*L.top[j]+b*L.leg[j]+k*L.hair[j])*n))}g.setAttribute('color',c);return{...m,body:g}})()}
const DEFS={human:humanDef,pig:pigDef,wolf:()=>caninedef('wolf'),dog:()=>caninedef('dog'),bear:bearDef,farmer:farmerDef},MODELS={};
export const kinds=Object.keys(DEFS);
export const prepare=k=>MODELS[k]??=sculpt(DEFS[k]());

/* ---------- skin ---------- */
const N3=`float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function skin(mat,u,hair){
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;uniform float uMud,uSpots,uSkin;uniform vec3 uTone,uSpot;float gMud;\n'+N3)
      .replace('#include <color_fragment>',`#include <color_fragment>
        diffuseColor.rgb*=uTone;
        if(uSpots>0.){float s=n3(vRest*3.1+uSpots*37.)*.75+n3(vRest*8.+4.)*.25;diffuseColor.rgb=mix(diffuseColor.rgb,uSpot,smoothstep(.56,.60,s));}
        float mn=n3(vRest*7.)*.55+n3(vRest*22.)*.3+n3(vRest*60.)*.15;gMud=smoothstep(0.,.12,uMud*1.55-mn-vRest.y*.42);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.043,.022)*(.7+.6*mn),gMud*.96);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.38+.3*n3(vRest*30.),gMud);`)
      .replace('#include <normal_fragment_maps>',hair?'':`vec3 gr=vec3(n3(vRest*70.),n3(vRest*70.+9.),n3(vRest*70.+21.))-.5;float wr=n3(vRest*vec3(16.,16.,42.));normal=normalize(normal+gr*(.16+.5*gMud)+(wr-.5)*.10);`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.10,.025,.02)*uSkin*(1.-gMud);`)};
  mat.customProgramCacheKey=()=>'skin'+!!hair;return mat;
}
const glossMat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.08,clearcoat:1,clearcoatRoughness:.03});
export const glow={value:1};
export function spawn(kind,o={}){
  const pig=kind==='pig',u={uMud:{value:0},uSpots:{value:o.spots||0},uSkin:pig?glow:{value:0},uTone:{value:new THREE.Color(...(o.tone||[1,1,1]))},uSpot:{value:new THREE.Color(...(o.spot||[.03,.025,.025]))}};
  const body=skin(pig?new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.58,sheen:.45,sheenRoughness:.45,sheenColor:new THREE.Color(1,.75,.66)}):new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92}),u);
  const hair=skin(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,side:THREE.DoubleSide}),u,true);
  const g=assemble(o.look?look(o.look):prepare(kind),{body,hair,gloss:glossMat});g.scale.setScalar(o.size||1);
  return kind==='farmer'||kind==='human'?new Biped(g,u,o):new Quad(g,u,o,kind);
}

/* ---------- movement ---------- */
const X=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),Q1=new THREE.Quaternion(),Q2=new THREE.Quaternion();
class Base{
  constructor(g,u,o){this.g=g;this.B=g.userData.bones;this.u=u;this.size=o.size||1;this.phase=Math.random()*6;this.t=Math.random()*99;this.n=new THREE.Vector3(0,1,0);this.fat=o.fat??.3;this.eat=0;this.lean=0;this.jig=0;this.jv=0;this.fall=0;this.talk=0;this.lookY=0}
  place(x,y,z,yaw,normal,dt=1){this.g.position.set(x,y,z);if(normal)this.n.lerp(normal,1-Math.exp(-9*dt)).normalize();
    this.g.quaternion.copy(Q1.setFromUnitVectors(UP,this.n)).multiply(Q2.setFromAxisAngle(UP,yaw))}
}
class Quad extends Base{
  constructor(g,u,o,kind){super(g,u,o);this.kind=kind;this.leg={pig:1.15,wolf:1.5,dog:1.5,bear:2.1}[kind]*this.size}
  // s: speed, air, sneak, swim, eating, sit, dead
  update(dt,s={}){const B=this.B,sp=s.speed||0,run=smooth(2.6,6.5,sp/this.size**.5),pig=this.kind==='pig';this.t+=dt;
    this.phase+=dt*sp/lerp(this.leg*.95,this.leg*2.3,run)*Math.PI*2+(s.swim?dt*7:0);
    const mv=clamp(sp/(.8*this.size))||0,amp=lerp(.40,.78,run)*mv+(s.swim?.5:0),ph=this.phase;
    const off=run>.5?[0,.55,Math.PI+.2,Math.PI+.75]:[Math.PI*.5,Math.PI*1.5,0,Math.PI];
    ['flL','flR','blL','blR'].forEach((n,i)=>{const p=ph+off[i],up=B[n],lo=B[n.slice(0,2)+'2'+n[2]],lift=Math.max(0,-Math.cos(p))*amp;
      let a=Math.sin(p)*amp,b=lift*(i<2?1.5:1.15);
      if(s.air){a=i<2?-.75:.8;b=i<2?.9:.3}
      if(s.sneak){a+=i<2?.25:-.28;b+=i<2?-.1:.5}
      if(s.sit&&i>1){a=-1.15;b=.55}if(s.sit&&i<2){a=-.12;b=0}
      if(this.fall>0){a=lerp(a,(i<2?-.5:.4)+Math.sin(this.t*9+i*2)*.35*s.kick,this.fall);b=lerp(b,.5,this.fall)}
      up.rotation.x=damp(up.rotation.x,a,22,dt);lo.rotation.x=damp(lo.rotation.x,b,22,dt)});
    // belly wobble, a damped spring driven by footfalls
    const bob=(run>.5?Math.sin(ph)*.05:Math.abs(Math.sin(ph))*.022)*mv;this.jv+=((-this.jig)*190-this.jv*7+bob*260+(s.air?-3:0))*dt;this.jig=clamp(this.jig+this.jv*dt,-.2,.2);
    const f=this.fat;if(pig){B.belly.scale.set(.88+f*.62,.90+f*.40+this.jig*.7,.95+f*.16);B.hips.scale.set(.94+f*.32,.96+f*.16,1+f*.05);B.chest.scale.setScalar(1);B.belly.position.y=B.belly.userData.rest.y-this.jig*.35-f*.015}
    const br=Math.sin(this.t*(run>.3?7:2.1))*.012;B.chest.scale.setScalar(1+br+(pig?f*.10:0));if(pig)B.head.scale.setScalar(1/(1+f*.07));
    B.root.position.y=B.root.userData.rest.y+bob-(s.sneak?.10:0)-(s.sit?.16:0);B.root.rotation.x=(run>.5?Math.sin(ph+.7)*.085*mv:0)+(s.sit?-.42:0)+(s.air?-.16:0);
    B.root.rotation.y=Math.sin(ph)*.035*mv*(1-run);B.root.rotation.z=damp(B.root.rotation.z,this.lean,8,dt);
    this.eat=damp(this.eat,s.eating?1:0,9,dt);
    const chew=this.eat>.3||s.chew?Math.sin(this.t*17)*.5+.5:0,talk=s.talk?Math.max(0,Math.sin(this.t*21)*Math.sin(this.t*6.3)):0,bite=s.bite||0;
    B.head.rotation.x=lerp(Math.sin(ph*2)*.05*mv+Math.sin(this.t*.9)*.03+(s.sit?.3:0)+(s.sneak?.15:0)+(s.ram?.5:0)-(s.swim?.35:0)-talk*.12,(pig?.88:1)+Math.sin(this.t*12)*.07,this.eat)-bite*.35;
    B.chest.rotation.x=this.eat*(pig?.20:.5)+(s.sneak&&!pig?.35:0);
    this.lookY=damp(this.lookY,clamp(s.look||0,-.8,.8),6,dt);B.head.rotation.y=this.lookY+Math.sin(this.t*.53)*.09*(1-mv);B.head.rotation.z=Math.sin(this.t*.37)*.04;
    B.jaw.rotation.x=chew*.20+talk*.38+bite*.75+(run>.7&&!pig?.22:0)+(s.pant?.18+Math.sin(this.t*14)*.07:0);
    const fl=Math.sin(ph+1)*.28*mv*(pig?1:.25)+(Math.sin(this.t*1.7)>.97?.3:0);B.earL.rotation.z=fl;B.earR.rotation.z=-fl;if(!pig&&s.angry){B.earL.rotation.x=B.earR.rotation.x=-.7}
    B.tail.rotation.y=Math.sin(this.t*(pig?6:4))*.3;if(B.tail2){B.tail.rotation.x=lerp(0,.7,run)+(s.angry?.4:0);B.tail2.rotation.y=Math.sin(this.t*4-1)*.25}
    this.fall=damp(this.fall,s.down?1:0,7,dt);if(this.fall>.01){B.root.rotation.z+=this.fall*1.45;B.root.position.y-=this.fall*(B.root.userData.rest.y-.36)}
  }
}
class Biped extends Base{
  constructor(g,u,o){super(g,u,o);this.free=o.free}
  update(dt,s={}){const B=this.B,sp=s.speed||0,mv=clamp(sp/1.2),run=smooth(2,5,sp);this.t+=dt;this.phase+=dt*sp/lerp(1.4,2.4,run)*Math.PI*2;const p=this.phase,a=lerp(.42,.85,run)*mv;
    for(const[k,o]of[['L',0],['R',Math.PI]]){B['l'+k].rotation.x=Math.sin(p+o)*a;B['l2'+k].rotation.x=Math.max(0,-Math.cos(p+o))*a*1.5+.06}
    B.aL.rotation.x=-Math.sin(p)*a*.8;B.a2L.rotation.x=-.3-run*.9;const j=s.bite||0;if(this.free){B.aR.rotation.x=Math.sin(p)*a*.8-(s.wave?2.4:0);B.a2R.rotation.x=-.3-run*.9}else{B.aR.rotation.x=-.35*(1+run*.3)-j*.9;B.a2R.rotation.x=.3+j*.75}
    B.root.position.y=.92+Math.abs(Math.cos(p))*.04*mv;B.chest.rotation.x=run*.22+Math.sin(this.t*2)*.015+j*.3;B.head.rotation.y=Math.sin(this.t*.6)*.35*(1-mv);
    this.fall=damp(this.fall,s.down?1:0,7,dt);B.root.rotation.x=-this.fall*1.5;B.root.position.y-=this.fall*.75}
}
/* ---------- hats ---------- */
export const HATS={
  shades:{name:'Cool shades',cost:2},mushroom:{name:'Mushroom cap',cost:3},straw:{name:"Farmer's straw hat",cost:4},tophat:{name:'Opera top hat',cost:8},crown:{name:'Crown of the Fat King',cost:10}};
export function wear(pig,id){
  if(pig.hat)pig.hat.removeFromParent();pig.hat=null;if(!HATS[id])return;const g=new THREE.Group(),M=(c,r=.7,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}),add=(geo,mat,x,y,z)=>{const h=new THREE.Mesh(geo,mat);h.position.set(x,y,z);h.castShadow=true;g.add(h);return h};
  // positions are relative to the head bone, which rests at (0, .74, .68)
  if(id==='shades'){const m=new THREE.MeshPhysicalMaterial({color:0x050505,roughness:.05,clearcoat:1});for(const s of[1,-1]){const l=add(new THREE.SphereGeometry(.062,16,10),m,.128*s,.128,.352);l.scale.set(1,.72,.35);l.rotation.y=.5*s;const a=add(new THREE.BoxGeometry(.012,.02,.24),m,.2*s,.15,.23);a.rotation.y=.12*s}add(new THREE.BoxGeometry(.17,.018,.02),m,0,.150,.385)}
  if(id==='straw'){add(new THREE.CylinderGeometry(.30,.33,.02,28),M(0xc9a24f,.95),0,.262,.14);add(new THREE.CylinderGeometry(.13,.165,.15,22),M(0xc9a24f,.95),0,.34,.14);add(new THREE.CylinderGeometry(.168,.17,.035,22),M(0x8c1c13),0,.285,.14);g.rotation.x=-.08}
  if(id==='mushroom'){const c=add(new THREE.SphereGeometry(.23,24,12,0,7,0,1.6),M(0xb3170f,.35),0,.235,.14);c.scale.y=.8;for(let i=0;i<13;i++){const a=i*2.4,r=.35+(i%4)*.3,p=X.set(Math.sin(r)*Math.cos(a),Math.cos(r)*.8,Math.sin(r)*Math.sin(a)).multiplyScalar(.228);const d=add(new THREE.SphereGeometry(.026,8,6),M(0xf4ead6),p.x,.235+p.y,.14+p.z);d.scale.y=.6}}
  if(id==='tophat'){const m=M(0x0b0b0e,.35);add(new THREE.CylinderGeometry(.23,.23,.018,28),m,0,.262,.14);add(new THREE.CylinderGeometry(.155,.135,.25,26),m,0,.39,.14);add(new THREE.CylinderGeometry(.139,.137,.05,26),M(0x8c1230),0,.295,.14)}
  if(id==='crown'){const m=M(0xf2b632,.22,1);add(new THREE.CylinderGeometry(.135,.12,.07,24,1,true),Object.assign(m,{side:2}),0,.285,.14);for(let i=0;i<8;i++){const a=i/8*6.283;add(new THREE.ConeGeometry(.032,.09,4),m,Math.cos(a)*.13,.36,.14+Math.sin(a)*.13);add(new THREE.SphereGeometry(.017,8,6),M(i%2?0xc01030:0x1060c0,.1),Math.cos(a)*.137,.29,.14+Math.sin(a)*.137)}}
  pig.B.head.add(g);pig.hat=g;
}

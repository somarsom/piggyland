// A small physical model of a pig: a rough, jittery voice box and breath noise, driven through a moving snout.
import {rng,lerp} from './util.js';
const curve=(p,t)=>{for(let i=1;i<p.length;i++)if(t<=p[i][0]){const a=p[i-1],b=p[i],k=(t-a[0])/(b[0]-a[0]);return a.slice(1).map((v,j)=>lerp(v,b[j+1],k*k*(3-2*k)))}return p[p.length-1].slice(1)};
// dur seconds; env [time, loudness]; f0 [time, Hz]; form [time, F1, F2, F3]; breath 0 to 1; rough = uneven pulses; flap = soft palate rattle in Hz
export const CALLS={
  grunt:r=>({dur:.17+r()*.09,env:[[0,0],[.10,1],[.45,.75],[1,0]],f0:[[0,88],[.25,104],[1,62]],form:[[0,300,820,2100],[.4,410,980,2250],[1,290,760,2000]],breath:.42,rough:.20,flap:0}),
  oink:r=>({dur:.40+r()*.12,env:[[0,0],[.06,.7],[.25,.8],[.42,.35],[.55,1],[.78,.8],[1,0]],f0:[[0,78],[.35,96],[.5,150],[.68,210+r()*50],[1,105]],form:[[0,300,720,2000],[.4,360,860,2150],[.62,640,1550,2700],[1,380,1200,2400]],breath:.38,rough:.16,flap:26}),
  snort:r=>({dur:.34+r()*.16,env:[[0,0],[.15,.8],[.6,1],[.85,.6],[1,0]],f0:[[0,48],[1,60]],form:[[0,420,1050,2300],[.6,540,1350,2600],[1,430,1150,2300]],breath:.92,rough:.30,flap:31+r()*7}),
  squeal:r=>{const p=760+r()*160;return{dur:.62+r()*.22,env:[[0,0],[.05,.9],[.3,1],[.8,.8],[1,0]],f0:[[0,p*.7],[.16,p*1.35],[.5,p*1.55],[.8,p*1.2],[1,p*.6]],form:[[0,900,1900,3300],[.4,1250,2700,3900],[1,850,1900,3200]],breath:.22,rough:.045,flap:0,vib:.035,sub:.45}},
};
export function render(kind,seed,sr=44100){
  const r=rng(seed*7919+kind.length),c=CALLS[kind](r),n=Math.floor(c.dur*sr),o=new Float32Array(n);
  const S=[[0,0],[0,0],[0,0]],G=kind==='squeal'?[1,.62,.30]:[1,2.1,1.7],B=kind==='squeal'?[.12,.10,.10]:[.30,.20,.16],co=[[],[],[]];let ph=0,per=1,amp=1,odd=0,lp=0,peak=0,hp=0,px=0;
  for(let i=0;i<n;i++){const t=i/n;
    if(i%32===0){const F=curve(c.form,t);for(let k=0;k<3;k++){const R=Math.exp(-Math.PI*F[k]*B[k]/sr);co[k]=[2*R*Math.cos(2*Math.PI*F[k]/sr),-R*R,(1-R)*Math.sqrt(1-2*R*Math.cos(4*Math.PI*F[k]/sr)+R*R)]}}
    let f=curve(c.f0,t)[0];if(c.vib)f*=1+c.vib*Math.sin(i/sr*2*Math.PI*17);
    ph+=f/sr*per;if(ph>=1){ph-=1;odd^=1;per=1+(r()-.5)*2*c.rough;amp=1-r()*c.rough*1.8-(c.sub&&odd?c.sub*.5:0)}
    // the folds open slowly and snap shut: that snap is what makes it sound like flesh and not a synth
    const open=ph<.6?Math.sin(Math.PI*ph/.6*.5)**2:ph<.72?Math.cos(Math.PI*(ph-.6)/.24)**1:0,snap=ph>.6&&ph<.72?-1.5:0;
    const nz=r()*2-1;lp+=(nz-lp)*.55;const air=lp*(.35+.9*open)*c.breath*1.7;
    let x=((open-.35)+snap)*amp*(1-c.breath*.75)+air;
    if(c.flap){const w=(i/sr*c.flap*(1+.12*Math.sin(t*9)))%1;x*=.22+1.1*Math.exp(-w*4.2)}
    let y=0;for(let k=0;k<3;k++){const q=co[k][2]*x+co[k][0]*S[k][0]+co[k][1]*S[k][1];S[k][1]=S[k][0];S[k][0]=q;y+=q*G[k]}
    y*=curve(c.env,t)[0];hp=.985*(hp+y-px);px=y;o[i]=hp;peak=Math.max(peak,Math.abs(hp))}
  for(let i=0;i<n;i++)o[i]=Math.tanh(o[i]/peak*1.9)*.92;return o}

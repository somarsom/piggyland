// All surfaces are painted here at load, so the game ships without image files.
import * as THREE from 'three';
import {rng,lerp,clamp} from './util.js';
const cv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:true})]};
const rgb=(r,g,b,a=1)=>`rgba(${r|0},${g|0},${b|0},${a})`;
// draw f at every wrapped position so the tile has no seams
const wrap=(S,x,y,m,f)=>{for(const a of x<m?[0,S]:x>S-m?[0,-S]:[0])for(const b of y<m?[0,S]:y>S-m?[0,-S]:[0])f(x+a,y+b)};
function normalFrom(c,k){const S=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,S,H).data,o=new Uint8Array(S*H*4),L=(x,y)=>{const i=(((y+H)%H)*S+(x+S)%S)*4;return(d[i]+d[i+1]+d[i+2])/765};
  for(let y=0;y<H;y++)for(let x=0;x<S;x++){let a=(L(x-1,y)-L(x+1,y))*k,b=(L(x,y+1)-L(x,y-1))*k,l=Math.hypot(a,b,1),i=(y*S+x)*4;o[i]=(a/l*.5+.5)*255;o[i+1]=(b/l*.5+.5)*255;o[i+2]=(1/l*.5+.5)*255;o[i+3]=255}
  const t=new THREE.DataTexture(o,S,H);return fin(t)}
const fin=(t,s)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=8;if(s)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
const pair=(c,k)=>({map:fin(new THREE.CanvasTexture(c),1),normal:normalFrom(c,k)});
const S=512;
function blot(g,r,n,col,lo,hi,a){for(let i=0;i<n;i++){const x=r()*S,y=r()*S,R=lerp(lo,hi,r());wrap(S,x,y,R,(x,y)=>{const q=g.createRadialGradient(x,y,0,x,y,R),c=col(r);q.addColorStop(0,rgb(...c,a));q.addColorStop(1,rgb(...c,0));g.fillStyle=q;g.fillRect(x-R,y-R,R*2,R*2)})}}
function leaf(g,x,y,a,l,w,c){g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(l*.3,-w,l*.75,-w*.8,l,0);g.bezierCurveTo(l*.75,w*.8,l*.3,w,0,0);g.fill();g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(l*.95,0);g.stroke();g.restore()}
export function ground(){
  const o={};
  {const[c,g]=cv(S),r=rng(1);g.fillStyle='#39471f';g.fillRect(0,0,S,S);blot(g,r,60,()=>r()<.5?[74,84,38]:[34,44,18],30,90,.5);
    for(let i=0;i<15000;i++){const x=r()*S,y=r()*S,a=r()*6.28,l=6+r()*15,t=.55+r()*.75,d=r()<.1;g.strokeStyle=d?rgb(132*t,116*t,62*t,.8):rgb(78*t,98*t,38*t,.85);g.lineWidth=.8+r()*1.3;wrap(S,x,y,22,(x,y)=>{g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*.5+3,y+Math.sin(a)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()})}o.grass=pair(c,2.4)}
  {const[c,g]=cv(S),r=rng(2);g.fillStyle='#3b2a1a';g.fillRect(0,0,S,S);blot(g,r,50,()=>r()<.5?[70,50,30]:[30,21,13],30,90,.5);
    for(let i=0;i<1900;i++){const x=r()*S,y=r()*S,a=r()*6.28,l=12+r()*20,t=.5+r()*.8,k=r(),C=k<.5?[104,74,46]:k<.75?[128,94,54]:k<.9?[86,52,34]:[96,92,44];const s=rgb(C[0]*t,C[1]*t,C[2]*t);wrap(S,x,y,34,(x,y)=>leaf(g,x,y,a,l,l*.32,s))}
    for(let i=0;i<150;i++){const x=r()*S,y=r()*S,a=r()*6.28,l=20+r()*40;g.strokeStyle=rgb(60+r()*40,42+r()*24,28);g.lineWidth=1.5+r()*2;wrap(S,x,y,60,(x,y)=>{g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()})}o.litter=pair(c,2.6)}
  {const[c,g]=cv(S),r=rng(3);g.fillStyle='#6b5135';g.fillRect(0,0,S,S);blot(g,r,140,()=>r()<.5?[128,100,68]:[78,57,36],15,70,.45);
    for(let i=0;i<5000;i++){const x=r()*S,y=r()*S,t=r();g.fillStyle=t<.5?'rgba(40,28,16,.4)':'rgba(170,140,100,.35)';g.fillRect(x,y,1+r()*2,1+r()*2)}
    for(let i=0;i<260;i++){const x=r()*S,y=r()*S,R=2+r()*r()*9,t=90+r()*70,a=r()*3,e=.6+r()*.3;wrap(S,x,y,14,(x,y)=>{g.fillStyle='rgba(25,17,10,.5)';g.beginPath();g.ellipse(x+1.5,y+1.5,R,R*e,a,0,7);g.fill();g.fillStyle=rgb(t,t*.92,t*.8);g.beginPath();g.ellipse(x,y,R,R*e,a,0,7);g.fill()})}o.dirt=pair(c,2.2)}
  {const[c,g]=cv(S),r=rng(4);g.fillStyle='#6c6a64';g.fillRect(0,0,S,S);blot(g,r,240,()=>{const t=60+r()*90;return[t,t*.98,t*.92]},10,70,.45);
    for(let i=0;i<160;i++){let x=r()*S,y=r()*S,a=r()*6.28;g.lineWidth=.7+r()*2;g.strokeStyle='rgba(28,26,24,.28)';for(let k=0;k<9;k++){const X=x+Math.cos(a)*12,Y=y+Math.sin(a)*12,x0=x,y0=y;wrap(S,x,y,26,(u,v)=>{g.beginPath();g.moveTo(u,v);g.lineTo(u+X-x0,v+Y-y0);g.stroke()});x=(X+S)%S;y=(Y+S)%S;a+=(r()-.5)*1.3}}
    blot(g,r,40,()=>[72,84,44],10,34,.5);for(let i=0;i<9000;i++){const t=r()<.5?0:255;g.fillStyle=rgb(t,t,t,.10);g.fillRect(r()*S,r()*S,2,2)}o.rock=pair(c,3)}
  return o;
}
export function bark(kind){const[c,g]=cv(256,512),r=rng(kind.length);
  if(kind==='birch'){g.fillStyle='#cfc9bb';g.fillRect(0,0,256,512);for(let i=0;i<240;i++){g.fillStyle=rgb(180+r()*60,176+r()*56,160+r()*56,.5);g.fillRect(r()*256,r()*512,20+r()*90,1+r()*5)}for(let i=0;i<95;i++){g.fillStyle=rgb(38,32,28,.85);const w=8+r()*r()*80;g.beginPath();g.ellipse(r()*256,r()*512,w/2,1+r()*4,0,0,7);g.fill()}}
  else{const B=kind==='pine'?[94,60,42]:[84,68,52];g.fillStyle=rgb(B[0]*.32,B[1]*.32,B[2]*.32);g.fillRect(0,0,256,512);
    for(let i=0;i<620;i++){const x=r()*256,y=r()*512,w=5+r()*9,h=22+r()*66,t=.6+r()*.75;for(const X of[x,x-256])for(const Y of[y,y-512]){g.fillStyle=rgb(B[0]*t,B[1]*t,B[2]*t);g.beginPath();g.moveTo(X,Y);g.lineTo(X+w,Y+h*.15);g.lineTo(X+w*(.7+r()*.5),Y+h*.8);g.lineTo(X+w*.4,Y+h);g.lineTo(X-w*.2,Y+h*.6);g.fill()}}
    for(let i=0;i<60;i++){g.fillStyle=rgb(70,86,40,.25);g.beginPath();g.arc(r()*256,r()*512,4+r()*16,0,7);g.fill()}}
  return pair(c,3.4)}
// Leaf cards. Colour is bled into the clear pixels so edges never show a dark fringe.
export function foliage(kind){const T=256,[c,g]=cv(T),r=rng(kind.length*7+1),line=(x,y,X,Y,w)=>{g.strokeStyle='#4a3a24';g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};let avg=[70,92,36];
  if(kind==='oak'||kind==='bush'||kind==='birch'){const b=kind==='birch',n=b?120:kind==='bush'?135:150;avg=b?[128,134,52]:kind==='bush'?[58,84,38]:[76,98,36];
    for(let i=0;i<9;i++){const a=r()*6.28;line(128,128,128+Math.cos(a)*95,128+Math.sin(a)*95,2)}
    for(let i=0;i<n;i++){const a=r()*6.28,R=Math.sqrt(r())*102,l=b?13+r()*9:17+r()*15,t=.62+r()*.7,y=r()*.3;leaf(g,128+Math.cos(a)*R,128+Math.sin(a)*R,a+(r()-.5)*2,l,l*(b?.36:.30),rgb((avg[0]+y*60)*t,(avg[1]+y*20)*t,avg[2]*t))}}
  if(kind==='pine'){avg=[44,66,40];line(8,128,244,128,5);for(let k=0;k<13;k++){const x=16+k*17,s=k%2?1:-1,L=(1-k/15)*96;for(const q of[1,-1]){const X=x+L*.55,Y=128+q*L;line(x,128,X,Y,2);for(let i=0;i<34;i++){const t=i/34,px=lerp(x,X,t),py=lerp(128,Y,t),a=Math.atan2(Y-128,X-x)+(r()<.5?1:-1)*(.5+r()*.4),l=11+r()*9,v=.6+r()*.75;g.strokeStyle=rgb(46*v,72*v,38*v);g.lineWidth=1.8;g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);g.stroke()}}}}
  if(kind==='fern'){avg=[70,104,38];g.strokeStyle='#5c5a2c';g.lineWidth=3;g.beginPath();g.moveTo(0,128);g.lineTo(250,128);g.stroke();for(let i=0;i<30;i++){const x=10+i*8,L=Math.sin(Math.min(1,(i+4)/12)*1.57)*(1-i/31)*112+6;for(const q of[1,-1]){const t=.7+r()*.5;leaf(g,x,128,q*1.18,L,5.5,rgb(68*t,106*t,36*t));}}}
  if(kind==='corn'){avg=[96,122,44];line(128,250,128,20,7);for(let i=0;i<9;i++){const y=235-i*23,q=i%2?1:-1,t=.7+r()*.5;g.strokeStyle=rgb(92*t,124*t,42*t);g.lineWidth=11;g.lineCap='round';g.beginPath();g.moveTo(128,y);g.quadraticCurveTo(128+q*50,y-60,128+q*98,y-5);g.stroke();if(i>2&&i<6){g.fillStyle='#d9a72c';g.beginPath();g.ellipse(128+q*13,y-14,8,22,q*.25,0,7);g.fill()}}}
  const d=g.getImageData(0,0,T,T).data,o=new Uint8Array(d.length);for(let y=0;y<T;y++)for(let x=0;x<T;x++){const i=(y*T+x)*4,j=((T-1-y)*T+x)*4,a=d[i+3]/255;for(let k=0;k<3;k++)o[j+k]=lerp(avg[k]*.8,d[i+k],a>.2?1:0);o[j+3]=d[i+3]}
  const t=fin(new THREE.DataTexture(o,T,T),1);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t}
export function planks(base){const[c,g]=cv(256),r=rng(base[0]);for(let i=0;i<4;i++){const t=.75+r()*.45;g.fillStyle=rgb(base[0]*t,base[1]*t,base[2]*t);g.fillRect(i*64,0,64,256);for(let k=0;k<70;k++){const v=r()<.6?0:255;g.fillStyle=rgb(v,v,v,.09);g.fillRect(i*64+r()*62,r()*256-60,1+r()*2,40+r()*200)}g.fillStyle='rgba(10,6,3,.85)';g.fillRect(i*64,0,3,256);for(const y of[14,240]){g.beginPath();g.arc(i*64+32,y,2.5,0,7);g.fill()}}return pair(c,2.5)}
export function brick(){const[c,g]=cv(256),r=rng(5);g.fillStyle='#8d877b';g.fillRect(0,0,256,256);for(let y=0;y<8;y++)for(let x=-1;x<4;x++){const t=.7+r()*.5;g.fillStyle=rgb(150*t,66*t,46*t);g.fillRect(x*64+(y%2)*32+2,y*32+2,60,28)}for(let i=0;i<4000;i++){g.fillStyle=rgb(0,0,0,.12);g.fillRect(r()*256,r()*256,2,2)}return pair(c,2.5)}
export function straw(){const[c,g]=cv(256),r=rng(6);g.fillStyle='#5f4c2a';g.fillRect(0,0,256,256);for(let i=0;i<3500;i++){const t=.6+r()*.65,x=r()*256,y=r()*256,a=1.57+(r()-.5)*.9,l=18+r()*34;g.strokeStyle=rgb(186*t,160*t,104*t);g.lineWidth=1.4;for(const X of[x,x-256])for(const Y of[y,y-256]){g.beginPath();g.moveTo(X,Y);g.lineTo(X+Math.cos(a)*l,Y+Math.sin(a)*l);g.stroke()}}return pair(c,3)}
// plain surfaces for the city: stucco, asphalt, concrete, shingles, paving
export function grain(base,v,o={}){const N=256,[c,g]=cv(N),r=rng(base[0]+v);g.fillStyle=rgb(...base);g.fillRect(0,0,N,N);for(let i=0;i<9000;i++){const t=(r()-.5)*2*v;g.fillStyle=t>0?rgb(255,255,255,t):rgb(0,0,0,-t);g.fillRect(r()*N,r()*N,1+r()*2.5,1+r()*2.5)}
  for(let i=0;i<14;i++){const x=r()*N,y=r()*N,R=30+r()*60,q=g.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,rgb(0,0,0,v*.35));q.addColorStop(1,rgb(0,0,0,0));g.fillStyle=q;g.fillRect(0,0,N,N)}
  if(o.joint){g.strokeStyle=rgb(0,0,0,.38);g.lineWidth=2;for(let i=0;i<o.joint;i++){g.strokeRect(i*N/o.joint,-9,N,N+18);g.strokeRect(-9,i*N/o.joint,N+18,N)}}
  if(o.shingle)for(let y=0;y<8;y++)for(let x=-1;x<8;x++){const t=.75+r()*.45;g.fillStyle=rgb(base[0]*t,base[1]*t,base[2]*t);g.fillRect(x*32+(y%2)*16+1,y*32+1,30,30);g.fillStyle=rgb(0,0,0,.45);g.fillRect(x*32+(y%2)*16,y*32+28,32,4)}
  if(o.brick)for(let y=0;y<16;y++)for(let x=-1;x<8;x++){const t=.8+r()*.4;g.fillStyle=rgb(base[0]*t,base[1]*t,base[2]*t);g.fillRect(x*32+(y%2)*16+1,y*16+1,30,14)}
  return pair(c,o.k||1.2)}
export function sign(lines,bg='#6b4a2b',fg='#f7ead0',w=512,h=256){const[c,g]=cv(w,h);g.fillStyle=bg;g.fillRect(0,0,w,h);const r=rng(9);for(let i=0;i<90;i++){g.fillStyle=rgb(0,0,0,.08);g.fillRect(0,r()*h,w,1+r()*3)}g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';lines.forEach((l,i)=>{let s=h/(lines.length+.7)*(i?.62:.85);do{g.font=`800 ${s}px "Alfa Slab One",Rockwell,Georgia,serif`;s*=.94}while(g.measureText(l).width>w*.9);g.fillText(l,w/2,h*(i+.75)/(lines.length+.5))});const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}

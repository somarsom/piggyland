// The heads-up display: minimap, bars, dialogue, prompts, menus. Text only ever goes in as text.
import {PLACES as P,HALF,clamp,TRAILS,ROAD} from './util.js';
import {height} from './world.js';
import {CX,plan,PLACES as CP,NORTH} from './city.js';
import {sfx} from './audio.js';
const $=i=>document.getElementById(i);
let MAP;const CV=[CX-150,-240,500,500];let CMAP; // the city map covers this square
export function paintMap(mask,n){const S=768,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),d=g.createImageData(S,S);
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=(i+.5)/S*2*HALF-HALF,z=(j+.5)/S*2*HALF-HALF,h=height(x,z),k=((j*n/S|0)*n+(i*n/S|0))*4,sh=clamp(1+(height(x-2,z-2)-height(x+2,z+2))*.10,.5,1.5);let q=mask[k+2]/255;
    let C=[116-54*q,138-46*q,66-22*q];const r=mask[k]/255;C=C.map((v,m)=>v+([206,176,124][m]-v)*r);if(mask[k+3]>100)C=[150,108,60];if(h>30){const t=clamp((h-30)/35);C=C.map((v,m)=>v+([172,172,166][m]-v)*t)}if(h<0)C=[52,104+h*4,132+h*5];const f=(j*S+i)*4;for(let m=0;m<3;m++)d.data[f+m]=C[m]*(h<0?1:sh);d.data[f+3]=255}
  g.putImageData(d,0,0);MAP=c}
export function paintCity(){const S=1000,k=S/CV[2],c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),X=x=>(x+CX-CV[0])*k,Z=z=>(z-CV[1])*k,C={road:'#aebaca',mall:'#e6cfb4',rail:'#b9b1a2',bld:'#d9d7d2',shop:'#f0d9b0',home:'#ff9c94',water:'#74c4dc'};g.fillStyle='#8fb06c';g.fillRect(0,0,S,S);g.fillStyle='#cfd8bb';g.fillRect(X(-128),Z(-160),S,320*k);
  for(const t of['mall','rail','road','water','bld','shop','home'])for(const[q,a,b,e,f]of plan)if(q===t){g.fillStyle=C[t];g.fillRect(X(a),Z(b),(e-a)*k,(f-b)*k);if(t==='bld'||t==='home'||t==='shop'){g.strokeStyle='#8c8a86';g.lineWidth=1.4;g.strokeRect(X(a),Z(b),(e-a)*k,(f-b)*k)}}CMAP=c}
const PIN={mission:'#ffd23f',go:'#ffd23f',wolf:'#ff4632',gold:'#ffe58a',food:'#ffffff'};
function dot(g,x,y,r,c,s=1){g.fillStyle='rgba(20,12,8,.85)';g.beginPath();g.arc(x,y,(r+1.6)*s,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(x,y,r*s,0,7);g.fill()}
const arrow=(g,x,y,a,s)=>{g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,-9*s);g.lineTo(6.5*s,8*s);g.lineTo(0,4*s);g.lineTo(-6.5*s,8*s);g.closePath();g.fillStyle='#ff9c94';g.strokeStyle='#2a1210';g.lineWidth=2.4*s;g.stroke();g.fill();g.restore()};
export function minimap(G){const c=$('mini'),r=Math.min(2,devicePixelRatio||1),S=c.clientWidth;if(!S)return;if(c.width!==S*r)c.width=c.height=S*r;const g=c.getContext('2d'),m=S/2,sc=G.pl.v>6?1.35:1.75,a=G.cam.yaw;
  g.setTransform(r,0,0,r,0,0);g.save();g.beginPath();g.arc(m,m,m,0,7);g.clip();g.fillStyle='#3d5a68';g.fillRect(0,0,S,S);g.translate(m,m);g.rotate(a+Math.PI);g.scale(sc,sc);const k=2*HALF,city=G.zone==='city';if(city)g.drawImage(CMAP,CV[0]-G.pl.p.x,CV[1]-G.pl.p.z,CV[2],CV[3]);else g.drawImage(MAP,-HALF-G.pl.p.x,-HALF-G.pl.p.z,k,k);g.restore();
  const pr=(x,z)=>{const dx=x-G.pl.p.x,dz=z-G.pl.p.z,b=a+Math.PI,X=(dx*Math.cos(b)-dz*Math.sin(b))*sc,Y=(dx*Math.sin(b)+dz*Math.cos(b))*sc,l=Math.hypot(X,Y),R=m-9;return l>R?[m+X/l*R,m+Y/l*R,1]:[m+X,m+Y,0]};
  for(const b of G.blips()){const[x,y,o]=pr(b.x,b.z);if(o&&!b.keep)continue;if(b.r&&!o){g.fillStyle='rgba(255,210,63,.28)';g.beginPath();g.arc(x,y,b.r*sc,0,7);g.fill()}dot(g,x,y,b.big?6:3.4,b.c);if(b.t){g.fillStyle='#2a1210';g.font='800 9px Barlow,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(b.t,x,y+.5)}}
  arrow(g,m,m,Math.PI-G.pl.yaw+a+Math.PI,1);const[nx,ny]=G.zone==='city'?pr(G.pl.p.x+NORTH[0]*9999,G.pl.p.z+NORTH[1]*9999):pr(G.pl.p.x,G.pl.p.z-9999);dot(g,nx,ny,7,'#fff');g.fillStyle='#2a1210';g.font='800 10px Barlow,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('N',nx,ny+.5)}
export function bigmap(G){const c=$('bigc'),r=Math.min(2,devicePixelRatio||1),S=c.clientWidth;c.width=c.height=S*r;const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);const city=G.zone==='city',V=city?235:270,ox=city?CX+100:0,oz=city?-10:0,X=x=>(x-ox+V)/(2*V)*S,Z=z=>(z-oz+V)/(2*V)*S,k=768/(2*HALF);if(city){const q=1000/CV[2];g.fillStyle='#8fb06c';g.fillRect(0,0,S,S);g.drawImage(CMAP,(ox-V-CV[0])*q,(oz-V-CV[1])*q,2*V*q,2*V*q,0,0,S,S)}else g.drawImage(MAP,(HALF-V)*k,(HALF-V)*k,2*V*k,2*V*k,0,0,S,S);
  g.textAlign='center';g.lineJoin='round';for(const q of city?CP.map(([name,x,z])=>({name,x:x+CX,z})):Object.values(P)){g.font=`700 ${S<500?12:15}px Barlow,sans-serif`;g.lineWidth=4;g.strokeStyle='rgba(20,14,8,.8)';const w=g.measureText(q.name).width/2+5,x=clamp(X(q.x),w,S-w);g.strokeText(q.name,x,Z(q.z)-13);g.fillStyle='#fff';g.fillText(q.name,x,Z(q.z)-13)}
  for(const b of G.blips())dot(g,X(b.x),Z(b.z),b.big?6:3,b.c);arrow(g,X(G.pl.p.x),Z(G.pl.p.z),Math.PI-G.pl.yaw,1.2)}
const set=(i,t)=>{const e=$(i);if(e.textContent!==t)e.textContent=t},show=(i,b)=>{const e=$(i);if(e.hidden===!!b)e.hidden=!b};
export const ui={$,set,show,
  bar(i,v){$(i).style.width=clamp(v,0,100).toFixed(1)+'%'},
  stars(n){[...$('stars').children].forEach((s,i)=>s.classList.toggle('on',i<n));show('stars',n>0)},
  tip(t,s=7){set('tipt',t);show('tip',1);clearTimeout(this.tt);this.tt=setTimeout(()=>show('tip',0),s*1000)},
  sub(who,t,s){set('subw',who?who+':':'');set('subt',t);show('sub',1);clearTimeout(this.st);this.st=setTimeout(()=>show('sub',0),(s||Math.max(2.6,t.length*.065))*1000)},
  flash(t){const e=$('flash');e.textContent=t;e.hidden=false;e.style.animation='none';e.offsetWidth;e.style.animation='';clearTimeout(this.ft);this.ft=setTimeout(()=>e.hidden=true,900)},
  big(kind,a,b,s=5){const e=$('big');e.className=kind;set('biga',a);set('bigb',b||'');show('big',1);clearTimeout(this.bt);this.bt=setTimeout(()=>show('big',0),s*1000)},
  prompt(k,t){if(!t)return show('prompt',0);set('pk',k);set('pt',t);show('prompt',1)},
  // one speaker, a list of lines, then optional choices [label, fn]
  talk(who,lines,choices,done){this.t={who,lines:[...lines],choices,done};show('sub',0);show('talk',1);set('tw',who);this.next()},
  next(){const t=this.t;if(!t)return;if(t.open)return;if(!t.lines.length){this.close();t.done?.();return}
    const l=t.lines.shift();set('tt',l);t.babble?.(l);const last=!t.lines.length&&t.choices,box=$('tc');box.replaceChildren();if(last){t.open=true;t.choices.forEach(([n,f],i)=>this.btn(box,`${i+1}  ${n}`,()=>{this.close();f()}))}else this.btn(box,'Continue',()=>this.next())},
  btn(box,n,f){const b=document.createElement('button');b.textContent=n;b.onclick=e=>{e.stopPropagation();sfx.blip();f()};box.append(b)},
  pick(i){$('tc').children[i]?.click()},close(){this.t=null;show('talk',0)},
};
export {PIN};

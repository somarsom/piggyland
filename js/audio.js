// Every sound is synthesised, from oinks to the howl.
import {CALLS,render} from './voice.js';
let A=null,out,noiseB,bed={},drumT=0,beat=0,birdT=0,vol=.8;
export function start(){if(A){A.resume?.();return}try{A=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
  const c=A.createDynamicsCompressor();c.connect(A.destination);out=A.createGain();out.gain.value=vol;out.connect(c);
  noiseB=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const loop=(type,f,q)=>{const s=A.createBufferSource();s.buffer=noiseB;s.loop=true;const b=A.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=A.createGain();g.gain.value=0;s.connect(b).connect(g).connect(out);s.start();return g.gain};
  bed={wind:loop('lowpass',420,.4),water:loop('bandpass',900,.5),cricket:loop('bandpass',4600,28)};voices()}
export const setVol=v=>{vol=v;if(out)out.gain.value=v};
export const suspend=b=>A&&(b?A.suspend():A.resume());
const env=(g,t,a,p,d)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+a+d)};
function osc(type,f0,f1,dur,p,{at=0,a=.01,lp,dest}={}){if(!A)return;const t=A.currentTime+at,o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);env(g,t,a,p,dur);let n=o;if(lp){const b=A.createBiquadFilter();b.type='lowpass';b.frequency.value=lp;n=o.connect(b)}n.connect(g).connect(dest||out);o.start(t);o.stop(t+dur+a+.05)}
function puff(type,f,q,dur,p,{at=0,a=.005,f1}={}){if(!A)return;const t=A.currentTime+at,s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();s.buffer=noiseB;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f1)b.frequency.exponentialRampToValueAtTime(f1,t+dur);env(g,t,a,p,dur);s.connect(b).connect(g).connect(out);s.start(t,Math.random()*1.5);s.stop(t+dur+a+.05)}
// pig voices: several takes of each call, so no two oinks in a row are the same
let takes={},room,lastT={},deep=1;
export const setFat=f=>{deep=1.10-f*.22};
function voices(){for(const k in CALLS)takes[k]=[1,2,3,4,5].map(i=>{const d=render(k,i,A.sampleRate),b=A.createBuffer(1,d.length,A.sampleRate);b.copyToChannel(d,0);return b});
  const L=A.sampleRate*.55|0,b=A.createBuffer(2,L,A.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/L*7)*(i<L*.02?0:1)}room=A.createConvolver();room.buffer=b;const g=A.createGain();g.gain.value=.22;room.connect(g).connect(out)}
export function pig(call,{rate=1,vol=.5,at=0,pan=0}={}){if(!A||!room)return;let i;do i=Math.random()*5|0;while(i===lastT[call]);lastT[call]=i;const s=A.createBufferSource(),g=A.createGain(),p=A.createStereoPanner();s.buffer=takes[call][i];s.playbackRate.value=rate*(.95+Math.random()*.1);g.gain.value=vol;p.pan.value=pan;s.connect(g).connect(p);p.connect(out);p.connect(room);s.start(A.currentTime+at)}
// pitch 1 is an ordinary pig; softened so small pigs do not turn into chipmunks
export function oink(pitch=1,p=.4,at=0,long=.22,own=true){pig(long<.15?(Math.random()<.8?'grunt':'snort'):Math.random()<.65?'oink':'snort',{rate:Math.pow(pitch,.65)*(own?deep:1),vol:Math.min(1,p*1.5),at})}
export const sfx={
  crunch(){for(let i=0;i<4;i++)puff('bandpass',1500+Math.random()*1800,1.5,.06,.38,{at:i*.13})},slurp(){puff('bandpass',500,4,.35,.4,{f1:2600})},dig(){for(let i=0;i<4;i++)puff('lowpass',900,1,.12,.6,{at:i*.16})},
  step(k,p=1){k==='water'?puff('bandpass',700,1,.18,.16*p,{f1:300}):k==='mud'?puff('lowpass',500,3,.14,.35*p,{f1:180}):k==='dirt'?puff('lowpass',380,1,.07,.34*p):puff('bandpass',1100+Math.random()*500,.8,.08,.085*p)},
  splash(){puff('bandpass',1200,.7,.6,.55,{f1:300})},thud(){osc('sine',130,38,.25,.8);puff('lowpass',700,1,.16,.6)},hurt(){pig('squeal',{rate:deep,vol:.75})},squeal(){pig('squeal',{rate:deep*1.08,vol:.45})},munch(){pig('grunt',{rate:deep,vol:.35,at:.2});pig('grunt',{rate:deep*.94,vol:.3,at:.52})},yelp(){osc('sawtooth',900,1350,.18,.2,{lp:3000});osc('sawtooth',1300,500,.5,.2,{lp:3000,at:.18})},
  growl(){if(!A)return;for(let i=0;i<9;i++)osc('sawtooth',68+Math.random()*18,50,.12,.24,{at:i*.07,lp:420})},roar(){for(let i=0;i<14;i++)osc('sawtooth',95-i*2+Math.random()*14,45,.16,.36,{at:i*.07,lp:650});puff('lowpass',600,1,1,.5,{a:.1})},
  howl(){osc('triangle',330,560,.5,.16,{a:.2});osc('triangle',560,400,1.5,.16,{at:.6,a:.05});osc('sine',1120,800,1.4,.03,{at:.6})},bark(){osc('sawtooth',340,170,.13,.4,{lp:1400});puff('bandpass',900,1,.1,.3);osc('sawtooth',360,170,.13,.4,{lp:1400,at:.24})},shout(){osc('sawtooth',210,150,.3,.25,{lp:900});osc('sawtooth',250,130,.45,.25,{lp:900,at:.34})},
  coin(){osc('sine',880,880,.1,.25);osc('sine',1318,1318,.35,.25,{at:.09})},gold(){[784,988,1175,1568].forEach((f,i)=>osc('triangle',f,f,.4,.2,{at:i*.09}))},horn(){for(const f of[392,494])osc('sawtooth',f,f,.42,.16,{lp:2200})},gasp(){puff('bandpass',900,2,.3,.25,{f1:1900,a:.08})},bus(){puff('lowpass',300,1,1.4,.6,{a:.3});puff('highpass',3000,1,.5,.18,{at:1.1})},train(k){for(const at of[0,.9,1.5])for(const f of[311,370,466,554])osc('sawtooth',f,f,at===.9?.35:.7,.06*k,{at,a:.05,lp:1800});puff('lowpass',240,1,9,.7*k,{a:3})},
  blip(){osc('triangle',520,700,.06,.14)},check(){osc('triangle',660,990,.18,.3)},
  passed(){const t=[[0,[262,330,392]],[.22,[262,330,392]],[.36,[349,440,523]],[.72,[392,494,587]],[1.08,[523,659,784,1047]]];for(const[a,c]of t)for(const f of c){osc('sawtooth',f,f,a>1?1.6:.3,.10,{at:a,lp:2600});osc('triangle',f/2,f/2,a>1?1.6:.3,.13,{at:a})}[0,.36,.72,1.08].forEach(a=>osc('sine',110,42,.3,.7,{at:a}))},
  failed(){[220,208,196,147].forEach((f,i)=>osc('sawtooth',f,f*.97,i>2?1.6:.45,.2,{at:i*.4,lp:900}));osc('sine',70,34,2,.6,{at:1.2})},whoosh(){puff('bandpass',400,1,.3,.35,{f1:1600})},
};
export function ambience(dt,{night,water,wind,heat}){if(!A||A.state!=='running')return;const k=(p,v)=>p&&p.setTargetAtTime(v,A.currentTime,.4);k(bed.wind,.05+wind*.07);k(bed.water,water*.12);k(bed.cricket,night*.10*(Math.sin(A.currentTime*19)>0?1:.25));
  birdT-=dt;if(birdT<0&&night<.5){birdT=.8+Math.random()*4;const b=2200+Math.random()*2400,n=2+Math.random()*5|0,p=.012+Math.random()*.03;for(let i=0;i<n;i++)osc('sine',b*(1+Math.random()*.25),b*(.8+Math.random()*.5),.07+Math.random()*.08,p,{at:i*.12})}else if(birdT<0){birdT=5+Math.random()*9;osc('sine',420,390,.35,.05);osc('sine',400,360,.6,.05,{at:.6})}
  // the hunted music: drums and a low riff that thicken with every star
  if(heat){drumT-=dt;if(drumT<0){const s=.17-.006*heat;drumT+=s;if(drumT<-.5)drumT=0;const b=beat++%16;if(b%4===0||b===10)osc('sine',125,40,.22,.65);if(b%8===4)puff('bandpass',1500,.8,.12,.36);if(b%2===0)puff('highpass',6000,1,.035,.09);const r=[55,55,0,65,55,0,82,73,55,55,0,65,98,0,87,73][b];if(r)osc('sawtooth',r,r,.15,.20,{lp:380+heat*170});if(heat>2&&b%4===2)osc('square',r?r*4:220,220,.1,.05,{lp:1400})}}else{drumT=0;beat=0}}

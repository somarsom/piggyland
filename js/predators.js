// Things that would like some bacon. Wander, notice, chase, bite, get rammed, run home.
import * as THREE from 'three';
import {spawn} from './animals.js';
import {height,normal,collide,surface} from './world.js';
import {clamp,smooth,angDiff,PLACES as P} from './util.js';
import {sfx} from './audio.js';
export const KIND={wolf:{name:'Wolf',see:27,run:7.7,walk:1.4,dmg:12,hp:45,reach:1.75,r:.4,hide:'a wolf'},bear:{name:'Bear',see:22,run:7.2,walk:1.1,dmg:28,hp:130,reach:2.5,r:.8,hide:'a bear'},dog:{name:'Farm dog',see:23,run:7.4,walk:1.5,dmg:7,hp:32,reach:1.6,r:.35,hide:'the farm dog'},officer:{name:'Animal control',see:30,run:6.3,walk:1.5,dmg:20,hp:60,reach:2.4,r:.4},farmer:{name:'Farmer Giles',see:24,run:5.7,walk:1.1,dmg:16,hp:80,reach:2.1,r:.4,hide:'the farmer'}};
const nv=new THREE.Vector3();
export class Predator{
  constructor(scene,kind,x,z,o={}){this.kind=kind;this.k={...KIND[kind],...o.k};this.home={x,z};this.range=o.range??14;this.rig=o.rig||spawn(kind,{size:o.size??(kind==='dog'?.82:kind==='wolf'?1.08:1),tone:o.tone});this.p=new THREE.Vector3(x,height(x,z),z);this.yaw=Math.random()*6.28;this.scene=scene;scene.add(this.rig.g);this.hp=this.k.hp;this.state='roam';this.aware=0;this.v=0;this.t=Math.random()*4;this.cool=0;this.bite=0;this.lost=0;this.side=0;this.goal={x,z};this.temp=o.temp;this.boss=o.boss;if(o.hunt){this.state='chase';this.aware=1}this.rig.place(x,this.p.y,z,this.yaw,normal(x,z,nv),9);this.rig.update(.02,{})}
  gone(){this.rig.g.removeFromParent();this.dead=true}
  hit(d,dx,dz){this.hp-=d;this.state='down';this.t=this.boss?1.6:2.6;this.kx=dx*9;this.kz=dz*9;this.bite=0;sfx.thud();this.kind==='bear'?sfx.roar():this.kind==='farmer'||this.kind==='officer'?sfx.shout():sfx.yelp()}
  update(dt,G){const k=this.k,pl=G.pl,dx=pl.p.x-this.p.x,dz=pl.p.z-this.p.z,d=Math.hypot(dx,dz);
    const far=d>95&&this.state==='roam';this.rig.g.visible=d<150;if(far&&!this.temp)return;
    this.cool-=dt;const farm=this.kind==='dog'||this.kind==='farmer';
    let see=k.see*(pl.sneak?.5:1)*(pl.mud>.55?.62:1)*(pl.hidden?.12:1)*(pl.v>6?1.25:1)*(this.kind==='wolf'?1+.3*G.night:1);
    if(this.state!=='chase'&&Math.abs(angDiff(this.yaw,Math.atan2(dx,dz)))>1.7)see*=.45;
    const safe=G.safe||pl.dead||G.mode==='talk'||(farm&&!G.onFarm&&this.state!=='chase')||(farm&&this.state!=='chase'&&!G.thief);
    let want=0,ty=this.yaw,pant=false;
    if(this.state==='down'){this.t-=dt;this.p.x+=this.kx*dt;this.p.z+=this.kz*dt;this.kx*=1-4*dt;this.kz*=1-4*dt;if(this.t<0){if(this.hp<=0){this.state='flee';this.t=this.temp?7:11;G.beaten(this)}else{this.state='chase';this.lost=0}}}
    else if(this.state==='flee'){this.t-=dt;want=k.run;ty=Math.atan2(-dx,-dz);if(this.t<0){if(this.temp)return this.gone();this.hp=k.hp;this.state='back';this.aware=0}}
    else if(this.state==='chase'){
      want=k.run*(this.boss?1.04:1);ty=Math.atan2(dx,dz);pant=true;this.lost=(d>see*1.7||pl.hidden&&d>4)?this.lost+dt:Math.max(0,this.lost-dt*2);if(safe)this.lost+=dt*5;
      if(farm&&Math.hypot(this.p.x-P.farm.x,this.p.z-P.farm.z)>85)this.lost=9;
      if(this.lost>5){this.state='back';this.aware=0;this.lost=0;G.escaped(this)}
      if(d<k.reach*.8)want=0;
      if(d<k.reach&&this.cool<0&&!safe){this.cool=this.boss?1.15:1.5;this.bite=.42;this.struck=false;this.kind==='bear'?sfx.roar():this.kind==='dog'?sfx.bark():this.kind==='wolf'?sfx.growl():sfx.whoosh()}
      if(this.bite>0){this.bite-=dt;if(this.bite<.2&&!this.struck){this.struck=true;if(d<k.reach*1.25)G.hurt(k.dmg,this)}}}
    else{ // roam or back
      if(!safe&&d<see){this.aware+=dt*(1.7-d/see)*.85;if(this.aware>.3)ty=Math.atan2(dx,dz);if(this.aware>=1){this.state='chase';this.lost=0;G.spotted(this);this.kind==='wolf'?sfx.howl():this.kind==='bear'?sfx.roar():this.kind==='dog'?sfx.bark():sfx.shout()}}else this.aware=Math.max(0,this.aware-dt*.35);
      if(this.aware<.3){const gx=this.goal.x-this.p.x,gz=this.goal.z-this.p.z,g=Math.hypot(gx,gz);if(this.state==='back'&&g<4)this.state='roam';if(g<1.2||this.t<-14){this.t-=dt;if(this.t<0){this.t=2+Math.random()*5;const a=Math.random()*6.28,r=Math.random()*this.range;this.goal={x:this.home.x+Math.cos(a)*r,z:this.home.z+Math.sin(a)*r}}}else{this.t-=dt*.5;ty=Math.atan2(gx,gz);want=this.state==='back'?k.run*.55:k.walk}}}
    if(this.kind==='officer'&&this.state==='back'&&d>26)return this.gone();
    // steer round whatever is in the way
    if(this.side){ty+=this.side*1.1;this.st-=dt;if(this.st<0)this.side=0}
    this.yaw+=clamp(angDiff(this.yaw,ty),-1,1)*Math.min(1,dt*(want>3?6.5:3.5));this.v+=(want-this.v)*Math.min(1,dt*(want>this.v?2.6:6));
    const ox=this.p.x,oz=this.p.z,nx=ox+Math.sin(this.yaw)*this.v*dt,nz=oz+Math.cos(this.yaw)*this.v*dt;
    if(height(nx,nz)>-.35){this.p.x=nx;this.p.z=nz}else{this.v=0;if(this.state==='chase')this.lost+=dt*1.2}
    collide(this.p,k.r);if(want>1&&!this.side&&Math.hypot(this.p.x-ox,this.p.z-oz)<this.v*dt*.55&&this.v>1){this.side=Math.random()<.5?1:-1;this.st=.55}
    for(const q of G.preds)if(q!==this){const ex=this.p.x-q.p.x,ez=this.p.z-q.p.z,e=Math.hypot(ex,ez),R=k.r+q.k.r+.35;if(e<R&&e>.01){this.p.x+=ex/e*(R-e)*.5;this.p.z+=ez/e*(R-e)*.5}}
    this.p.y=Math.max(height(this.p.x,this.p.z),-.45);this.rig.place(this.p.x,this.p.y,this.p.z,this.yaw,normal(this.p.x,this.p.z,nv,1),dt);
    if(d<110)this.rig.update(dt,{speed:this.state==='down'?0:this.v,down:this.state==='down',kick:1,bite:this.bite>0?Math.sin((1-this.bite/.42)*Math.PI):0,pant,angry:this.state==='chase',look:this.aware>.3?angDiff(this.yaw,Math.atan2(dx,dz)):0,eating:false})}
}

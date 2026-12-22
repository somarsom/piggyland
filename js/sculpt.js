// Digital clay. Animals are blobs blended by a signed distance field, turned into one smooth mesh
// (surface nets) and skinned to bones automatically, by how near each blob is.
import * as THREE from 'three';
import {clamp,lerp,rng} from './util.js';

function ready(parts){
  const out=[];
  for(const p of parts){out.push(p);
    if(p.m){const f=a=>[-a[0],a[1],a[2]],q={...p};if(p.c)q.c=f(p.c);if(p.a)q.a=f(p.a);if(p.e)q.e=f(p.e);if(p.ry)q.ry=-p.ry;if(p.rz)q.rz=-p.rz;q.b=p.b.replace(/L$/,'R');out.push(q)}}
  for(const p of out)if(p.c){const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p.rx||0,p.ry||0,p.rz||0)).transpose();p.M=m.elements}
  return out;
}
function dist(p,x,y,z){
  if(p.c){let a=x-p.c[0],b=y-p.c[1],c=z-p.c[2];const M=p.M;
    const X=M[0]*a+M[4]*b+M[8]*c,Y=M[1]*a+M[5]*b+M[9]*c,Z=M[2]*a+M[6]*b+M[10]*c,r=p.r;
    const k0=Math.hypot(X/r[0],Y/r[1],Z/r[2]),k1=Math.hypot(X/r[0]**2,Y/r[1]**2,Z/r[2]**2);return k1<1e-9?-Math.min(...r):k0*(k0-1)/k1}
  const a=p.a,b=p.e,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],t=clamp(((x-a[0])*dx+(y-a[1])*dy+(z-a[2])*dz)/(dx*dx+dy*dy+dz*dz));
  return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t,z-a[2]-dz*t)-lerp(p.r[0],p.r[1],t);
}
const CC=[0,0,0];
function field(ps,x,y,z,wantColor){
  let d=1e9;
  for(const p of ps){const q=dist(p,x,y,z),k=p.k??.08;
    if(p.sub){const h=clamp(.5-.5*(d+q)/k);d=lerp(d,-q,h)+k*h*(1-h);if(wantColor){const t=clamp(1-(q)/.012);for(let i=0;i<3;i++)CC[i]=lerp(CC[i],p.col[i],t)}}
    else{const h=clamp(.5+.5*(d-q)/k);d=lerp(d,q,h)-k*h*(1-h);if(wantColor&&p.col)for(let i=0;i<3;i++)CC[i]=lerp(CC[i],p.col[i],h)}}
  return d;
}
export function sculpt(def){
  const ps=ready(def.parts),{lo,hi,cell}=def,n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/cell)+1),[nx,ny,nz]=n;
  const F=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  // test blocks first, and only fill in the ones near the surface
  const S=4,lim=S*cell*1.9;for(let K=0;K<nz;K+=S)for(let J=0;J<ny;J+=S)for(let I=0;I<nx;I+=S){const o=(S-1)/2,c=field(ps,lo[0]+(I+o)*cell,lo[1]+(J+o)*cell,lo[2]+(K+o)*cell),far=Math.abs(c)>lim;
    for(let k=K;k<Math.min(nz,K+S);k++)for(let j=J;j<Math.min(ny,J+S);j++)for(let i=I;i<Math.min(nx,I+S);i++)F[id(i,j,k)]=far?c:field(ps,lo[0]+i*cell,lo[1]+j*cell,lo[2]+k*cell)}
  const V=new Int32Array(F.length).fill(-1),pos=[],idx=[];
  const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const v=[];let s=0;for(let c=0;c<8;c++){const f=F[id(i+(c&1),j+(c>>1&1),k+(c>>2))];v.push(f);if(f<0)s++}
    if(!s||s===8)continue;
    let x=0,y=0,z=0,m=0;for(const[a,b]of E)if(v[a]<0!==v[b]<0){const t=v[a]/(v[a]-v[b]);x+=lerp(a&1,b&1,t);y+=lerp(a>>1&1,b>>1&1,t);z+=lerp(a>>2,b>>2,t);m++}
    V[id(i,j,k)]=pos.length/3;pos.push(lo[0]+(i+x/m)*cell,lo[1]+(j+y/m)*cell,lo[2]+(k+z/m)*cell);
  }
  const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?idx.push(a,b,c,a,c,d):idx.push(a,c,b,a,d,c)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=F[id(i,j,k)]<0;
    if(s!==F[id(i+1,j,k)]<0)quad(V[id(i,j-1,k-1)],V[id(i,j,k-1)],V[id(i,j,k)],V[id(i,j-1,k)],s);
    if(s!==F[id(i,j+1,k)]<0)quad(V[id(i-1,j,k-1)],V[id(i-1,j,k)],V[id(i,j,k)],V[id(i,j,k-1)],s);
    if(s!==F[id(i,j,k+1)]<0)quad(V[id(i-1,j-1,k)],V[id(i,j-1,k)],V[id(i,j,k)],V[id(i-1,j,k)],s)}
  const N=pos.length/3,nor=[],col=[],si=[],sw=[],names=Object.keys(def.bones),e=.004,sharp=def.sharp??.055;
  for(let v=0;v<N;v++){let x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2],gx,gy,gz;
    for(let it=0;it<2;it++){const d=field(ps,x,y,z);gx=field(ps,x+e,y,z)-field(ps,x-e,y,z);gy=field(ps,x,y+e,z)-field(ps,x,y-e,z);gz=field(ps,x,y,z+e)-field(ps,x,y,z-e);
      const l=Math.hypot(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;if(!it){const q=clamp(d,-cell/2,cell/2);x-=gx*q;y-=gy*q;z-=gz*q}}
    pos[v*3]=x;pos[v*3+1]=y;pos[v*3+2]=z;nor.push(gx,gy,gz);
    CC[0]=CC[1]=CC[2]=1;field(ps,x,y,z,true);const c=def.tint?def.tint(x,y,z,CC,gx,gy,gz):CC;col.push(c[0],c[1],c[2]);
    const w={};for(const p of ps)if(!p.sub)w[p.b]=Math.max(w[p.b]||0,Math.exp(-dist(p,x,y,z)/sharp));
    const t=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4);while(t.length<4)t.push([names[0],0]);
    const s=t.reduce((a,b)=>a+b[1],0)||1;for(const[b,q]of t){si.push(names.indexOf(b));sw.push(q/s)}}
  // rigid extras (ears, tail, claws) join the same mesh
  for(const x of def.extras||[]){let g=x.geo.index?x.geo.toNonIndexed():x.geo;if(!g.attributes.normal)g.computeVertexNormals();
    const o=pos.length/3,P=g.attributes.position,Q=g.attributes.normal,b=names.indexOf(x.b);
    for(let i=0;i<P.count;i++){pos.push(P.getX(i),P.getY(i),P.getZ(i));nor.push(Q.getX(i),Q.getY(i),Q.getZ(i));const c=x.colFn?x.colFn(P.getX(i),P.getY(i),P.getZ(i)):x.col;col.push(...c);si.push(b,0,0,0);sw.push(1,0,0,0);idx.push(o+i)}}
  const mk=(P,Nn,C,I,W,ix)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(W,4));if(ix)g.setIndex(ix);return g};
  const body=mk(pos,nor,col,si,sw,idx);
  let hair=null;
  if(def.hair){const h=def.hair,r=rng(7),P=[],Q=[],C=[],I=[],W=[];
    for(let i=0;i<h.n;i++){const v=Math.floor(r()*N),x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2],nn=[nor[v*3],nor[v*3+1],nor[v*3+2]];
      const L=(h.len?h.len(x,y,z,nn):.04)*(.6+r()*.7);if(L<=0)continue;
      let d=[nn[0]*h.up+(r()-.5)*.5,nn[1]*h.up+(r()-.5)*.5-.25,nn[2]*h.up-1+(r()-.5)*.4];const l=Math.hypot(...d);d=d.map(q=>q/l*L);
      let s=[d[1]*nn[2]-d[2]*nn[1],d[2]*nn[0]-d[0]*nn[2],d[0]*nn[1]-d[1]*nn[0]];const sl=Math.hypot(...s)||1;s=s.map(q=>q/sl*h.w);
      const jx=(r()-.5)*cell,jy=(r()-.5)*cell,jz=(r()-.5)*cell,u=.72+r()*.5;
      P.push(x-s[0]+jx,y-s[1]+jy,z-s[2]+jz,x+s[0]+jx,y+s[1]+jy,z+s[2]+jz,x+d[0]+jx,y+d[1]+jy,z+d[2]+jz);
      for(let q=0;q<3;q++){Q.push(...nn);const m=(q===2?h.tip:h.root??.85)*u;C.push(col[v*3]*m,col[v*3+1]*m,col[v*3+2]*m);for(let w=0;w<4;w++){I.push(si[v*4+w]);W.push(sw[v*4+w])}}}
    hair=mk(P,Q,C,I,W)}
  let gloss=null;
  if(def.gloss){const P=[],Q=[],C=[],I=[],W=[];for(const x of def.gloss){const g=x.geo.index?x.geo.toNonIndexed():x.geo,p=g.attributes.position,q=g.attributes.normal,b=names.indexOf(x.b);
      for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));Q.push(q.getX(i),q.getY(i),q.getZ(i));C.push(...(x.colFn?x.colFn(p.getX(i),p.getY(i),p.getZ(i)):x.col));I.push(b,0,0,0);W.push(1,0,0,0)}}gloss=mk(P,Q,C,I,W)}
  return{body,hair,gloss,bones:def.bones};
}
export function assemble(model,mats){
  const g=new THREE.Group(),B={},names=Object.keys(model.bones);
  for(const n of names){const b=new THREE.Bone(),d=model.bones[n];b.name=n;const p=d.parent?model.bones[d.parent].p:[0,0,0];b.position.set(d.p[0]-p[0],d.p[1]-p[1],d.p[2]-p[2]);b.userData.rest=b.position.clone();B[n]=b;(d.parent?B[d.parent]:g).add(b)}
  g.updateMatrixWorld(true);const sk=new THREE.Skeleton(names.map(n=>B[n]));
  for(const k of['body','hair','gloss'])if(model[k]&&mats[k]){const m=new THREE.SkinnedMesh(model[k],mats[k]);m.bind(sk,new THREE.Matrix4());m.castShadow=k==='body';m.receiveShadow=true;m.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.8,0),2.6);g.add(m)}
  g.userData.bones=B;return g;
}

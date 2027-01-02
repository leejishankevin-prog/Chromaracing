import * as THREE from 'three';
import {points} from './data.js';
export const N=700;
const mats=new Map(),mat=(c,glow)=>{const k=c+'|'+!!glow;if(!mats.has(k))mats.set(k,glow?new THREE.MeshBasicMaterial({color:c}):new THREE.MeshLambertMaterial({color:c,flatShading:true}));return mats.get(k)};
const box=new THREE.BoxGeometry(1,1,1),cone=new THREE.ConeGeometry(.5,1,6),rock=new THREE.DodecahedronGeometry(.5),oct=new THREE.OctahedronGeometry(.5),cyl=new THREE.CylinderGeometry(.5,.5,1,6),roof=new THREE.ConeGeometry(.75,1,4).rotateY(Math.PI/4);
// [base geo, base size, top geo, top size]
const SCEN={palm:[cyl,[1,10,1],oct,[9,2,9]],pine:[cyl,[1.2,4,1.2],cone,[8,13,8]],rock:[rock,[16,12,14],rock,[9,12,9]],tower:[box,[16,34,16],box,[17,1,17]],peak:[cone,[22,24,22],cone,[9,10,9]],crate:[box,[14,6,8],box,[8,5,7]],house:[box,[9,6,8],roof,[10,4,9]],sakura:[cyl,[1.5,5,1.5],rock,[10,8,10]],autumn:[cyl,[1.4,4,1.4],oct,[9,11,9]],acacia:[cyl,[1.2,7,1.2],rock,[14,3,14]],volcano:[cone,[24,20,24],oct,[5,7,5]],dome:[cyl,[14,3,14],rock,[13,9,13]],crystal:[cyl,[3,18,3],oct,[10,14,10]]};
export function buildTrack(t,density){
 const g=new THREE.Group(),curve=new THREE.CatmullRomCurve3(points(t).map(p=>new THREE.Vector3(...p)),!t.open);
 const p=curve.getSpacedPoints(N).slice(0,N),len=curve.getLength(),ds=len/N;
 const s=p.map((q,i)=>{const n=p[(i+1)%N],m=t.open&&i===N-1?p[i-1]:q,e=m===q?n:q,h=Math.atan2(e.x-m.x,e.z-m.z);return{x:q.x,y:Math.max(0,q.y),z:q.z,h,ice:!!t.ice&&i%100>60}});
 s.forEach((q,i)=>{let d=s[(i+1)%N].h-q.h;q.g=t.open&&i===N-1?0:(s[(i+1)%N].y-q.y)/ds;q.k=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))/ds});
 const ribbon=(a,b,y,color,glow,only)=>{const v=[],c=[],col=new THREE.Color();
  for(let i=0;i<N;i++){if(only&&!only(i)||t.open&&i===N-1)continue;const q=s[i],r=s[(i+1)%N],P=(o,u)=>[o.x+Math.cos(o.h)*u,o.y+y,o.z-Math.sin(o.h)*u];
   v.push(...P(q,a),...P(r,a),...P(q,b),...P(q,b),...P(r,a),...P(r,b));col.set(color(i,q));for(let j=0;j<6;j++)c.push(col.r,col.g,col.b)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  g.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})))};
 ribbon(-t.w-8.7,t.w+8.7,0,()=>0x6a6f78,0,i=>!t.open&&s[i].y>1.5);
 ribbon(-t.w,t.w,.05,(i,q)=>q.ice?0xb4dcf5:t.road);
 for(const side of[-1,1]){ribbon(side*t.w,side*(t.w+1),.08,i=>i%4<2?(t.glow||0xffffff):0xe0403a);ribbon(side*(t.w+8),side*(t.w+8.7),.7,()=>t.glow||0xd5d9e0)}
 const skirt=(u,lo,hi,color)=>{const v=[];for(let i=0;i<N;i++){const P=(o,y)=>[o.x+Math.cos(o.h)*u,o.y+y,o.z-Math.sin(o.h)*u],q=s[i],r=s[(i+1)%N];if(q.y<1&&r.y<1)continue;v.push(...P(q,lo),...P(r,lo),...P(q,hi),...P(q,hi),...P(r,lo),...P(r,hi))}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide})))};
 if(!t.open)for(const u of[-t.w-8.7,t.w+8.7]){skirt(u,-1.2,0,0x565b66);skirt(u,0,.9,t.glow||0xd5d9e0)}
 // pillars, never placed on a road passing underneath
 const legs=[];s.forEach((q,i)=>{if(i%6||q.y<3)return;for(const u of[-t.w-6,t.w+6]){const x=q.x+Math.cos(q.h)*u,z=q.z-Math.sin(q.h)*u;if(s.every(o=>o.y>q.y-4||Math.hypot(o.x-x,o.z-z)>t.w+9))legs.push([x,q.y-.2,z])}});
 const posts=new THREE.InstancedMesh(box,mat(0x7d828c),legs.length),d=new THREE.Object3D();legs.forEach(([x,y,z],i)=>{d.position.set(x,y/2,z);d.scale.set(2,y,2);d.updateMatrix();posts.setMatrixAt(i,d.matrix)});g.add(posts);
 ribbon(-.2,.2,.07,i=>i%6<3?0xffffff:t.road);
 const flat=(w,d,c,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat(c,1));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);g.add(m);return m};
 if(!t.open)flat(2400,2400,t.ground,0,-.1,0);if(t.sea)flat(900,2400,t.sea,-900,0,0);
 flat(t.w*2,4,0xffffff,s[0].x,s[0].y+.1,s[0].z).rotation.z=s[0].h;
 for(const side of[-1,1]){const m=new THREE.Mesh(box,mat(0x222222));m.scale.set(1,9,1);m.position.set(s[0].x+Math.cos(s[0].h)*side*(t.w+2),s[0].y+4.5,s[0].z-Math.sin(s[0].h)*side*(t.w+2));g.add(m)}
 const banner=new THREE.Mesh(box,mat(0xffb000,1));banner.scale.set(t.w*2+5,1.6,.5);banner.position.set(s[0].x,s[0].y+9,s[0].z);banner.rotation.y=s[0].h;g.add(banner);
 const marks=new THREE.InstancedMesh(box,mat(t.glow||0xf2f2f2,1),Math.ceil(N/5)*2),o=new THREE.Object3D();let n2=0;
 for(let i=0;i<N;i+=5)for(const u of[-t.w-3,t.w+3]){const q=s[i];o.position.set(q.x+Math.cos(q.h)*u,q.y+.6,q.z-Math.sin(q.h)*u);o.scale.set(.25,1.2,.25);o.updateMatrix();marks.setMatrixAt(n2++,o.matrix)}g.add(marks);
 const[bg,bs,tg,ts]=SCEN[t.shape],spots=[];let seed=t.name.length*97;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let n=0;!t.open&&n<density*20&&spots.length<density;n++){const q=s[rnd()*N|0],u=(rnd()<.5?-1:1)*(t.w+24+rnd()*90),x=q.x+Math.cos(q.h)*u,z=q.z-Math.sin(q.h)*u;
  if((!t.sea||x>-450)&&s.every((o,i)=>i%4||Math.hypot(o.x-x,o.z-z)>t.w+22))spots.push([x,z,.7+rnd()*.7])}
 const m=new THREE.Object3D();
 const cells={};for(const p of spots)(cells[Math.floor(p[0]/220)+','+Math.floor(p[1]/220)]||=[]).push(p);
 for(const list of Object.values(cells))[[bg,bs,t.a,0],[tg,ts,t.b,bs[1]]].forEach(([geo,size,color,y],part)=>{const inst=new THREE.InstancedMesh(geo,mat(color,t.night&&part),list.length);
  list.forEach(([x,z,k],i)=>{m.position.set(x,(y+size[1]/2)*k,z);m.scale.set(size[0]*k,size[1]*k,size[2]*k);m.updateMatrix();inst.setMatrixAt(i,m.matrix)});g.add(inst)});
 return{g,s,ds,len,w:t.w};
}
export function buildCar(spec,paint,wheelColor){
 const[w,l,h,cl,cz,ch,taper,sp,wr]=spec.d,g=new THREE.Group();
 const add=(geo,m,sx,sy,sz,x,y,z,par=g)=>{const o=new THREE.Mesh(geo,m);o.scale.set(sx,sy,sz);o.position.set(x,y,z);par.add(o);return o};
 const wedge=(k)=>{const geo=box.clone(),a=geo.attributes.position;for(let i=0;i<a.count;i++)if(a.getZ(i)>0){a.setX(i,a.getX(i)*k);if(a.getY(i)>0)a.setY(i,a.getY(i)*k)}geo.computeVertexNormals();return geo};
 add(wedge(taper),mat(paint),w,h,l,0,wr+h/2,0);add(wedge(.75),mat(0x17233d),w*.8,ch,cl,0,wr+h+ch/2,cz);
 if(sp>0){add(box,mat(paint),w,.12,.5,0,wr+h+sp,-l/2+.3);add(box,mat(0x222222),w*.6,sp,.15,0,wr+h+sp/2,-l/2+.3)}
 const brake=new THREE.MeshBasicMaterial({color:0x550000});for(const x of[-1,1]){add(box,brake,.45,.2,.1,x*w*.32,wr+h*.7,-l/2);add(box,mat(0xfff6c0,1),.3,.15,.1,x*w*.25*taper,wr+h*.5,l/2)}
 const wheels=[],front=[];for(const[x,z]of[[-1,1],[1,1],[-1,-1],[1,-1]]){const pivot=new THREE.Group();pivot.position.set(x*w/2,wr,z*l*.32);g.add(pivot);
  const spin=new THREE.Group();pivot.add(spin);add(cyl,mat(0x15151a),wr*2,.4,wr*2,0,0,0,spin).rotation.z=Math.PI/2;add(box,mat(wheelColor),.45,wr*1.3,wr*.35,0,0,0,spin);wheels.push(spin);if(z>0)front.push(pivot)}
 const flame=add(cone,mat(0x2ec5ff,1),.6,2,.6,0,wr+h*.4,-l/2-1);flame.rotation.x=-Math.PI/2;flame.visible=false;
 return{g,wheels,front,brake,flame};
}

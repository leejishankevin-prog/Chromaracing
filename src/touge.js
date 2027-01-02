import * as THREE from 'three';
import {N} from './world.js';
import * as R from './race.js';
const route=(name,desc,diff,w,sky,ground,road,night,r)=>({name,desc,diff,w,sky,ground,road,night,r,sx:1,sz:1,open:1,shape:'pine',a:0x6b4a2b,b:0x1f5c32,glow:night?0xffd27a:0});
export const ROUTES=[
route('Daylight Uphill','Forest climb with linked hairpins',3,7,0x9fd3ff,0x3f6f35,0x55585e,0,'-480,-260,0 -360,-200,3 -260,-80,8 -210,0,11 -150,10,13 -120,-50,15 -170,-140,18 -150,-210,21 -80,-220,23 -20,-150,26 40,-20,30 100,20,32 150,-20,34 130,-110,37 160,-200,40 240,-210,43 300,-150,45 280,-40,49 220,80,53 240,150,55 320,170,57 410,110,60 470,140,63 460,240,66 360,270,69 240,230,71 140,270,74 60,220,76 -40,260,79 -180,280,84 -300,230,88 -340,150,91 -430,130,94 -480,200,97'),
route('Night Downhill','Fast, tight descent above the town',5,6.5,0x070b1a,0x0c1a14,0x2a2d38,1,'-470,260,100 -320,280,96 -200,250,92 -150,190,89 -210,130,86 -330,150,83 -420,100,80 -390,30,77 -270,40,74 -150,90,70 -70,170,67 10,190,64 50,130,61 0,60,58 -90,20,55 -80,-50,52 10,-60,49 120,10,45 180,110,42 260,150,39 320,90,36 270,20,33 190,-40,30 200,-110,27 300,-110,24 370,-40,21 450,-60,18 440,-150,15 330,-200,12 180,-180,9 60,-230,6 -80,-200,4 -180,-260,2 -340,-250,0')];
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),damp=(r,dt)=>1-Math.exp(-r*dt);
// drift handling: grip decides how fast the direction of travel follows the nose
export function drive(c,inp,tr,dt){const[top,acc,hand,,brake]=c.spec.s;let v=Math.hypot(c.vx,c.vz);
 const back=c.speed<0;if(back)v=-v;const move=!back&&v>1&&Math.cos(c.a-Math.atan2(c.vx,c.vz))>-.2;let dir=move?Math.atan2(c.vx,c.vz):c.a,slip=wrap(c.a-dir);
 const want=inp.hand&&Math.abs(inp.steer)>.2&&v>10?1.3:Math.abs(slip)>.17&&inp.gas?(c.spec.light?2.9:2.4):6.5;
 c.grip=(c.grip??6.5)+(want-(c.grip??6.5))*damp(want<c.grip?(c.spec.light?12:9):3,dt);c.steer+=(inp.steer-c.steer)*damp(c.spec.light?12:9,dt);
 c.a+=c.steer*hand*(c.turn||1)*(c.grip<3.5?1:.85)*Math.min(1,v/10)/(1+v/75)*dt;
 dir+=wrap(c.a-dir)*damp(c.grip,dt);if(Math.abs(wrap(c.a-dir))>.9)dir=c.a-Math.sign(wrap(c.a-dir))*.9;
 const pw=c.power||1;if(inp.gas)v+=acc*pw*Math.max(0,1-(v/(top*.85*pw))**2)*dt;if(inp.brake)v-=brake*.7*dt;if(inp.hand)v-=6*dt;v-=(Math.abs(slip)*5+(inp.gas?0:3))*dt;
 v=Math.max(inp.brake&&v<=0&&!inp.gas?-6:0,v);
 c.vx=Math.sin(dir)*v;c.vz=Math.cos(dir)*v;c.x+=c.vx*dt;c.z+=c.vz*dt;
 c.slip=wrap(c.a-dir);c.speed=v;c.slide=Math.abs(Math.sin(c.slip)*v);c.gas=inp.gas;c.braking=inp.brake;c.boost=false;
 return R.settle(c,tr,dt)}
let G;
export function setup(track,t,mesh){const g=track.g,s=track.s,w=track.w,night=t.night;
 const basic=(color,o)=>new THREE.MeshBasicMaterial({color,...o}),box=new THREE.BoxGeometry(1,1,1),d=new THREE.Object3D();
 const inst=(geo,mat,list)=>{const m=new THREE.InstancedMesh(geo,mat,list.length);list.forEach(([x,y,z,sx,sy,sz,ry=0],i)=>{d.position.set(x,y,z);d.scale.set(sx,sy,sz);d.rotation.set(0,ry,0);d.updateMatrix();m.setMatrixAt(i,d.matrix)});g.add(m);return m};
 const side=(q,u)=>[q.x+Math.cos(q.h)*u,q.z-Math.sin(q.h)*u];
 const mesh3=(v,col,mat)=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));if(col)geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();const m=new THREE.Mesh(geo,mat);g.add(m);return m};
 // terrain: always below every road, rising away from it
 const ground=(x,z)=>{let y=140;for(let i=0;i<N;i+=2){const q=s[i],h=q.y-1.2+Math.max(0,Math.hypot(q.x-x,q.z-z)-w-12)*.45;if(h<y)y=h}return y};
 const T=[],step=14;for(let x=-620;x<620;x+=step)for(let z=-420;z<420;z+=step){const p=(a,b)=>[a,ground(a,b),b],A=p(x,z),B=p(x+step,z),C=p(x,z+step),D=p(x+step,z+step);T.push(...A,...C,...B,...B,...C,...D)}
 mesh3(T,null,new THREE.MeshLambertMaterial({color:t.ground,flatShading:true}));
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,cells={};
 for(let n=0,k=0;n<6000&&k<700;n++){const q=s[rnd()*N|0],[x,z]=side(q,(rnd()<.5?-1:1)*(w+13+rnd()*70));if(s.some((o,i)=>!(i%5)&&Math.hypot(o.x-x,o.z-z)<w+11))continue;k++;(cells[(x/200|0)+','+(z/200|0)]||=[]).push([x,ground(x,z)+4*(.7+rnd()*.6),z,7,11,7])}
 const leaf=new THREE.MeshLambertMaterial({color:night?0x16301f:0x2f6b34,flatShading:true}),cone=new THREE.ConeGeometry(.5,1,6);
 Object.values(cells).forEach(l=>inst(cone,leaf,l));
 // distant ridge, and town lights at night
 inst(cone,basic(night?0x0a1022:0x6f93b8,{fog:false}),Array.from({length:18},(_,i)=>{const a=i/18*6.283;return[Math.cos(a)*1000,40,Math.sin(a)*800,420,150+rnd()*110,420]}));
 if(night)inst(box,basic(0xffc966,{fog:false}),Array.from({length:250},()=>[-200+rnd()*700,2+rnd()*8,-620-rnd()*160,3,3,3]));
 const signs=[],posts=[],lamps=[];for(let i=8;i<N-8;i+=7){const q=s[i];if(q.k>.018){const b=Math.sign(wrap(s[i+3].h-q.h)),[x,z]=side(q,-b*(w+5));signs.push([x,q.y+2,z,.4,1.5,3,q.h])}if(i%35===8){const[x,z]=side(q,w+6);posts.push([x,q.y+4,z,.3,8,.3]);lamps.push([x,q.y+8,z,1.4,.5,1.4])}}
 inst(box,basic(0xffd23f),signs);inst(box,basic(0x777d88),posts);inst(box,basic(night?0xfff0b0:0xdddddd),lamps);
 // two lit tunnels
 const V=[],L=[];for(const from of[N*.3|0,N*.72|0])for(let i=from;i<from+34;i++){const q=s[i],r=s[i+1],p=(o,u,y)=>{const[x,z]=side(o,u);return[x,o.y+y,z]},e=w+8.8,quad=(a,b,c,d)=>V.push(...a,...b,...c,...c,...b,...d);
  quad(p(q,-e,0),p(r,-e,0),p(q,-e,8),p(r,-e,8));quad(p(q,e,0),p(r,e,0),p(q,e,8),p(r,e,8));quad(p(q,-e,8),p(r,-e,8),p(q,e,8),p(r,e,8));if(i%4===0){const[x,z]=side(q,0);L.push([x,q.y+7.7,z,2.5,.2,.8,q.h])}}
 mesh3(V,null,basic(night?0x3b3428:0x6d6a64,{side:THREE.DoubleSide}));inst(box,basic(0xffdf9a),L);
 const end=s[N-12];inst(box,basic(0xff4d6d),[[end.x,end.y+9,end.z,w*2+5,1.6,.5,end.h]]);
 // racing line: towards the inside of each bend
 let line=s.map((q,i)=>clamp(wrap(s[Math.min(N-1,i+6)].h-s[Math.max(0,i-6)].h)*5,-w*.55,w*.55));
 for(let n=0;n<4;n++)line=line.map((x,i)=>(line[Math.max(0,i-3)]+2*x+line[Math.min(N-1,i+3)])/4);
 const P=[],C=[];for(let i=0;i<N-1;i++){const p=(j,o)=>{const[x,z]=side(s[j],line[j]+o);return[x,s[j].y+.12,z]};P.push(...p(i,-.3),...p(i+1,-.3),...p(i,.3),...p(i,.3),...p(i+1,-.3),...p(i+1,.3));for(let k=0;k<6;k++)C.push(.2,.6,1)}
 const guide=mesh3(P,C,basic(0xffffff,{vertexColors:true,transparent:true,opacity:.65,side:THREE.DoubleSide,depthWrite:false}));
 const smoke=inst(new THREE.OctahedronGeometry(.5,1),basic(0xcfd3da,{transparent:true,opacity:.28,depthWrite:false}),Array(36).fill([0,-50,0,0,0,0]));
 const skid=inst(box,basic(0x0c0c0e,{transparent:true,opacity:.5,depthWrite:false}),Array(240).fill([0,-50,0,0,0,0]));
 smoke.frustumCulled=skid.frustumCulled=false;
 if(night){const beam=new THREE.Mesh(new THREE.PlaneGeometry(9,28).rotateX(-Math.PI/2).translate(0,.16,17),basic(0xfff2c0,{transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false}));mesh.add(beam)}
 G={line,guide,smoke,skid,d,puffs:Array.from({length:36},()=>({life:0})),np:0,ns:0,tick:0,red:0,total:0,cur:0,shown:0,mult:1,gap:9,time:0,build:0,best:'-',perfect:0,drift:0,maxMult:1,quality:0,grade:'',gradeT:0,last:0,corner:false}}
const RANK=['-','GOOD','GREAT','EXCELLENT','PERFECT'];
function bank(){if(G.time>.25){const q=G.quality/G.time,rank=q>.82&&G.time>1.2&&G.bend>.01?4:q>.68?3:q>.52?2:1;G.total+=G.cur|0;G.grade=RANK[rank];G.gradeT=1.6;if(rank===4)G.perfect++;if(rank>RANK.indexOf(G.best))G.best=RANK[rank]}G.cur=0;G.time=0;G.quality=0;G.bend=0}
export function step(c,hit,track,dt){const q=track.s[c.i],angle=Math.abs(c.slip||0),off=Math.abs(c.u-G.line[c.i]),v=c.speed||0;
 if(hit>3||Math.abs(c.u)>track.w+1||angle>.88){G.cur=0;G.time=0;G.quality=0;G.mult=1;G.gap=9;return}
 const bend=q.k>.01;
 if(angle>.2&&v>12){const a=clamp(1-Math.abs(angle-.6)/.45,0,1),sp=clamp(v/35,0,1),ln=clamp(1-off/6,0,1),sm=clamp(1-Math.abs(angle-G.last)/dt*.5,0,1);
  if(bend&&!G.corner&&G.gap<2)G.mult++;G.build+=dt;if(G.build>2.5){G.build=0;G.mult++}G.mult=Math.min(8,G.mult);G.maxMult=Math.max(G.maxMult,G.mult);
  G.cur+=(40+a*90)*(.4+sp)*(.4+ln*.8)*(1+Math.min(1.5,q.k*40))*(.6+.4*sm)*G.mult*dt;G.time+=dt;G.drift+=dt;G.quality+=(a*.3+sp*.2+ln*.3+sm*.2)*dt;G.bend=Math.max(G.bend||0,q.k);G.gap=0;G.corner=bend}
 else{G.gap+=dt;if(!bend)G.corner=false;if(G.gap>.35&&G.time)bank();if(G.gap>2.2){G.mult=1;G.build=0}}
 G.last=angle}
// CPU driver for tandem runs: brakes for bends and flicks the handbrake into the tight ones
const PACE={easy:[34,15,1,1],normal:[48,27,1.12,1.1],hard:[65,39,1.26,1.25]};
export function cpu(c,track,diff,dt,lead=0){const s=track.s,[vmax,lat,power,turn]=PACE[diff];c.turn=turn;
 // on hard, a CPU that falls behind pushes harder
 c.power=power*(diff==='hard'&&lead>0?1+Math.min(.1,lead/500):1);const at=j=>s[Math.min(N-1,c.i+j)],v=Math.hypot(c.vx,c.vz),q=at(3+(v/12|0));
 let want=vmax;for(let j=0;j<18;j+=2){const k=at(j).k;if(k>.002)want=Math.min(want,Math.sqrt(lat/k+j*track.ds*26))}
 const err=wrap(Math.atan2(q.x-c.x,q.z-c.z)-c.a),out=drive(c,{gas:v<want?1:0,brake:v>want+3?1:0,steer:clamp(err*2.5,-1,1),hand:at(5).k>.018&&Math.abs(c.slip||0)<.35?1:0},track,dt);
 c.stuck=v<3?(c.stuck||0)+dt:0;if(c.stuck>3)R.place(c,track,c.i,0);return out}
export const NEED=10;
export const drifted=()=>G?G.drift:0;
export const finish=()=>{bank();return{score:G.total,mult:G.maxMult,grade:G.best,perfect:G.perfect,time:G.drift}};
export function effects(c,track,dt,showGuide){if(!G)return;const{d}=G,drifting=Math.abs(c.slip||0)>.22&&c.speed>10;
 const put=(m,i,x,y,z,sx,sy,sz,ry)=>{d.position.set(x,y,z);d.scale.set(sx,sy,sz);d.rotation.set(0,ry,0);d.updateMatrix();m.setMatrixAt(i,d.matrix);m.instanceMatrix.needsUpdate=true};
 G.tick+=dt;if(drifting&&G.tick>.05){G.tick=0;for(const u of[-.9,.9]){const x=c.rx-Math.sin(c.ra)*1.5+Math.cos(c.ra)*u,z=c.rz-Math.cos(c.ra)*1.5-Math.sin(c.ra)*u;
   Object.assign(G.puffs[G.np++%36],{x,y:c.ry+.5,z,life:.8});put(G.skid,G.ns++%240,x,c.ry+.11,z,.32,.02,Math.max(1.4,c.speed*.06),Math.atan2(c.vx,c.vz))}}
 G.puffs.forEach((p,i)=>{if(p.life<=0)return;p.life-=dt;const k=p.life>0?.6+(.8-p.life)*3:0;put(G.smoke,i,p.x,p.y+(.8-p.life)*1.5,p.z,k,k,k,0)});
 G.guide.visible=showGuide;G.red+=((Math.abs(c.u-G.line[c.i])>3.5?1:0)-G.red)*damp(5,dt);
 const col=G.guide.geometry.attributes.color;if(!col||!col.array)return;
 for(let i=Math.max(0,c.i-8);i<Math.min(N-1,c.i+70);i++){const zone=clamp((track.s[i].k-.006)*200,0,1),near=clamp(1-Math.abs(i-c.i-6)/30,0,1),r=G.red*near;
  const rgb=[(.2+.8*zone)*(1-r)+r,(.6+.2*zone)*(1-r)+.15*r,(1-.9*zone)*(1-r)+.2*r];for(let k=0;k<6;k++)col.array.set(rgb,(i*6+k)*3)}col.needsUpdate=true}
export function hud(el,dt){G.shown+=(G.cur-G.shown)*damp(12,dt);G.gradeT-=dt;const meter=G.time?100:clamp(100*(1-G.gap/2.2),0,100);
 el.innerHTML=`<b>${G.shown|0}</b><span>x${G.mult}</span><em>${G.gradeT>0?(G.grade==='PERFECT'?'PERFECT DRIFT':G.grade):'&nbsp;'}</em><i><u style="width:${meter}%"></u></i><small>TOTAL ${G.total}</small>`}

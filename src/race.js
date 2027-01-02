import {N} from './world.js';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const DIFF={easy:[.86,.85,.97],normal:[1.02,1.22,1.12],hard:[1.12,1.46,1.29]}; // speed factor, cornering skill
const STYLE=[{c:.9,b:.7,lane:.45},{c:1,b:1,lane:.3},{c:1.08,b:1.25,lane:.15}]; // cautious, balanced, aggressive
export function place(c,tr,i,u){const q=tr.s[(i+N)%N];Object.assign(c,{x:q.x+Math.cos(q.h)*u,z:q.z-Math.sin(q.h)*u,a:q.h,y:q.y,vx:0,vz:0,i:(i+N)%N,u,stuck:0})}
export function makeCar(spec,slot,tr){const back=4+slot*3,c={spec,prog:-back,lapStart:0,best:0,done:0,nitro:1,style:STYLE[slot%3],vary:.96+Math.random()*.06,lane:0,steer:0};place(c,tr,N-back,slot%2?3.5:-3.5);return c}
export function think(c,tr,cars,diff){
 const[fs,skill,power]=DIFF[diff],lead=cars[0].prog-c.prog;
 // on hard, a rival that falls behind pushes a little harder
 c.power=power*(diff==='hard'&&lead>0?1+Math.min(.07,lead/1500):1);
 const v=Math.hypot(c.vx,c.vz),st=c.style,[top,,hand,,brake]=c.spec.s;
 let want=top*fs*c.vary*(c.power/power);
 for(let j=0;j<40;j+=2){const k=tr.s[(c.i+j)%N].k;if(k>.001){const corner=hand*.5*st.c*skill/k;want=Math.min(want,Math.sqrt(corner*corner+brake*st.b*j*tr.ds))}}
 let lane=(c.style===STYLE[2]?-1:1)*tr.w*st.lane*Math.sin(c.i/37+c.vary*90);
 for(const o of cars)if(o!==c){const d=o.prog-c.prog;if(d>0&&d*tr.ds<14&&Math.abs(o.u-c.u)<3){lane=o.u+(o.u>0?-4.5:4.5);if(st===STYLE[0])want=Math.min(want,Math.hypot(o.vx,o.vz)+4)}}
 let bend=0;for(let j=4;j<24;j+=4)bend+=wrap(tr.s[(c.i+j+4)%N].h-tr.s[(c.i+j)%N].h);
 if(Math.abs(bend)>.35)lane=Math.sign(bend)*tr.w*(st===STYLE[2]?.65:.4);
 for(const o of cars)if(o!==c&&Math.abs(o.y-c.y)<3){const d=(o.prog-c.prog)*tr.ds;if(st!==STYLE[0]&&diff!=='easy'&&d<-3&&d>-12&&Math.abs(bend)<.35)lane=o.u*(diff==='hard'?.9:.5);
  if(d>0&&d<14&&Math.abs(o.u-c.u)<3){lane=o.u+(o.u>0?-4.5:4.5);if(d<6)want=Math.min(want,Math.max(8,Math.hypot(o.vx,o.vz)+2))}}
 if(Math.abs(c.u)>tr.w)want=Math.min(want,top*.5);
 c.lane+=(clamp(lane,-tr.w+2,tr.w-2)-c.lane)*.05;
 const j=(c.i+3+(v/12|0))%N,q=tr.s[j],tx=q.x+Math.cos(q.h)*c.lane,tz=q.z-Math.sin(q.h)*c.lane;
 const err=wrap(Math.atan2(tx-c.x,tz-c.z)-c.a);
 return{gas:v<want?1:0,brake:v>want+3?1:0,steer:clamp(err*3,-1,1),hand:0,nitro:diff!=='easy'&&tr.s[(c.i+20)%N].k<.002&&c.nitro>(diff==='hard'?.08:.5)};
}
export function drive(c,inp,tr,dt){
 const[top,acc,hand,grip,brake,nit]=c.spec.s,fx=Math.sin(c.a),fz=Math.cos(c.a);
 let f=c.vx*fx+c.vz*fz,l=c.vx*fz-c.vz*fx;
 if(c.nitro<=0)c.locked=true;else if(c.nitro>=.5)c.locked=false;
 const boost=inp.nitro&&!c.locked&&c.nitro>0,off=Math.abs(c.u)>tr.w+1,max=top*(c.power||1)*(boost?1.22:1)*(off?.5:1);
 c.nitro=clamp(c.nitro+(boost?-.35:.06)*dt,0,1);
 if(inp.gas||boost)f+=(acc*(c.power||1)*Math.max(0,1-(f/max)**2)+(boost?nit:0))*dt;
 if(inp.brake)f-=(f>1?brake:acc*.5)*dt;
 f=Math.max(f,-15);f*=1-(off&&Math.abs(f)>max?1.5:inp.gas?0:.35)*dt;
 c.steer+=(inp.steer-c.steer)*Math.min(1,dt*10);
 c.a+=c.steer*hand*(inp.hand?1.55:inp.brake&&f>10?1.12:1)*clamp(f/10,-1,1)/(1+Math.abs(f)/65)*dt;
 // velocity keeps its old direction; grip pulls it toward the new heading
 const nx=Math.sin(c.a),nz=Math.cos(c.a),wx=fx*f+fz*l,wz=fz*f-fx*l;f=wx*nx+wz*nz;l=wx*nz-wz*nx;
 l*=Math.exp(-grip*(inp.hand?.22:inp.gas&&Math.abs(l)>5?.7:1)*(tr.s[c.i].ice?.5:1)*dt);
 c.vx=nx*f+nz*l;c.vz=nz*f-nx*l;c.x+=c.vx*dt;c.z+=c.vz*dt;
 c.gas=inp.gas;c.slide=Math.abs(l);c.boost=boost;c.braking=inp.brake;c.speed=f;
 return settle(c,tr,dt);
}
export function settle(c,tr,dt){
 // progress only advances through nearby samples, so sections cannot be skipped
 let bi=c.i,bd=1e9;for(let j=-6;j<=6;j++){const i=(c.i+j+N)%N,q=tr.s[i],d=(q.x-c.x)**2+(q.z-c.z)**2;if(d<bd){bd=d;bi=i}}
 c.prog+=((bi-c.i+N*1.5)%N)-N/2;c.i=bi;
 const q=tr.s[bi],rx=Math.cos(q.h),rz=-Math.sin(q.h);c.u=(c.x-q.x)*rx+(c.z-q.z)*rz;
 const g=q.g||0;c.y=q.y+((c.x-q.x)*Math.sin(q.h)+(c.z-q.z)*Math.cos(q.h))*g;const climb=g*Math.cos(c.a-q.h)*5*dt;c.vx-=Math.sin(c.a)*climb;c.vz-=Math.cos(c.a)*climb;
 const lim=tr.w+7;let hit=0;
 if(Math.abs(c.u)>lim){const s=Math.sign(c.u),push=c.u-s*lim,out=(c.vx*rx+c.vz*rz)*s;c.x-=rx*push;c.z-=rz*push;if(out>0){c.vx-=rx*s*out*1.3;c.vz-=rz*s*out*1.3;const k=1-Math.min(.3,out*.012);c.vx*=k;c.vz*=k;hit=out}
  const turn=wrap(q.h-c.a);if(Math.abs(turn)<1.6)c.a+=turn*.06;}
 return hit;
}
export function collide(cars){let hit=0;for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){const a=cars[i],b=cars[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
 if(d<3&&d>0&&Math.abs(a.y-b.y)<3){const nx=dx/d,nz=dz/d,p=(3-d)/2,rel=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;a.x-=nx*p;a.z-=nz*p;b.x+=nx*p;b.z+=nz*p;
  if(rel>0){const k=rel*.6;a.vx-=nx*k;a.vz-=nz*k;b.vx+=nx*k;b.vz+=nz*k;if(!i)hit=Math.max(hit,rel)}}}return hit}
export const standings=cars=>[...cars].sort((a,b)=>(a.done&&b.done)?a.done-b.done:a.done?-1:b.done?1:b.prog-a.prog);

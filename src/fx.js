// drift scoring, near misses, photo-finish recording and time-trial ghost
const F={};
export function reset(){Object.assign(F,{score:0,chain:0,combo:1,idle:9,note:'',noteT:0,cool:{},rec:[],tick:0,lap:[],lt:0})}
reset();export const state=F;
const say=t=>{F.note=t;F.noteT=1.2};
export function score(cars,w,hit,dt){const c=cars[0],v=Math.abs(c.speed||0);F.noteT-=dt;for(const k in F.cool)F.cool[k]-=dt;
 const angle=Math.atan2(c.slide||0,v);
 if(hit>4){F.chain=0;F.combo=1}
 if(v>15&&angle>.1&&Math.abs(c.u)<w+1){if(F.idle>.4&&F.chain)F.combo=Math.min(5,F.combo+1);F.idle=0;F.chain+=angle*v*dt*10}
 else{F.idle+=dt;if(F.idle>1.5&&F.chain){const p=F.chain*F.combo|0;F.score+=p;say('Drift +'+p);F.chain=0;F.combo=1}}
 const near=(key,label)=>{if(F.cool[key]>0)return;F.cool[key]=3;F.score+=50;c.nitro=Math.min(1,c.nitro+.05);say(label+' +50')};
 cars.forEach((o,i)=>{if(!i)return;const d=Math.hypot(o.x-c.x,o.z-c.z);if(d>3.2&&d<4.5&&Math.abs(o.y-c.y)<3&&Math.abs((o.speed||0)-(c.speed||0))>7)near(i,'Near miss')});
 if(v>30&&!hit&&Math.abs(c.u)>w+5)near('wall','Close to the barrier')}
export function record(t,cars){if(F.tick++%2)return;F.rec.push({t,p:cars.map(c=>[c.x,c.y,c.z,c.a])});if(F.rec.length>180)F.rec.shift()}
const mix=(a,b,u)=>a.map((v,i)=>v+(i===3?Math.atan2(Math.sin(b[i]-v),Math.cos(b[i]-v)):b[i]-v)*u);
export function sample(t,i){const r=F.rec;let k=1;while(k<r.length-1&&r[k].t<t)k++;const a=r[k-1],b=r[k];return mix(a.p[i],b.p[i],Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t||1))))}
export function trace(t,c){if(t>=F.lt){F.lap.push([c.x,c.y,c.z,c.a].map(v=>+v.toFixed(2)));F.lt+=.1}}
export function ghostAt(g,t){const i=Math.floor(t*10),a=g.p[i],b=g.p[i+1];return a&&b?mix(a,b,t*10-i):null}

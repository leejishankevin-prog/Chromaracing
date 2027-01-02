import * as THREE from 'three';
import {CARS,TRACKS,points,KITSUNE} from './data.js';
import {N,buildTrack} from './world.js';
import {buildCar,FINISH} from './cars.js';
import * as R from './race.js';
import * as T from './touge.js';
import * as X from './fx.js';
import * as A from './audio.js';
document.head.insertAdjacentHTML('beforeend','<style>#lines{inset:0;opacity:0;background:repeating-conic-gradient(#fff2 0 .4deg,#0000 .4deg 7deg);-webkit-mask:radial-gradient(#0000 45%,#000 85%)}#fx{left:18px;top:140px;font-size:20px;color:#ffd23f;white-space:pre}</style>');
document.getElementById('hud').insertAdjacentHTML('afterbegin','<div id="lines"></div><div id="fx"></div>');
const $=q=>document.querySelector(q),ui=$('#ui'),hud=$('#hud'),map=$('#map').getContext('2d');
const PAINT=['#ff4d6d','#ffb000','#35d07f','#2ec5ff','#9b6bff','#f4f4f4','#202433'],WHEEL=['#d5d9e0','#ffb000','#ff4d6d','#2ec5ff','#35d07f','#4a4e59'];
const GFX={performance:[600,90,350],balanced:[720,140,450],quality:[1080,500,1000]}; // max height, scenery, draw distance
let S={gfx:'performance',master:.8,engine:.6,sfx:.7,music:.3,mute:false,fps:false,paint:{},wheel:'#d5d9e0',bests:{},finish:{},dist:1,mph:false,mode:'race',drift:true,ghosts:{},car:0,track:0,diff:'normal',laps:3};
try{Object.assign(S,JSON.parse(localStorage.chromaracing||'{}'))}catch{}
if(S.ver!==5){S.ver=5;S.bests={}}
if(S.tv!==11){S.tv=11;delete S.bests[8];delete S.ghosts[8]}
const save=()=>{try{localStorage.chromaracing=JSON.stringify(S)}catch{}};
let renderer;try{renderer=new THREE.WebGLRenderer({canvas:$('#gl'),powerPreference:'high-performance'})}catch(e){ui.textContent='Chromaracing needs WebGL. Turn on hardware acceleration in Chrome settings, then reload.';throw e}
$('#gl').addEventListener('webglcontextlost',e=>{e.preventDefault();state='menu';ui.textContent='Graphics stopped. Reload the page to continue.'});
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(65,1,.5,1000),sun=new THREE.DirectionalLight(0xffffff,1.8),amb=new THREE.AmbientLight(0xffffff,1.2);sun.position.set(1,2,.5);scene.add(sun,amb);
const shadowGeo=new THREE.CircleGeometry(2,10).rotateX(-Math.PI/2),shadowMat=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.3,depthWrite:false});
const room=new THREE.Group();scene.add(room);room.visible=false;
const part=(geo,color,y)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,side:THREE.BackSide}));m.position.y=y;room.add(m);return m};
part(new THREE.CylinderGeometry(18,18,12,32,1,true),0x141a2b,6);
for(const[r,c,y]of[[18,0x090c14,-.06],[4.2,0x1b2338,-.03]])part(new THREE.CircleGeometry(r,40).rotateX(Math.PI/2),c,y);
part(new THREE.RingGeometry(4.2,4.35,48).rotateX(Math.PI/2),0x2ec5ff,-.01);
for(let i=0;i<8;i++){const b=part(new THREE.BoxGeometry(.15,7,.15),0x8fb4ff,3.5),a=i*Math.PI/4;b.position.set(Math.cos(a)*17,3.5,Math.sin(a)*17)}
// angle, distance, height
const VIEWS={spin:[2.5,8.8,.25],front:[0,7.5,.14],side:[1.57,8,.12],rear:[3.14,7.5,.24],wheel:[1.15,4,.06]};let view='spin',orb=[2.5,8.8,.25],yaw=2.5,dist=8.8,pitch=.25,drag;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),free=()=>{if(view!=='free'){view='free';orb=[yaw,dist,pitch]}},outside=e=>preview&&!e.target.closest('.panel,button');
addEventListener('pointerdown',e=>{if(outside(e)){drag=[e.clientX,e.clientY];e.preventDefault()}});
addEventListener('pointermove',e=>{if(!drag||!e.buttons){drag=null;return}free();orb[0]-=(e.clientX-drag[0])*.008;orb[2]=clamp(orb[2]+(e.clientY-drag[1])*.005,.03,1.2);drag=[e.clientX,e.clientY]});
addEventListener('wheel',e=>{if(outside(e)){free();orb[1]=clamp(orb[1]+e.deltaY*.008,4,14)}},{passive:true});
addEventListener('dblclick',e=>{if(outside(e))view='spin'});
let touge=0,result;const cur=()=>touge?T.ROUTES[touge-1]:TRACKS[S.track];
document.head.insertAdjacentHTML('beforeend','<style>#tg{top:8px;left:50%;transform:translateX(-50%);display:grid;grid-template-columns:auto auto;justify-items:center;column-gap:12px;background:#0a0f1e99;border-bottom:3px solid #2ec5ff;border-radius:8px;padding:4px 20px;min-width:240px}#tg:empty{display:none}#tg b{font:italic 900 44px system-ui;text-shadow:0 0 14px #2ec5ff}#tg span{font:900 26px system-ui;color:#ffd23f;align-self:center}#tg em,#tg i,#tg small{grid-column:1/3}#tg em{color:#35d07f;font-size:18px}#tg i{width:100%;height:5px;background:#fff2}#tg u{display:block;height:100%;background:#ffb000}</style>');
$('#hud').insertAdjacentHTML('beforeend','<div id="tg"></div>');
let pending=0,ghost,replay;
let track,cars=[],state='menu',screen='main',back='main',clock=0,camMode=0,preview,mapBase,fps=60,frames=0,fpsT=0,slow=0,lastCount;
let scale=1;function resize(){const k=Math.min(1,GFX[S.gfx][0]/innerHeight)*scale;renderer.setPixelRatio(k);renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.far=GFX[S.gfx][2];cam.updateProjectionMatrix()}
addEventListener('resize',resize);
function load(){if(track){scene.remove(track.g);track.g.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh&&o.geometry.type!=='BoxGeometry')o.geometry.dispose()})}
 const t=cur();track=buildTrack(t,GFX[S.gfx][1]);scene.add(track.g);scene.background=new THREE.Color(t.sky);scene.fog=new THREE.Fog(t.sky,GFX[S.gfx][2]*.5,GFX[S.gfx][2]);amb.intensity=t.night?.8:1.2}
function mesh(c,paint,wheel){const m=buildCar(c.spec,paint,wheel,S.finish[CARS.indexOf(c.spec)],state==='race'&&S.gfx!=='quality'&&(S.gfx==='performance'||c!==cars[0]));if(S.gfx==='quality'){const s=new THREE.Mesh(shadowGeo,shadowMat);s.position.y=.12;s.scale.z=1.4;m.g.add(s)}scene.add(m.g);return m}
document.head.insertAdjacentHTML('beforeend',`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Racing+Sans+One&display=swap"><style>
#lastlap{position:fixed;top:16%;width:100%;display:flex;flex-direction:column;align-items:center;pointer-events:none;animation:llfade 3.6s forwards}
#lastlap .flag{display:flex;border-left:6px solid #d5d9e0;padding-bottom:14px}
#lastlap .flag i{width:14px;height:84px;background:conic-gradient(#111 25%,#fff 0 50%,#111 0 75%,#fff 0) 0 0/28px 28px;animation:llwave .5s ease-in-out infinite alternate}
#lastlap b{font:italic 400 64px 'Racing Sans One','Arial Black',sans-serif;color:#ffd23f;text-shadow:3px 3px 0 #000}
@keyframes llwave{from{transform:translateY(-6px)}to{transform:translateY(8px)}}
@keyframes llfade{0%{opacity:0}5%,83%{opacity:1}100%{opacity:0;visibility:hidden}}</style>`);
function lastLap(){$('#lastlap')?.remove();const strips=Array.from({length:12},(_,i)=>`<i style="background-position:${-i*14}px 0;animation-delay:${-i*.09}s"></i>`).join('');
 document.body.insertAdjacentHTML('beforeend',`<div id="lastlap" role="status"><div class="flag">${strips}</div><b>LAST LAP!!!</b></div>`);A.beep(880,.25);setTimeout(()=>A.beep(1175,.4),200)}
function clear(){$('#lastlap')?.remove();if(ghost){scene.remove(ghost.g);ghost=null}cars.forEach(c=>{scene.remove(c.m.g);c.m.brake.dispose()});cars=[];if(preview){scene.remove(preview.g);preview=null}}
function leaveRoom(){room.visible=false;track.g.visible=true;cam.clearViewOffset();const t=cur();scene.background.set(t.sky);if(!scene.fog)scene.fog=new THREE.Fog(t.sky,GFX[S.gfx][2]*.5,GFX[S.gfx][2])}
function showPreview(){const turn=preview?preview.g.rotation.y:0;clear();room.visible=true;track.g.visible=false;scene.fog=null;scene.background.set(0x090c14);const k=screen==='touge'&&S.tcar!=='garage';preview=mesh({spec:k?KITSUNE:CARS[S.car]},k?'#777c84':S.paint[S.car]||PAINT[S.car%7],k?'#25272c':S.wheel);preview.g.rotation.y=turn}
function start(){state='race';scale=1;resize();clear();leaveRoom();load();const slot=Math.random()*10|0,others=CARS.map((_,i)=>i).filter(i=>i!==S.car).sort(()=>Math.random()-.5);
 cars=[R.makeCar(touge&&S.tcar!=='garage'?KITSUNE:CARS[S.car],slot,track)];if(touge){R.place(cars[0],track,6,S.tandem?-3:0);cars[0].prog=0;if(S.tandem){const o=R.makeCar(CARS[S.tcpu??-1]||CARS[Math.random()*CARS.length|0],1,track);R.place(o,track,6,3);o.prog=0;cars.push(o)}}for(let i=0,n=0;n<10;n++)if(n!==slot&&S.mode==='race'&&!touge)cars.push(R.makeCar(CARS[others[i++]],n,track));
 cars.forEach((c,i)=>{c.m=mesh(c,i?PAINT[(Math.random()*7)|0]:c.spec===KITSUNE?'#777c84':(S.paint[S.car]||PAINT[S.car%7]),i?'#d5d9e0':c.spec===KITSUNE?'#25272c':S.wheel);c.name=(i?'CPU '+i+' ':'You, ')+c.spec.name});
 X.reset();pending=0;$('#tg').innerHTML='';$('#pos').hidden=!!touge;if(touge)T.setup(track,cur(),cars[0].m.g);const old=!touge&&S.ghosts[S.track];
 if(S.mode==='trial'&&old){ghost=mesh({spec:CARS[old.car]},'#9fe8ff','#9fe8ff');const gm=new THREE.MeshBasicMaterial({color:0x9fe8ff,transparent:true,opacity:.3,depthWrite:false});ghost.g.traverse(o=>{if(o.isMesh)o.material=gm});ghost.data=old}
 const xs=track.s.map(p=>p.x),zs=track.s.map(p=>p.z),k=140/Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs));
 mapBase={k,X:x=>80-(x-(Math.max(...xs)+Math.min(...xs))/2)*k,Y:z=>80-(z-(Math.max(...zs)+Math.min(...zs))/2)*k};
 clock=-5.5;lastCount=-1;camMode=0;state='race';show('');hud.hidden=false;snap=true}
const btn=(a,label,on)=>`<button data-a="${a}" class="${on?'on':''}">${label}</button>`;
const path=t=>{const p=buildPreview(t);return`<svg viewBox="-460 -360 920 720"><path d="${p}" fill="none" stroke="#${t.b.toString(16).padStart(6,'0')}" stroke-width="30"/></svg>`};
const buildPreview=t=>new THREE.CatmullRomCurve3(points(t).map(p=>new THREE.Vector3(...p)),true).getPoints(60).map((p,i)=>(i?'L':'M')+(-p.x|0)+' '+(-p.z|0)).join('')+'Z';
const time=s=>s?`${s/60|0}:${(s%60).toFixed(2).padStart(5,'0')}`:'none yet';
function show(name){screen=name;const c=CARS[S.car],t=TRACKS[S.track];let h='';
 if(name==='main')h=`<h1>CHROMARACING</h1><small>Version 18</small><div class="col">${btn('go:config','Quick race')}${btn('go:touge','Touge Drift')}${btn('go:garage','Car garage')}${btn('go:tracks','Track selection')}${btn('go:settings','Settings')}</div>`;
 if(name==='garage')h=`<h2>${c.name}</h2>${['Top speed','Acceleration','Handling','Grip','Braking','Nitro'].map((n,i)=>`${n}<div class="bar"><i style="width:${c.s[i]/[70,28,3,9,43,22][i]*100}%"></i></div>`).join('')}Paint<br>${PAINT.map(p=>`<button class="sw" aria-label="paint ${p}" data-a="paint:${p}" style="background:${p}"></button>`).join('')}<br>Wheels<br>${WHEEL.map(p=>`<button class="sw" aria-label="wheel ${p}" data-a="wheel:${p}" style="background:${p}"></button>`).join('')}<br><br>Finish<br>${FINISH.map(f=>btn('finish:'+f,f,f===(S.finish[S.car]||'gloss'))).join('')}<br>View<br>${Object.keys(VIEWS).map(v=>btn('view:'+v,v,v===view)).join('')}<br>${btn('car:-1','Previous')}${btn('car:1','Next')}${btn('go:main','Confirm car')}`;
 if(name==='tracks')h=`<h2>Choose a track</h2><div class="grid">${TRACKS.map((t,i)=>btn('track:'+i,`${path(t)}${t.name}<small>${t.desc}<br>Difficulty ${'★'.repeat(t.diff)}<br>Best lap ${time(S.bests[i])}</small>`,i===S.track)).join('')}</div>${btn('random','Random track')}${btn('go:main','Back')}`;
if(name==='touge')h=`<h2>Touge Drift</h2>Car<br>${btn('tcar:special','Kitsune RS (best for drifting)',S.tcar!=='garage')}${btn('tcar:garage',c.name,S.tcar==='garage')}<br>Run<br>${btn('tandem:0','Solo',!S.tandem)}${btn('tandem:1','Tandem race vs CPU',!!S.tandem)}${S.tandem?`<br>CPU car<br>${btn('tcpu:next',CARS[S.tcpu??-1]?.name||'Random')}<br>CPU skill<br>${['easy','normal','hard'].map(x=>btn('tdiff:'+x,x,x===S.diff)).join('')}<br><small>First to the finish wins, but you need ${T.NEED} s of drifting or the win goes to the CPU.</small>`:''}<p>Hold Space while steering to start a drift.</p><div class="grid">${T.ROUTES.map((r,i)=>btn('route:'+(i+1),`<svg viewBox="-520 -320 1040 640" style="background:#${r.sky.toString(16).padStart(6,'0')}"><path d="${r.r.split(' ').map((p,j)=>(j?'L':'M')+-p.split(',')[0]+' '+-p.split(',')[1]).join('')}" fill="none" stroke="${r.night?'#ffd27a':'#1f5c32'}" stroke-width="22"/></svg>${r.name}<small>${r.desc}<br>Difficulty ${'★'.repeat(r.diff)}<br>Best ${S.touge?.[i+1]||0}</small>`)).join('')}</div>${btn('go:garage','Change car')}${btn('menu','Back')}`;
 if(name==='drift')h=`<h2>${result.verdict}</h2><p>${cur().name}</p><h1>${result.score}</h1><p>Personal best ${result.best}<br>Highest combo x${result.mult}<br>Best grade ${result.grade}<br>Perfect drifts ${result.perfect}<br>Time drifting ${result.time.toFixed(1)} s</p>${btn('start','Restart route')}${btn('go:touge','Route selection')}${btn('menu','Main menu')}`;
 if(name==='config')h=`<h2>Race setup</h2><p>${c.name} at ${t.name}</p>AI difficulty<br>${['easy','normal','hard'].map(d=>btn('diff:'+d,d,d===S.diff)).join('')}<br>Laps<br>${[1,3,5].map(n=>btn('laps:'+n,n,n===S.laps)).join('')}<br>Mode<br>${btn('mode:race','Race',S.mode==='race')}${btn('mode:trial','Time trial',S.mode==='trial')}<br>${btn('start','Start race')}<br>${btn('go:garage','Change car')}${btn('go:tracks','Change track')}${btn('go:main','Back')}`;
 if(name==='settings')h=`<h2>Settings</h2>Graphics (scenery changes next race)<br>${Object.keys(GFX).map(g=>btn('gfx:'+g,g,g===S.gfx)).join('')}<br>${['master','engine','sfx','music'].map(k=>`<label>${k==='sfx'?'Effects':k[0].toUpperCase()+k.slice(1)} volume<br><input type="range" min="0" max="1" step=".05" value="${S[k]}" data-v="${k}"></label><br>`).join('')}${btn('mute',S.mute?'Unmute':'Mute')}${btn('guide',S.guide===false?'Drift line: off':'Drift line: on')}${btn('fps',S.fps?'Hide FPS':'Show FPS')}${btn('drift',S.drift?'Drift score: on':'Drift score: off')}${btn('mph',S.mph?'Use km/h':'Use mph')}${btn('dist','Camera: '+['close','standard','far'][S.dist])}${btn('go:'+back,'Back')}`;
 if(name==='pause')h=`<h2>Paused</h2><div class="col">${btn('resume','Resume')}${btn('start','Restart race')}${btn('go:settings','Change settings')}${btn('menu','Return to main menu')}</div>`;
 if(name==='results'){const o=R.standings(cars),me=cars[0];h=`<h2>You finished ${o.indexOf(me)+1} of ${o.length}</h2><p>Race time ${time(me.done)}, best lap ${time(me.best)}</p><ol>${o.map(c=>`<li>${c.name} <span data-t="${cars.indexOf(c)}">${c.done?time(c.done):'still racing'}</span></li>`).join('')}</ol>${btn('start','Restart race')}${btn('menu','Return to menu')}`}
 ui.hidden=!name;ui.innerHTML=h?`<div class="panel ${name==='tracks'?'wide':''}">${h}</div>`:''}
function act(a){const[k,v]=a.split(':');A.init(S);A.beep(k==='start'?660:440);
 if(k==='finish'){S.finish[S.car]=v;showPreview();show('garage')}if(k==='view'){view=v;show('garage')}
 if(k==='go'){if(v!=='garage'&&preview){clear();leaveRoom()}if(v==='settings')back=screen;show(v);if(v==='garage')showPreview()}
 if(k==='car'){S.car=(S.car+ +v+10)%10;showPreview();show('garage')}
 if(k==='paint'){S.paint[S.car]=v;showPreview()}if(k==='wheel'){S.wheel=v;showPreview()}
 if(k==='track'||k==='random'){if(preview){clear();leaveRoom()}S.track=v?+v:Math.random()*TRACKS.length|0;clear();load();show('config')}
 if(k==='diff'){S.diff=v;show('config')}if(k==='laps'){S.laps=+v;show('config')}
 if(k==='gfx'){S.gfx=v;resize();show('settings')}if(k==='mute'||k==='fps'){S[k]=!S[k];show('settings')}
 if(k==='mph'){S.mph=!S.mph;show('settings')}if(k==='dist'){S.dist=(S.dist+1)%3;show('settings')}if(k==='mode'){S.mode=v;show('config')}if(k==='drift'){S.drift=!S.drift;show('settings')}if(k==='guide'){S.guide=S.guide===false;show('settings')}if(k==='route'){touge=+v;start()}
 if(k==='go'&&(v==='touge'&&state==='race'||v==='config'||v==='tracks')){if(state==='race'){state='menu';hud.hidden=true;clear();show(v)}if(touge){touge=0;load()}}
 if(k==='start')start();if(k==='pause'&&state==='race'&&screen!=='results'&&screen!=='drift'){state='pause';show('pause')}if(k==='resume'){state='race';show('')}
 if(k==='menu'){if(preview){clear();leaveRoom()}state='menu';hud.hidden=true;clear();if(touge){touge=0;load()}show('main')}if(k==='tcar'){S.tcar=v;show('touge')}if(k==='tandem'){S.tandem=+v;show('touge')}if(k==='tdiff'){S.diff=v;show('touge')}if(k==='tcpu'){const n=(S.tcpu??-1)+1;S.tcpu=n<CARS.length?n:-1;show('touge')}
 if(screen==='touge'&&(k==='go'||k==='tcar'||k==='tandem'))showPreview();A.volumes();save()}
addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b){b.blur();act(b.dataset.a)}});
addEventListener('input',e=>{const k=e.target.dataset.v;if(k){S[k]=+e.target.value;A.volumes();save()}});
const keys={};
addEventListener('keydown',e=>{if(state==='race'&&(e.code.startsWith('Arrow')||e.code==='Space'))e.preventDefault();keys[e.code]=true;if(e.repeat)return;
 if(e.code==='Escape'){if(state==='race')act('pause');else if(state==='pause')act('resume')}
 if(state==='race'){if(e.code==='KeyC'){off.copy(cam.position);off.x-=cars[0].rx;off.z-=cars[0].rz;off.y-=cars[0].ry;blend=0;camMode^=1}if(e.code==='KeyV'){S.dist=(S.dist+1)%3;save()}if(e.code==='KeyR'&&clock>0){R.place(cars[0],track,cars[0].i,0);snap=true}}});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(state==='race')act('pause')});
const key=(a,b)=>keys[a]||keys[b]?1:0,idle={gas:0,brake:0,steer:0,hand:0,nitro:0};
function step(dt){clock+=dt;
 if(clock<0){const n=Math.floor(clock+6);if(n>0&&n!==lastCount){lastCount=n;A.beep(440,.2)}return}
 if(lastCount){lastCount=0;A.beep(880,.6)}
 const me=cars[0];
 if(touge){const inp={gas:key('KeyW','ArrowUp'),brake:key('KeyS','ArrowDown'),steer:key('KeyA','ArrowLeft')-key('KeyD','ArrowRight'),hand:key('Space')};const hit=T.drive(me,inp,track,dt);T.step(me,hit,track,dt);if(hit>4)A.burst(500,.25,Math.min(.8,hit/20));
  const o=cars[1];if(o){if(T.cpu(o,track,S.diff,dt,me.prog-o.prog),R.collide(cars)>5)A.burst(900,.2,.5)}
  const won=me.i>=N-12,lost=o&&o.i>=N-12;if((won||lost)&&!me.done){me.done=clock;result=T.finish();
  result.verdict=!o?'Route complete':!won?'CPU wins: it crossed the line first':result.time<T.NEED?`CPU wins: you finished first but drifted only ${result.time.toFixed(1)} of ${T.NEED} s`:'You win the tandem!';S.touge||={};result.best=Math.max(result.score,S.touge[touge]||0);S.touge[touge]=result.best;save();show('drift')}return}
 cars.forEach((c,i)=>{const human=!i&&!c.done;
  let inp=human?{gas:key('KeyW','ArrowUp'),brake:key('KeyS','ArrowDown'),steer:key('KeyA','ArrowLeft')-key('KeyD','ArrowRight'),hand:key('Space'),nitro:key('ShiftLeft','ShiftRight')}:R.think(c,track,cars,S.diff);
  if(c.done)inp={...inp,nitro:0};
  c.last=c.prog;const was=c.boost,hit=R.drive(c,inp,track,dt);c.wall=hit;
  if(!i){if(hit>4)A.burst(500,.25,Math.min(.8,hit/20));if(c.boost&&!was)A.burst(2500,.8,.5)}
  if(i){c.stuck=Math.hypot(c.vx,c.vz)<3&&clock>3?c.stuck+dt:0;if(c.stuck>3)R.place(c,track,c.i,0)}
  const lap=c.laps||0;if(!c.done&&c.prog>=(lap+1)*N){c.laps=lap+1;const moved=c.prog-c.last,at=clock-(moved>0?Math.min(1,(c.prog-(lap+1)*N)/moved)*dt:0),t=at-c.lapStart;c.lapStart=at;
   if(!i&&S.mode==='trial'){if(!S.ghosts[S.track]||t<S.ghosts[S.track].t){S.ghosts[S.track]={t,car:S.car,p:X.state.lap};save()}X.state.lap=[];X.state.lt=0}if(!c.best||t<c.best)c.best=t;
   if(!i){A.beep(700,.2);if(!S.bests[S.track]||t<S.bests[S.track]){S.bests[S.track]=t;save()}}
   if(!i&&S.laps>1&&c.laps===S.laps-1)lastLap();
   if(c.laps>=S.laps){c.done=at;if(!i){[523,659,784].forEach((f,j)=>setTimeout(()=>A.beep(f,.4),j*180));pending=clock+.4}}}});
 for(const c of cars){const towed=c.speed>25&&cars.some(o=>{const g=(o.prog-c.prog)*track.ds;return g>4&&g<18&&Math.abs(o.u-c.u)<2.5});c.tow=clamp((c.tow||0)+(towed?dt:-2*dt),0,1);c.vx+=Math.sin(c.a)*c.tow*4*dt;c.vz+=Math.cos(c.a)*c.tow*4*dt}
 X.record(clock,cars);const me2=cars[0];if(!me2.done){if(S.mode==='trial')X.trace(clock-me2.lapStart,me2);if(S.drift)X.score(cars,track.w,me2.wall,dt)}
 if(pending&&clock>=pending){pending=0;const o=R.standings(cars),k=o.indexOf(me2),rival=[o[k-1],o[k+1]].filter(c=>c&&c.done).sort((a,b)=>Math.abs(a.done-me2.done)-Math.abs(b.done-me2.done))[0];
  if(rival&&Math.abs(rival.done-me2.done)<.3){const j=cars.indexOf(rival);replay={j,t:Math.min(me2.done,rival.done)-.7,end:Math.max(me2.done,rival.done)+.3,text:`PHOTO FINISH\n${rival.done<me2.done?rival.name+' beat you':'You beat '+rival.name}\nby ${Math.abs(rival.done-me2.done).toFixed(3)} s`};state='photo'}else show('results')}
 const hit=R.collide(cars);if(hit>5)A.burst(900,.2,Math.min(.7,hit/25));
}
let snap=true,camH=0,sm=0,blend=1;const want=new THREE.Vector3(),look=new THREE.Vector3(),off=new THREE.Vector3(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function sync(dt,alpha){for(const c of cars){const px=c.px??c.x,pz=c.pz??c.z,pa=c.pa??c.a,t=(c.x-px)**2+(c.z-pz)**2>16?1:alpha;c.rx=px+(c.x-px)*t;c.rz=pz+(c.z-pz)*t;c.ry=(c.py??c.y)+(c.y-(c.py??c.y))*t;c.ra=pa+wrap(c.a-pa)*t}
 for(const c of cars){const m=c.m;m.g.position.set(c.rx,c.ry,c.rz);const q=track.s[c.i];m.g.rotation.order='YXZ';m.g.rotation.y=c.ra;m.g.rotation.x=-Math.atan(q.g*Math.cos(c.ra-q.h));m.wheels.forEach(w=>w.rotation.x+=(c.speed||0)*dt*2.2);m.front.forEach(f=>f.rotation.y=c.steer*.4);m.brake.color.setHex(c.braking?0xff2020:0x550000);m.flame.visible=!!c.boost||(!!c.gas&&c.speed>3&&c.speed<24&&Math.random()<.5);m.flame.scale.setScalar(c.boost?1:.45);m.reverse.color.setHex(c.speed<-.5?0xffffff:0x777777);
 const v=Math.min(1,Math.abs(c.speed||0)/50),b=m.chassis;b.rotation.z+=(c.steer*v*.045-b.rotation.z)*(1-Math.exp(-8*dt));b.rotation.x+=((c.braking?.025:c.boost?-.02:0)-b.rotation.x)*(1-Math.exp(-6*dt));b.position.y=Math.sin(performance.now()/45+c.i)*.008*v;m.g.visible=Math.hypot(c.x-cars[0].x,c.z-cars[0].z)<(S.gfx==='performance'?180:GFX[S.gfx][2])}
 if(ghost){const p=X.ghostAt(ghost.data,Math.max(0,clock-cars[0].lapStart));ghost.g.visible=!!p&&clock>=0;if(p){ghost.g.position.set(p[0],p[1],p[2]);ghost.g.rotation.y=p[3]}}
 const c=cars[0],d=c.spec.d;
 if(snap){camH=c.ra;sm=Math.abs(c.speed||0);blend=1}
 camH+=wrap(c.ra-(touge?(c.slip||0)*.6:0)-camH)*(1-Math.exp(-(touge?5:7)*dt));if(touge)T.effects(c,track,dt,S.guide!==false);sm+=(Math.abs(c.speed||0)-sm)*(1-Math.exp(-2*dt));const k=Math.min(1,sm/65);
 const h=camMode?c.ra:camH,fx=Math.sin(h),fz=Math.cos(h);
 if(camMode){const y=d[8]*.75+d[2]+.55,z=d[1]*.24;want.set(fx*z,y,fz*z);look.set(c.rx+fx*25,y-1.4,c.rz+fz*25)}
 else{const r=[7.5,10,13][S.dist]+k*1.8+clamp((Math.abs(c.speed||0)-sm)*.08,-.5,.7);want.set(-fx*r,[3.4,4.4,5.6][S.dist],-fz*r);look.set(c.rx+fx*7,1.2,c.rz+fz*7)}
 blend=Math.min(1,blend+dt*3);if(blend<1)want.lerpVectors(off,want,blend*blend*(3-2*blend));
 look.y+=c.ry;cam.position.set(c.rx+want.x,c.ry+want.y,c.rz+want.z);cam.lookAt(look);snap=false;
 cam.fov=(camMode?72:62)+k*13;cam.near=camMode?.15:.5;cam.far=touge?1400:GFX[S.gfx][2];cam.updateProjectionMatrix()}
const text=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v};
function drawHud(){if(touge)T.hud($('#tg'),.08);const me=cars[0];text('#pos',`${R.standings(cars).indexOf(me)+1}/${cars.length}`);
 $('#lap').innerText=`${touge?cur().name+' '+Math.min(100,me.i/(N-12)*100|0)+'%'+(cars[1]?`\nDrift ${Math.min(T.NEED,T.drifted()).toFixed(1)}/${T.NEED} s${T.drifted()>=T.NEED?' ✓':''}\n${me.i>=cars[1].i?'Ahead':'Behind'} by ${Math.abs(me.i-cars[1].i)*track.ds|0} m`:''):`Lap ${Math.min(S.laps,(me.laps||0)+1)}/${S.laps}`}\n${time(Math.max(.01,me.done||clock))}${S.fps?`\n${fps} FPS, ${Math.round(scale*100)}% res`:''}${slow>5&&S.gfx!=='performance'?'\nSlow: try Performance mode':''}`;
 text('#spd',`${Math.abs(me.speed||0)*(S.mph?2.237:3.6)|0} ${S.mph?'mph':'km/h'} ${me.speed<-.5?'R':Math.min(6,1+(Math.abs(me.speed||0)/me.spec.s[0]*6|0))}`);$('#nit i').style.width=me.nitro*100+'%';$('#nit i').style.background=me.locked?'#ff4d6d':'#2ec5ff';
 const lit=Math.max(0,Math.floor(clock+6));text('#msg',clock<0?'●'.repeat(lit)+'○'.repeat(5-lit):clock<1?'GO':me.tow>.5?'slipstream':'');$('#msg').style.cssText=clock<0?'color:#ff3040':clock<1?'':'font-size:24px';
 $('#lines').style.opacity=Math.max(0,Math.min(1,(Math.abs(me.speed||0)-35)/30))*(me.boost?1:.6);
 const f=X.state,g=S.mode==='trial'&&S.ghosts[S.track];text('#fx',[g?'Ghost lap '+time(g.t):'',S.drift&&!touge?`Score ${f.score}${f.chain?`\nDrift ${f.chain|0} x${f.combo}`:''}`:'',f.noteT>0?f.note:''].filter(Boolean).join('\n'));
 const{X:mx,Y}=mapBase;map.clearRect(0,0,160,160);if(!mapBase.img){map.strokeStyle='#fff';map.lineWidth=4;map.beginPath();track.s.forEach((p,i)=>map[i?'lineTo':'moveTo'](mx(p.x),Y(p.z)));if(!touge)map.closePath();map.stroke();
 for(const[col,wd]of[['#000',8],['#ffb000',4]]){map.strokeStyle=col;map.lineWidth=wd;map.beginPath();track.s.forEach((p,i)=>{const q=track.s[(i+1)%N];if(p.y>5&&!touge){map.moveTo(mx(p.x),Y(p.z));map.lineTo(mx(q.x),Y(q.z))}});map.stroke()}
 mapBase.img=document.createElement('canvas');mapBase.img.width=mapBase.img.height=160;mapBase.img.getContext('2d').drawImage(map.canvas,0,0)}else map.drawImage(mapBase.img,0,0);
 for(let i=cars.length-1;i>=0;i--){const c=cars[i];map.fillStyle=i?'#ff4d6d':'#2ec5ff';map.save();map.translate(mx(c.x),Y(c.z));map.rotate(-c.a);map.beginPath();if(i)map.arc(0,0,3,0,7);else{map.moveTo(0,-8);map.lineTo(5,5);map.lineTo(-5,5)}map.fill();map.restore()}
 document.querySelectorAll('[data-t]').forEach(e=>{const c=cars[e.dataset.t];if(c.done)e.textContent=time(c.done)})}
let last=performance.now(),acc=0,hudT=0;const DT=1/60;
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);last=now;
 frames++;fpsT+=dt;if(fpsT>1){fps=Math.round(frames/fpsT);slow=fps<30?slow+1:0;if(state==='race'&&clock>1&&fps<58&&scale>.75){scale-=.15;resize()}frames=0;fpsT=0}
 if(state==='race'){acc+=dt;while(acc>=DT){for(const c of cars){c.px=c.x;c.pz=c.z;c.py=c.y;c.pa=c.a}step(DT);acc-=DT}sync(dt,acc/DT);hudT+=dt;if(hudT>.08){hudT=0;drawHud()}}
 else if(state==='photo'){replay.t+=dt*.25;const q=track.s[0],u=track.w+7;
  for(const i of[0,replay.j]){const[x,y,z,a]=X.sample(replay.t,i),g=cars[i].m.g;g.position.set(x,y,z);g.rotation.set(0,a,0);g.visible=true}
  cam.position.set(q.x+Math.cos(q.h)*u,q.y+2.5,q.z-Math.sin(q.h)*u);cam.lookAt(q.x,q.y+.8,q.z);cam.fov=50;cam.updateProjectionMatrix();
  const e=$('#msg');e.innerText=replay.text;e.style.cssText='font-size:28px;top:12%';
  if(replay.t>replay.end){state='race';e.style.cssText='';e.textContent='';snap=true;show('results')}}
 else if(preview){const[a,d,y]=view==='free'?orb:VIEWS[view],k=1-Math.exp(-8*dt),p=preview.g;
  if(view==='spin')p.rotation.y+=dt*.5;else if(view!=='free')p.rotation.y-=wrap(p.rotation.y)*k;
  yaw+=wrap(a-yaw)*k;dist+=(d-dist)*k;pitch+=(y-pitch)*k;const r=Math.cos(pitch)*dist;
  cam.position.set(Math.sin(yaw)*r,.8+Math.sin(pitch)*dist,Math.cos(yaw)*r);cam.lookAt(0,.8,0);cam.fov=55;cam.near=.3;
  if(innerWidth>800)cam.setViewOffset(innerWidth,innerHeight,-innerWidth*.22,0,innerWidth,innerHeight);else cam.updateProjectionMatrix()}
 else if(state==='menu'){const t=now/9000;cam.position.set(Math.cos(t)*200,90,Math.sin(t)*200);cam.lookAt(0,0,0)}
 A.engine(cars[0],state==='race');renderer.render(scene,cam)}
resize();load();show('main');requestAnimationFrame(frame);

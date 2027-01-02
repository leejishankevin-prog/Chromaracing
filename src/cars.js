import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CARS,KITSUNE} from './data.js';
// p: body stations [z, width, height] as fractions; c: cabin [z, width, roof height]
const ST=[
{p:[[-.5,.86,.85],[-.3,1,1],[0,.92,.9],[.3,.98,.85],[.5,.7,.45]],c:[[-.3,.75,.05],[-.14,.68,1],[.06,.68,1],[.23,.78,.05]],head:0,tail:0,wing:1,n:5,ex:2},
{p:[[-.5,.95,.8],[-.3,1,1],[0,.86,.8],[.25,.95,.65],[.5,.5,.25]],c:[[-.34,.6,.05],[-.14,.55,1],[0,.55,1],[.2,.68,.05]],head:1,tail:2,wing:2,n:10,ex:4},
{p:[[-.5,.95,1],[-.3,1,1.05],[0,.9,.85],[.25,1,.9],[.5,.85,.55]],c:[[-.22,.8,.05],[-.1,.7,1],[.1,.7,.95],[.22,.78,.05]],head:2,tail:3,wing:3,n:6,ex:2,scoop:1},
{p:[[-.5,.9,.9],[-.28,1,.95],[.02,.9,.8],[.3,.96,.75],[.5,.8,.4]],c:[[-.34,.75,.05],[-.18,.68,1],[.02,.68,1],[.18,.8,.05]],head:0,tail:1,wing:3,n:8,ex:1},
{p:[[-.5,.95,.9],[-.3,1,.95],[0,.97,.9],[.35,.98,.9],[.5,.95,.75]],c:[[-.34,.85,.05],[-.24,.75,1],[-.05,.75,1],[.04,.84,.05]],head:4,tail:3,wing:1,n:5,ex:4,scoop:1},
{p:[[-.5,.85,.8],[-.3,1,1],[0,.8,.7],[.3,.95,.7],[.5,.45,.2]],c:[[-.25,.6,.05],[-.05,.5,1],[.08,.5,.95],[.3,.62,.05]],head:3,tail:2,wing:1,n:7,ex:2},
{p:[[-.5,.92,1],[-.3,1,1],[0,.93,.95],[.3,1,.9],[.5,.82,.65]],c:[[-.49,.82,.1],[-.42,.76,1],[.04,.76,1],[.2,.82,.05]],head:4,tail:1,wing:2,n:6,ex:1,rack:1},
{p:[[-.5,.7,.7],[-.3,.95,.9],[0,.85,.75],[.25,.9,.7],[.5,.6,.35]],c:[[-.3,.6,.05],[-.1,.55,1],[.1,.55,.9],[.34,.65,.05]],head:3,tail:0,wing:0,n:3,ex:1},
{p:[[-.5,1,1],[-.3,1,1.05],[-.02,.85,.8],[.28,.92,.7],[.5,.75,.3]],c:[[-.4,.65,.05],[-.24,.6,1],[-.08,.6,.95],[.14,.75,.05]],head:2,tail:0,wing:3,n:5,ex:4,scoop:1},
{p:[[-.5,.95,.85],[-.3,1,.95],[0,.88,.75],[.3,1,.8],[.5,.65,.3]],c:[[-.28,.7,.05],[-.08,.6,1],[.12,.6,1],[.3,.72,.05]],head:1,tail:0,wing:2,n:9,ex:2},
{p:[[-.5,.96,.9],[-.3,1,.93],[0,1,.9],[.3,.99,.82],[.5,.95,.66]],c:[[-.42,.82,.08],[-.27,.8,1],[.08,.8,1],[.25,.86,.05]],head:1,tail:1,wing:1,n:6,ex:1}];
function loft(S){ // S: [z, bottom y, top y, half width, top width ratio]
 const v=[],ring=([z,b,t,w,k])=>[[-w*.9,b],[-w,b+(t-b)*.65],[-w*k,t],[w*k,t],[w,b+(t-b)*.65],[w*.9,b]].map(p=>[...p,z]);
 const R=S.map(ring),tri=(a,b,c)=>v.push(...a,...b,...c);
 for(let s=1;s<R.length;s++)for(let i=0;i<6;i++){const A=R[s-1],B=R[s],j=(i+1)%6;tri(A[i],B[i],A[j]);tri(A[j],B[i],B[j])}
 for(let i=1;i<5;i++){const A=R[0],B=R.at(-1);tri(A[0],A[i],A[i+1]);tri(B[0],B[i+1],B[i])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();return g}
function hull(S,boxy){ // S: [z, bottom, top, half width]
 const v=[],ix=[],ring=([z,b,t,w])=>{const h=t-b;return[[.84,0],[.98,.1],[1,.4],[.98,.72],[.88,.93],[.6,1]].flatMap(([x,y])=>[[-x*w,b+h*y,z]]).concat([[.6,1],[.88,.93],[.98,.72],[1,.4],[.98,.1],[.84,0]].map(([x,y])=>[x*w,b+h*y,z]))};
 const R=S.map(boxy?([z,b,t,w])=>{const h=t-b,P=[[.97,0],[1,.08],[1,.4],[1,.75],[.98,.94],[.93,1]];return[...P.map(([x,y])=>[-x*w,b+h*y,z]),...P.slice().reverse().map(([x,y])=>[x*w,b+h*y,z])]}:ring),K=12,add=p=>v.push(...p)/3-1;
 R.forEach(q=>q.forEach(add));
 for(let s=1;s<R.length;s++)for(let i=0;i<K;i++){const a=(s-1)*K,b=s*K,j=(i+1)%K;ix.push(a+i,b+i,a+j,a+j,b+i,b+j)}
 for(const[q,front]of[[R[0],0],[R.at(-1),1]]){const n=q.map(add);for(let i=1;i<K-1;i++)ix.push(n[0],n[front?i+1:i],n[front?i:i+1])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));if(v.some(n=>!Number.isFinite(n)))console.error('bad car geometry');g.setIndex(ix);g.computeVertexNormals();return g}
const clean=g=>{const n=g.index?g.toNonIndexed():g;n.deleteAttribute('uv');return n};
const bx=(w,h,d,x,y,z,ry=0,rz=0)=>new THREE.BoxGeometry(w,h,d).rotateZ(rz).rotateY(ry).translate(x,y,z);
const rod=(r,len,x,y,z,axis='x',n=10)=>{const g=new THREE.CylinderGeometry(r,r,len,n);axis==='x'?g.rotateZ(Math.PI/2):g.rotateX(Math.PI/2);return g.translate(x,y,z)};
const merge=a=>mergeGeometries(a.map(clean));
const cache=[];
function shape(i){if(cache[i])return cache[i];
 const [w,l,h,,,ch,,sp,r]=(i===10?KITSUNE:CARS[i]).d,s=ST[i],base=r*.75,H=h*.95,W=w/2;
 const P={paint:[],trim:[],glass:[],chrome:[],head:[],tail:[],rev:[]};
 const at=z=>{const f=z/l;let k=1;while(k<s.p.length-1&&s.p[k][0]<f)k++;const a=s.p[k-1],b=s.p[k],u=(f-a[0])/(b[0]-a[0]);return{w:W*(a[1]+(b[1]-a[1])*u),t:base+H*(a[2]+(b[2]-a[2])*u)}};
 let line=Array.from({length:41},(_,i)=>{const z=(i/40-.5)*l,q=at(z);return[z,q.w,q.t]});
 for(let n=0;n<2;n++)line=line.map((p,i)=>i&&i<40?[p[0],(line[i-1][1]+2*p[1]+line[i+1][1])/4,(line[i-1][2]+2*p[2]+line[i+1][2])/4]:p);
 P.paint.push(hull(line.map(([z,hw,t])=>{let b=base;for(const a of[-l*.32,l*.32]){const d=Math.abs(z-a),R=r*1.18;if(d<R)b=Math.max(b,r+Math.sqrt(R*R-d*d))}return[z,Math.min(b,t-.1),t,hw]}),i===10));
 // grille, number plates and dark lamp housings
 const n0=at(l/2),r0=at(-l/2);
 for(let k=0;k<3;k++)P.trim.push(bx(n0.w*.8,.025,.05,0,base+.16+k*.07,l/2+.12));
 P.chrome.push(bx(.5,.13,.03,0,base+.2,-l/2-.12),bx(n0.w*.85,.02,.04,0,base+.37,l/2+.12));
 for(const x of[-1,1])P.trim.push(bx(n0.w*.62,.18,.04,x*n0.w*.66,base+(n0.t-base)*.68,l/2+.005),bx(r0.w*.74,.18,.04,x*r0.w*.58,base+(r0.t-base)*.68,-l/2-.005));
 const roofs=s.c.map(([z,k,t])=>({z:z*l,w:W*k,y:at(z*l).t+ch*t}));
 P.glass.push(loft(roofs.map(q=>[q.z,at(q.z).t-.08,q.y,q.w,.72])));
 const[,a,b]=roofs;P.paint.push(loft([a,b].map(q=>[q.z,q.y-.02,q.y+.06,q.w*.74,.92])));
 const nose=at(l/2),rear=at(-l/2),F=l/2,B=-l/2,ny=base+(nose.t-base)*.68,ty=base+(rear.t-base)*.68,nw=nose.w,rw=rear.w;
 P.trim.push(bx(nw*1.9,.2,.2,0,base+.08,F),bx(nw*2.1,.06,.4,0,base-.04,F-.05),bx(nw*.9,(ny-base)*.45,.06,0,base+(ny-base)*.35,F+.09),bx(rw*1.9,.26,.2,0,base+.1,B));
 for(const x of[-.5,-.17,.17,.5])P.trim.push(bx(.05,.2,.45,x*rw,base-.04,B+.12));
 for(const x of[-1,1]){const m=at(-l*.12),d=at(l*.02),mz=roofs[3].z-.15;
  P.trim.push(bx(.12,.13,l*.42,x*W*.9,base+.02,0),bx(.06,H*.34,.55,x*m.w,base+H*.45,-l*.12),bx(.02,H*.6,.025,x*(d.w+.005),base+H*.4,l*.1),bx(.02,H*.6,.025,x*(d.w+.005),base+H*.4,-l*.04),bx(.16,.04,.06,x*(d.w+.03),base+H*.58,0),bx(.2,.04,.06,x*(at(mz).w+.02),at(mz).t,mz),bx(.04,.03,l*.22,x*nw*.45,at(l*.3).t,l*.3));
  P.paint.push(bx(.24,.14,.14,x*(at(mz).w+.14),at(mz).t+.05,mz));
  for(const z of[-l*.32,l*.32])P.trim.push(new THREE.TorusGeometry(r*1.14,.06,4,12,Math.PI).rotateY(Math.PI/2).translate(x*(at(z).w+.01),r,z));
  const hx=x*nw*.66,fz=F+.04;
  if(s.head===0)P.head.push(bx(nw*.55,.07,.08,hx,ny,fz,x*.12));
  if(s.head===1)for(const o of[-.1,.1])P.head.push(rod(.07,.08,hx+o,ny,fz,'z'));
  if(s.head===2)P.head.push(bx(.08,.24,.08,hx,ny-.04,fz,0,-x*.5),bx(.22,.05,.08,hx-x*.1,ny+.07,fz));
  if(s.head===3)P.head.push(bx(nw*.45,.06,.08,hx,ny,fz,0,x*.3),bx(.07,.16,.08,x*nw*.84,ny-.03,fz));
  if(s.head===4){P.head.push(rod(.13,.08,hx,ny,fz,'z',12));P.chrome.push(new THREE.TorusGeometry(.14,.025,4,12).translate(hx,ny,fz+.04))}
  const tx=x*rw*.62,bz=B-.04;
  if(s.tail===0)P.tail.push(bx(rw*.66,.07,.08,x*rw*.36,ty,bz),bx(.07,.18,.08,x*rw*.7,ty-.05,bz));
  if(s.tail===1)P.tail.push(rod(.11,.08,tx,ty,bz,'z',12));
  if(s.tail===2)P.tail.push(bx(rw*.4,.05,.08,tx,ty,bz,0,x*.28),bx(rw*.3,.05,.08,tx,ty-.1,bz,0,x*.28));
  if(s.tail===3)for(const o of[-.09,0,.09])P.tail.push(bx(.06,.22,.08,tx+o,ty,bz));
  P.rev.push(bx(.14,.06,.08,x*rw*.3,base+.18,B-.11));
  const ex=s.ex===4?[.5,.72]:s.ex===2?[.62]:x>0?[0]:[];
  for(const e of ex){P.chrome.push(rod(.09,.25,x*rw*e,base+.08,B-.08,'z'));P.trim.push(rod(.065,.02,x*rw*e,base+.08,B-.21,'z'))}}
 const wy=rear.t+sp*.6;
 if(s.wing===1)P.paint.push(bx(rw*1.7,.08,.28,0,rear.t+.04,B+.16));
 if(s.wing>1){P.paint.push(bx(rw*2.05,.06,.4,0,wy+.1,B+.25));for(const x of[-1,1]){P.trim.push(bx(.07,wy-rear.t+.15,.16,x*rw*.55,(wy+rear.t)/2,B+.3));if(s.wing===3)P.trim.push(bx(.04,.24,.46,x*rw*1.03,wy+.1,B+.25))}}
 if(s.scoop)P.trim.push(bx(W*.55,.14,l*.14,0,at(l*.3).t+.04,l*.3));
 if(s.rack){const y=b.y+.14;for(const z of[a.z+.2,b.z-.2])P.trim.push(bx(b.w*1.7,.06,.08,0,y,z));for(const x of[-.5,0,.5])P.head.push(rod(.08,.08,x*b.w,y+.08,b.z-.1,'z'))}
 const tw=.36,tyre=new THREE.LatheGeometry([[.68,-.5],[.92,-.5],[1,-.32],[1,.32],[.92,.5],[.68,.5]].map(([a,y])=>new THREE.Vector2(a*r,y*tw)),24).rotateZ(Math.PI/2);
 const rim=[new THREE.TorusGeometry(r*.5,r*.025,4,18).rotateY(Math.PI/2).translate(tw*.42,0,0),new THREE.TorusGeometry(r*.66,r*.05,4,18).rotateY(Math.PI/2).translate(tw*.46,0,0),rod(r*.17,.1,tw*.46,0,0)];
 for(let k=0;k<s.n;k++)rim.push(bx(.05,r*.54,r*(s.n>6?.09:.18),tw*.45,r*.39,0).rotateX(k/s.n*Math.PI*2));
 if(i===10){for(const x of[-.22,.22]){P.head.push(bx(.14,.02,l*.2,x,at(l*.34).t+.015,l*.34));P.head.push(bx(.14,.02,b.z-a.z,x,b.y+.075,(a.z+b.z)/2))}}
 let stripe;if(i===10){const S2=[];for(let k=2;k<38;k++){const[z,hw,t]=line[k],z2=line[k+1][0];for(const x of[-1,1])S2.push(bx(.03,.13,z2-z+.01,x*(hw+.012),base+(t-base)*.42,(z+z2)/2))}
  for(const z of[-l*.32,l*.32])for(const x of[-1,1])P.paint.push(new THREE.TorusGeometry(r*1.22,.13,6,14,Math.PI).rotateY(Math.PI/2).translate(x*(at(z).w+.07),r,z));
  P.trim.push(bx(W*2.3,.07,.5,0,base-.03,l/2-.1));for(const x of[-1,1])P.trim.push(bx(.22,.12,l*.36,x*(W+.04),base+.02,0));stripe=merge(S2)}
 const body={};for(const k in P)body[k]=merge(P[k]);
 return cache[i]={body,stripe,side:at(0).w,mid:base+(at(0).t-base)*.72,tyre:clean(tyre),rim:merge(rim),disc:clean(rod(r*.56,.05,tw*.22,0,0,'x',16)),cal:clean(bx(.07,r*.3,r*.45,tw*.3,0,-r*.4)),wheels:[-1,1].flatMap(x=>[1,-1].map(f=>[x,f,x*(at(f*l*.32).w-(i===10?.22:.1)),r,f*l*.32])),back:B}}
const phong=(color,shininess,specular,o)=>new THREE.MeshPhongMaterial({color,shininess,specular,...o});
const flat=color=>new THREE.MeshBasicMaterial({color});
const M={trim:new THREE.MeshLambertMaterial({color:0x14161c}),rubber:new THREE.MeshLambertMaterial({color:0x0d0d10}),glass:phong(0x0b1830,120,0x99bbff),chrome:phong(0xb9c0cc,90,0xffffff),head:flat(0xeaf6ff),cal:flat(0xd8232f),flame:flat(0x2ec5ff)};
const cached={},use=(k,f)=>cached[k]||(cached[k]=f());
export const FINISH=['gloss','metallic','matte'];
const tint=(geo,color)=>{const n=geo.attributes.position.count,k=new THREE.Color(color),a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);const g=geo.clone();g.setAttribute('color',new THREE.Float32BufferAttribute(a,3));return g};
const solid=new THREE.MeshLambertMaterial({vertexColors:true});
export function buildCar(spec,paint,wheelColor,finish='gloss',lite=false){
 const id=spec===KITSUNE?10:CARS.indexOf(spec),S=shape(id),g=new THREE.Group(),chassis=new THREE.Group();g.add(chassis);
 const pm=use(paint+finish+lite,()=>lite||finish==='matte'?new THREE.MeshLambertMaterial({color:paint}):finish==='metallic'?phong(paint,28,0xaaaaaa):phong(paint,110,0x666666));
 const wm=use('w'+wheelColor,()=>phong(wheelColor,60,0xffffff));
 const brake=flat(0x550000),reverse=flat(0x777777);
 const mats={paint:pm,trim:M.trim,glass:M.glass,chrome:M.chrome,head:M.head,tail:brake,rev:reverse};
 const add=(geo,m,par)=>{const o=new THREE.Mesh(geo,m);par.add(o);return o};
 const B=S.body,i=id;
 if(lite){add(use('b'+i+paint,()=>mergeGeometries([tint(B.paint,paint),tint(B.trim,0x14161c),tint(B.glass,0x0b1830),tint(B.chrome,0xb9c0cc),tint(B.head,0xeaf6ff)])),solid,chassis);add(B.tail,brake,chassis);add(B.rev,reverse,chassis)}
 else for(const k in mats)add(B[k],mats[k],chassis);
 if(id===10){add(S.stripe,use('stripe',()=>flat(0xff7a1a)),chassis);
  const lettering=use('decal',()=>{const cv=document.createElement('canvas');cv.width=512;cv.height=64;const x=cv.getContext('2d');x.font='italic 900 52px "Noto Sans JP","Noto Sans CJK JP",sans-serif';x.textAlign='center';x.fillStyle='#fff';x.fillText('狐 きつね',256,50);return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false})});
  for(const x of[-1,1]){const m=add(use('dg',()=>new THREE.PlaneGeometry(1.7,.21)),lettering,chassis);m.position.set(x*(S.side+.03),S.mid,-.05);m.rotation.y=x*Math.PI/2}}
 const wheels=[],front=[];for(const[x,f,px,py,pz]of S.wheels){const pivot=new THREE.Group(),spin=new THREE.Group(),face=new THREE.Group();pivot.position.set(px,py,pz);g.add(pivot);pivot.add(spin);spin.add(face);face.rotation.y=x<0?Math.PI:0;
  if(lite)add(use('h'+i+wheelColor,()=>mergeGeometries([tint(S.tyre,0x0d0d10),tint(S.rim,wheelColor)])),solid,face);else{add(S.tyre,M.rubber,face);add(S.rim,wm,face);add(S.disc,M.chrome,face);add(S.cal,M.cal,pivot).scale.x=x}wheels.push(spin);if(f>0)front.push(pivot)}
 const flame=add(use('fg',()=>new THREE.ConeGeometry(.22,1.6,6).rotateX(-Math.PI/2)),M.flame,chassis);flame.position.set(0,spec.d[8],S.back-1);flame.visible=false;
 return{g,chassis,wheels,front,brake,reverse,flame}}

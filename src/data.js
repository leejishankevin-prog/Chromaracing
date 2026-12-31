// stats: top m/s, accel, steering, grip, brake, nitro. shape: width,length,height,cabin length,cabin z,cabin height,nose taper,spoiler,wheel radius
const car=(name,s,d)=>({name,s,d});
export const CARS=[
car('Vortex S',[60,22,2.4,7,38,16],[2,4.2,.6,2,-.3,.6,.8,.1,.42]),
car('Apex GT',[67,20,2.1,6.6,36,15],[2.1,4.8,.5,1.6,-.6,.5,.45,.25,.42]),
car('Raptor R',[59,27,2.4,6,37,16],[2.2,4,.7,1.5,.1,.7,.6,.7,.5]),
car('Driftline',[59,22,2.8,5,38,15],[1.9,4.3,.5,1.7,-.2,.55,.7,.55,.4]),
car('Titan X',[62,23,2,8.5,34,15],[2.3,4.9,.8,1.7,-.8,.6,.95,.15,.5]),
car('Velocity R',[64,23,2.6,6.5,39,14],[2,4,.45,1.4,.3,.5,.3,.4,.4]),
car('Rallycross',[57,23,2.6,9,40,15],[2,3.7,.8,2.3,-.4,.8,.85,.45,.55]),
car('Phantom',[60,24,2.9,6.4,42,13],[1.7,3.5,.5,1.2,0,.45,.5,0,.36]),
car('Striker',[61,26,2.3,6.6,35,21],[2.1,4.4,.6,1.3,-1,.65,.35,.9,.46]),
car('Zenith X',[64,23,2.45,7.2,39,16],[2.2,4.5,.55,2.4,.1,.45,.4,.3,.44])];
// r: radius of each control point (defines the layout)
const t=(name,desc,diff,w,sky,ground,road,a,b,shape,r,sx,sz,extra={})=>({name,desc,diff,w,sky,ground,road,a,b,shape,r,sx,sz,...extra});
export const TRACKS=[
t('Azure Coast','Long straights by the sea',1,10,0x79cfff,0xe8cf8e,0x56606e,0x2f8f4e,0xc9a36a,'palm',[260,250,270,240,200,230,260,250],1.35,.8,{sea:0x1479c9}),
t('Evergreen','Narrow and technical forest',3,7,0xa8d5c0,0x3f7d3a,0x4a4f52,0x6b4a2b,0x1f5c32,'pine',[240,170,250,160,200,260,150,230,180,220],1,1),
t('Redstone Valley','Wide canyon speedway',1,12,0xffc98a,0xd98a4b,0x6d5a52,0xa84a24,0xc0602e,'rock',[280,270,180,260,290,200],1.3,.9),
t('Neon District','Night street racing',2,8,0x120d33,0x1b1842,0x2c2b45,0x2a2566,0xff3fb4,'tower',[250,250,160,240,250,250,160,240],1,1,{night:1,glow:0x25e0ff}),
t('Summit Run','Winding mountain bends',3,8,0x9fb8d0,0x66755f,0x50555c,0x7b7f86,0xdde5ec,'peak',[220,280,180,210,290,170,240,150,260],1.1,1),
t('Palm Paradise','Curving island roads',2,9,0x6fe0ff,0xf4dc9a,0x6a6f7a,0x8a5a33,0x23b05a,'palm',[190,270,230,160,240,280,180],1,1.1,{sea:0x17c3c3}),
t('Frostbite','Icy sections, less grip',3,9,0xcfe6ff,0xeef4fb,0x66768c,0x5b4636,0xd6ecff,'pine',[250,230,260,150,230,190,270,200],1.2,.9,{ice:1}),
t('Ironworks','Tight corners, long straights',3,8,0x8d8f94,0x55565a,0x34363a,0x666b73,0xe56b1f,'crate',[300,160,150,290,290,150,160,300],1.25,.75),
t('Greenfields','Open country roads',1,11,0xaee2ff,0x86bd45,0x5d5f63,0xb5462f,0xf0d9a0,'house',[230,260,270,220,190,240],1.15,1),
t('Nova Circuit','Fast futuristic loop',2,9,0x05060f,0x0d1020,0x1d2236,0x343c66,0x9b6bff,'crystal',[280,200,220,280,200,220,280,190,230],1.1,1,{night:1,glow:0x39ffb0})];
export function points(t){return t.r.map((r,i)=>{const a=i/t.r.length*Math.PI*2;return[Math.cos(a)*r*t.sx,Math.sin(a)*r*t.sz]})}

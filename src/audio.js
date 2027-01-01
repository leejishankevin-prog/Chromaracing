let ac,master,eng,engF,engG,skid,sfx,mus,noise,step=0,S,wind,tone2,lastGear=0;
const gain=(to,v=0)=>{const g=ac.createGain();g.gain.value=v;g.connect(to);return g};
export function init(set){S=set;if(ac){ac.resume();return}
 ac=new AudioContext();master=gain(ac.destination);sfx=gain(master);mus=gain(master);engG=gain(master);
 engF=ac.createBiquadFilter();engF.type='lowpass';engF.frequency.value=600;engF.connect(engG);
 eng=ac.createOscillator();eng.type='sawtooth';eng.connect(engF);eng.start();
 noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const n=ac.createBufferSource(),bp=ac.createBiquadFilter();n.buffer=noise;n.loop=true;bp.type='bandpass';bp.frequency.value=1400;bp.Q.value=6;skid=gain(sfx);tone2=bp;const ws=ac.createBufferSource(),lp=ac.createBiquadFilter();ws.buffer=noise;ws.loop=true;lp.type='lowpass';lp.frequency.value=500;wind=gain(sfx);ws.connect(lp).connect(wind);ws.start();n.connect(bp).connect(skid);n.start();
 setInterval(()=>{if(ac.state==='running')tone([220,277,330,440,330,277,196,247][step++%8],.3,'triangle',mus,.15)},320);volumes()}
export function volumes(){if(!ac)return;master.gain.value=S.mute?0:S.master;sfx.gain.value=S.sfx;mus.gain.value=S.music}
function tone(f,dur,type,out,v){const o=ac.createOscillator(),g=gain(out,v);o.type=type;o.frequency.value=f;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);o.connect(g);o.start();o.stop(ac.currentTime+dur);o.onended=()=>g.disconnect()}
export const beep=(f,dur=.08)=>ac&&tone(f,dur,'square',sfx,.25);
export function burst(f,dur,v){if(!ac)return;const n=ac.createBufferSource(),lp=ac.createBiquadFilter(),g=gain(sfx,v);n.buffer=noise;lp.type='lowpass';lp.frequency.value=f;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);n.connect(lp).connect(g);n.start();n.stop(ac.currentTime+dur);n.onended=()=>g.disconnect()}
export function engine(c,on){if(!ac)return;const t=ac.currentTime,v=on?Math.abs(c.speed||0):0,gear=(v%17)/17;
 eng.frequency.setTargetAtTime(45+(c?c.spec.s[1]:0)+v*1.6+gear*50,t,.05);engF.frequency.setTargetAtTime(400+v*14,t,.05);
 engG.gain.setTargetAtTime(on?S.engine*.25:0,t,.08);wind.gain.setTargetAtTime(on?Math.min(.35,(v/70)**2*.4):0,t,.1);if(on){tone2.frequency.setTargetAtTime(1000+(c.slide||0)*45,t,.05);const g=v/17|0;if(g!==lastGear){lastGear=g;burst(280,.09,.25)}}
 skid.gain.setTargetAtTime(on&&v>8?Math.min(.4,Math.max(0,c.slide-4)/25):0,t,.05)}

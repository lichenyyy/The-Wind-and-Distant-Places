import {shore,land,path,hypot,exp,max,min,clamp,sin} from './land.js'
// All audio is synthesized locally, including the original pentatonic motif.
export class Soundscape{
 constructor(){
  this.enabled=false;this.volume=.65;this.music=.31;this.note=0;this.nextBird=2;this.nextNote=0;this.bell=0
 }
 open(){
  if(!window.AudioContext)return
  if(!this.ac){
   let c=this.ac=new AudioContext()
   const g=this.master=c.createGain();g.gain.value=0;g.connect(c.destination)
   this.piano=c.createGain();this.piano.connect(g)
   const verb=this.verb=c.createConvolver(),imp=c.createBuffer(2,c.sampleRate*2.7,c.sampleRate)
   for(let i=0;i<2;i++){
    const a=imp.getChannelData(i)
    for(let j=0;j<a.length;j++)a[j]=(Math.random()-.5)*(1-j/a.length)**3*.68
   }
   verb.buffer=imp;verb.connect(g)
   let wet=c.createGain();wet.gain.value=.39;wet.connect(verb);this.piano.connect(wet)
   const buffer=this.buffer=c.createBuffer(1,c.sampleRate*6,c.sampleRate),data=buffer.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   this.wind=this.loop(435,.53)
   this.leaf=this.loop(2150,.28);this.ripple=this.loop(940,1.22);this.rain=this.loop(4960,.25)
  }
  if(this.ac.state==='suspended')this.ac.resume().catch(()=>{})
  this.set(true)
 }
 set(on){
  this.enabled=on
  if(this.ac)this.master.gain.setTargetAtTime(on?this.volume:0,this.ac.currentTime,.09)
 }
 loop(freq,q){
  let c=this.ac,a=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain()
  b.type='bandpass';b.frequency.value=freq;b.Q.value=q
  a.buffer=this.buffer;a.loop=true;a.connect(b);b.connect(g);g.gain.value=0;g.connect(this.master)
  a.start(0,Math.random()*3)
  return g.gain
 }
 tone(hz,when,dur,amp,dest=this.master,to=0,attack=.009){
  let c=this.ac,o=c.createOscillator(),g=c.createGain()
  o.frequency.setValueAtTime(hz,when)
  if(to)o.frequency.exponentialRampToValueAtTime(to,when+dur*.64)
  g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(amp,when+attack)
  g.gain.exponentialRampToValueAtTime(.00001,when+dur)
  o.connect(g);g.connect(dest);o.start(when);o.stop(when+dur+.04)
 }
 chime(t,vol){
  for(let [ratio,l] of [[1,.65],[2.01,.26],[2.73,.12],[4.12,.082]])this.tone(293.66*ratio,t,5.7,vol*l,this.verb,0,.029)
 }
 step(t,x,z){
  let c=this.ac,a=c.createBufferSource(),g=c.createGain(),eq=c.createBiquadFilter()
  eq.type='lowpass';eq.frequency.value=path(x,z)<.1?1080:2350
  a.buffer=this.buffer;a.connect(eq);eq.connect(g);g.connect(this.master)
  g.gain.setValueAtTime(.064,t);g.gain.exponentialRampToValueAtTime(.0001,t+.183)
  a.start(t,Math.random()*3,.19);this.tone(128+Math.random()*34,t,.127,.029,this.master,61)
 }
 update(walker,wx,night){
  let c=this.ac
  if(!c||!this.enabled||c.state!=='running')return
  let t=c.currentTime,{x,z}=walker.view
  let lake=exp(-max(0,shore(x,z))*.158),town=hypot(x+31,z+18),wind=1+.24*sin(t*.58)+.16*sin(t*.75)
  let adjust=(param,v)=>param.setTargetAtTime(v,t,.21)
  adjust(this.wind,.11*wind);adjust(this.leaf,.022*wind)
  adjust(this.ripple,lake*(.112+.047*sin(t*2.39)+.017*sin(t*3.7)));adjust(this.rain,.103*wx.rain);adjust(this.piano.gain,this.music)
  if(!walker.free&&!walker.seated&&walker.foot>.84){
   this.step(t,x,z);walker.foot=0
  }
  if(t>this.nextBird){
   if(!night){
    let freq=2100+Math.random()*1410
    for(let j=0;j<3;j++)this.tone(freq*(.88+j*.081),t+.156*j,.154,.014/(j+1),this.master,freq*(j===2?.8:1.31),.025)
   }else for(let j=0;j<5;j++)this.tone(3460,t+.092*j,.073,.004)
   this.nextBird=t+3+Math.random()*7
  }
  if(t>this.bell&&town<38){this.chime(t,.067);this.chime(t+3,.052);this.bell=t+70}
  if(t>=this.nextNote){
   const notes=[0,7,14,16,19,14,7,null,-3,4,9,14,16,19,21,null,-5,2,7,11,14,7,2,null,-8,-1,4,9,7,2,0,null]
   let n=notes[this.note%notes.length]
   if(n!==null){
    let f=220*2**(n/12)
    this.tone(f,t,4.63,.114,this.piano,0,.027);this.tone(f*2.002,t,2,.026,this.piano,0,.016);this.tone(f*3.003,t,1.21,.012,this.piano)
    if(this.note%8===0)this.tone(f/2,t,6.7,.09,this.piano,0,.08)
   }
   this.note++;this.nextNote=t+(n===null?2.28:this.note%3===0?1.22:.77)
  }
 }
}

import samples from '../art/sounds.json'
const bank={}
export function play(name,level=1,speed=1,pos=0,delay=0){
 if(!enabled||!ctx)return
 let buffer=bank[name]
 if(!buffer){
   const raw=atob(samples[name])
   buffer=ctx.createBuffer(1,raw.length>>1,32000)
   const data=buffer.getChannelData(0)
   for(let j=0;j<data.length;j++)data[j]=((raw.charCodeAt(j*2)|(raw.charCodeAt(j*2+1)<<8))<<16>>16)/32768
   bank[name]=buffer
 }
 const s=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner()
 s.buffer=buffer;s.playbackRate.value=speed*(.962+Math.random()*.076)
 p.pan.value=Math.max(-.6,Math.min(.6,pos/6));g.gain.value=level
 s.connect(g);g.connect(p);p.connect(out);s.start(ctx.currentTime+delay)
}
let ctx,out,air,enabled=true,step=0,next=0
export function unlock(){
 if(!enabled||!window.AudioContext)return
 if(!ctx){
   ctx=new AudioContext();out=ctx.createGain();out.gain.value=.74
   const limiter=ctx.createDynamicsCompressor()
   limiter.threshold.value=-10;limiter.ratio.value=4
   out.connect(limiter);limiter.connect(ctx.destination)
   air=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);let a=air.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 }
 if(ctx.state==='suspended')ctx.resume()
}
export function mute(on){
 enabled=on
 if(enabled)unlock()
 if(ctx)out.gain.setTargetAtTime(on?.74:0,ctx.currentTime,.023)
}
function note(freq,end,len,vol,type='sine',delay=0){
 const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay
 o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+len)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(g);g.connect(out);o.start(t);o.stop(t+len+.01)
}
function noise(f1,f2,len,v){
 let src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime
 src.buffer=air;filter.type='bandpass';filter.frequency.setValueAtTime(f1,t);filter.frequency.exponentialRampToValueAtTime(f2,t+len)
 g.gain.setValueAtTime(v*.08,t);g.gain.exponentialRampToValueAtTime(v,t+.024);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 src.connect(filter);filter.connect(g);g.connect(out);src.start(t,Math.random()*.75,len)
}
export function sound(k){
 if(!ctx||!enabled)return
 switch(k){
   case 'go':note(210,49,.57,.48);note(784,731,.83,.081,'triangle');noise(7000,214,.31,.45);break
   case 'tap':note(670,354,.105,.137);noise(5000,2400,.077,.18);break
   case 'swing':noise(370,5200,.217,.79);note(202,59,.152,.153);break
   case 'dash':noise(990,194,.34,.87);break
   case 'shoot':noise(6200,150,.34,1.12);note(244,41,.319,.55,'triangle');break
   case 'hit':case 'heavy':
     note(205,37,.29,.617);noise(3300,100,.276,1.12);note(927,514,.21,.084,'square')
     if(k==='heavy')note(126,32,.74,.69)
     break
   case 'block':case 'parry':
     noise(6300,430,.238,.96)
     for(let v of [934,1366,2297,3653])note(v,v*.915,k==='parry'?1.14:.479,.103)
     break
   case 'ult':noise(87,6800,.92,.93);note(61,287,.814,.33);note(831,199,.79,.18,'triangle');break
   case 'ko':note(110,36,1.56,.81);note(489,437,1.88,.094);noise(1554,91,1,.86);break
 }
}
export function score(battle){
 if(!enabled||!ctx||ctx.currentTime<next)return
 next=ctx.currentTime+(battle?.304:.567)
 const beat=step++%16
 const root=step%64<32?73.42:65.41
 if(beat%4===0){note(root*1.9,root*.682,.729,battle?.37:.216);note(root,root,2.21,.156)}
 if(battle&&[3,6,7,10,13,14].includes(beat)){note(157,69,.241,.136);noise(3140,319,.106,.161)}
 if([1,6,9,15].includes(beat)){
   const f=root*[4,4.5,5.333,6,7.125][Math.floor(Math.random()*5)]
   note(f,f*.996,1.68,.068,'triangle');note(f*2,f*2.01,.93,.023);note(f,f,1.25,.026,'sine',.28)
 }
}


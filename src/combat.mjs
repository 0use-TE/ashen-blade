export const roster=[
 {name:'铁誓骑士',title:'THE KNIGHT',style:'重剑',move:'裂地斩',ult:'王权裁决',note:'重剑破防，剑气沿地面向前推进。',color:'#ffc069',speed:3.5,rate:.92,reach:2.05,power:1.15,archetype:'bruiser'},
 {name:'影忍',title:'THE SHINOBI',style:'忍刀',move:'瞬影袭',ult:'十字残杀',note:'快速贴身，穿过对手后回身斩击。',color:'#ff533d',speed:4.35,rate:1.13,reach:1.79,power:.94,archetype:'assassin'},
 {name:'龙骧武者',title:'THE SPEAR',style:'长枪',move:'游龙刺',ult:'苍龙出海',note:'长枪控距，向前突进连续刺击。',color:'#5fffe0',speed:3.78,rate:1,reach:2.44,power:.97,archetype:'lancer'},
 {name:'荒原牛仔',title:'THE OUTLAW',style:'左轮',move:'连珠弹',ult:'落日枪决',note:'近身枪托连击，重击可远射，技能连发三枪。',color:'#73cbff',speed:3.86,rate:1.02,reach:1.55,power:.98,archetype:'ranger'}
]
export const STEP=1/120, RADIUS=5.3
export const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x))
export const angleDist=(x,y)=>Math.atan2(Math.sin(y-x),Math.cos(y-x))
const basic=[
 // duration, strike time, next attack, dodge cancel, damage, push, stagger, advance
 [.345,.119,.209,.14,7,.14,.214,.32],
 [.37,.125,.218,.14,8,.15,.231,.36],
 [.53,.176,.36,.245,12,.77,.291,.5],
 [.69,.292,.46,.32,19,1.22,.38,.65]
]
const skills=[
 [.71,[.265],.484,.298,20,1.15,.35,.24],
 [.56,[.295],.363,.303,17,.34,.295,3.65],
 [.68,[.20,.305,.42],.493,.429,7,.25,.19,2.05],
 [.72,[.15,.295,.45],.529,.455,6.5,.42,.12,.02]
]
export const actions=['light','heavy','dash','skill','ult','guard']
export function input(){return {x:0,z:0,guard:false,buttons:[]}}
function fighter(i,id){
  return {i,id,stats:roster[id],x:i?2.25:-2.25,z:0,angle:i?-Math.PI/2:Math.PI/2,
    vx:0,vz:0,kx:0,kz:0,hp:100,energy:22,skill:0,dash:0,guard:0,parry:0,parryFlash:0,combo:0,
    chain:0,link:0,comboTime:0,act:null,stun:0,blink:0,walk:i*Math.PI,queue:[],decision:0,
    dodged:0,mind:input(),speed:0,turn:0,serial:0}
}
export class Duel{
 constructor(ids=[0,1],cpu=1,fx=()=>{},random=Math.random){
   this.ids=ids;this.fx=fx;this.cpu=cpu;this.rand=random;this.round=1;this.wins=[0,0];this.reset()
 }
 reset(){
   this.p=this.ids.map((id,i)=>fighter(i,id))
   if(this.cpu===2){const b=this.p[1];b.hp=160;b.maxHp=160;b.energy=58;b.stats={...b.stats,name:'烬王·'+b.stats.name,power:b.stats.power*1.1,rate:b.stats.rate*1.08};b.boss=true}
   this.time=75;this.stop=0;this.elapsed=0;this.phase='intro';this.wait=1.75;this.winner=-1;this.shots=[]
 }
 emit(kind,p,more={}){this.fx({kind,p,...more})}
 ai(p,o,dt){
   const level=this.cpu,r=this.rand
   p.decision-=dt
   if(p.decision>0)return p.mind
   p.decision=[.32,.185,.115][level]*(.78+r()*.55)
   const b=p.mind=input(),dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz)||1
   const melee=p.stats.reach,gun=p.id===3,threat=o.act&&o.act.name!=='dash' && (d<o.stats.reach+.65||o.id===3)
   const go=(x,z)=>{b.x=(dx*x-dz*z)/d;b.z=(dz*x+dx*z)/d}
   if((threat||this.shots.some(s=>s.p!==p&&Math.hypot(s.x-p.x,s.z-p.z)<2.7))&&r()<[.13,.46,.72][level]&&!p.stun){
     if(!p.dash&&r()<.38){go(-.45,r()<.5?1:-1);b.buttons.push('dash')}
     else b.guard=true
   }else if((p.stats.archetype==='assassin'||p.boss)&&r()<[.29,.2,.12][level]){go(-.25,r()<.5?1:-1);if(!p.dash)b.buttons.push('dash')}
   else if(p.stats.archetype==='lancer'&&d<5&&r()<.28){go(1,0);b.buttons.push('skill')}
   else if(r()<[.29,.12,.045][level])go(-.5,.68)
   else if(p.energy>=100&&d<(gun?7:3.5))b.buttons.push('ult')
   else if(!p.skill&&d<6&&r()<[.125,.22,.34][level])b.buttons.push('skill')
   else if(d<melee+.18 || gun&&d<6.7){
     if(d>melee&&gun||o.guard||r()<.22)b.buttons.push('heavy')
     else b.buttons.push('light')
     go(.3,0)
   }else{
     go(1,.28*Math.sin(this.elapsed*2))
     if(!p.dash&&d>3.5&&r()<.26)b.buttons.push('dash')
   }
   return b
 }
 start(p,k,b){
   const st=p.stats,d=p.id
   let a={name:k,t:0,index:0,serial:++p.serial,angle:p.angle,connected:false}
   if(k==='dash'){
     const n=Math.hypot(b.x,b.z)
     a.angle=n>.1?Math.atan2(b.x,b.z):p.angle
     Object.assign(a,{dur:.325,next:.175,cancel:.3,advance:1.92,times:[]})
     p.dash=.71;p.guard=0
   }else{
     let spec
     if(k==='skill'){
       p.skill=[5.5,4.4,5,5.8][d];spec=skills[d]
     }else if(k==='ult'){
       p.energy=0
       spec=[1.05,[.22,.377,.532,.755],.92,.83,[10,9,9,9][d],1.44,.36,2.15]
       if(d===3)spec[7]=.12
     }else{
       const j=k==='heavy'?3:(p.link>0?p.chain:0)
       a.j=j
       spec=basic[j].slice()
       for(let i=0;i<4;i++)spec[i]/=st.rate
       spec[1]=[spec[1]]
       if(d===3&&j===3){spec=[.62,[.245],.54,.305,12,.56,.218,.02]}
       p.chain=(j+1)%3;p.link=j<2?.72:0
     }
     const [dur,times,next,cancel,damage,push,stagger,advance]=spec
     const shot=(d===3&&k!=='light')||(d===0&&k==='skill')
     Object.assign(a,{dur,times,next,cancel,damage,push,stagger,advance,shot})
     p.guard=0
   }
   if(d===1&&k==='skill'){
     const o=this.p[1-p.i]
     a.advance=Math.min(a.advance,1.45+Math.hypot(o.x-p.x,o.z-p.z))
   }
   p.act=a
   this.emit('start',p,{a})
 }
 control(p,o,b,dt){
   for(const k of ['skill','dash','stun','blink','link','comboTime','parry','parryFlash','dodged'])p[k]=Math.max(0,p[k]-dt)
   if(!p.comboTime)p.combo=0
   const q=p.queue
   while(q.length&&q[0].until<this.elapsed)q.shift()
   const wanted=Math.atan2(o.x-p.x,o.z-p.z)
   let a=p.act
   if(a&&a.t>=a.dur)a=p.act=null
   if(!a||a.name==='dash'||a.t<a.times[0]*.65||a.name==='ult'||p.id===1&&a.name==='skill'){
     p.angle+=angleDist(p.angle,wanted)*(1-Math.exp(-dt*27))
   }
   if(p.stun<=0){
     for(let i=0;i<q.length;i++){
       const k=q[i].k
       if((k==='skill'&&p.skill)||(k==='dash'&&p.dash)||(k==='ult'&&p.energy<100))continue
       if(a&&a.t+.00001<(k==='dash'?a.cancel:a.next))continue
       if(k!=='dash')p.angle=wanted
       this.start(p,k,q[i].b)
       q.splice(0,i+1);a=p.act;break
     }
   }
   if(b.guard&&!a&&!p.stun){if(!p.guard)p.parry=.104;p.guard+=dt}
   else p.guard=0
   let v=(!p.stun&&!a?1:0)*(p.guard?.36:1)*p.stats.speed
   const len=Math.max(1,Math.hypot(b.x,b.z))
   const acc=1-Math.exp(-dt*(a?37:24))
   p.vx+=(b.x*v/len-p.vx)*acc;p.vz+=(b.z*v/len-p.vz)*acc
   p.speed=Math.hypot(p.vx,p.vz);p.walk+=p.speed*dt*3.65
   p.x+=(p.vx+p.kx)*dt;p.z+=(p.vz+p.kz)*dt;p.kx*=Math.exp(-11*dt);p.kz*=Math.exp(-11*dt)
   if(!a)return
   const dash=a.name==='dash',shadow=p.id===1&&a.name==='skill'
   const interval=dash?.255:shadow?.24:a.times[0]+.045
   const f=t=>1-Math.pow(1-clamp(t/interval),dash?2:1.38)
   let dist=a.advance*(f(a.t+dt)-f(a.t))
   if(!dash&&!shadow)dist=clamp(dist,0,Math.max(0,Math.hypot(o.x-p.x,o.z-p.z)-1.05))
   p.x+=Math.sin(a.angle)*dist;p.z+=Math.cos(a.angle)*dist
   a.t+=dt
 }
 intangible(p){
   let a=p.act
   return a&&((a.name==='dash'&&a.t<.198)||(a.name==='skill'&&p.id===1&&a.t<.239))
 }
 strike(p,o,a,idx,angle){
   if(this.intangible(o)){
     if(!o.dodged){o.dodged=.4;o.energy=clamp(o.energy+10,0,100);this.emit('evade',o)}
     return
   }
   const block=o.guard>0,parry=block&&o.parry>0,fin=idx===a.times.length-1,ult=a.name==='ult',heavy=a.name==='heavy'&&!a.shot
   let damage=a.damage*p.stats.power*(ult&&fin?1.38:1)
   if(parry){
     damage=0
     if(!a.shot&&!ult){p.stun=.39;p.act=null}
     o.parryFlash=.647;o.energy+=14;o.combo++;o.comboTime=1.25;this.emit('parry',o);this.stop=.095
   }else if(block){
     damage*=heavy?.46:ult?.32:.12
     if(heavy)o.stun=.245
     this.stop=.025
   }else{
     if(o.act?.name!=='ult'){
       o.stun=fin?a.stagger:ult?.24:a.stagger;o.act=null;o.chain=0;o.link=0
     }
     o.blink=.12;p.combo++;p.comboTime=p.combo>=5?1.35:.89
     this.stop=fin?(heavy||ult?.058:.034):p.combo>=5?.04:.02
   }
   if(!ult)p.energy+=block?4:9
   o.energy+=damage*.85
   p.energy=clamp(p.energy,0,100);o.energy=clamp(o.energy,0,100)
   o.hp=Math.max(0,o.hp-damage)
   const kick=(fin?a.push:.08)*(block?.42:1)*10.5
   o.kx=Math.sin(angle)*kick;o.kz=Math.cos(angle)*kick
   a.connected=true
   this.emit('hit',o,{attacker:p,block,heavy:heavy||ult&&fin,damage,parry,combo:p.combo,finisher:fin})
 }
 attack(p,o){
   const a=p.act
   if(!a||a.index>=a.times.length||a.t<a.times[a.index])return
   const idx=a.index++,dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz)
   const angle=Math.atan2(dx,dz),diff=Math.abs(angleDist(p.angle,angle))
   const k=a.name
   if(a.shot){
     const v=p.id===3?16:8.8
     const dir=k==='ult'||diff<.2?angle:p.angle
     const s={x:p.x,z:p.z,dx:Math.sin(dir),dz:Math.cos(dir),dir,p,a,idx,v,t:0}
     this.shots.push(s)
     this.emit('shoot',p,{s})
   }else{
     const reach=p.stats.reach+(k==='ult'?1.06:k==='skill'?.88:k==='heavy'?.25:0)
     this.emit('swing',p,{a,idx})
     if(d<=reach&&(diff<1.34||k==='ult'||k==='skill'))this.strike(p,o,a,idx,angle)
   }
 }
 constrain(){
   const [p,o]=this.p
   for(let n=0;n<2;n++){
     const dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz)
     if(d<.98&&!this.intangible(p)&&!this.intangible(o)){
       const m=(.98-d)*.5,xx=d?dx/d:1,zz=d?dz/d:0
       p.x-=m*xx;p.z-=m*zz;o.x+=m*xx;o.z+=m*zz
     }
     for(let f of this.p){
       const a=Math.hypot(f.x,f.z)
       if(a>RADIUS){f.x*=RADIUS/a;f.z*=RADIUS/a}
     }
   }
 }
 step(dt,inputs){
   if(this.phase!=='play'){
     this.wait-=dt
     if(this.phase==='intro'&&this.wait<=0){this.phase='play';this.emit('fight',null)}
     if(this.phase==='out'&&this.wait<=0){
       if(Math.max(...this.wins)>=2){this.phase='end';this.emit('end',null)}
       else{this.round++;this.reset();this.emit('reset',null)}
     }
     return
   }
   const ps=this.p
   for(let i=0;i<2;i++){
     const p=ps[i],b=i&&this.cpu>=0?this.ai(p,ps[0],dt):inputs[i]
     p.input=b
     for(const k of b.buttons.splice(0)){
       if(k==='dash'&&p.dash<=.24)p.queue.length=0
       if(k==='ult'&&p.energy<100||k==='skill'&&p.skill>.24||k==='dash'&&p.dash>.24)continue
       if(p.queue.length<3)p.queue.push({k,until:this.elapsed+.24+Math.min(1,p.queue.length)*.211,b:{x:b.x,z:b.z}})
     }
   }
   if(this.stop>0){this.stop-=dt;return}
   this.elapsed+=dt;this.time-=dt
   for(const p of ps)this.control(p,ps[1-p.i],p.input,dt)
   const boss=ps[1]
   if(boss.boss&&boss.hp<80&&!boss.rage){boss.rage=true;boss.stats={...boss.stats,power:boss.stats.power*1.18,rate:boss.stats.rate*1.12};boss.energy=100;this.emit('rage',boss)}
   this.constrain()
   for(const i of (Math.round(this.elapsed/STEP)%2?[0,1]:[1,0]))this.attack(ps[i],ps[1-i])
   for(let j=this.shots.length-1;j>=0;j--){
     const s=this.shots[j],o=ps[1-s.p.i]
     s.x+=s.dx*dt*s.v;s.z+=s.dz*dt*s.v;s.t+=dt
     if(Math.hypot(o.x-s.x,o.z-s.z)<(s.p.id===3?.44:.78)){
       this.strike(s.p,o,s.a,s.idx,s.dir);this.shots.splice(j,1)
     }else if(s.t*s.v>11)this.shots.splice(j,1)
   }
   if(this.time<=0||ps.some(p=>!p.hp)){
     this.winner=ps[0].hp===ps[1].hp?-1:ps[0].hp>ps[1].hp?0:1
     if(this.winner!==-1)this.wins[this.winner]++
     for(let p of ps){p.act=null;p.stun=0;p.blink=0;p.guard=0;p.speed=0;p.vx=p.vz=0}
     this.shots.length=0;this.phase='out';this.wait=2.55;this.emit('ko',null)
   }
 }
}


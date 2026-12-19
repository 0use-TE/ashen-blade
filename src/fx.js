import * as T from 'three'
import {joint,V,PI} from './forge.js'
import {glow,texture} from './stage.js'
import {sound,play} from './audio.js'
const add={blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}
const rot=new T.Quaternion(),up=V(0,1,0),one=new T.Object3D(),vec=V(),col=new T.Color()
export class Effects{
 constructor(scene){
   this.root=joint(scene);this.shake=0
   const tex=texture(256,(c,n)=>{
     const g=c.createLinearGradient(0,0,0,n)
     ;[[0,'#fff0'],[.51,'#fff1'],[.87,'#fffa'],[.92,'#ffff'],[.98,'#fff0']].forEach(([t,k])=>g.addColorStop(t,k))
     c.fillStyle=g;c.fillRect(0,0,n,n)
     for(let j=0;j<7;j++){c.fillStyle='#fff5';c.fillRect(0,127+Math.random()*97,n,Math.random()*4)}
   })
   const geo=new T.RingGeometry(.27,1,48,1,-1.49,2.98)
   for(let j=0;j<49;j++){
     const a=1-Math.sin(PI*j/48)
     for(let k of [0,1]){
       const i=j+49*k
       geo.attributes.uv.setXY(i,j/48,k)
       const r=(k?1:.27+a*.73)*(1-a*.185)
       geo.attributes.position.setXYZ(i,Math.cos(j/48*2.98-1.49)*r,Math.sin(j/48*2.98-1.49)*r,0)
     }
   }
   this.arcs=Array.from({length:6},()=>{
     const holder=joint(this.root),s=new T.Mesh(geo,new T.MeshBasicMaterial({...add,map:tex}))
     holder.add(s)
     const line=new T.Mesh(geo,new T.MeshBasicMaterial({...add,map:tex,color:0xfff4ea}))
     line.scale.y=.991;line.scale.x=.994;s.add(line)
     return {holder,s,line,age:1}
   })
   this.flash=glow(V(),this.root,0xffcc66,1.8)
   this.flash.material.opacity=0
   this.parts=[]
   this.streaks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({...add,opacity:.55}),36)
   this.streaks.frustumCulled=false;this.streaks.setColorAt(0,new T.Color(0xffab54));this.streaks.count=0;this.root.add(this.streaks)
   this.waves=[0,1].map(()=>{
     const s=new T.Mesh(new T.RingGeometry(.913,1,48),new T.MeshBasicMaterial({...add,map:tex}))
     s.rotation.x=-PI*.5;s.visible=false;this.root.add(s)
     return {s,t:1}
   })
   this.sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({...add}),196)
   this.sparks.frustumCulled=false;this.root.add(this.sparks);this.sparks.count=0
   this.shots=Array.from({length:12},()=>{
     let s=joint(this.root)
     s.add(new T.Mesh(new T.SphereGeometry(.105,8,6),new T.MeshBasicMaterial({...add,color:0xffffdc})))
     const halo=glow(V(),s,0xffbf84,1.12,1.84)
     const ring=new T.Mesh(new T.TorusGeometry(.56,.043,5,26,PI),new T.MeshBasicMaterial({...add,color:0xff9034}))
     ring.rotation.set(0,PI*.5,PI*.31)
     s.add(ring);s.visible=false;return {s,halo,ring}
   })
 }
 prepare(renderer,scene,camera){
   this.sparks.setColorAt(0,new T.Color(0xff9134))
   // Compile the effect variants before the first hit.
   renderer.compile(this.root,camera,scene)
 }
 clear(){
   this.parts.length=0;this.shake=0;this.sparks.count=0
   this.flash.material.opacity=0
   this.streaks.count=0;for(let w of this.waves){w.s.visible=false;w.t=1}
   for(let a of this.arcs){a.holder.visible=false;a.age=1}
   for(let a of this.shots)a.s.visible=false
 }
 spawn(p,n,c,dash=false){
   for(let j=0;j<n;j++){
     const a=PI*2*Math.random(),speed=1+Math.random()*(dash?2.2:6.53)
     this.parts.push({x:p.x+(Math.random()-.5)*.22,y:dash?.072:1.17,z:p.z,vx:Math.sin(a)*speed,vy:Math.random()*5-(dash?0:1.7),vz:Math.cos(a)*speed,life:.176+Math.random()*.26,c:j%4?c:'#ff9c4d'})
   }
 }
 pulse(p,c,size){
   this.flash.position.set(p.x,1.23,p.z+.26);this.flash.material.color.set(c)
   this.flash.material.opacity=1.84;this.flash.scale.setScalar(size)
 }
 handle(event){
   const {kind:k,p,a,idx}=event
   const c=p?.stats.color
   if(k==='hit'){
     const tone=event.block?'#a4dcff':event.attacker.stats.color
     this.shake=event.heavy?.127:.056
     if(event.combo>=3&&!event.block){this.shake=Math.max(this.shake,.08);this.pulse(p,tone,event.combo>=5?3.3:2.1);play('finisher',event.combo>=5?1.12:.82,.7,p.x)}
     this.spawn(p,event.heavy?83:43,tone)
     this.pulse(p,tone,event.heavy?2.6:1.61)
     if(event.block)play(event.parry?'deflect':'steel',1.18,1,p.x)
     else{
       play('strike'+event.attacker.id,event.heavy?1.34:1.09,event.heavy?.78:1,p.x)
       if(!p.blinkVoice||event.heavy){play('hurt'+p.id,.93,1,p.x,.034);p.blinkVoice=.213}
     }
   }
   if(k==='start'){
     if(!a.shot&&['heavy','light'].includes(a.name)){
       const hard=a.name==='heavy'
       play('swing'+p.id,hard?1.35:1,hard?.78:1,p.x,Math.max(.001,a.times[0]-.112))
       if(hard||a.j===2)play('cry'+p.id,.84,1,p.x)
     }
     if(a.name==='skill'||a.name==='ult'){
       const w=this.waves[p.i]
       w.s.position.set(p.x,.031,p.z);w.s.material.color.set(c);w.t=0
     }
     if(a.name==='dash'){this.spawn(p,18,c,true);play('roll',1,1,p.x)}
     if(a.name==='ult'){this.spawn(p,36,c);this.pulse(p,c,4);play('finisher',1,.89,p.x);play('cry'+p.id,1,.9,p.x)}
     if(a.name==='skill'){play('art'+p.id,1,1,p.x);play('cry'+p.id,.9,1,p.x);this.spawn(p,14,c,true)}
   }
   if(k==='shoot'){play(p.id===3?'pistol':'swing0',1.12,p.id===3?1:.61,p.x);this.pulse(p,c,1.27)}
   if(k==='swing'){
     const r=this.arcs.find(i=>i.age>.221)||this.arcs[0]
     const side=((a.j||0)+idx)%2?-1:1
     r.holder.position.set(p.x,1.24,p.z)
     r.holder.rotation.set(0,p.angle,a.name==='heavy'?1.331:side*.405,'YXZ')
     r.age=0;r.side=side;r.big=a.name==='ult';r.size=p.stats.reach*(r.big?1.21:1)
     r.s.material.color.set(c);if(a.name==='ult'||a.name==='skill')play('swing'+p.id,1.12,.96,p.x)
   }
   if(k==='ko'){sound('ko');this.shake=.176}
   if(k==='rage'){this.shake=.22;this.pulse(p,'#ff4b28',4.2);this.spawn(p,110,'#ff6138');play('finisher',1.2,.9,p.x)}
   if(k==='fight')sound('go')
   if(k==='reset')this.clear()
 }
 frame(dt,game){
   this.shake*=Math.exp(-18*dt);this.flash.material.opacity*=Math.exp(-22*dt)
   for(let r of this.arcs){
     r.age+=dt
     const u=r.age/.221
     if(!(r.holder.visible=u<1))continue
     r.s.rotation.set(-PI/2,0,-PI/2+r.side*(u-.26)*.831,'XYZ')
     r.s.scale.setScalar(r.size*(.847+.23*u))
     r.s.material.opacity=(1-u)*.88
     r.line.material.opacity=(1-u)**3*.64
   }
   let lines=0
   for(const w of this.waves){
     w.t+=dt
     if(!(w.s.visible=w.t<.46))continue
     w.s.material.opacity=(1-w.t/.46)**2;w.s.scale.setScalar(.36+6.6*w.t)
   }
   for(const p of game.p){
     const a=p.act
     if(a&&(a.name==='dash'&&a.t<.235||a.name==='skill'&&a.t<.292&&(p.id===1||p.id===2)||a.name==='ult'&&a.t<.286)){
       const angle=a.angle,sin=Math.sin(angle),cos=Math.cos(angle)
       for(let j=0;j<16;j++){
         const l=(.354+.203*Math.sin(j*74.4))*(a.name==='dash'?1:1.35)
         const d=l+.53+.244*Math.sin(j*4.73)
         one.position.set(p.x-sin*d+cos*.36*Math.sin(j*395.61),.69+.61*Math.cos(j*78.191),p.z-cos*d-sin*.36*Math.sin(j*395.61))
         one.rotation.set(0,angle,0)
         one.scale.set(.009,.007,l);one.updateMatrix()
         this.streaks.setMatrixAt(lines,one.matrix);this.streaks.setColorAt(lines++,col.set(p.stats.color))
       }
     }
     p.blinkVoice=Math.max(0,(p.blinkVoice||0)-dt)
     let step=Math.floor(p.walk/PI)
     if(step!==p.lastStep&&p.speed>1)play('step',.91,p.id===0?.72:1,p.x)
     p.lastStep=step
     if(game.intangible(p))this.spawn(p,2,p.stats.color,true)
   }
   this.streaks.count=lines;this.streaks.instanceMatrix.needsUpdate=true;this.streaks.instanceColor.needsUpdate=true
   for(let i=0;i<this.shots.length;i++){
     const {s,ring,halo}=this.shots[i],a=game.shots[i]
     if(!(s.visible=!!a))continue
     s.position.set(a.x,a.p.id===3?1.454:.666,a.z)
     s.rotation.y=a.dir;ring.visible=a.p.id===0
     halo.material.color.set(a.p.stats.color)
     s.scale.set(.71,ring.visible?1.76:.73,2.48)
   }
   let n=0
   for(let i=this.parts.length-1;i>=0;i--){
     let s=this.parts[i];s.life-=dt
     if(s.life<=0||n>=196){this.parts.splice(i,1);continue}
     s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt
     s.vy-=12*dt
     const r=Math.min(1,s.life*5)
     one.position.set(s.x,s.y,s.z)
     one.quaternion.setFromUnitVectors(up,vec.set(s.vx,s.vy,s.vz).normalize())
     one.scale.set(.009*r,.129*r,.008*r)
     one.updateMatrix();this.sparks.setMatrixAt(n,one.matrix);this.sparks.setColorAt(n++,col.set(s.c))
   }
   this.sparks.count=n;this.sparks.instanceMatrix.needsUpdate=true
   if(n)this.sparks.instanceColor.needsUpdate=true
 }
}

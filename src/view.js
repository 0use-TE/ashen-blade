import * as T from 'three'
import {createStage} from './stage.js'
import {buildFighter} from './armor.js'
import {pose} from './motion.js'
import {Effects} from './fx.js'
import {clamp} from './combat.mjs'
export class View{
 constructor(){
   const renderer=this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false})
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
   renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.931
   document.body.prepend(renderer.domElement)
   const scene=this.scene=new T.Scene(),camera=this.camera=new T.PerspectiveCamera(33,innerWidth/innerHeight,.055,105)
   this.stage=createStage(scene,camera);this.stage.set(0)
   this.fx=new Effects(scene);this.fx.clear();this.fx.prepare(renderer,scene,camera)
   this.pool=[[],[]];this.actors=[];this.clock=0;this.quality=1;this.scale=1
   this.cam={x:0,y:0,z:0,pitch:0}
   this.resize()
   window.addEventListener('resize',()=>this.resize())
 }
 resize(){
   this.dirty=true;this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix()
   this.renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt([910000,1440000,2850000][this.quality]/(innerWidth*innerHeight)))*this.scale)
   this.renderer.setSize(innerWidth,innerHeight)
 }
 qualityMode(q){
   this.quality=q;this.scale=[.78,1,1][q];this.renderer.shadowMap.enabled=q===2;this.resize()
 }
 preload(){
   for(let i=0;i<4;i++)if(!this.pool[0][i]&&!this.pool[1][i]){
     this.pool[0][i]=buildFighter(i);return false
   }
   return true
 }
 select(ids){
   for(const f of this.actors)this.scene.remove(f.root)
   this.actors=ids.map((id,i)=>{
     const a=ids[0]===id&&i?1:0
     const f=this.pool[a][id]||(!a&&this.pool[1][id])||buildFighter(id)
     this.pool[a][id]=f;this.scene.add(f.root);f.smooth=null
     f.mat.color.set(a?0x98ceff:0xffffff)
     for(const {o} of f.ribbons){if(a)o.material.color.set(0x2466aa)}
     return f
   })
 }
 frame(dt,state,game){
   const {renderer,scene,camera,actors,stage,fx}=this
   this.dirty=false
   const t=this.clock+=dt,menu=state==='home',playing=state==='battle'
   const ps=playing?game.p:menu?
    [{x:-1.043,z:.11,angle:1.169},{x:1.043,z:.16,angle:-1.126}]:
    [{x:-.954,z:0,angle:.37},{x:.954,z:0,angle:-.37}]
   for(let [i,f] of actors.entries()){
     let mode=menu?'show':!playing?'pick':'fight'
     if(playing&&['out','end'].includes(game.phase))mode=game.winner<0?'pick':game.winner===i?'win':'down'
     pose(f,ps[i],t,dt,mode,Math.hypot(ps[0].x-ps[1].x,ps[0].z-ps[1].z))
   }
   const aspect=camera.aspect
   let x,y,z,pitch
   if(playing){
     fx.frame(dt,game)
     const [a,b]=ps,dx=Math.abs(a.x-b.x),dz=Math.abs(a.z-b.z)
     const overlap=clamp((1.88-dx)*.56)*clamp(dz)
     const back=Math.max(5.85+dz*.908, (dx+2.61)/(.441*aspect)+dz*.35)
     const tilt=.219+.051*clamp(dz/3)+(.348*overlap)/(1+dz*.314)-.105*clamp((dz-3)/6)
     x=(a.x+b.x)*.5;y=1+back*Math.sin(tilt);z=(a.z+b.z)*.5+back*Math.cos(tilt);pitch=-tilt
   }else{
     x=menu?-.803:0
     y=menu?1.232+.021*Math.cos(t*.471):1.46
     z=(menu?5.174+.048*Math.sin(t*.307):5.98)*Math.max(1,1.66/aspect)
     pitch=menu?-.046:-.073
   }
   const cam=this.cam
   for(const [k,v] of Object.entries({x,y,z,pitch}))cam[k]+=(v-cam[k])*(!this.shown?1:1-Math.exp(-dt*(playing?9.6:6.35)))
   const shake=playing?fx.shake:0
   camera.position.set(cam.x+shake*Math.sin(t*161),cam.y+shake*Math.cos(t*121),cam.z)
   camera.rotation.set(cam.pitch,0,0)
   stage.frame(t,ps,menu,actors)
   renderer.render(scene,camera);this.shown=true
 }
}

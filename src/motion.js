import * as T from 'three'
import {PI,V} from './forge.js'
import {clamp,angleDist} from './combat.mjs'
const {sin,cos}=Math,down=V(0,-1,0),Y=V(0,1,0)
const ease=t=>clamp(t)**2*(3-2*clamp(t))
const v0=V(),v1=V(),joint=V(),ax=V(),bend=V()
function pointBone(obj,a,b,len){
 obj.position.copy(a)
 ax.subVectors(b,a)
 obj.scale.y=ax.length()/len
 obj.quaternion.setFromUnitVectors(down,ax.normalize())
}
function ik(a,b,base,end,pole,len){
 v0.subVectors(end,base)
 const d=v0.length()
 v0.normalize()
 v1.copy(pole).addScaledVector(v0,-v0.dot(pole)).normalize()
 joint.copy(base).addScaledVector(v0,d*.5).addScaledVector(v1,Math.sqrt(Math.max(.00024,len*len-d*d*.25)))
 pointBone(a,base,joint,len);pointBone(b,joint,end,len)
}
const anchor=V()
function flutter(f,t,p){
 const id=f.id,speed=p.speed||0
 for(const {g,s,cols,rows} of f.ribbons){
   const pos=g.attributes.position
   for(let j=0;j<=rows;j++){
     const v=j/rows
     for(let i=0;i<=cols;i++){
       const u=i/cols,wave=sin(t*3.6-v*7+s*.9)*v,flute=(sin(u*9+v*2)*.031+cos(u*17)*.02)
       let x,y,z
       if(id===1){
         x=s*(.061+v*.177+u*.124)+.153*wave-.2*v
         y=.685+wave*.104-v*(.33+s*.22)+(.098+.064*(s===1))*u+.076*sin(t*2-v*4)+v*speed*.04
         z=-.097-(1.03+s*.25)*v-flute
       }else{
         x=s*((.28+v*.241)*u+v*.076-.012)+.059*wave
         y=(id===3?.074:.599)-v*(id===3?.817:1.32)+wave*.048+v**8*(.072*sin(u*13+s)+u*.066)
         z=-.161-v*(.427+speed*.068)+flute+.115*wave+u*u*.12
       }
       const tether=(1-v)**3
       if(tether>0){
         const scarf=id===1
         anchor.set(s*(scarf?.054+.059*u:.249*u),scarf?.673:id===3?.096:.602,scarf?-.115:-.084)
         anchor.applyQuaternion(f.chest.quaternion)
         x+=tether*(anchor.x-x)
         y+=tether*(anchor.y-y)
         z+=tether*(anchor.z-z)
       }
       pos.setXYZ(j*(cols+1)+i,x,y,z)
     }
   }
   pos.needsUpdate=true;g.computeVertexNormals()
 }
}
// Pose channels in character space. A shared damped pose bridges every cancel,
// including a dash that interrupts a weapon recovery.
export function pose(f,p,t,dt,mode='fight',range=4){
 const {root,id,hips,chest,mask,limbs,blade}=f
 const knight=id===0,ninja=id===1,spear=id===2,gun=id===3
 const show=mode==='show',pick=mode==='pick',win=mode==='win',fall=mode==='down'
 const a=mode==='fight'?p.act:null
 const walk=p.walk||0,sp=clamp((p.speed||0)/3),breath=sin(t*2.85+id)*.012
 let h=(ninja?.879:.951)+breath+.023*Math.abs(sin(walk))*sp,lean=ninja?.249:.108,twist=-.27,roll=0
 let hx=-.36,hy=.205,hz=.397,pitch=1.26,yaw=.16,bank=0,lx=.366,ly=.327,lz=.332
 if(knight){hx=-.143;hy=.238;hz=.478;pitch=.963;yaw=.266}
 if(ninja){hx=-.397;hy=.149;hz=.285;pitch=1.83;yaw=.35;lx=.292;ly=.48;lz=.462;twist=.156}
 if(spear){hx=-.364;hy=.235;hz=.237;pitch=1.312;yaw=.369}
 if(gun){pitch=-.08;hy=.386;hz=.46;lx=.296;ly=.121;lz=.159}
 if(show||pick){
   h+=.036;lean*=.57
   if(knight){twist=.31;hx=-.36;hy=.198;hz=.316;pitch=1.996;yaw=.087;lx=.307;ly=.174;lz=.252;lean=.129}
   if(ninja){hx=-.364;hy=.242;hz=.32;yaw=.011;pitch=1.976;lx=.357;ly=.226;lz=.381;twist=-.29;lean=.236}
   if(spear){hx=-.389;hy=.163;hz=.125;pitch=.637;yaw=.24}
   if(gun){hx=-.395;hy=.094;hz=.192;pitch=.9}
 }
 if(mode==='fight'&&!a&&!gun){
   const close=clamp((2.31-range)*.843)
   yaw-=close*(knight?.81:spear?1.312:1.005)
   pitch+=close*(knight?-.255:.251)
   hy+=close*.084
   twist+=close*.16
   hx-=close*.037
 }
 if(p.guard&&!a){
   h-=.102;lean=.226;twist=.159;hx=-.264;hy=.426;hz=.483;pitch=gun?-.67:.113;bank=-.689;lx=.106;ly=.461;lz=.483
 }
 if(a){
   const k=a.name,dash=k==='dash',ult=k==='ult',heavy=k==='heavy',skill=k==='skill'
   const j=a.j||0,at=a.t
   if(dash){
     const v=sin(PI*clamp(at/a.dur))**.58
     h-=.259*v;lean+=v*.6;roll=Math.sin(a.angle-p.angle)*-.53*v
     pitch=2.21;hy=.206;hz=-.28;hx=-.476;twist=.47;lx=.227;ly=.439;lz=.423
   }else if(a.shot&&gun){
     let recoil=0
     for(let t of a.times)if(at>=t)recoil+=Math.exp((t-at)*20)
     hy=.588;hz=.719-.119*recoil;hx=-.176;pitch=-.337*recoil-.038
     twist=.428;lean=.16-.09*recoil;ly=.462;lz=.58;lx=-.02
   }else{
     let idx=0
     while(idx<a.times.length-1&&at>(a.times[idx]+a.times[idx+1])*.5)idx++
     const contact=a.times[idx]
     const delta=at-contact
     const v=ease((delta+.118)/.224)
     const end=ease((at-a.times.at(-1)-.084)/.182)
     const side=(idx+j)%2?1:-1
     const over=(heavy||a.shot||ult&&idx===3)
     const stroke=(1-2*v)*side
     h+=.067*cos(v*PI)-.079*end;lean=.012+v*.314
     twist=stroke*-.814
     if(over){
       hx=-.211+.279*v;hy=1.02-.857*v;hz=.16+.421*sin(v*2.24)
       pitch=-.875+3.13*v;twist=.28-.62*v;bank=.162;lean+=.13*v
     }else if(spear&&(skill||j===0)){
       const extension=1-clamp(Math.abs(delta)*9)
       hx=-.272;hy=.292+.069*idx;hz=.138+extension*.547
       pitch=1.534;yaw=.176;twist=extension*.446;h-=extension*.083
     }else{
       hx=-.108+stroke*.535;hy=.438+stroke*(j===1?-.297:.282);hz=.251+.442*sin(PI*v)
       yaw=stroke*1.647;pitch=1.398+stroke*.333
       if(gun){pitch=.233;yaw=stroke*1.68}
       if(ninja&&skill&&at<.218){h-=.186;lean=.638;pitch=1.858;hy=.28}
     }
     if(ult){h+=sin(at*12)*.086;roll=stroke*.207}
     lx=.394-.201*stroke;ly=.335;lz=.216
     hy+=end*(.207-hy);hz+=end*(.299-hz);hx+=end*(-.316-hx)
   }
 }
 if(p.stun>0){lean=-.379;roll=.173;hy=.226;hz=.108;pitch=1.73;yaw=-.921;lx=.483;ly=.175;h-=.073}
 if(win){hy=gun?.74:.54;hx=-.375;hz=.351;pitch=gun?-1.1:1.028;bank=.172;yaw=-.783;lean=-.12;h=1.02}
 if(fall){h=.175;lean=-1.491;hx=-.51;hy=.021;hz=-.47;lx=.384;ly=.016;lz=-.41;pitch=1.555;yaw=-1.053;twist=.08;roll=.13}
 let target={h,lean,twist,roll,hx,hy,hz,pitch,yaw,bank,lx,ly,lz,angle:p.angle}
 if(!f.smooth)f.smooth={...target}
 const sm=f.smooth
 for(let k in target){
   const rate=fall?6:a?(k==='h'?29:47):show||pick?13:22
   sm[k]+=(k==='angle'?angleDist(sm[k],target[k]):target[k]-sm[k])*(1-Math.exp(-dt*rate))
 }
 ;({h,lean,twist,roll,hx,hy,hz,pitch,yaw,bank,lx,ly,lz}=sm)
 root.position.set(p.x,0,p.z);root.rotation.y=sm.angle
 hips.position.y=h;hips.rotation.y=twist*.51
 chest.position.y=h;chest.rotation.set(lean,twist,roll,'YXZ')
 mask.rotation.set(-lean*.57+breath*1.62+(show?.112:.028),-twist*.71,-roll*.37)
 blade.position.set(hx,h+hy,hz);blade.rotation.set(pitch,yaw,bank,'YXZ')
 let left=V(lx,h+ly,lz)
 if((knight||spear)&&!show&&!pick&&!fall&&!win){
   left.set(0,knight?-.17:.393,0).applyQuaternion(blade.quaternion).add(blade.position)
   if(left.x<-.215||left.y>h+.883||left.z>.826)left.lerp(V(lx,h+ly,lz),.89)
 }
 const stride=sin(walk)*sp,fx=cos(p.angle)*(p.vx||0)-sin(p.angle)*(p.vz||0),fz=sin(p.angle)*(p.vx||0)+cos(p.angle)*(p.vz||0)
 for(let i=0;i<2;i++){
   const s=i?1:-1,o=limbs[i]
   const up=V(s*.137,h-.016,0)
   const step=V(s*(.224+fx*stride*.048),.119+Math.max(0,s*cos(walk))*.146*sp,s*((fall?.26:show?.221:.265)+fz*stride*.061)+(fall?.65:0))
   if(fall)step.y=.113
   ik(o.thigh,o.calf,up,step,bend.set(.59*s,0,1),.482)
   o.boot.position.copy(step);o.boot.rotation.y=s*.372
   const shoulder=V(s*.291,.562,0).applyQuaternion(chest.quaternion).add(chest.position)
   const pos=i?left:blade.position
   ik(o.upper,o.lower,shoulder,pos,bend.set(s*.87,-1,-.56),.334)
   o.fist.position.copy(pos)
   if(!i)o.fist.quaternion.copy(blade.quaternion)
   else o.fist.rotation.set(.41,-.54,.253)
 }
 f.mat.emissive.setHex(0xff8b52);f.mat.emissiveIntensity=(fall||win?0:(p.blink||0)*2.1)
 for(let {o} of f.ribbons)o.position.y=h
 flutter(f,t,p)
}


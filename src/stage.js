import * as T from 'three'
import {Forge,PI,V,joint} from './forge.js'
import sky0 from '../art/sky0.jpg'
import sky1 from '../art/sky1.jpg'
import sky2 from '../art/sky2.jpg'
import basalt from '../art/courtyard.jpg'
import surfaceN from '../art/courtyardN.jpg'
import {grain} from './forge.js'
const loader=new T.TextureLoader()
const skies=[sky0,sky1,sky2].map(s=>{let m=loader.load(s);m.colorSpace=T.SRGBColorSpace;return m})
export const levels=['望月台','血日关','烬风岭']
export const palettes=[
 [0xa5b4bd,0xbcdde4,0xdaf4ff,0x4e2618,0x36414a],
 [0x946774,0xfc6448,0xffbd7d,0x411a23,0x47212b],
 [0xb59a89,0xf2b87c,0xffe4b7,0x9f4f18,0x65443e]]
export function texture(n,draw){
 const c=document.createElement('canvas');c.width=c.height=n
 draw(c.getContext('2d'),n)
 return new T.CanvasTexture(c)
}
export const halo=texture(128,(c,n)=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [k,v] of [[0,1],[.14,.59],[.35,.24],[.66,.066],[1,0]])g.addColorStop(k,'rgba(255,255,255,'+v+')')
 c.fillStyle=g;c.fillRect(0,0,n,n)
})
export function glow(at,root,color,size,strength=1,add=true){
 const m=new T.SpriteMaterial({map:halo,color,transparent:true,depthWrite:false,opacity:strength,blending:add?T.AdditiveBlending:T.NormalBlending})
 const o=new T.Sprite(m);o.position.copy(at);o.scale.setScalar(size);root.add(o);return o
}
function environment(scene){
 const t=texture(512,(c,n)=>{
   const g=c.createLinearGradient(0,0,0,n)
   ;['#7794c5','#607391','#172234','#594643','#1a1416'].forEach((s,i)=>g.addColorStop(i/4,s))
   c.fillStyle=g;c.fillRect(0,0,n,n)
   for(const [x,y,w,h,col] of [[20,142,40,120,'#eaf6ff'],[220,99,50,112,'#ffc89c'],[300,154,33,142,'#dfecff'],[451,72,62,138,'#cce8ff'],[60,274,173,6,'#fff0c4']]){
     c.fillStyle=col;c.fillRect(x,y,w,h)
   }
 })
 t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping
 scene.environment=t;scene.environmentIntensity=.76
}
function ground(scene){
 const stone=loader.load(basalt);stone.wrapS=stone.wrapT=T.RepeatWrapping;stone.anisotropy=8
 const normalMap=loader.load(surfaceN)
 normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping;normalMap.anisotropy=4
 const mat=new T.MeshStandardMaterial({color:0x555d65,map:stone,normalMap,normalScale:new T.Vector2(.77,.77),roughness:.5,metalness:.17})
 stone.repeat.set(5,5);normalMap.repeat.set(5,5)
 const o=new T.Mesh(new T.PlaneGeometry(24,24),mat);o.rotation.x=-PI/2;o.receiveShadow=true;scene.add(o)
 const u={value:new T.Color()}
 mat.onBeforeCompile=s=>{
   s.uniforms.shine=u
   s.fragmentShader='uniform vec3 shine;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 p=(vMapUv-2.5)*4.8;
     float n=texture2D(map,vMapUv).r;
     float streak=pow(max(0.,1.-abs(p.x+sin(p.y*55.)*.13+(n-.5)*1.7)/3.),4.);
     float fade=smoothstep(-3.5,6.,p.y);
     outgoingLight=outgoingLight*.591+shine*streak*fade*.436*pow(n,2.)*max(.0,normal.z);
     float snow=smoothstep(3.96,7.1,length(p)+n*1.5+texture2D(map,vMapUv*.347).g-.85);
     outgoingLight+=shine*pow(n,2.34)*snow*.56;
     float lantern=pow(max(0.,1.-abs(abs(p.x)-3.9+(n-.4)*1.2)/1.18),3.);
     outgoingLight+=vec3(1.,.214,.031)*lantern*fade*pow(n,2.3);
     #include <opaque_fragment>`)
 }
 const inlay=texture(2048,(c,n)=>{
   c.translate(n/2,n/2)
   const ring=(r,w)=>{c.beginPath();c.arc(0,0,r,0,PI*2);c.lineWidth=w;c.stroke()}
   c.strokeStyle='#b3966d';c.fillStyle='#b3966d'
   for(let [r,w] of [[976,3],[961,8],[926,2],[914,3],[239,4],[227,1.5],[158,3]])ring(r,w)
   for(let j=0;j<120;j++){
     c.rotate(PI/60);c.fillRect(-2,927,4,24)
     if(j%10===0){
       c.beginPath();c.moveTo(0,843);c.lineTo(23,910);c.lineTo(0,930);c.lineTo(-23,910);c.closePath();c.stroke()
       c.fillRect(-14,206,28,8)
     }
   }
   for(let j=0;j<8;j++){
     c.rotate(PI/4)
     c.beginPath();c.moveTo(0,193);c.lineTo(48,49);c.lineTo(0,95);c.lineTo(-44,55);c.closePath();c.fill()
   }
   ring(52,9);ring(35,2)
   c.globalCompositeOperation='destination-out'
   for(let j=0;j<120000;j++)c.fillRect(Math.random()*n-1024,Math.random()*n-1024,Math.random()*6,Math.random()*3)
 })
 const d=new T.Mesh(new T.PlaneGeometry(11.72,11.72),new T.MeshBasicMaterial({map:inlay,transparent:true,opacity:.17,depthWrite:false}))
 d.rotation.x=-PI/2;d.position.y=.005;scene.add(d)
 return u
}
function shrine(scene){
 const b=new Forge(),rock=0x4c4a46,wood=0x45201a,iron=0x16171a,gold=0x886544
 const lights=[]
 for(let j=-9;j<=9;j++){
   const a=j*.172,x=6.97*Math.sin(a),z=-6.97*Math.cos(a)
   b.box([x,.325,z],[.163,.65,.163],rock,.21,[0,-a,0])
   b.box([x,.689,z],[.203,.094,.203],iron,.49,[0,-a,0])
   b.ball([x,.756,z],[.065,.085,.065],gold,.71)
   if(j!==-9)for(let h of [.293,.569]){
     const r=(h===.293?.055:.081)
     b.line([x,h,z],[6.97*Math.sin(a-.172),h,-6.97*Math.cos(a-.172)],r,wood,.19)
   }
 }
 for(let s of [-1,1]){
   for(let j=0;j<3;j++){
     const x=s*[3.9,6.18,7.24][j],z=[-5.12,-2.06,1.15][j]
     for(let [y,w,h,c] of [[.09,.72,.19,rock],[.237,.524,.124,iron],[.58,.338,.615,rock],[.884,.549,.117,iron],[1.007,.744,.13,rock],[1.604,.844,.086,iron],[1.68,.715,.105,rock]]){
       b.box([x,y,z],[w,h,w],c,.28)
     }
     b.box([x,1.33,z],[.429,.494,.429],0xff942e,.14,undefined,3.3)
     for(let u of [-1,1])for(let v of [-1,1])b.box([x+.234*u,1.33,z+.234*v],[.064,.581,.064],iron)
     for(let y of [1.17,1.46])b.box([x,y,z],[.497,.029,.497],wood)
     b.line([x,1.675,z],[x,1.931,z],.56,iron,.34,.106,0,8)
     b.ball([x,2.02,z],[.119,.177,.119],gold,.75)
     lights.push(glow(V(x,1.319,z+.29),scene,0xff6920,2.55,1.27))
   }
   const x=s*7.17,z=-9.66
   for(let i of [-1,1]){
     let a=x+i*2.24
     b.line([a,0,z],[a-i*.32,5.43,z],.236,wood,.33,.193)
     for(let h of [.155,.55,.849,3.762,4.96])b.line([a-i*h*.062,h,z],[a-i*h*.062,h+.13,z],.266,iron,.33)
     b.cord([[x,4,z],[x+i*.72,3.72,z],[x+i*1.32,3.699,z],[a,4.25,z]],.034,gold)
     for(let j=1;j<=5;j++){
       const q=x+i*j*.328
       b.box([q,3.594+Math.abs(j-3)*.071,z],[.073,.382,.043],0xcebaa2,.1,[0,0,.19*i])
     }
   }
   b.box([x,4.124,z],[5.768,.206,.27],wood)
   b.box([x,5.04,z],[6.344,.322,.452],wood)
   b.box([x,4.57,z+.177],[.69,1.176,.299],iron,.27)
   b.box([x,4.57,z+.339],[.387,.387,.045],gold,.77,[0,0,.785])
   for(let i=-12;i<=12;i++){
     b.box([x+i*.299,5.361+i*i*.00259,z],[.361,.259,.817],iron,.4,[0,0,i*.017])
   }
   for(let j=0;j<4;j++){
     const xx=s*(3.32+j*.51),zz=-8.9-j*.391,h=2.75+j*.33
     b.line([xx,0,zz],[xx,h,zz],.023,iron,.36,.016)
     b.line([xx,h,zz],[xx,h+.174,zz],.044,gold,.73,.001)
     b.line([xx-.071*s,h-.101,zz],[xx+.509*s,h-.101,zz],.016,gold,.57)
     for(let v=0;v<16;v++){
       const step=(k,u)=>[xx+s*(.03+.393*u+.13*Math.sin(k*.46)*k/16),h-.13-k*.114+.036*u*Math.sin(k*.73),zz+.083*Math.cos(k*.76+u*.27)]
       b.face([step(v,0),step(v,1),step(v+1,1),step(v+1,0)],j%2?0x24232a:0x732218)
       if(v===1||v===10)b.line(step(v,0),step(v,1),.007,gold)
       if(v===4){
         for(let k of [-1,1])b.line(step(3,.5),step(5,.49+.4*k),.023,gold)
         for(let k of [-1,1])b.line(step(7,.5),step(5,.49+.4*k),.023,gold)
       }
     }
     for(let k=0;k<8;k++){
       const px=xx+s*.045*k
       b.face([[px,h-1.83,zz+.08],[px+.05*s,h-1.83,zz+.08],[px+.078*s,h-2-.12*sin(k*7),zz+.068]],j%2?0x24232a:0x732218)
     }
   }
 }
 const mesh=b.mesh(scene,new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.26}),false)
 mesh.material.onBeforeCompile=s=>{
   s.uniforms.grit={value:grain};s.vertexShader='attribute vec2 finish;varying vec3 loc; varying float lamp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlamp=finish.y;loc=position;')
   s.fragmentShader='uniform sampler2D grit; varying vec3 loc; varying float lamp;\n'+s.fragmentShader.replace('#include <opaque_fragment>','float soil=texture2D(grit,loc.xy*.43+loc.z*.28).r;outgoingLight*=.37+soil*soil*2.;outgoingLight+=lamp*diffuseColor.rgb;\n#include <opaque_fragment>')
 }
 return lights
}
const {sin,cos}=Math
function maple(scene){
 let seed=597
 const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const b=new Forge(),tufts=[]
 function branch(p,dir,r,n){
   const q=p.clone().add(dir)
   if(Math.abs(q.x)<4.86)q.x=4.86*Math.sign(p.x)
   b.line(p.toArray(),q.toArray(),r,0x251821,.08,r*.677,0,7)
   if(n===0){tufts.push(q);return}
   for(let i of [-1,1]){
     const d=dir.clone().multiplyScalar(.736)
     d.x+=i*(.312+rand()*.629);d.y+=(rand()-.61)*.921;d.z+=(rand()-.5)*1.517
     branch(q,d,r*.669,n-1)
   }
 }
 for(let s of [-1,1]){
   branch(V(7.778*s,-.2,-6.565),V(-.253*s,1.46,0),.36,6)
   branch(V(6.45*s,-.2,-11.535),V(-.209*s,1.57,0),.292,6)
 }
 b.mesh(scene,new T.MeshStandardMaterial({vertexColors:true}),false)
 const leaves=texture(128,(c)=>{
   for(let j=0;j<79;j++){
     c.save();c.translate(64+rand()*84-42,64+rand()*82-41)
     c.rotate(rand()*6.28);c.scale(.46+rand()*.5,.47+rand()*.52)
     c.fillStyle='hsl(0,0%,'+(40+rand()*60)+'%)';c.beginPath()
     for(let i=0;i<16;i++){const r=i%2?5:11+rand()*10;c.lineTo(r*cos(i*PI/8),r*sin(i*PI/8))}
     c.fill();c.restore()
   }
 })
 const g=new T.PlaneGeometry(2,2),m=new T.MeshBasicMaterial({map:leaves,alphaTest:.42,side:T.DoubleSide})
 const leaf=new T.InstancedMesh(g,m,tufts.length*12),o=new T.Object3D(),c=new T.Color()
 let j=0
 for(const t of tufts)for(let i=0;i<12;i++){
   o.position.copy(t).add(V(rand()*1.67-.8,rand()*.66-.1,rand()*1.25-.65))
   o.rotation.set(rand()*.98-.49,rand()*1.14-.56,rand()*.64-.36)
   let r=rand()**2*.441+.165
   o.scale.set(r,r*.79,r*.8);o.updateMatrix();leaf.setMatrixAt(j,o.matrix)
   c.setHSL(.99+rand()*.067,.621,.088+rand()*.201);leaf.setColorAt(j++,c)
 }
 scene.add(leaf)
 return m
}
export function createStage(scene,camera){
 environment(scene)
 const shine=ground(scene)
 const sky=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:skies[0],fog:false,depthWrite:false,toneMapped:false}))
 sky.scale.set(118.75,43.29,1);sky.renderOrder=-2;scene.add(sky)
 scene.fog=new T.FogExp2(0x1b2f43,.071)
 const sun=new T.DirectionalLight(0xffddba,2.16)
 sun.position.set(-6,6,3);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:27})
 sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0003;sun.shadow.normalBias=.017
 const back=new T.DirectionalLight(0x99dbff,5.92)
 back.position.set(1,3,-5)
 const low=new T.DirectionalLight(0xff813a,1.886)
 low.position.set(4,1,1)
 const fill=new T.HemisphereLight(0x93bdec,0x34221a,.97)
 scene.add(sun,back,low,fill)
 const lamps=shrine(scene),trees=maple(scene)
 const grass=new Forge()
 for(let j=0;j<1620;j++){
   const a=sin(j*123.7)*1.67,d=5.99+.67*sin(j*j*.56),x=d*sin(a),z=-d*cos(a)
   const h=.096+.21*(.5+.5*sin(j*37)),b=.114*cos(j*2)
   grass.face([[x-.012,-.023,z],[x+.012,-.023,z+.022],[x+b,h,z+.05]],j%2?0x8f7e5b:0x483e29)
 }
 grass.mesh(scene,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.89}),false)
 const embers=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0xf7f7e9,size:.073,transparent:true,map:halo,opacity:1,blending:T.AdditiveBlending,depthWrite:false}))
 const dust=new T.BufferAttribute(new Float32Array(830*3),3)
 embers.geometry.setAttribute('position',dust);embers.frustumCulled=false;scene.add(embers)
 const leaf=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xa62818}),240)
 leaf.frustumCulled=false;scene.add(leaf)
 const obj=new T.Object3D()
 const footMarks=[0,1,2,3].map(()=>{
   const o=new T.Mesh(new T.PlaneGeometry(.91,1.13),new T.MeshBasicMaterial({map:halo,color:0x010206,transparent:true,depthWrite:false,opacity:.966}))
   o.rotation.x=-PI/2;scene.add(o);return o
 })
 const contact=[0,1].map(()=>{
   const mesh=new T.Mesh(new T.PlaneGeometry(2.45,1.73),new T.MeshBasicMaterial({color:0x020205,map:halo,transparent:true,depthWrite:false,opacity:.965}))
   mesh.rotation.x=-PI/2;scene.add(mesh);return mesh
 })
 return {
   set(i){
     sky.material.map=skies[i]
     let [fog,rim,ref,bark,deep]=palettes[i]
     back.color.set(rim);shine.value.set(ref);scene.fog.color.set(deep)
     fill.color.set(fog);trees.color.set(i===0?0xffcecc:i===1?0xaa9cab:0xffe497)
     leaf.material.color.set(i===2?0xcb5915:0x562014)
   },
   frame(t,ps,menu,actors){
     const dp=-Math.sin(camera.rotation.x)*46
     sky.position.set(camera.position.x+(menu?camera.aspect*4.2:0),camera.position.y-dp+.17,camera.position.z-46)
     for(let j=0;j<2;j++){
       contact[j].position.set(ps[j].x,.012,ps[j].z)
       for(let i=0;i<2;i++){
         const foot=actors[j].limbs[i].boot,blob=footMarks[j*2+i]
         foot.getWorldPosition(blob.position)
         blob.material.opacity=1-Math.max(0,blob.position.y-.12)*3
         blob.position.y=.017;blob.rotation.z=ps[j].angle
       }
     }
     lamps.forEach((o,i)=>o.material.opacity=1.34+.158*sin(t*7+i*1.3))
     for(let j=0;j<830;j++)dust.setXYZ(j,9*sin(j*1354+t*.064)+sin(t+j)*.44,5.2-(j*.764+t*(.49+.19*sin(j)))%5.2,-2+6*cos(j*315.62))
     dust.needsUpdate=true
     for(let j=0;j<240;j++){
       let x=7.27*sin(j*392.31),z=(j<83?3.1:6.39)*cos(j*186.95),y=.017
       if(j<83){x+=sin(t*.57+j)*1.24;y=6-(j*1.45+t*(.446+.2*sin(j)))%6;z+=cos(t*.69+j);obj.rotation.set(t*3+j,t+j,t*1.3)}
       else obj.rotation.set(0,j*39.1,0)
       obj.position.set(x,y,z);obj.scale.set(.016+.016*sin(j),.003,.046);obj.updateMatrix();leaf.setMatrixAt(j,obj.matrix)
     }
     leaf.instanceMatrix.needsUpdate=true
   }
 }
}


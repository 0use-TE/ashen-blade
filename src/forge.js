import * as T from 'three'
import patina from '../art/patina.jpg'
import tatter from '../art/rags.jpg'
const loader=new T.TextureLoader()
export const grain=loader.load(patina),clothMap=loader.load(tatter)
grain.wrapS=grain.wrapT=T.RepeatWrapping
grain.anisotropy=4
export const V=(...args)=>new T.Vector3(...args)
export const PI=Math.PI
export function joint(parent,x=0,y=0,z=0){
 const g=new T.Group();parent?.add(g);g.position.set(x,y,z);return g
}
export function surface(){
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.55,metalness:.5})
 mat.onBeforeCompile=s=>{
   s.uniforms.patina={value:grain}
   s.vertexShader='attribute vec2 finish; varying vec2 vFinish; varying vec3 vLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=finish; vLocal=position;')
   s.fragmentShader='uniform sampler2D patina; varying vec2 vFinish; varying vec3 vLocal;\n'+s.fragmentShader
   .replace('#include <metalnessmap_fragment>',`
     float alloy = vFinish.x;
     vec3 p=vLocal*1.64;
     vec2 uvWear=vec2(p.x+p.z*.72,p.y+.29*p.z-.19*p.x);
     vec3 pat=texture2D(patina,uvWear).rgb;
     float nick=texture2D(patina,uvWear*.347).r;
     float wear=mix(mix(pat.b,pat.g,step(.085,alloy)),pat.r,step(.5,alloy));
     float damage=smoothstep(.66,.88,pat.r)*alloy;
     float soil=(1.-smoothstep(.12,.48,nick));
     diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.45,.48,.51),diffuseColor.rgb*vec3(1.74,1.69,1.52),wear);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.056,.031,.017),soil*.62);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.51,.442),damage*.61);
     float metalnessFactor=alloy*(1.-soil*.42);
     roughnessFactor=mix(.918,.282,alloy)+(.56-wear)*.42+.23*soil;
      
     totalEmissiveRadiance+=diffuseColor.rgb*vFinish.y;
   `)
   .replace('#include <normal_fragment_maps>','normal=normalize(normal+vec3(dFdx(wear),dFdy(wear),.0)*.32);')
   .replace('#include <opaque_fragment>',`
     vec3 edge=mix(vec3(.108,.154,.18),vec3(.26,.135,.065),smoothstep(-.6,.6,normal.x));
     outgoingLight+=edge*pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.)*(.31+alloy*.54);
     #include <opaque_fragment>`)
 }
 return mat
}
// Each rigid segment is batched into a single mesh. The two finish attributes
// let cloth, polished edges and glowing insets share a draw call.
export class Forge{
 constructor(){this.xyz=[];this.n=[];this.c=[];this.f=[];this.indices=[]}
 add(geo,c,m=0,e=0,at=[0,0,0],rot){
   if(rot){if(rot.isQuaternion)geo.applyQuaternion(rot);else geo.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rot)))}
   const b=this.xyz.length/3,color=new T.Color(c)
   const p=geo.attributes.position,n=geo.attributes.normal
   for(let i=0;i<p.count;i++){
     this.xyz.push(p.getX(i)+at[0],p.getY(i)+at[1],p.getZ(i)+at[2])
     this.n.push(n.getX(i),n.getY(i),n.getZ(i))
     this.c.push(color.r,color.g,color.b);this.f.push(m,e)
   }
   if(geo.index){for(const j of geo.index.array)this.indices.push(j+b)}
   else for(let i=0;i<p.count;i++)this.indices.push(b+i)
   geo.dispose();return this
 }
 mesh(root,mat,cast=true){
   const g=new T.BufferGeometry()
   for(const [k,d,n] of [['position',this.xyz,3],['normal',this.n,3],['color',this.c,3],['finish',this.f,2]]){
     g.setAttribute(k,new T.Float32BufferAttribute(d,n))
   }
   g.setIndex(this.indices);g.computeBoundingSphere()
   const o=new T.Mesh(g,mat);root.add(o);o.castShadow=cast;o.receiveShadow=true
   return o
 }
 box(at,size,c,m=0,rot,e=0){return this.add(new T.BoxGeometry(...size),c,m,e,at,rot)}
 ball(at,size,c,m=0,e=0,n=10){return this.add(new T.SphereGeometry(1,n,7).scale(...size),c,m,e,at)}
 line(a,b,r,c,m=0,tip=r,e=0,n=8){
   const delta=V(...b).sub(V(...a)),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),delta.clone().normalize())
   return this.add(new T.CylinderGeometry(tip,r,delta.length(),n),c,m,e,delta.multiplyScalar(.5).add(V(...a)).toArray(),q)
 }
 cord(points,r,c,m=0,e=0,n=5){
   return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),points.length*2,r,n,false),c,m,e)
 }
 // Horizontal elliptical cross sections, optional ridge, offset and flare.
 loft(rows,c,m=0,segs=16,fold=0,arc=PI,flat=false){
   const p=[],idx=[]
   for(let j=0;j<rows.length;j++){
     const [h,w,d,z=0,x=0,ridge=0,slope=0]=rows[j]
     for(let i=0;i<=segs;i++){
       const a=(2*i/segs-1)*arc,b=Math.cos(a),a1=Math.sin(a),k=i%2?1:1+fold
       p.push(x+w*a1*k,h+slope*b,z+d*b*k+ridge*Math.pow(Math.max(0,b),8))
       const l=j*(segs+1)+i
       if(j&&i)idx.push(l-segs-2,l-segs-1,l,l-segs-2,l,l-1)
     }
   }
   let g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx)
   if(flat)g=g.toNonIndexed()
   g.computeVertexNormals();return this.add(g,c,m)
 }
 face(pts,c,m=0,e=0){
   const g=new T.BufferGeometry()
   let p=[]
   for(let i=1;i<pts.length-1;i++)p.push(...pts[0],...pts[i],...pts[i+1])
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals()
   return this.add(g,c,m,e)
 }
}


import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
export const v=(...q)=>new T.Vector3(...q)
export async function load(canvas,base64,second){
 const r=new T.WebGLRenderer({canvas,alpha:true,antialias:false,preserveDrawingBuffer:true,powerPreference:"low-power"})
 r.setClearColor(0,0)
 const cam=new T.OrthographicCamera(-.5,.5,.5,-.5,.01,100)
 const scene=new T.Scene()
 const mixers=[]
 const read=async data=>{
    const asset=await new GLTFLoader().parseAsync(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer,'')
    const mixer=new T.AnimationMixer(asset.scene)
    mixers.push(mixer)
    if(asset.animations.length)mixer.clipAction(asset.animations[0]).play()
    return asset.scene
 }
 const setTime=t=>{for(let m of mixers)m.setTime(t)}
 const root=new T.Group()
 const variants=await Promise.all([base64,second].filter(Boolean).map(read))
 root.add(...variants)
 if(variants[1])variants[0].visible=false
 scene.add(root)
 const mats=new Map()
 root.traverse(o=>{
 if(!o.isMesh)return
 const m=o.material
 if(!mats.has(m)){
   const mat=new T.MeshLambertMaterial({map:m.map,vertexColors:true})
   if(m.name.includes("Regard"))mat.color.setScalar(1.14)
   mats.set(m,mat)
 }
 o.material=mats.get(m)
 })
 const hemi=new T.HemisphereLight(0xfffdfa,0xf5ece2,1.88)
 const key=new T.DirectionalLight(0xfff6eb,2.35)
 const rim=new T.DirectionalLight(0xfffadf,2.02)
 const fill=new T.DirectionalLight(0xcadfff,.54)
 scene.add(hemi,key,fill,rim)
 function draw({yaw=32,el=-14,x=-.05,y=.45,h=.99,w=.92}={}){
   let a=yaw*Math.PI/180,e=el*Math.PI/180
   const d=v(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)),right=v(Math.cos(a),0,-Math.sin(a)),up=v().crossVectors(d,right)
   const to=right.clone().multiplyScalar(x).addScaledVector(up,y)
   cam.position.copy(to).addScaledVector(d,4)
   cam.lookAt(to);Object.assign(cam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});cam.updateProjectionMatrix()
   let ne=v(1,0,0),ny=v(0,1,0)
   function shine(x,y,z){return v(x,y,z).applyAxisAngle(ne,-e*.82).applyAxisAngle(ny,a)}
   key.position.copy(shine(-.66,1,.51));rim.position.copy(shine(.23,.76,-.95))
   fill.position.copy(shine(.92,.27,.4))
   r.render(scene,cam)
 }
 return {r,root,variants,setTime,draw,scene,cam,mats,T}
}

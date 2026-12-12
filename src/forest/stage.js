import {load} from '../tpose/stage.js'
import {T,v,waterY,rand,cos,sin,max,min,PI,sat,smooth} from './utils.js'
import {grow} from './world.js'
import {screen} from './shade.js'
export async function stage(canvas){
  const actor=await load(canvas,MODEL_DATA,EXTRA_DATA)
  const {r,root,variants,scene,setTime}=actor
  const cam=new T.PerspectiveCamera(39,1,.032,52)
  const inv=new T.PerspectiveCamera()
  const uniforms={clock:{value:0},mirror:{value:0},pix:{value:new T.Vector2()},eye:{value:cam.position},unproject:{value:new T.Matrix4()}}
  const target=new T.WebGLRenderTarget(2,2,{depthBuffer:true})
  target.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType)
  const mirror=new T.WebGLRenderTarget(2,2)
  Object.assign(uniforms,{frame:{value:target.texture},depth:{value:target.depthTexture},refl:{value:mirror.texture}})
  root.rotation.y=-.12
  let [hemi,key,rim,fill]=scene.children.filter(o=>o.isLight)
  hemi.color.set(0xfff9dd);hemi.groundColor.set(0xb3b9a0);hemi.intensity=1.45
  key.color.set(0xffe6b8);key.position.set(-.61,1,.67);key.intensity=2.12
  rim.color.set(0xffeaad);rim.position.set(-.62,1,-.54);rim.intensity=3.1
  fill.color.set(0xc2ddf1);fill.position.set(.9,.42,.28);fill.intensity=.72
  for(let [material,a] of actor.mats){
    if(/Skin|Ochre|Regard/.test(material.name))a.color.multiplyScalar(.568)
    if(/Forest rib/.test(material.name))a.color.multiplyScalar(1.15)
    a.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',`
       vec3 lightDir=normalize(vec3(-.62,1.,-.54));
       vec3 wn=inverseTransformDirection(normal,viewMatrix);
       float edge=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.25);
       gl_FragColor.rgb+=vec3(.97,.85,.52)*edge*max(dot(wn,lightDir),0.)*.36;
       gl_FragColor=sRGBTransferOETF(gl_FragColor);`)
  }
  }
  const {lake,group,setShadow}=await grow(scene,root,uniforms,SCANS)
  const output=screen(uniforms),flat=new T.OrthographicCamera(-1,1,1,-1,0,2)
  output.frustumCulled=false
  let w,h,last='',bounce=-1
  function size(width,height){
    if(w===width&&h===height)return
    last='';w=width;h=height
    cam.aspect=w/h;cam.updateProjectionMatrix()
    r.setSize(w,h,false)
    target.setSize(w,h)
    mirror.setSize(max(128,Math.round(w*.42)),max(128,Math.round(h*.42)))
    uniforms.pix.value.set(1/w,1/h)
  }
  function draw({yaw=0,el=6,h=3.06,fx=0,fy=.887,fz=0},time=0,paused=false){
     const a=yaw*PI/180,e=el*PI/180
     const d=v(sin(a)*cos(e),sin(e),cos(a)*cos(e))
     const to=v(fx,fy,fz)
     let dist=max(.88,h/ .708)
     cam.fov=Math.atan(h*.5/dist)*360/PI
     cam.near=max(.027,dist*.025)
     cam.position.copy(to).addScaledVector(d,dist)
     cam.position.y=max(cam.position.y,.18)
     cam.lookAt(to);cam.updateProjectionMatrix();cam.updateMatrixWorld()
     uniforms.clock.value=time
     setTime(time%16)
     setShadow(root.visible)
     const pose=[yaw,el,h,fx,fy,fz,root.visible,variants[0].visible].join(',')
     if(paused||last!==pose||Math.abs(time-bounce)>.153){
     last=pose;bounce=time
     inv.copy(cam)
     inv.position.y=2*waterY-cam.position.y
     inv.lookAt(to.x,2*waterY-to.y,to.z)
     uniforms.mirror.value=1;lake.visible=false
     r.setClearColor(0x95aa95);r.setRenderTarget(mirror)
     r.render(scene,inv)
     uniforms.mirror.value=0;lake.visible=true
     }
     r.setClearColor(0xa2ada1);r.setRenderTarget(target)
     r.render(scene,cam)
     uniforms.unproject.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
     r.setRenderTarget(null)
     r.render(output,flat)
  }
  return {draw,size,r,variants,root,T,cam,scene,group}
}

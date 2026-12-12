import {stage} from './stage.js'
const canvas=document.getElementById('stage')
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
async function boot(){
 const {r,root,T,draw,variants,size:resize}=await stage(canvas)
 const mats=new Map()
 root.traverse(o=>{if(o.isMesh)mats.set(o,o.material)})
 const wire=new T.MeshBasicMaterial({color:0x27302e,wireframe:true})
 let prop=true,playing=true,elapsed=0,stamp=0,wireOn=false,spinning=false,anim=0,last=0
 let W,H,ratio,baseH,previousBase,mode='body',close=false
 const state={yaw:5,el:8,h:3.24,fx:-.16,fy:.91,fz:0}
 const target={...state}
 const presets={
   body:[5,8,-.16,.91,0],focus:[17,1,0,1.672,.048],profile:[90,0,0,1.667,.053],
   accessory:[-14,4,.047,1.231,.253],hand:[48,12,.255,.905,.055],feet:[18,15,0,.143,.09]
 }
 function sizeAt(m){
    if(m==='focus'||m==='profile')return Math.max(.54,.42/ratio)
    if(m==='hand')return prop?Math.max(.838,1.034/ratio):Math.max(.351,.295/ratio)
    if(m==='feet')return Math.max(.725,.802/ratio)
    return baseH
 }
 function size(){
    W=Math.max(1,innerWidth);H=Math.max(1,innerHeight);ratio=W/H
    baseH=Math.min(4.25,Math.max(3.24,1.52/ratio))
    presets.body[2]=-.16*clamp((ratio-.74)/.66,0,1)
    if(mode==='body')target.fx=state.fx=presets.body[2]
    const scale=Math.min(Math.max(1,devicePixelRatio),1.6,1580/W,1040/H,Math.sqrt(1360000/(W*H)))
    resize(Math.round(W*scale),Math.round(H*scale))
    target.h=previousBase?target.h*sizeAt(mode)/previousBase:baseH
    previousBase=sizeAt(mode);state.h=target.h
    paint()
 }
 function paint(){draw(state,elapsed,!playing)}
 function play(b){playing=b;stamp=0;queue()}
 document.addEventListener('visibilitychange',()=>{stamp=0;if(!document.hidden)queue()})
 function setSpin(b){spinning=b;queue()}
 function setMesh(b){wireOn=b;for(const [o,m] of mats)o.material=b?wire:m;queue()}
 function setMode(m){
   setSpin(false);mode=m;close=m!=='body'
   const [angle,el,x,y,z]=presets[m==='hand'&&prop?'accessory':m]
   Object.assign(target,{fx:x,fy:y,fz:z,el,yaw:angle+360*Math.round((state.yaw-angle)/360)})
   target.h=previousBase=sizeAt(m)
   queue()
 }
 function toggleProp(b){
   if(b===prop)return
   prop=b;variants[1].visible=b;variants[0].visible=!b
   if(mode==='hand'){setMode('hand');Object.assign(state,target)}
   queue()
 }
 function reset(){setMode('body');setMesh(false);root.visible=true}
 function setFocus(b){setMode(b?'focus':'body')}
 function save(){
   let w=canvas.width,h=canvas.height
   try{
     const n=Math.min(2560,r.capabilities.maxTextureSize)
     resize(Math.round(Math.min(n,n*ratio)),Math.round(Math.min(n,n/ratio)))
     paint()
     canvas.toBlob(blob=>{
       if(!blob)return
       const url=URL.createObjectURL(blob)
       let a=document.createElement('a');a.download='Orman.png';a.href=url;a.click()
       setTimeout(()=>URL.revokeObjectURL(url),8000)
     },'image/png')
   }finally{resize(w,h);paint()}
 }
 function update(now){
    anim=0
    if(playing){
      if(stamp)elapsed=(elapsed+Math.min(.25,(now-stamp)/1000))
      stamp=now
    }
    let dt=last?Math.min(56,now-last):16; last=now
    let k=reduced?1:1-Math.exp(-dt/(points.size?24:73)),moving=false
    if(spinning)target.yaw+=dt*.012
    for(let key in state){
      let d=target[key]-state[key]
      if(Math.abs(d)<(key==='yaw'||key==='el' ? .012 : .000012))state[key]=target[key]
      else{state[key]+=k*d;moving=true}
    }
    paint()
    if(moving||spinning||playing&&!document.hidden)queue()
    else last=0
 }
 function queue(){if(!anim)anim=requestAnimationFrame(update)}
 const points=new Map()
 let prev,anchor,lastTap,pinch
 function pair(){
   const [p,q]=[...points.values()]
   if(!q)return p
   return {dist:Math.hypot(p.x-q.x,p.y-q.y)}
 }
 function zoom(f){
   target.h=clamp(target.h*f,.083,Math.max(4.4,baseH*1.38))
   queue()
 }
 function rotate(x,y){
   target.yaw-=x
   target.el=clamp(target.el+y,-9,68);queue()
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.shiftKey){e.preventDefault();return}
    canvas.setPointerCapture(e.pointerId)
    points.set(e.pointerId,{x:e.clientX,y:e.clientY})
    prev=pair()
    pinch=points.size>1?{h:target.h,dist:prev.dist}:null
    anchor=points.size===1?{...prev,t:performance.now()}:null
    setSpin(false)
 })
 canvas.addEventListener('pointermove',e=>{
   if(!points.has(e.pointerId))return
   points.set(e.pointerId,{x:e.clientX,y:e.clientY})
   const p=pair()
   if(points.size>1){
    if(pinch&&pinch.dist>2&&p.dist>2){
      const factor=Math.abs(p.dist-pinch.dist)<.5?1:pinch.dist/p.dist
      target.h=clamp(pinch.h*factor,.083,Math.max(4.4,baseH*1.38))
      queue()
    }
   }else if(!e.shiftKey&&(e.pointerType!=='mouse'||e.buttons===1)){
    const k=235/Math.max(420,Math.min(W,H))
    rotate((p.x-prev.x)*k,(p.y-prev.y)*k*.68)
   }
   prev=p
 })
 function release(e){
   if(!points.delete(e.pointerId))return
   let now=performance.now()
   if(e.type==='pointerup'&&anchor&&now-anchor.t<320&&Math.hypot(prev.x-anchor.x,prev.y-anchor.y)<6){
    if(lastTap && now-lastTap.t<350 && Math.hypot(anchor.x-lastTap.x,anchor.y-lastTap.y)<22){setFocus(!close);lastTap=null}
    else lastTap={...anchor,t:now}
   }
   anchor=null;prev=pair();pinch=points.size>1?{h:target.h,dist:prev.dist}:null
 }
 for(let kind of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(kind,release)
 canvas.addEventListener('wheel',e=>{
   e.preventDefault();let amt=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?H:1)
   zoom(Math.exp(clamp(amt*(e.ctrlKey?.006:.00115),-.29,.29)))
 },{passive:false})
 addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return
   let commands={
    '1':()=>setMode('focus'),'2':()=>setMode('hand'),'3':()=>setMode('feet'),'4':()=>setMode('profile'),'5':()=>{toggleProp(true);setMode('hand')},g:()=>toggleProp(!prop),c:()=>{root.visible=!root.visible;queue()},r:reset,w:()=>setMesh(!wireOn),f:()=>setFocus(!close),' ':()=>setSpin(!spinning),
    i:()=>play(!playing),p:save,escape:reset,
    arrowleft:()=>rotate(-10,0),arrowright:()=>rotate(10,0),arrowup:()=>rotate(0,7),arrowdown:()=>rotate(0,-7),
    '+':()=>zoom(.85), '=':()=>zoom(.85), '-':()=>zoom(1.18),'0':reset
   }
   let key=e.key.toLowerCase()
   if(commands[key]&&(!e.repeat||key.startsWith('arrow')||key==='+'||key==='-'||key==='=')){e.preventDefault();commands[key]()}
 })
 addEventListener('resize',size)
 canvas.addEventListener('webglcontextrestored',()=>{size();queue()})
 size();canvas.dataset.ready='1';play(true)
}

boot().catch(e=>console.error(e))

import {stage} from './stage.js'
async function boot(){
 let canvas=document.getElementById('stage')
 const obj=await stage(canvas)
 window.show=(s={},width=innerWidth,height=innerHeight,time=0)=>{
   obj.size(width,height)
   obj.draw(s,time)
 }
 window.show()
 window.app=obj
 canvas.dataset.ready='1'
}
boot().catch(e=>console.error(e))

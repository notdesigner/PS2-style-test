import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
fs.mkdirSync('.checks',{recursive:true})
const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1270,height:730},hasTouch:true})
 let errors=[],network=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
 p.on('request',a=>{if(a.url().startsWith('http'))network.push(a.url())})
 await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href)
 await p.waitForSelector('#stage[data-ready]',{timeout:20000})
 assert.equal(await p.title(),'PS2 Style')
 assert.equal(await p.locator('body > :not(script)').count(),1)
 await p.keyboard.press('i')
 await p.waitForTimeout(500)
 console.log('Loaded standalone',await p.evaluate(()=>{const ctx=document.getElementById('stage').getContext('webgl2');return ctx.getParameter(ctx.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}))
 const snap=async name=>{
   await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
   let b=await p.evaluate(()=>document.getElementById('stage').toDataURL('image/png').split(',')[1])
   if(name)fs.writeFileSync('.checks/'+name+'.png',Buffer.from(b,'base64'))
   return b
 }
 let initial=await snap('poster')
 assert(await snap()===initial)
 await p.keyboard.press('c');let none=await snap('plain');assert(none!==initial)
 await p.keyboard.press('c');let normal=await snap('restored');assert(normal===initial)
 console.log('Character toggle, pause OK')
 await p.setViewportSize({width:680,height:430});await snap()
 let old=null
 for(let key of ['1','2','3','r','g','g','2','r']){
    await p.keyboard.press(key)
    let frame=await snap('key'+key)
    assert(frame!==old)
    old=frame
 }
 const fixed=await snap()
 for(const button of ['middle','right','left']){
   if(button==='left')await p.keyboard.down('Shift')
   await p.mouse.move(323,220)
   await p.mouse.down({button})
   await p.mouse.move(90,372,{steps:4})
   await p.mouse.up({button})
   if(button==='left')await p.keyboard.up('Shift')
   assert(await snap()===fixed, button+' modified drag moved camera')
 }
 await p.mouse.move(60,55);await p.mouse.wheel(0,-195);await p.waitForTimeout(120)
 const fromEdge=await snap()
 assert(fromEdge!==fixed)
 await p.keyboard.press('r');await snap()
 await p.mouse.move(340,215);await p.mouse.wheel(0,-195);await p.waitForTimeout(120)
 assert(await snap()===fromEdge, 'Off-axis scroll moved the target')
 await p.keyboard.press('r');await snap()
 console.log('Middle, right and Shift drags leave view fixed. Fixed-target zoom OK')
 await p.mouse.move(390,261);await p.mouse.down();await p.mouse.move(240,230,{steps:2});await p.mouse.up()
 const next=await snap('orbit');assert(next!==old)
 await p.mouse.wheel(0,-210);assert(await snap()!==next)
 console.log('Presets, orbit and zoom OK')
 await p.keyboard.press('r');await p.setViewportSize({width:390,height:844})
 const phone=await snap('phone')
 const cd=await p.context().newCDPSession(p)
 const touch=(type,touchPoints)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints})
 await touch('touchStart',[{x:70,y:270,id:1},{x:230,y:270,id:2}])
 await touch('touchMove',[{x:120,y:345,id:1},{x:280,y:345,id:2}]);await touch('touchEnd',[])
 assert(await snap()===phone,'Two-finger drag moved the camera')
 await touch('touchStart',[{x:130,y:355,id:1},{x:260,y:355,id:2}])
 await touch('touchMove',[{x:92,y:355,id:1},{x:298,y:355,id:2}]);await touch('touchEnd',[])
 assert(await snap()!==phone)
 console.log('Mobile pinch OK')
 await p.keyboard.press('r')
 await p.keyboard.press('i')
 await p.waitForTimeout(1000)
 assert(await snap()!==phone)
 assert.deepEqual(errors,[]);assert.deepEqual(network,[])
 console.log('Animation, no external requests, no errors')
}finally{await browser.close()}

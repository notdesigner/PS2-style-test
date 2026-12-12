import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
const bundle=await build({stdin:{contents:"export {MeshBVH} from 'three-mesh-bvh';",resolveDir:process.cwd()},bundle:true,write:false,globalName:'Q'})
const b=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 let p=await b.newPage({viewport:{width:400,height:320},offline:true})
 p.on('pageerror',m=>console.log(m.message))
 await p.goto(pathToFileURL(path.resolve('.checks/Orman.html')).href)
 await p.waitForSelector('#stage[data-ready]',{timeout:18000})
 await p.addScriptTag({content:bundle.outputFiles[0].text})
 let report=await p.evaluate(()=>{
   let T=app.T
   function geom(name){return app.group.getObjectByName(name).geometry}
   function tree(name){return new Q.MeshBVH(geom(name),{indirect:true})}
   const rocks=tree('stone'),wood=tree('bark'),lightWood=tree('pale')
   const stats={}
   const names=['solid','fern','bracken','leaf','grass','canopy','twigs','ivy']
   for(let name of names){
     let target=tree(name),m=geom(name)
     let ids=new Set(),roots=new Set(),close=new Set()
     let posData=m.getAttribute('position'),original=posData.array.slice()
     let shifts=name==='solid'?[0]:[0,1.55,-1.55,.74,-.74]
     let obstacles=['canopy','twigs','ivy'].includes(name)?[rocks]:[rocks,wood,lightWood]
     for(let shift of shifts){
       for(let k=0;k<posData.count;k++){
          let delta=m.getAttribute('paint').getW(k)*shift
          posData.setXYZ(k,original[k*3]+delta,original[k*3+1],original[k*3+2]+delta*.52)
       }
       target.refit()
       for(let obstacle of obstacles)obstacle.bvhcast(target,new T.Matrix4(),{intersectsTriangles(a,b,i,j){
        if(a.intersectsTriangle(b)){
           let face=target.resolveTriangleIndex(j)
           let v=m.index.array[face*3]
           let pos=new T.Vector3().fromBufferAttribute(m.attributes.position,v)
           ids.add(face)
           if(Math.hypot(pos.x,pos.z)<4){
             close.add(face)
             roots.add(Math.round(pos.x*100)+','+Math.round(pos.y*100)+','+Math.round(pos.z*100))
           }
        }
        return false
     }})
     }
     let remove=new Set()
     const starts=app.group.getObjectByName(name).userData.starts||[]
     for(let face of ids){
        let count=['leaf','bracken','fern'].includes(name)?10:2
        let k=starts.findLastIndex(s=>s<=face)
        let start=name==='solid'?starts[k]:Math.floor(face/count)*count
        let end=name==='solid'?(starts[k+1]??m.index.count/3):start+count
        for(let r=start;r<end;r++)remove.add(r)
     }
     stats[name]={n:ids.size,close:close.size,points:[...roots].slice(0,5),triangles:[...remove].sort((a,b)=>a-b)}
   }
   return stats
 })
 if(process.argv.includes('--solve'))fs.writeFileSync('src/forest/cull.json',JSON.stringify(Object.fromEntries(Object.entries(report).map(([k,v])=>[k,v.triangles]))))
 fs.writeFileSync('.checks/report.json',JSON.stringify(report))
 for(let [n,{triangles,...e}] of Object.entries(report))console.log(n,e)
 if(!process.argv.includes('--solve')&&Object.values(report).some(r=>r.n))throw new Error('Plant intersections found')
}finally{await b.close()}

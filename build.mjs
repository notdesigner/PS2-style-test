import fs from 'node:fs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

const baseDir=fileURLToPath(new URL('.',import.meta.url))
process.chdir(path.join(baseDir,'src/forest'))
const test=process.argv.includes('--inspect') || process.argv.includes('--raw')
const read=p=>fs.readFileSync(p,'utf8')
const js=await build({absWorkingDir:process.cwd(),entryPoints:[test?'test-ui.js':'ui.js'],write:false,format:'iife',bundle:true,legalComments:'inline',minify:true,target:'es2020'})
const model=name=>fs.readFileSync('../../assets/'+name+'.glb').toString('base64')
const src='/*!\n'+read('../../node_modules/three/LICENSE')+'\nArm and hand geometry adapted from MakeHuman hm08 and macro targets (CC0).\nSurface textures from Poly Haven (CC0) by Rob Tuytel et al.\n'+Object.keys(JSON.parse(read('scans.json'))).map(k=>'https://polyhaven.com/a/'+k).join('\n')+'\n*/\n'+
'const CULL='+(fs.existsSync('cull.json')&&!process.argv.includes('--raw')?read('cull.json'):'{}')+';const SCANS='+read('scans.json')+';const EXTRA_DATA="'+model('PP-Aksesuar')+'";const MODEL_DATA="'+model('PP')+'";\n'+js.outputFiles[0].text
let page=read('../tpose/page.html').replaceAll('#CACACA','#1a261e').replace('/*SCRIPT*/',()=>src.replace(/<\/script/gi,'<\\/script')).replace('Maskeli karakterin','Orman deresinin kıyısındaki maskeli karakterin')
if(test)fs.mkdirSync('../../.checks',{recursive:true})
fs.writeFileSync(test?'../../.checks/Orman.html':'../../index.html',page)
console.log('built',page.length)


import * as T from 'three'
export {T}
export const {min,max,sin,cos,abs,sqrt,pow,floor,exp,PI,atan2,hypot}=Math,TAU=2*PI
export const v=(...a)=>new T.Vector3(...a),V=(x,y,z)=>[x,y,z]
export const mix=(a,b,k)=>a+(b-a)*k,sat=x=>min(1,max(0,x)),smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
let seed=0x30795
export function reset(n=0x30795){seed=n}
export function seeded(n,build){const saved=seed;try{reset(n);build()}finally{seed=saved}}
export function rand(a=0,b=1){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return mix(a,b,seed/4294967296)}
export const choose=a=>a[floor(rand(0,a.length))],ang=()=>rand(0,TAU)
let table=Float32Array.from({length:65536},()=>rand(-1,1))
export function n(x,z,mask=255){
 let i=floor(x),j=floor(z),u=x-i,t=z-j
 u=u*u*(3-2*u);t=t*t*(3-2*t)
 let a=i&mask,b=(i+1)&mask,c=(j&mask)<<8,d=((j+1)&mask)<<8
 return mix(mix(table[a+c],table[b+c],u),mix(table[a+d],table[b+d],u),t)
}
export const fb=(x,z)=>n(x,z)*.58+n(x*2.13,z*2.13)*.26+n(x*4.33,z*4.33)*.12+n(x*9.25,z*9.25)*.06
export function canvas(w=256,h=w){
 const d=document.createElement('canvas');d.width=w;d.height=h
 return d.getContext('2d',{willReadFrequently:true})
}
export function tex(c){
 let t=new T.CanvasTexture(c.canvas)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.anisotropy=2
 return t
}
export const col=(c,g=1,k=0)=>[g*(c>>16)/255,g*((c>>8)&255)/255,g*(c&255)/255,k]
export class Batch{
 constructor(){this.s=[];this.site=[0,0,0];this.p=[];this.uv=[];this.c=[];this.i=[]}
 pt(x,y,z,u,w,c){let i=this.p.length/3;if(this.s)this.s.push(...this.site);this.p.push(x,y,z);this.uv.push(u,w);this.c.push(c[0],c[1],c[2],c[3]||0);return i}
 t(a,b,c){this.i.push(a,b,c)}
 q(a,b,c,d){this.i.push(a,b,c,a,c,d)}
 mesh(mat){
   let g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
   g.setAttribute('paint',new T.Float32BufferAttribute(this.c,4))
   g.setAttribute('site',new T.Float32BufferAttribute(this.s,3));this.s=null;g.setIndex(this.i);g.computeVertexNormals()
   let m=new T.Mesh(g,mat)
   this.p=this.c=this.uv=this.i=null
   return m
 }
}
export const waterY=-.143
export function river(z){
 const t=smooth(0,-3,z),r=smooth(2,6,z)
 return mix(mix(-2.27+.75*z-.48*cos(z*1.47+.4)+.39*sin(z*.7),-4.24+1.21*cos(z*.77),t),1.44+1.15*cos(z*.63),r)
}
export const edge=(x,z)=>abs(x-river(z))-1.54-.13*sin(1.73*z)-fb(x*2+27,z*2)*.2
export function trail(x,z){return abs(x-.94*sin(-.86*z)*smooth(.1,2.8,abs(z))-.38*sin(-z*.41))-.51-.22*fb(x*3,z*3)}
export function land(x,z){
 let d=hypot(x,z),h=smooth(.48,2,d),bank=edge(x,z)
 const bump=smooth(.1,2,trail(x,z))*h
 let y=fb(x*1.5,z*1.5)*.09+fb(x*5,z*5)*.045
 y+=.29*fb(x*.63,z*.63)*h +.21*bump+smooth(3,12,d)*(.96+1.36*fb(x*.24,z*.24)) +smooth(11,27,d)*2.3
 y+=.71*exp(-((x-3.8)**2+(z+3.9)**2)*.16)
 y*=smooth(.37,1,d)
 return mix(waterY+.38*max(-.84,min(.5,bank)),y,smooth(.13,1.19,bank))+.035*fb(x*5,z*5)*smooth(.51,1,d)
}
export function tube(b,arr,N,color,tiling=1,wobble=0){
 let old,side,phase=ang(),seg=0,up=v(0,1,0)
 for(let j=0;j<arr.length;j++){
    const k=arr[j],base=v(...k),next=v(...(arr[j+1]||k)),down=v(...(arr[j-1]||k))
    const dir=next.sub(down).normalize()
    if(!side)side=v().crossVectors(dir,Math.abs(dir.y)>.86?v(1,0,0):up).normalize()
    let norm=v().crossVectors(dir,side).normalize()
    side=v().crossVectors(norm,dir)
    seg+=base.distanceTo(down)
    let start=b.p.length/3
    for(let i=0;i<=N;i++){
      const a=i/N*TAU+phase
      let rad=k[3]*(1+wobble*(sin(3*a+j*.45)*.31+.44*cos(5*a+.15*j)+.38*sin(7*a-j*.08)))
      let p=base.clone().addScaledVector(side,cos(a)*rad).addScaledVector(norm,sin(a)*rad)
      let cl=typeof color==='function'?color(k,j,a,p):color
      b.pt(p.x,p.y,p.z,i/N*tiling,seg*tiling/max(.2,arr[0][3]*5.5),cl)
      if(i&&j)b.q(old+i-1,old+i,start+i,start+i-1)
    }
    old=start
 }
}

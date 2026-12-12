// Top surface of the actual triangles. Keep separate height fields for rock and wood.
import {min,max,abs,floor} from './utils.js'
import {ground as land} from './bend-map.js'
export function clearance(stone,logs,lightWood){
 const W=1024,A=22,scale=W/A
 function bake(objList,wood){
    let m=new Float32Array(W*W).fill(-20)
    for(const b of objList){
       let p=b.p
       for(let i=0;i<b.i.length;i+=3){
         let a=b.i[i]*3,c=b.i[i+1]*3,d=b.i[i+2]*3
         let loY=min(p[a+1],p[c+1],p[d+1])
         if(loY>2.6||wood&&loY>land(p[a],p[a+2])+1.29)continue
         let x=(p[a]+A/2)*scale,z=(p[a+2]+A/2)*scale
         let X=(p[c]+A/2)*scale,Z=(p[c+2]+A/2)*scale,u=(p[d]+A/2)*scale,v=(p[d+2]+A/2)*scale
         let x0=max(0,Math.ceil(min(x,X,u))),x1=min(W-1,floor(max(x,X,u)))
         let z0=max(0,Math.ceil(min(z,Z,v))),z1=min(W-1,floor(max(z,Z,v)))
         let inv=1/((X-x)*(v-z)-(u-x)*(Z-z))
         if(!isFinite(inv))continue
         for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++){
           let e=((ix-x)*(v-z)-(iz-z)*(u-x))*inv
           let f=((iz-z)*(X-x)-(ix-x)*(Z-z))*inv
           if(e<0||f<0||e+f>1)continue
           let k=iz*W+ix
           m[k]=max(m[k],(1-e-f)*p[a+1]+e*p[c+1]+f*p[d+1])
         }
       }
    }
    return m
 }
 const rocks=bake([stone],false),trees=bake([logs,lightWood],true)
 function top(x,z,wood=true){
   let i=Math.round((x+A/2)*scale),j=Math.round((z+A/2)*scale)
   if(i<1||i>=W-1||j<1||j>=W-1)return -20
   let a=i+j*W
   let r=max(rocks[a],rocks[a+1],rocks[a-1],rocks[a+W],rocks[a-W])
   return wood?max(r,trees[a],trees[a+1],trees[a-1],trees[a+W],trees[a-W]):r
 }
 function clear(x,z,y,r=0,wood=true){
   if(top(x,z,wood)>y)return false
   if(r>0)for(let i=0;i<8;i++)if(top(x+Math.cos(i*.7854)*r,z+Math.sin(i*.7854)*r,wood)>y)return false
   return true
 }
 function remove(b,index){
    b.p.length=b.s.length=index*3;b.uv.length=index*2;b.c.length=index*4
    while(b.i.length&&max(b.i.at(-1),b.i.at(-2),b.i.at(-3))>=index)b.i.length-=3
 }
 function test(b,id,reach=1){
    const p=b.p,i=id*3
    let x=(p[i]+p[i+3])*.5,z=(p[i+2]+p[i+5])*.5
    if(abs(x)>10.5||abs(z)>10.5)return
    const ground=land(x,z)
    if(!clear(x,z,ground+.012,.024))return remove(b,id)
    for(let k=i;k<p.length-6;k+=6){
      const L=Math.max(2,Math.ceil(Math.hypot(p[k+6]-p[k],p[k+7]-p[k+1],p[k+8]-p[k+2])/.023))
      for(let j=0;j<=L;j++){
        let t=j/L,h=1-t
        let u=reach===1?k+6:k+9,v=reach===1?k+9:k+6
        let ax=p[k]*h+p[u]*t,ay=p[k+1]*h+p[u+1]*t,az=p[k+2]*h+p[u+2]*t
        let dx=p[k+3]*h+p[v]*t-ax,dy=p[k+4]*h+p[v+1]*t-ay,dz=p[k+5]*h+p[v+2]*t-az
        let r=reach===2?.24+.73*Math.sin(Math.PI*t*.78):reach===3?.32+.6*Math.sin(Math.PI*t*.81):.86
        let steps=max(2,Math.ceil(r*Math.hypot(dx,dz)/.025))
        for(let a=0;a<=steps;a++){
          let f=.5+r*(a/steps-.5)
          if(top(ax+dx*f,az+dz*f)>max(ground+.016,ay+dy*f-.019))return remove(b,id)
        }
      }
    }
 }
 return {clear,test,top,remove}
}

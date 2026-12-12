import {T,rand,reset,sat,choose,col,smooth,sin,cos,pow,PI,ang,TAU,canvas,tex,n,fb,mix,floor,abs,max} from './utils.js'
function noise(){
 let c=canvas(512),im=c.createImageData(512,512)
 for(let j=0;j<512;j++)for(let i=0;i<512;i++){
    let u=i/512,v=j/512,k=(j*512+i)*4,a=0,b=0
    for(let f=4,g=.55;f<257;f*=2,g*=.55){
      a+=g*n(u*f,v*f,f-1);b+=g*n(v*f+19,33-u*f,f-1)
    }
    im.data[k]=128+a*158;im.data[k+1]=128+b*158
    im.data[k+2]=128+110*n(u*64,v*64,63)+37*n(v*128,u*128,127)+rand(-22,22)
    im.data[k+3]=255
 }
 c.putImageData(im,0,0)
 return tex(c)
}
function stamp(ctx,scale=1){
 let data=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height),w=data.width
 for(let i=0;i<data.data.length;i+=4){
   if(!data.data[i+3])continue
   let x=i/4%w,y=floor(i/4/w)
   let factor=(1+(.19*fb(x*.13,y*.13)+rand(-.08,.08))*scale)
   for(let j=0;j<3;j++)data.data[i+j]*=factor
 }
 ctx.putImageData(data,0,0)
 const t=tex(ctx)
 t.wrapS=t.wrapT=T.ClampToEdgeWrapping
 return t
}
const rgb=g=>'rgb('+[g*1.02,g,g*.82].map(Math.round).join(',')+')'
function stroke(c,x,y,x1,y1,w,color){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke()
}
function leaf(c,x,y,dir,l,w,g,notch=0){
 c.save();c.translate(x,y);c.rotate(dir);const mid=rand(-.35,.35)*w
 for(const sign of [-1,1]){
   c.beginPath();c.moveTo(0,0)
   for(let j=1;j<16;j++){
      let u=j/16
      c.lineTo(l*u,w*sign*pow(sin(u*PI),.78)*(1.13-u*.39)*(1-notch*(j%2?rand(.1,1):0))+mid*u)
   }
   c.lineTo(l,mid);c.fillStyle=rgb(g*(sign<0?.83:1.03));c.fill()
   if(l>49)for(let j=1;j<8;j++){
     let u=j/9
     stroke(c,l*(u-.085),mid*u,l*u,w*sign*sin(u*PI)*.86+mid*u,.65,rgb(g*.8))
   }
 }
 stroke(c,0,0,l*.88,mid*.88,l*.019,rgb(g*1.21))
 c.restore()
}
function frond(wide=false){
 const c=canvas(192,512)
 let count=wide?11:28
 for(let j=0;j<count;j++){
   for(const s of [-1,1]){
     let f=(j+rand(0,.56))/count,t=.075+.90*f
     let width=84*pow(1-f,.51)*(.63+.44*smooth(0,.27,f))*rand(.87,1.08)
     let sl=rand(.32,.58)+f*.38
     let a=s>0?-sl:PI+sl
     let x=96+3*sin(11*t),y=508-496*t
     let g=rand(171,225)+t*20
     if(wide)leaf(c,x,y,a,width*1.11,18*(1-.5*t),g,.13)
     else {
       let dx=cos(a)*width,dy=sin(a)*width
       stroke(c,x,y,x+dx,y+dy,2.2,rgb(g))
       for(let k=0;k<16;k++){
         const u=k/16
         let l=pow(1-u,.41)*11*(1-f*.44)
         for(let side of [1,-1])leaf(c,x+dx*u,y+dy*u,a+side*1.02,l,2.55,g*rand(.83,1.19))
       }
     }
   }
 }
 leaf(c,96,wide?66:38,-PI/2,wide?62:35,wide?10:4,229)
 for(let j=0;j<43;j++){
   let f=j/43,t=(j+1)/43
   stroke(c,96+3*sin(f*11),508-f*496,96+3*sin(t*11),508-t*496,5-f*4.1,rgb(210))
 }
 return stamp(c)
}
function branch(thick){
 const c=canvas(512)
 const twig=(x,y,a,len,r,dep)=>{
    let xx=x+cos(a)*len,yy=y+sin(a)*len
    stroke(c,x,y,xx,yy,r,'#54422a')
    if(dep)for(let j=0;j<5;j++){
      let u=rand(.12,.28)+j*.18
      let d=a+(j%2?1:-1)*rand(.56,1.24)
      twig(mix(x,xx,u),mix(y,yy,u),d,len*rand(.37,.6),r*.49,dep-1)
    }
    else{
       let shade=rand(132,238)
       for(let k=0;k<(thick?15:9);k++){
         let u=rand(.1,1)
         leaf(c,mix(x,xx,u),mix(y,yy,u),a+rand(.1,1.4)*(k%2?1:-1),rand(15,thick?46:33),rand(6,thick?14:10),shade*rand(.77,1.2),.21)
       }
    }
 }
 for(let j=-1;j<2;j++)twig(256,505,-PI/2+j*rand(.36,.94),rand(222,285),rand(5,9),2)
 return stamp(c)
}
function reed(){
 let c=canvas(256)
 for(let i=0;i<48;i++){
   let x=128+rand(-66,66),lean=rand(-71,71),height=rand(85,238)*(1-.25*abs(lean)/70),w=rand(1.4,5)
   let bend=rand(-21,21),g=rand(150,250)
   let grad=c.createLinearGradient(x,256,x+lean,256-height)
   grad.addColorStop(0,rgb(g*.35));grad.addColorStop(.52,rgb(g*.74));grad.addColorStop(1,rgb(g))
   c.fillStyle=grad;c.beginPath()
   c.moveTo(x-w,256);c.quadraticCurveTo(x+lean*.27+bend,256-height*.78,x+lean,256-height)
   c.quadraticCurveTo(x+lean*.27+bend+w,256-height*.81,x+w,256);c.fill()
 }
 return stamp(c,.55)
}
function leafBlade(){
 let c=canvas(128,256)
 c.translate(64,248);c.rotate(-PI/2)
 leaf(c,0,0,0,239,54,213,.13)
 for(let j=0;j<29;j++){
   let u=(j+1)/31,w=sin(PI*u)*42
   for(let s of [-1,1])stroke(c,u*227,0,u*227+19,s*w,1,rgb(231))
 }
 return stamp(c)
}
function ivy(){
 const c=canvas(96,512)
 for(let j=0;j<3;j++){
    let y0=rand(0,13),x0=rand(32,64),len=rand(254,490)
    for(let i=0;i<32;i++){
       let t=i/32,x=x0+7*sin(j+t*9),y=y0+len*t,side=i%2?1:-1
       stroke(c,x,y,x0+7*sin(j+(t+.03125)*9),y+len/32,2,'#654f32')
       leaf(c,x,y,PI*.5+side*rand(.45,1.54),rand(17,32)*(1-t*.32),rand(8,13),rand(156,228),.41)
    }
 }
 return stamp(c)
}
export async function surfaces(scans){
 const m={noise:noise()}
 for(const [name,data] of Object.entries(scans)){
   const img=new Image();img.src=data;await img.decode()
   const t=m[name]=new T.Texture(img)
   t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=3;t.needsUpdate=true
 }
 reset(391)
 Object.assign(m,{fern:frond(),bracken:frond(true),leaf:leafBlade(),canopy:branch(true),twigs:branch(false),grass:reed(),ivy:ivy()})
 return m
}

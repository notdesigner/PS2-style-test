import {T,reset,rand,v,ang,seeded,sqrt,exp,PI,abs,TAU,cos,sin,pow,mix,max,min,smooth,sat,hypot,floor,fb,n,canvas,tex,Batch,choose,col,river,edge,trail,tube,waterY} from './utils.js'
import {ground as land,channel,shore,width,bankSite} from './bend-map.js'
import {clearance} from './clearance.js'
import {stream,mat} from './shade.js'
import {surfaces} from './flora.js'
export async function grow(scene,actor,unis,scans){
 let guards,shrub=false
 const deferred=[]
 const m=await surfaces(scans)
 const occ=canvas(1536)
 occ.fillStyle='white';occ.fillRect(0,0,1536,1536)
 const mask=tex(occ)
 mask.wrapS=mask.wrapT=T.ClampToEdgeWrapping
 function shade(x,z,w,h,k,theta=0){
   if(abs(x)>11||abs(z)>11)return
   occ.save();occ.translate(768+x*64,768-z*64);occ.rotate(-theta);occ.scale(w*64,h*64)
   let g=occ.createRadialGradient(0,0,0,0,0,1)
   g.addColorStop(0,'rgba(0,0,0,'+k+')');g.addColorStop(.45,'rgba(0,0,0,'+(k*.63)+')');g.addColorStop(1,'rgba(0,0,0,0)')
   occ.fillStyle=g;occ.fillRect(-1,-1,2,2);occ.restore()
 }
 function cast(){
   actor.updateMatrixWorld(true)
   let a=canvas(512),p=v()
   a.fillStyle='#000'
   const map=(x,z)=>[128+x*181,384-z*181]
   actor.traverseVisible(o=>{
      if(!o.isMesh)return
      let g=o.geometry,id=g.index,xy=[]
      for(let i=0;i<g.attributes.position.count;i++){
        p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(o.matrixWorld)
        xy.push(map(p.x+p.y*.62,p.z+p.y*.54))
      }
      a.beginPath()
      for(let i=0;i<id.count;i+=3){
        const [a0,a1]=xy[id.getX(i)],[b0,b1]=xy[id.getX(i+1)],[c0,c1]=xy[id.getX(i+2)]
        if((b0-a0)*(c1-a1)<(b1-a1)*(c0-a0))continue
        a.moveTo(a0,a1);a.lineTo(b0,b1);a.lineTo(c0,c1);a.closePath()
      }
      a.fill()
   })
   occ.save();occ.globalAlpha=.53;occ.filter='blur(1.3px)'
   occ.drawImage(a.canvas,768-128*64/181,768-384*64/181,512*64/181,512*64/181)
   occ.restore()
   shade(0,.04,.65,.34,.39)
   for(let s of [-1,1]){
     shade(s*.159,.049,.126,.235,.89,-s*.12)
     shade(s*.159,.051,.083,.178,.92,-s*.12)
   }
 }
 Object.assign(unis,{noiseMap:{value:m.noise},mud:{value:m.brown_mud_leaves_01},grass:{value:m.forrest_ground_01},moss:{value:m.forest_leaves_02},occlusion:{value:mask}})
 const group=new T.Group();scene.add(group)
 const parts={};const bins={}
 function batch(name,kind='PLANT',map=m[name]){
   bins[name]=new Batch()
   parts[name]=mat(unis,map,kind)
   return bins[name]
 }
 const base=batch('terrain','TERRAIN',m.brown_mud_leaves_01)
 const bark=batch('bark','TRUNK',m.bark_brown_02),pale=batch('pale','TRUNK',m.tree_bark_03)
 const stone=batch('stone','ROCK',m.rock_3)
 const solid=batch('solid','SOLID',m.noise)
 const fern=batch('fern'),bracken=batch('bracken'),blade=batch('leaf'),bush=batch('twigs'),tree=batch('canopy'),wild=batch('grass'),ivy=batch('ivy')
 const water=new Batch()
 function terrain(){
   let N=188
   const coord=i=>{let t=(i-N*.5)/(N*.5);return 7.8*t+6.6*t**3+19*t**9}
   const rows=[coord(0)]
   for(let j=1;j<=N;j++){
      const z=coord(j),last=coord(j-1)
      const count=z>5.8&&z<21?Math.ceil((z-last)/(z>14?.25:.151)):1
      for(let k=1;k<=count;k++)rows.push(mix(last,z,k/count))
   }
   for(let j=0;j<rows.length;j++)for(let i=0;i<=N;i++){
      let x=coord(i),z=rows[j],y=land(x,z)
      let path=trail(x,z)
      let moss=smooth(-.22,.48,path+.26*fb(x*3,z*3))*smooth(-.143,.01,y)
      let k=.87+.095*n(x*1.53,z*1.53)+.035*n(x*7,z*7)
      if(path<0)k+=.08
      let id=base.pt(x,y,z,0,0,[k,k,k,moss])
      if(i&&j)base.q(id-N-2,id-1,id,id-N-1)
   }
   let cols=132
   for(let j=0;j<=258;j++)for(let i=0;i<=cols;i++){
      const x=(i-60)*.145-1.35,z=(j-129)*.14
      let id=water.pt(x,waterY,z,0,0,[1,1,1,waterY-land(x,z)])
      if(i&&j&&abs(x)<11&&shore(x,z)<.62)water.q(id-cols-2,id-1,id,id-cols-1)
   }
 }
 function card(b,x,y,z,wide,h,a,lean,color,k=1,sway=0,phi=a+PI*.5){
   const rx=cos(a)*wide*.5,rz=sin(a)*wide*.5
   const x1=x+cos(phi)*lean,z1=z+sin(phi)*lean
   let j=b.pt(x-rx,y,z-rz,.002,.002,col(color,.59*k,0))
   b.pt(x+rx,y,z+rz,.998,.002,col(color,.59*k,0))
   b.pt(x1+rx,y+h,z1+rz,.998,.998,col(color,k,sway))
   b.pt(x1-rx,y+h,z1-rz,.002,.998,col(color,k,sway))
   b.q(j,j+1,j+2,j+3)
   if(b===wild&&guards)guards.test(b,j,2)
   if(shrub)deferred.push([b,j])
 }
 function stoneAt(x,z,r,y=undefined,rise=rand(.47,1.1),pebble=false){
   if(y===undefined){x=bankSite(x,z,-.12);y=land(x,z);if(z>7.8&&z<9.12&&x>0&&x<1.26&&r>.46){r*=.61;rise*=.76}}
   stone.site=[x,z,r*1.1];let K=pebble?5:floor(rand(6,10)),phase=ang(),tint=rand(.82,1.22),h=rise*r,wide=rand(.66,1.05)
   let shift=rand(-.38,.38),other=rand(-.23,.23),irreg=Array.from({length:K},()=>rand(.8,1.22))
   let slope=rand(-.27,.27),rockColor=choose([0x9b9d9d,0xc3ccc7,0xabb6ba,0xc7c9ce])
   const seq=pebble?[[-.32,.95],[.44,1],[.92,.51],[.96,0]]:[[-.68,.76],[.02,1],[.47,.93],[.84,.65],[.99,.34],[1.,0]]
   const cap=rand(.34,.95)+(z>7.2&&z<12?.27:0)
   for(let [j,[q,s]] of seq.entries())for(let i=0;i<=K;i++){
     let a=i/K*TAU+phase
     let l=irreg[i%K]*s*r*(1+.13*sin(a*4+j*2))
     let dx=cos(a)*l,dz=sin(a)*l*wide,dy=(q+.14*sin(a*5+1.47*j)*s)*h+dx*slope
     let X=x+dx+r*shift*q,Z=z+dz+r*other*q
     let uvX=dx*.69+dz*.6+.14*x+.48*dy,uvY=dz*.79-dx*.39+.14*z+dy*.63
     let m=pebble?0:cap*smooth(.22,.94,q+.22*cos(a*3.))
     let id=stone.pt(X,y+dy,Z,uvX,uvY,col(rockColor,(.57+.46*q)*tint,m))
     if(i&&j)stone.q(id-K-2,id-1,id,id-K-1)
   }
   if(r>.025)shade(x,z,1.52*r,1.33*r*wide,.75)
   if(r>.23)shade(x+h*.32,z+h*.28,1.95*r,1.11*r,.57,.67)
 }
 function forestTree(x,z,r,species=0,placed=false){
   const nominal=hypot(x,z)
   if(!placed)x=bankSite(x,z,r*1.6+.22)
   if(x===-4.27)x=-5.89
   for(let b of [bark,pale,ivy,bush,tree])b.site=[x,z,r+.29]
   const d=x===-5.89?hypot(x,z):nominal
   let y=land(x,z)-.15,far=d>11,near=d<7
   let b=species?pale:bark,dx=rand(-.19,.19),dz=rand(-.13,.13),phase=ang(),tone=rand(.74,1.25)*(species?.66:1)
   let green=rand(.38,.91)
   let tint=species?0xe8ebdb:choose([0xebe1d2,0xccd6ce,0xeef1ee])
   let trunk=t=>[x+t*dx+.15*(sin(phase+t*.8)-sin(phase)),y+t,z+dz*t+.08*(cos(phase+t*1.03)-cos(phase))]
   let body=(far?[[0,1.41],[.9,.98],[4,.88],[12,.48],[18,.25]]:[[0,1.72],[.16,1.57],[.32,1.28],[.73,1.11],[1.58,.99],[3,.91],[5,.85],[7.3,.72],[10,.49],[13,.38],[17,.23]]).map(([h,w])=>[...trunk(h),r*w])
   if(z>5.7){
     let deepest=y
     for(let j=0;j<10;j++)deepest=min(deepest,land(x+cos(j*.628)*r*1.6,z+sin(j*.628)*r*1.6)-.11)
     body.unshift([x,deepest-.37-r*.33,z,r*1.81])
   }
   tube(b,body,near?11:far?5:8,(k,j,a,p)=>{
     let q=p.y-y
     return col(tint,tone*(.78+.13*cos(a*5+phase)+.12*sin(a*3))*mix(.4,1,smooth(.04,1.16,q)),green*(1-smooth(.1,1.1+.8*sin(a*2.5+phase)+.25*sin(a*6),q)))
   },max(1,Math.round(r*4)),near?.21:.12)
   shade(x,z,r*2.65,r*2.6,.93)
   if(!far)shade(x+1.24,z+1.08,3.42,r*1.56,.53,.715)
   if(!far&&r>.15){
     for(let i=0;i<(near?9:4);i++){
        let a=i/9*TAU+phase,l=r*rand(1.84,4.66),s=r*rand(.23,.54),bend=rand(-.48,.5)
        let nodes=[]
        for(let [t,h,w] of [[.33,1.89,.93],[.85,1.05,1],[1.32,.43,.77],[1.9,.07,.56],[2.6,-.2,.3],[3.2,-.4,.05]]){
          let f=t/3.2,xx=x+cos(a+bend*f)*f*l,zz=z+sin(a+bend*f)*f*l
          nodes.push([xx,land(xx,zz)+h*s,zz,s*w])
          if(w>.35)shade(xx,zz,s*w*2.22,s*w*2.22,.52)
        }
        tube(b,nodes,6,(k,j,a,p)=>col(tint,tone*.68,.47+.45*sin(a)),1,.18)
     }
   }
   if(far&&d>20)return
   const start=near?rand(2.45,3.73):rand(1.7,4.35)
   for(let j=0;j<(far?2:near?5:3);j++){
     let t=start+j*rand(.74,1.54),a=phase+j*2.4,len=rand(1.01,2.56),thick=min(.41*r,.145),lift=rand(.38,1.93)
     let pt=trunk(t),xx=pt[0],yy=pt[1],zz=pt[2]
     let out=(q,h=0,w=0)=>[xx+cos(a+sin(q*PI)*.16)*len*q,yy+lift*q+h,zz+sin(a+sin(q*PI)*.16)*len*q,thick*w]
     if(!far){
       tube(b,[out(0,-.14,1.25),out(.33,.08,1.),out(.62,-.05,.54),out(.84,0,.26),out(1,.12,.045)],5,col(tint,.67*tone),1,.1)
       if(near&&j<2){
         for(let k=0;k<2;k++){
            let q=out(rand(.42,.97)),h=rand(.5,1.71)
            card(ivy,q[0],q[1]-h,q[2],h*.24,h,a+rand(-1,1),rand(-.15,.14),0x718c3e,rand(.62,1.03),.009)
         }
       }
     }
     let colr=choose([0x708134,0x466231,0x607835,0x344f2d,0x627839])
     let k=far?3:near?8:5
     for(let l=0;l<k;l++){
       let end=out(rand(.54,1.06),rand(-.31,.27))
       let size=rand(1.21,2.55)*(far?1.57:1)
       card(l%3?tree:bush,end[0],end[1]-.55,end[2],size,size*rand(.52,.86),ang(),size*rand(-.52,.52),colr,rand(.66,1.32),rand(.009,.044))
     }
   }
   if(near&&r>.27){
     for(let j=0;j<5;j++){
       let a=ang(),h=rand(.46,1.9)
       let w=.25+h*.036;card(ivy,x+cos(a)*r*1.03,y+.08,z+sin(a)*r*1.03,w,h,a-PI*.5,.02,0x425a2a,.95,.004)
     }
   }
 }
 function bushAt(x,z,h,placed=false){
    const f=hypot(x,z)<8?8:4
    if(!placed)x=bankSite(x,z,.25+.26*h)
    shrub=true;bush.site=tree.site=[x,z,h*.54];let y=land(x,z)-.07
    let co=choose([0x496c3e,0x57762c,0x7c902d,0x466836,0x6b8335,0x859048,0x345731])

    for(let k=0;k<f;k++){
       let a=ang(),size=h*rand(.62,1.34)
       card(k%2?bush:tree,x+cos(a)*h*.18,y,z+sin(a)*h*.18,size,h*rand(.62,1.21),a+PI*.5,-rand(.11,.65)*h,co,rand(.63,1.23),rand(.005,.03))
    }
    shrub=false;shade(x,z,h*1.06,h*.84,.47)
 }
 function lowPlants(x,z,h,mode=0){
   if(z>6.3&&shore(x,z)<.08)x=bankSite(x,z,.08)
   let y=land(x,z)-.025,a=ang()
   let count=floor(rand(7,13))
   let color=choose(mode===2?[0x465c32,0x49623a,0x506935,0x526534]:[0x769630,0x629431,0x689543,0x8ea937,0x4e7b39])
   let b=[fern,bracken,blade][mode];b.site=[x,z,h*.32]
   for(let k=0;k<count;k++){
     let f=(k+rand())/count,a0=a+k*2.4+rand(-.31,.31)
     let l=rand(.57,1.06)*h*(1.13-f*.35),drop=rand(.26,.48),lean=rand(.74,1.1)*(1.-.55*f)
     let t0=rand(.93,1.46)+.48*f
     let w=l*rand(.13,.245)*(mode===0?.87:1),g=rand(.79,1.27)
     let twist=rand(-.95,.95),bend=rand(-.28,.32)
     let initial=b.p.length/3
     for(let j=0;j<=5;j++){
       let t=j/5
       let angle=a0+t*bend,rx=cos(angle),rz=sin(angle)
       let yy=y+l*(t*t0-t*t*(drop+.52)+.08*sin(t*PI))
       let xx=x+rx*lean*l*t*(.51+.49*t),zz=z+rz*lean*l*t*(.51+.49*t)
       let tw=twist*t*.56,op=sin(tw),d=w*cos(tw)
       let id=b.pt(xx+rz*d,yy-op*w,zz-rx*d,.002,t*.998,col(color,(.4+.64*smooth(.0,.81,t))*g,t*h*.019))
       b.pt(xx-rz*d,yy+op*w,zz+rx*d,.998,t*.998,col(color,(.43+.64*smooth(.0,.89,t))*g,t*h*.019))
       if(j)b.q(id-2,id-1,id+1,id)
     }
     guards.test(b,initial)
   }
   if(guards.clear(x,z,y+.05))shade(x,z,h*.68,h*.55,.29)
 }
 function clump(x,z,h,dry=false){
    if(z>6.3&&shore(x,z)<-.04)x=bankSite(x,z,-.04)
    wild.site=[x,z,h*.12];let a=ang(),y=land(x,z)-.033
    let g=dry?choose([0xb6a561,0xa9975a,0x92864e]):choose([0x667e36,0x809630,0x789438,0x9a9e42,0x44672e,0x486934])
    let count=hypot(x,z)<6?3:2
    for(let j=0;j<count;j++)card(wild,x,y,z,h*rand(.91,1.75),h*rand(.78,1.28),a+j*1.96,h*rand(-.41,.49),g,rand(.79,1.21),h*.046)
    if(h>.17&&guards.clear(x,z,y+.05))shade(x,z,h*.85,h*.8,.19)
 }

 reset(3456)
 terrain()
 let oldTrees=[]
 function growTree(x,z,r,i){oldTrees.push([x,z,r]);forestTree(x,z,r,i)}
 for(let args of [[2.23,.24,.405,0],[-1.86,-1.78,.31,0],[1.54,-2.92,.26,1],[1.82,-3.27,.17,0],[-4.27,-1.65,.2,1],[-2.46,-3.7,.56,0],[3.22,-1.28,.17,0],[-3.71,2.1,.42,0],[3.95,4.9,.33,0],[-2.27,4.66,.32,0],[-.24,-6.72,.24,0]])growTree(...args)
 for(let i=0;i<740;i++){
   let a=ang(),r=sqrt(rand(14,660)),x=cos(a)*r,z=sin(a)*r,rad=rand(.057,.175)+rand()**4*.31
   if(edge(x,z)<.15||abs(trail(x,z)+.52)<.94&&r<8||oldTrees.some(([a,b,c])=>(x-a)**2+(z-b)**2<(c+rad+.44)**2))continue
   growTree(x,z,rad,rand()<.19)
 }
 for(let i=0;i<710;i++){
   let d=sqrt(rand(4,298)),a=ang(),x=cos(a)*d,z=sin(a)*d
   if(edge(x,z)<.34||trail(x,z)<.42&&d<6)continue
   bushAt(x,z,rand(.45,1.48)*min(1.4,d*.25))
 }
 for(let i=0;i<465;i++){
   let d=sqrt(rand(.53,82)),a=ang(),x=cos(a)*d,z=sin(a)*d
   if(edge(x,z)<-.24||trail(x,z)<.01)continue
   stoneAt(x,z,.051+rand()**4*.59)
 }
 for(let [x,z,r] of [[1.48,-.65,.47],[1.68,.34,.29],[-1.04,-.11,.29],[-1.7,-.29,.24],[-1.85,.3,.32],[-.69,.36,.149],[.94,1.05,.21],[1.47,1.14,.39],[-1.48,-1.66,.56],[2.87,-2.57,.86]]){
   stoneAt(x,z,r,land(x,z)+.02,rand(.59,.98))
   for(let j=0;j<6;j++)stoneAt(x+rand(-r*1.32,r*1.32),z+rand(-r,r),r*rand(.13,.42))
 }
 for(let i=0;i<685;i++){
    let a=ang(),d=rand(.34,5),x=cos(a)*d,z=sin(a)*d
    if(edge(x,z)<-.16||trail(x,z)>.12&&rand()<.71)continue
    stoneAt(x,z,rand(.008,.041),land(x,z)-.004,rand(.27,.7),true)
 }
 // The rock ledges and secondary treeline on the inside of the bend.
 seeded(8613,()=>{
   for(const [x,z,r,kind] of [
     [1.06,10.74,.113,1],[2.29,12.71,.19,0],[3.19,13.65,.12,0],
     [.92,11.52,.105,1],[1.05,14.08,.22,0],[2.11,15.08,.12,0],
     [2.75,16.7,.3,1],[5.11,16.86,.19,0],[3.18,18.12,.17,0],
     [1.43,18.04,.24,1],[3.62,20.42,.35,0],[5.43,19.22,.21,0],
     [5.16,9.03,.25,0],[4.53,8.37,.13,1],[5.95,11.2,.25,0]
   ])forestTree(x,z,r,kind,true)
   const clusters=[
     [-.72,6.48,.27,.52],[-.12,7.24,.16,.64],[.06,7.78,.26,.71],
     [.01,8.41,.28,.84],[.62,8.65,.26,.66],[1.15,8.96,.24,.63],
     [1.52,9.52,.61,.55],[1.98,9.69,.38,.54],[2.37,10.1,.32,.49],
     [2.22,10.93,.68,.68],[.93,10.77,.78,.86],[.25,11.53,.59,.63],
     [2.77,11.37,.34,.84],[2.91,12.72,.45,.66],[3.45,13.12,.43,.94],
     [3.09,7.51,.31,.54],[3.67,8.02,.46,.8],[4.34,8.95,.54,.6],
     [4.12,9.22,.25,.55],[5.14,9.78,.48,.97],[5.55,10.28,.63,.65],
     [5.28,11.5,.45,.63],[5.61,12.04,.31,.6],[6.14,12.4,.47,.63]
   ]
   for(const [x,z,r,rise] of clusters){
     const y=max(land(x,z)-r*.1,waterY-.51*r)
     stoneAt(x,z,r,y,rise)
     for(let i=0;i<5;i++){
       const a=ang(),extent=r*rand(.79,1.39),u=x+extent*cos(a),w=z+extent*sin(a),s=r*rand(.17,.48)
       const bottom=land(u,w)
       if(bottom<waterY-s*.65)continue
       stoneAt(u,w,s,bottom-s*.08,rand(.47,.91))
     }
   }
   for(const [x,z,r,rise] of [[-.49,6.22,.13,.43],[-.165,6.63,.18,.7],[-.04,6.74,.28,.74],[.33,7.82,.205,.39],[.445,7.86,.107,.4],[.65,8.26,.148,.47],[1.49,9.04,.113,.54],[1.31,8.94,.146,.49],[1.14,8.96,.232,.53],[2.96,7.23,.22,.5]]){
     stoneAt(x,z,r,waterY-r*.073,rise)
   }
   for(let j=0;j<58;j++){
     const z=rand(9.8,16.6),x=rand(-.35,7)
     if(shore(x,z)<.54&&z<15.4)continue
     bushAt(x,z,rand(.6,1.79),true)
   }
 })
 guards=clearance(stone,bark,pale)
 for(let [b,j] of deferred){
   let chunk={p:b.p.slice(j*3,(j+4)*3),s:[],i:[],uv:[],c:[]}
   guards.test(chunk,0,3)
   if(!chunk.p.length){const start=(j/4)*6;b.i.fill(0,start,start+6)}
 }
 for(let i=0;i<3180;i++){
   let d=sqrt(rand(.38,82)),a=ang(),x=cos(a)*d,z=sin(a)*d
   let edgeD=edge(x,z),path=trail(x,z)
   if(edgeD<-.09||path<-.16||d<1.6&&z>.1&&abs(x)<.58)continue
   clump(x,z,rand(.089,.41)*(.54+.64*smooth(-.23,.71,path)),rand()<.18)
 }
 for(let i=0;i<375;i++){
   let d=sqrt(rand(.68,54)),a=ang(),x=cos(a)*d,z=sin(a)*d
   if(edge(x,z)<.09||trail(x,z)<.015)continue
   lowPlants(x,z,rand(.26,.91),choose([0,0,1,2]))
 }
 for(let [x,z,h,k] of [[-1.07,-.53,.68,0],[-1.25,-.82,.84,1],[-.78,-.69,.41,2],[1.1,.74,.82,0],[1.86,.85,1.15,0],[1.4,.16,.86,2],[.72,-.78,.62,0],[-1.88,.01,.49,0],[.91,1.23,.39,2],[1.77,-1.12,1.04,1],[-1.2,-1.8,1.3,0]])lowPlants(x,z,h,k)
 seeded(1571,()=>{
   for(let i=0;i<345;i++){
      let z=rand(6.1,12.42),s=rand()<.67?-1:1,x=channel(z)+s*(width(z)+rand(.0,1.74))
      if(land(x,z)<waterY+.002||!guards.clear(x,z,land(x,z)+.013,.029))continue
      if(i%6===0)lowPlants(x,z,rand(.48,.99),i%12?0:1)
      else clump(x,z,rand(.094,.38),rand()<.16)
   }
   for(let [x,z,h] of [[-.33,7.75,.52],[.04,8.77,.73],[.82,9.39,.85],[1.44,10.61,.94],[1.74,10.21,.64],[1.07,9.83,.82],[3.28,7.77,.62],[2.73,7.08,.47],[3.87,8.67,.94]])lowPlants(x,z,h)
 })
 seeded(124,()=>{
   for(let j=0;j<112;j++){
     let x=rand(-.67,1.58),z=rand(7.63,9.91)
     if(shore(x,z)<.012||!guards.clear(x,z,land(x,z)+.005,.038))continue
     if(j%3===0)lowPlants(x,z,rand(.51,.99))
     else clump(x,z,rand(.17,.39))
   }
 })
 // details
 reset(91246)
 function findSpot(x,z,r,l){
   for(let i=0;i<48;i++){
     let a=ang(),q=l*Math.sqrt(i/48),X=x+cos(a)*q,Z=z+sin(a)*q
     if(edge(X,Z)>.018&&hypot(X,Z)>.57&&guards.clear(X,Z,land(X,Z)+.01,r))return [X,Z]
   }
 }
 for(let [x,z,h] of [[1.18,.62,.77],[1.01,1.12,.53],[.84,-.75,.63],[1.62,1.09,.69],[1.63,.19,.89],[-1.24,-.83,.77],[-.84,-1.3,.99],[-1.41,-1.37,.82],[-1.25,-.26,.5],[-.77,-.39,.38],[-2.12,-.91,.8],[-.85,3,.97]]){
    let slot=findSpot(x,z,.054,.53)
    if(slot)lowPlants(...slot,h,0)
 }

 reset(879)
 for(let [x,z,l] of [[1.42,.52,.49],[1.84,.93,.76],[-1.43,-.81,.46],[-.88,-1.23,.42],[1.47,-.44,.51],[1.2,1.1,.37],[-1.56,-1.9,.66],[-.59,-.33,.3],[-.92,-.75,.36],[.64,-.56,.29],[.72,.24,.25],[1.44,-1.66,.67],[-1.45,2.66,.5]]){
   for(let i=0;i<4;i++){
      let slot=findSpot(x,z,.043,l*.81)
      if(slot)lowPlants(...slot,l*rand(.83,1.22),i%3?0:1)
   }
 }
 reset(731)
 const solidStarts=[]
 for(let i=0;i<65;i++){
   let z=rand(-2.3,3.2),x=river(z)+choose([-1,1])*rand(1.15,1.75)
   if(z>0&&z<2&&x>-.8&&x<1.4||edge(x,z)>.094||land(x,z)>-.1||!guards.clear(x,z,waterY,.082)||hypot(x,z)<1.05)continue
   let h=rand(.22,.49)
   for(let j=0;j<5;j++){
     let a=ang(),h1=h*rand(.55,1.11),drift=rand(.13,.46)*h1
     let xx=x+cos(a)*drift,zz=z+sin(a)*drift
     if(!guards.clear(xx,zz,waterY+h1*.33,.071))continue
     solidStarts.push(solid.i.length/3)
     tube(solid,[[x,waterY-.056,z,.006],[x+.3*cos(a)*drift,waterY+h1*.53,z+.3*sin(a)*drift,.008],[xx,waterY+h1,zz,.0001]],3,col(0x656e3f,rand(.63,1.11)))
     if(j===1)ang()
   }
 }


 // Low overhanging branches break the distant canopy into several layers.
 reset(631)
 function overhang(x,y,z,dir,span){
    const ax=[x,z,.71]
    for(let b of [bark,tree,bush,ivy])b.site=ax
    const point=f=>[x+dir*span*f,y+.32*f+.15*sin(f*6.),z+.34*sin(f*3.8)]
    tube(bark,[[...point(0),.135],[...point(.29),.081],[...point(.58),.068],[...point(.76),.028],[...point(1),.006]],6,col(0xaaa697,.72),1,.2)
    for(let i=0;i<6;i++){
       let f=rand(.08,.88),p=point(f),a=ang(),l=rand(.25,.84)
       let t=[p[0]+cos(a)*l,p[1]+rand(.12,.49),p[2]+sin(a)*l]
       tube(bark,[[...p,.036],[...t,.005]],4,col(0x8d8b7e,.79))
       for(let j=0;j<3;j++){
          let size=rand(.84,1.4)
          card(j?bush:tree,t[0],t[1]-.1,t[2],size,rand(.49,1.14),ang(),rand(-.82,.82),choose([0x637338,0x627542,0x57703b]),rand(.72,1.03),.021)
       }
       if(i%2===0)card(ivy,p[0],p[1]-.44,p[2],.188,.55,a,.052,0x55683b,.87,.007)
    }
 }
 overhang(-2.04,2.51,-1.95,1,1.04)
 overhang(-2.04,2.21,-1.95,-1,1.63)
 overhang(2.42,2.46,.25,-1,.99)
 overhang(1.56,2.99,-3.17,-1,1.04)
 const empty=canvas(1536)
 empty.drawImage(occ.canvas,0,0)
 const plainMask=tex(empty)
 plainMask.wrapS=plainMask.wrapT=T.ClampToEdgeWrapping
 cast()
 for(let [name,b] of Object.entries(bins))if(b.p.length){
   if(CULL[name]){
     const cut=new Set(CULL[name])
     b.i=b.i.filter((_,i)=>!cut.has(Math.floor(i/3)))
   }
   let model=b.mesh(parts[name]);model.name=name
   if(name==='solid')model.userData.starts=solidStarts
   group.add(model)
 }
 const lake=water.mesh(stream(unis))
 scene.add(lake)
 return {lake,group,setShadow(visible){unis.occlusion.value=visible?mask:plainMask}}
}

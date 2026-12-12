import {fb,n,edge,waterY,river,land,smooth,abs,mix,max,min,sin,cos,hypot,exp} from './utils.js'
// Local channel coordinates for the forest upstream of the bend.
export function channel(z){
  const rise=smooth(7.45,13.9,z)
  return mix(river(z),5.61+.56*sin((z-12.8)*1.04),rise)
}
export function width(z){
  return 1.54+.13*sin(1.73*z)-.37*smooth(7,12,z)+.14*sin(2.64*z)*smooth(7.5,10.8,z)
}
export function shore(x,z){
  return abs(x-channel(z))-width(z)-fb(x*2+27,z*2)*.2
}
export function ground(x,z){
  const original=land(x,z)
  if(z<=5.85||x< -6.5||x>14.5)return original
  const lateral=smooth(-6.5,-2.1,x)*(1-smooth(9,14.5,x))
  let d=shore(x,z)
  let rough=fb(x*.67,z*.67)*.35+.087*fb(2.6*x,2.6*z)+.055*n(x*5,z*5)
  let back=smooth(10.2,18,z)
  const near=waterY+min(.61,max(-.33,d*.43))+.062*rough
  const floor=.22+.42*smooth(.14,3.4,d)+.25*smooth(6,10,z)+rough+
   .63*exp(-((x-5.6)**2*.44+(z-9.4)**2*.72))+
   .48*exp(-((x-1.57)**2*.46+(z-12.7)**2*.72))+
   (.4+1.11*fb(x*.24,z*.24))*back+1.31*smooth(13,18,z)
  const bed=mix(near,floor,smooth(.21,2.41,d))
  const ridge=mix(bed,floor,smooth(14.37,17.93,z))
  return mix(original,ridge,lateral*smooth(5.85,7.46,z)*(1.-smooth(17.8,22.72,z)))
}
// Keep the original random sequence for all other sectors when moving bank plants.
export function bankSite(x,z,pad){
  if(z<6.3||z>17.85||x< -4||x>11)return x
  const dir=x<river(z)?-1:1
  const reach=(channel(z)-river(z))*smooth(6.7,9.1,z)*(1.-smooth(15.78,18,z))
  const offset=x+reach*(1.-smooth(1.74,6.66,abs(x-river(z))))
  const delta=pad-shore(offset,z)
  return offset+dir*max(0,delta+.15)
}

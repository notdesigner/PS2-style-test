import {T} from './utils.js'
const vert=`
attribute vec4 paint;
attribute vec3 site;
varying vec4 C;
varying vec3 P,N;
varying vec2 U;
uniform float clock;
void main(){
 C=paint;U=uv;N=normal;
 P=position;
 #if defined(PLANT)||defined(ROCK)||defined(TRUNK)
 float L=length(cameraPosition.xz);
 vec2 eyeDir=cameraPosition.xz/max(.001,L);
 float along=dot(eyeDir,site.xy);
 float side=abs(dot(vec2(eyeDir.y,-eyeDir.x),site.xy));
 float frac=along/max(.001,L);
 float exclusion=.41+.64*max(0.,1.-frac)+site.z;
 #ifdef ROCK
 exclusion=.21+site.z*.94;
 #endif
 if(along>.58&&along<L+site.z+.16&&side<exclusion&&site.z>.093){
     gl_Position=vec4(2.,2.,2.,1.);return;
 }
 #endif
 #ifdef PLANT
 float wave=sin(P.x*1.7+P.z*.86+clock*1.66)+.55*sin(2.7*clock+P.z*3.3+P.y);
 P.x+=wave*paint.a;P.z+=.52*wave*paint.a;
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}`
const common=`
uniform sampler2D noiseMap;
uniform float clock;
const vec3 sun=vec3(-.62,1.,-.54);
float sat(float x){return clamp(x,0.,1.);}
float canopy(vec2 uv){
 vec3 a=texture2D(noiseMap,uv*.048+vec2(.21,.74)).rgb;
 vec3 b=texture2D(noiseMap,uv*.12+vec2(.6,.15)).rgb;
 float pct=.6*a.r+.28*b.g+.12*b.b;
 float hole=1.-smoothstep(.18,2.1,length((uv-vec2(.07,-.14))*vec2(.78,1.)));
 float clearing=1.-smoothstep(.45,3.0,length(uv-vec2(1.,-3.65)));
 float gap=1.-smoothstep(.2,1.74,length((uv-vec2(1.15,8.92))*vec2(.94,1.12)));
 return smoothstep(.433,.602,pct+hole*.18+clearing*.21+gap*.295-.062);
}
`
const frag=common+`
varying vec4 C;
varying vec3 P,N;
varying vec2 U;
uniform sampler2D base,rock,grass,mud,moss,occlusion;
uniform float mirror;
void main(){
 vec3 albedo=C.rgb;
 vec3 nor=normalize(N);
 float r=length(P.xz);
 float dist=length(P-cameraPosition);
 if(mirror>.5&&P.y<-.144)discard;
 vec2 proj=P.xz-sun.xz*P.y;
 float ao=1.;
 vec2 sh=vec2(.5)+P.xz/24.;
 if(max(abs(P.x),abs(P.z))<11.99)ao=texture2D(occlusion,sh).r;
 float light=canopy(proj);
 float facing=max(0.,dot(nor,normalize(sun)));
 float env=.78+.22*nor.y;
 #ifdef TERRAIN
 vec3 texA=texture2D(mud,P.xz*.594).rgb;
 vec3 texB=texture2D(grass,P.xz*.357).rgb;
 vec3 texC=texture2D(moss,P.xz*.45).rgb;
 vec2 vari=texture2D(noiseMap,P.xz*.062).rg;
 float growth=smoothstep(.18,.66,C.a+vari.r*.44-.23);
 albedo*=mix(texA*vec3(1.13,1.18,1.10),mix(texB*vec3(.98,1.14,1.02),texC*vec3(.75,.93,.62),smoothstep(.29,.77,vari.g)),growth);
 float wet=smoothstep(-.137,.016,P.y);
 albedo*=mix(vec3(.62,.64,.6),vec3(1.),wet);
 albedo*=.89+.28*vari.r;
 env=.98;ao=.20+.8*ao;
 #elif defined(TRUNK)||defined(ROCK)
 #ifdef ROCK
 vec3 norm=pow(abs(nor),vec3(5.));
 norm/=max(.001,norm.x+norm.y+norm.z);
 vec3 d=texture2D(base,P.zy*1.07).rgb*norm.x+texture2D(base,P.xz*1.07).rgb*norm.y+texture2D(base,P.xy*1.07).rgb*norm.z;
 d=mix(d,vec3(dot(d,vec3(.4,.5,.1))),.64)*vec3(1.08,1.18,1.22);
 #else
 vec3 d=texture2D(base,U).rgb;
 #endif
 vec2 X=P.xz+vec2(P.y*.73,-P.y);
 vec3 growth=texture2D(noiseMap,X*.17).rgb;
 #ifdef ROCK
 vec3 fuzz=texture2D(moss,P.zy*.81).rgb*norm.x+texture2D(moss,P.xz*.81).rgb*norm.y+texture2D(moss,P.xy*.81).rgb*norm.z;
 #else
 vec3 fuzz=texture2D(moss,U*1.48).rgb;
 #endif
 float coat=smoothstep(.42,.87,C.a+.64*growth.r+.23*growth.b-.36);
 #ifdef ROCK
 coat=max(coat,smoothstep(.72,1.05,nor.y*.73+.34*growth.r+.26*growth.b));
 #endif
 albedo*=mix(d,vec3(.62,.95,.44)*fuzz*1.24,coat);
 env=.81+.14*nor.y+.14*dot(nor,vec3(-.6,.0,.8));
 ao=mix(ao,1.,.74);
 #elif defined(PLANT)
 vec4 leaf=texture2D(base,U);
 if(leaf.a<.41)discard;
 albedo*=leaf.rgb;
 facing=.54+.33*abs(dot(nor,normalize(sun)));
 ao=mix(ao,1.,.83);env=.96;
 #else
 env=.96+.13*nor.y;facing=.44+.41*max(0.,nor.y);
 ao=mix(ao,1.,.6);
 #endif
 vec3 color=albedo*(vec3(.535,.638,.734)*env*(.88+.12*light)+light*vec3(1.045,.916,.683)*(.18+.87*facing))*ao;
 color+=vec3(.008,.017,.023);
 gl_FragColor=vec4(color,1.);
}`
export function mat(unis,map,type){
 return new T.ShaderMaterial({uniforms:{...unis,base:{value:map}},side:T.DoubleSide,defines:{[type]:1},vertexShader:vert,fragmentShader:frag})
}
const quad=`varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}`
export function screen(uniforms){
 const material=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:quad,fragmentShader:common+`
 uniform sampler2D frame,depth;
 uniform mat4 unproject;
 uniform vec3 eye;
 uniform vec2 pix;
 varying vec2 U;
 float hash(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711056,.00583715))));}
 float beam(vec2 p,vec2 center,float width){
    vec2 k=(p-center)/width;
    return exp(-dot(k,k));
 }
 float shaft(vec2 origin,vec2 delta,vec2 location,float width,float reach,vec3 direction){
    vec2 vec=location-origin;
    float k=dot(vec,delta)/max(dot(delta,delta),.01);
    float u=length(delta*k-vec)/width;
    float h=eye.y+k*direction.y;
    return exp(-u*u*1.58)*smoothstep(0.,2.7,h)*smoothstep(1.6,3.1,k)*(1.-smoothstep(reach-.9,reach+.24,k));
 }
 void main(){
    float z=texture2D(depth,U).r;
    vec4 w=unproject*vec4(U*2.-1.,z*2.-1.,1.);
    vec3 pos=w.xyz/w.w,dir=normalize(pos-eye);
    float d=min(length(pos-eye),42.);
    vec3 c=texture2D(frame,U).rgb;
    float sunward=pow(max(0.,dot(dir,normalize(sun))),3.);
    vec3 mist=mix(vec3(.36,.457,.458),vec3(.886,.839,.687),sat(.12+sunward*1.03+max(.0,dir.y)*.44));
    vec3 sky=mist+vec3(.13,.131,.128);
    float g=hash(gl_FragCoord.xy);
    float haze=1.-exp(-pow(max(0.,d-3.48)*.065,1.72));
    float upstream=smoothstep(5.5,9.,pos.z)*(1.-smoothstep(4.,9.,abs(pos.x-1.5)));
    float fogH=1.-smoothstep(0.,5.,pos.y);
    haze*=1.-upstream*.22*(1.-smoothstep(11.,19.,pos.z));
    c=mix(c,mist,haze*(.85+.14*fogH));
    if(z>.999999)c=sky;
    float reach=min(d,17.);
    float shine=0.;
    vec2 q=dir.xz-dir.y*sun.xz;
    vec2 start=eye.xz-eye.y*sun.xz;
    for(int i=0;i<16;i++){
       float s=(float(i)+.5+g*.07)*reach/16.;
       vec2 xz=start+s*q;
       float h=eye.y+s*dir.y;
       vec3 t=texture2D(noiseMap,xz*.118).rgb;
       float a=beam(xz,vec2(.04,-2.35),.79)+beam(xz,vec2(1.68,-1.2),.36)*1.32+beam(xz,vec2(-1.62,-1.4),.33)*.81+beam(xz,vec2(-1.1,-5.4),1.44)*.98;
       a+=beam(xz,vec2(1.32,8.92),1.14)*1.43+beam(xz,vec2(2.45,10.83),.77)*1.23;
       a*=.27+1.1*smoothstep(.36,.68,.75*t.r+.25*t.g);
       shine+=(a+.058*t.g)*smoothstep(-.31,2.5,h);
    }
    c+=vec3(.91,.843,.623)*shine*reach*.0054*(.87+sunward*1.62);
    float ray=shaft(start,q,vec2(.09,-1.9),.31,reach,dir)+.4*shaft(start,q,vec2(.47,-1.89),.095,reach,dir)
            +.65*shaft(start,q,vec2(1.22,-1.9),.188,reach,dir)+.51*shaft(start,q,vec2(-1.56,-1.05),.26,reach,dir);
    if(dir.z>.12)ray+=.48*shaft(start,q,vec2(1.35,8.93),.38,reach,dir)+.26*shaft(start,q,vec2(1.79,8.92),.132,reach,dir)+.32*shaft(start,q,vec2(2.48,10.81),.53,reach,dir);
    c+=vec3(.928,.88,.71)*ray*.156;
    c+=vec3(1.,.83,.53)*sunward*.10*smoothstep(2.,9.,d);
    vec3 sum=vec3(0.);
    for(int i=0;i<6;i++){
      float a=float(i)*2.39996;
      sum+=texture2D(frame,U+vec2(cos(a),sin(a))*pix*(float(i)+1.)*1.14).rgb;
    }
    c+=max(vec3(0.),sum/6.-.55)*.19;
    float l=dot(c,vec3(.29,.58,.13));
    c=mix(vec3(l),c,.825);
    c=(c-.31)*1.055+.31;
    c*=1.-.36*dot(U-.5,U-.5);
    c+=vec3(.008,.011,.014)+(g-.5)*.013;
    gl_FragColor=vec4(c,1.);
 }`})
 return new T.Mesh(new T.PlaneGeometry(2,2),material)
}
export function stream(unis){
 return new T.ShaderMaterial({uniforms:unis,side:T.DoubleSide,vertexShader:vert,fragmentShader:common+`
 varying vec3 P;
 varying vec4 C;
 uniform sampler2D refl;
 uniform vec2 pix;
 float ring(vec2 p,float t){
   float a=fract(t);
   float d=length(p)-a*.44;
   return exp(-abs(d)*47.)*sin(d*155.)*smoothstep(0.,.08,a)*(1.-a);
 }
 void main(){
    vec2 st=gl_FragCoord.xy*pix;
    vec2 p=P.xz;
    vec2 q=p*vec2(.082,.26);
    float t=clock*.021;
    vec2 w=texture2D(noiseMap,q+vec2(t*.43,-t)).rg-.5;
    vec3 b=texture2D(noiseMap,q*1.63+vec2(-.31*t,.44*t)+w*.063).rgb-.5;
    float dr=ring(p-vec2(-.97,.66),clock*.41)+ring(p-vec2(.47,1.53),clock*.31+.49)+ring(p-vec2(-2.,-.67),clock*.29);
    w+=b.rg*.61+dr*.42;
    vec2 ref=clamp(vec2(st.x,1.-st.y)+w*vec2(.02,.052),vec2(.002),vec2(.998));
    vec3 rgb=texture2D(refl,ref).rgb;
    float glint=smoothstep(.238,.48,b.b+w.y*.44);
    float light=canopy(p-sun.xz*P.y);
    vec3 V=normalize(cameraPosition-P);
    float fres=pow(1.-sat(V.y),2.);
    float deep=smoothstep(.00,.24,C.a+.057*w.x);
    vec3 bed=vec3(.115,.178,.161)*(.62+.44*light+.37*b.r);
    vec3 color=mix(bed,rgb*vec3(.81,.88,.865)+vec3(.065,.102,.092),.19+fres*.84+deep*.08);
    color+=vec3(1.,.92,.67)*(.047+light*.18)*glint+max(0.,dr)*.18;
    color+=vec3(.38,.39,.28)*(1.-smoothstep(.0,.013,abs(C.a-.018+.022*b.r)))*(.24+.6*b.b);
    gl_FragColor=vec4(color,1.);
 }`})
}

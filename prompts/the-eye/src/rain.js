// Sixteen separate moments rendered with the hero rig, seen through the glass.
const echoSize=touring?384:768;
const echoes=new T.WebGLRenderTarget(4*echoSize,4*echoSize,{minFilter:T.LinearMipMapLinearFilter,generateMipmaps:true});
let filled=false;
function flashback(){
 if(filled)return;
 filled=true;let c=new T.OrthographicCamera(-1.11,1.11,1.11,-1.11,.01,8);
 mothRig.position.set(0,0,0);mothRig.scale.setScalar(1);
 renderer.setRenderTarget(echoes);renderer.clear();renderer.autoClear=false;
 for(let i=0;i<16;i++){
   let phi=i/16*TAU;
   c.position.set(.56*sin(phi*.5),2.51,.85+sin(phi)*.81);c.lookAt(origin);c.rotateZ(PI-.21+.023*i);
   mothRig.rotation.set(-.07,phi*.06-.29,0);
   articulate(3.43+phi,0,i/16,.46);
   renderer.setViewport((i%4)*echoSize,floor(i/4)*echoSize,echoSize,echoSize);
   renderer.render(mothScene,c)
 }
 renderer.autoClear=true;renderer.setRenderTarget(null);renderer.setViewport(0,0,base.res.value.x,base.res.value.y)
}
const rainScene=new T.Scene(),rainCam=new T.PerspectiveCamera(42,16/9,.001,80);
const globules=[],traits=[];
function bead(x,y,z,r,delay,id,h=0){
 globules.push([x,y,z,r]);traits.push([delay,id,rand(),h])
}
for(let z=0;z<6;z++)for(let j=-4;j<=4;j++)for(let i=-9;i<=9;i++){
 let x=i*1.12+R(-.26,.26)+.71*sin(z*1.2+j*.64),y=j*.886+R(-.29,.29)+.48*cos(i*.53+z);
 let d=-1.24-1.62*z+.71*sin(i*.57+z*.84)+.44*sin(j*.71+i*.32);
 let r=R(.13,.41)*(.82+.21*cos(j*.76+z));
 if(z<2&&Math.abs(y)<.89)r*=.55;
 if(rand()>.24)bead(x,y,d,r,24.23+.206*hypot(x,y,d-.71)+R(-.29,.21),floor(R(0,16)))
}
for(let i=-5;i<7;i++){
 let y=.16*sin(i*1.96)+.08*cos(4.7*i);
 bead(1.43*i,y,.71+.25*sin(2.33*i),i===0?.73:.45+.12*cos(i*1.38),i===0?23.58:24.41+.218*abs(i),((i+4)*3+16)%16);
 for(let j of [-1,1])bead(1.43*i+.71,y+1.23*j+.21*sin(i*.72),R(-.03,.82),R(.25,.55),24.27+.21*abs(i)+R(.05,.26),floor(R(0,16)))
}
bead(6.6,.01,1.4,1.33,28.015,5,1);
const rainU={moments:uni(echoes.texture),follow:uni(new T.Vector2())};
const rainVS=`
attribute vec4 orb,pulse;
varying vec2 p;
varying vec4 life,origin;
void main(){
 float h=pulse.w;
 vec3 cen=orb.xyz+vec3(sin(sec*.62+pulse.z*5.),sin(sec*.94+pulse.z*9.),cos(sec+.3*pulse.z))*.054;
 if(h>.5)cen=orb.xyz+vec3(3.2,1.52,0.)*(1.-smoothstep(26.63,28.59,sec));
 p=uv*2.-1.;
 vec4 pos=viewMatrix*vec4(cen,1.);
 pos.xy+=p*orb.w*vec2(1.,1.+.035*sin(sec*2.+pulse.z*9.));
 origin=vec4(pos.xyz,orb.w);
 gl_Position=projectionMatrix*pos;life=pulse;
}`;
const rainFS=optical+ink.slice(studio.length)+`
varying vec2 p;varying vec4 life,origin;
uniform vec2 follow;uniform sampler2D moments,gate;
void main(){
 float r=length(p);
 if(r>1.) discard;
 float z=sqrt(max(.0,1.-r*r));
 float progress=sec-life.x,hero=life.w;
 float turn=sg(progress*.97);
 float walk=.16*sin(sec*1.87+life.z*3.);
 float into=hero*sg((sec-29.08)/1.82);
 vec2 angle=(origin.xy-p*origin.w)/max(.001,-origin.z);
 vec2 gaze=(follow-angle)*.315*turn*(1.-into);
 vec3 d=normalize(vec3(angle*.26,1.));
 vec3 norm=normalize(vec3(p,z));
 vec3 glossy=lensSurf(norm,d,.55);
 vec3 c=glossy*.41+space(vec3(angle+p*.37,-1.))*.44;
 vec2 k=rot(.36*(life.z-.5))*p;
 float streak=peak((length(k+vec2(-.07,.05))-.88)*18.);
 float band=peak((length(k+vec2(.34,-.22))-.74)*52.);
 float halo=peak((r-.888)*33.);
 float spill=sg((r-.71)*3.);
 float caustic=(streak+.26*band)*sat(-k.y+.17);
 vec2 cell=vec2(mod(life.y,4.),floor(life.y/4.));
 vec3 entering=refract(-d,norm,.7518);
 vec3 exitNorm=normalize(norm-2.*dot(entering,norm)*entering);
 vec3 leaving=refract(entering,-exitNorm,1.33);
 vec2 mem=rot(.45*walk)*(p*(.49+.12*r*r)+angle*.052-.106*leaving.xy)+.5;
 vec4 ghost=texture2D(moments,(cell+clamp(mem,.01,.99))*.25);
 if(max(abs(mem.x-.5),abs(mem.y-.5))>.48)ghost=vec4(0.);
 float ready=sg((progress+.12)*1.45);
 c=mix(c,ghost.rgb*vec3(1.,1.04,1.14)+.07*glossy,ghost.a*(1.-ready));
 if(progress>-.12){
   vec2 xy=(p-gaze*sat(z*1.6))*(1.+.19*r*r);
   float pupil=.42+.10*cos(life.z*8.77+sec*2.)-.08*peak((progress-.52)*4.);
   float radius=.14+.74*ready;
   vec2 local=xy/radius;
   float dist=length(local);
   float hole=1.;
   vec3 sclera=vec3(.18,.339,.36)+.11*glossy;
   if(dist<1.){
     float kind=hero>.5?1.:0.;
     float wide=hero>.5?.41+.27*into:pupil;
     vec3 iris=pigment(local,wide,kind,1.,sec+life.z*17.,angle,hole);
     if(hero<.5)iris=mix(iris,iris.bgr,life.z*.76);
     else {
       float a=atan(local.y,local.x);
       float fold=abs(sin(a*1.5+dist*1.83+turn*1.69));
       float margin=dist-1.33*turn+.13*fold;
       vec3 skin=mix(vec3(.11,.245,.31),vec3(.77,.84,.83),fold)*(.45+.47*fb(13.*local));
       skin+=vec3(.73,.88,.92)*peak(fold*15.);
       iris=mix(iris,skin,sg((margin+.014)*42.));
       iris+=vec3(.78,.93,.97)*peak(margin*101.)*(1.-turn);
       if(into>.001&&hole<.012){
        vec2 screenUV=gl_FragCoord.xy/res;
        iris=mix(iris,texture2D(gate,screenUV).rgb,sg(into*1.43)*(1.-smoothstep(-.018,.009,hole)));
       }
     }
     sclera=mix(iris,sclera,sg((dist-.946)*19.));
   }
   c=mix(c,sclera,ready*(1.-sg((r-.68)*4.3)));
 }
 c+=.093*glossy+vec3(.29,.83,1.)*caustic;
 c+=vec3(1.44,.79,.33)*peak((r-.916)*49.)*sat(-k.x)*sat(-k.y+.6);
 c+=vec3(.79,.97,1.)*(.46*halo+.43*spill)*(.19+.8*sq(p.y));
 vec2 lum=rot(.38)*(p-vec2(-.349,.51));
 float hit=hill(lum*vec2(6.1,18.))+.55*hill((lum+vec2(.02,-.105))*vec2(7.,58.));
 c+=vec3(.93,1.07,1.17)*hit+vec3(1.67,.88,.32)*hill((lum+vec2(.27,.071))*32.);
 c=mix(c,space(vec3(angle,-1.)),smoothstep(3.,11.,-origin.z)*.98);
 if(into>.34)c=mix(c,texture2D(gate,gl_FragCoord.xy/res).rgb,sg((into-.34)/.65));
 gl_FragColor=vec4(c,1.);
}`;
geomScene(inst(plane(1,1),{orb:globules,pulse:traits}),shader(rainVS,rainFS,rainU),rainScene);
function rain(t,out){
 flashback();
 let [x,y,z,fov]=spline([[20,-2.89,.01,1.61,48],[21.4,-2.84,-.03,1.98,46],[22.7,-1.34,.14,2.52,44],
 [23.9,-.08,.14,2.89,43],[24.52,.23,-.025,3.37,45],[25.74,1.05,-.265,4.82,46],[26.85,2.44,-.06,5.25,44],
 [27.6,4.4,.11,5.43,43],[28.69,6.53,.014,4.77,42],[29.24,6.6,.01,4.33,41],[30.45,6.6,.01,2.07,41],[31,6.6,.01,1.72,40]],t);
 pose(rainCam,V(x,y,z),V(x,y,-4),fov,0);
 rainU.follow.value.set(.49*sin(2.23*t),.28*cos(1.74*t));
 air(rainCam,out);
 if(t>29.08){field(t,through);base.gate.value=through.texture}
 overlay(rainScene,rainCam,out);base.gate.value=null;
}

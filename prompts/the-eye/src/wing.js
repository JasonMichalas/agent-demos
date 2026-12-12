// The outer contour and the three ocelli are shared by every scale of the film.
const marks=[[.769,.497,.059],[.802,.649,.046],[.814,.762,.033]];
const tip=marks[2].slice(0,2);
function wingPt(u,w,rear=false,dir=1,beat=0,twist=0){
 let e=sm(0,.35,w),x=.63+.37*e-.22*w*w,z=-.64+.73*w+.20*w*w;
 x+=.009*sin(PI*w*9)+.004*sin(PI*w*17);
 if(dir>0)x-=.085*max(0,1-abs(w-.338)*23);
 if(rear){x=.75-.32*w-.37*pow(w,3);z=.083+.707*w+.44*bell(w-.666,.065)+.255*bell(w-.81,.045)+.028*sin(PI*w*13)}
 let hinge=rear?.12:-.14;
 z=mix(hinge+.1*(w-.5),z,u)+u*(1-u)*.13*sin(PI*(w+.25));
 let h=beat+twist*(w-.4)*u+.085*sin(PI*u)-.062*w;
 return V(dir*(.035+u*x*cos(h)),u*x*sin(h)+.05*sin(PI*w)*u-(rear?.028:0),z)
}
const featherVS=`
vec3 wing(float u,float w,float rear,float dir,float beat,float twist){
 float x=.63+.37*smoothstep(0.,.35,w)-.22*w*w,z=-.64+.73*w+.20*w*w;
 x+=.009*sin(PI*w*9.)+.004*sin(PI*w*17.);
 if(dir>0.)x-=.085*max(0.,1.-abs(w-.338)*23.);
 if(rear>.5){x=.75-.32*w-.37*w*w*w;z=.083+.707*w+.44*peak((w-.666)/.065)+.255*peak((w-.81)/.045)+.028*sin(PI*w*13.);}
 float hinge=rear>.5?.12:-.14;
 z=mix(hinge+.1*(w-.5),z,u)+u*(1.-u)*.13*sin(PI*(w+.25));
 float h=beat+twist*(w-.4)*u+.085*sin(PI*u)-.062*w;
 return vec3(dir*(.035+u*x*cos(h)),u*x*sin(h)+.05*sin(PI*w)*u-rear*.028,z);
}
`;
const veins=studio+`
float mark(vec2 uv,vec2 c,float r){vec2 p=(uv-c)/r;return length(vec2(p.x,p.y*.92));}
float marking(vec2 st){
 return min(mark(st,vec2(.769,.497),.059),min(mark(st,vec2(.802,.649),.046),mark(st,vec2(.814,.762),.033)));
}
float leafcell(vec2 p){
 float i=floor(p.y);float x=fract(p.x+.5*mod(i,2.))-.5;
 float y=fract(p.y+.58*x*x+.074*n(p*.42));
 return .03*sin(31.*x)+.09*(1.-4.*x*x)+.07*y-.16*peak(y*8.)-.06*peak((abs(x)-.475)*34.);
}
vec3 silkWing(vec2 st,vec3 world,vec3 N,vec3 D,float rear,float dir,float backlight,float giant){
 float u=st.x,w=st.y;
 float occ=satdot(N,D);
 vec3 light=normalize(vec3(-.57,.79,.43));
 float sun=abs(dot(N,light));
 float sn=fb(st*vec2(4.,8.)+vec2(.91,2.1));
 float dent=.019*sin(6.7*u+2.*w)+.016*sin(14.*w+u*5.)+.015*sn;
 float q=(w+dent+.26*pow(1.-u,2.)*sin(w*4.77))*13.;
 float veinsA=abs(fract(q)-.5);
 float reach=sin(PI*(w+.15))*.105+.044*sin(w*17.)+.46;
 float crossV=abs(reach+.026*veinsA-u);
 float thick=.039*(1.2-.75*u);
 float v1=lineAA(veinsA,thick)*(.72+.28*cos(floor(q)*6.32));
 float fine=abs(fract((q-.1)*2.+.17*sin(u*13.+q))-.5);
 float v2=lineAA(fine,.024)*smoothstep(.42,.91,u);
 float arched=lineAA(crossV,.0027);
 float fray=smoothstep(.957,1.,u);
 float ribs=peak((u-.933-.016*sin(w*49.))*83.)+.6*peak((u-.901-.02*sin(w*39.))*122.);
 float ddd=max(fwidth(u),fwidth(w));
 float bark=leafcell(vec2(w*147.+u*3.,u*85.+1.9*sin(w*7.)));
 bark*=1.-smoothstep(.002,.009,ddd);
 float shimmer=sin(16.*u+3.*w+6.*N.y+5.*occ);
 vec3 nacre=mix(vec3(.58,.83,.80),vec3(1.,.945,.794),sat(.64+shimmer*.25+.25*sn));
 float lit=.44+.24*sun+.16*occ+.37*backlight;
 lit*=.68+.37*smoothstep(.01,.5,u);
 lit*=.79+.34*sn+1.25*bark+.065*sin(q*TAU);
 vec3 c=nacre*lit;
 c=mix(c,vec3(.084,.19,.167),.59*v1+.35*v2+.29*arched);
 c+=vec3(.25,.22,.16)*peak((veinsA-.083)*22.)*(.92-u*.51);
 c+=vec3(.55,.53,.44)*fray*sq(sin(588.*w));
 c*=1.-.28*ribs-.13*fray;
 c+=.1*vec3(.98,.65,.31)*smoothstep(.59,.83,sn);
 c+=vec3(.16,.18,.13)*pow(1.-occ,3.);
 float costa=peak(w*66.)+peak((1.-w)*59.);
 c*=1.-.4*costa;
 if(rear>.5){
   float tails=peak((w-.663)*13.)+peak((w-.81)*20.);
   c*=1.-smoothstep(.46,1.,u)*.69*tails;
   c+=vec3(.08,.27,.23)*lineAA(tails-.36,.034);
 }
 float vein0=abs(sin(w*PI*7.+.4*sin(u*8.)));
 float arc=u-.815-.039*sin(43.*w)-.033*sn;
 float flake=n(vec2(u*88.,w*163.));
 c*=1.-.39*peak(arc*47.)*(.25+.75*flake)-.43*peak((arc-.045)*155.);
 c*=1.-.51*peak(vein0*5.)*peak((u-.868)*9.);
 c+=vec3(.11,.092,.057)*peak((arc+.024)*116.);
 c*=1.-.64*smoothstep(.935,.999,u)*(.7+.6*flake);
 if(dir>0.&&rear<.5){
   float r=marking(st);
   float aa=min(.29,max(fwidth(r),.001));
   vec2 local=st-vec2(.814,.762);
   float f=1.-smoothstep(.99-aa,1.+aa,r);
   float band=peak((r-1.10)*8.);
   c*=1.-.81*band;
   c+=vec3(.22,.15,.072)*peak((r-1.34)*16.);
   vec3 ruby=mix(vec3(.156,.009,.038),vec3(.99,.112,.058),.27+.54*r+.068*cos(r*39.)+.41*bark+.19*sn);
   ruby+=vec3(.35,.15,.1)*peak((r-.78)*22.);
   ruby+=vec3(1.,.78,.6)*hill((local+vec2(.007,-.009))*vec2(267.,498.));
   ruby+=vec3(.18,.16,.13)*peak((r-.21)*24.)*sg(-local.y*68.);
   vec2 glass=local/.033;
   float arc0=length(glass-vec2(.01,-.23))-.58;
   ruby+=vec3(.91,.85,.77)*peak(arc0*46.)*hill((glass-vec2(-.076,.31))*vec2(1.85,4.));
   ruby*=.89+.19*fb(st*930.)+.054*sin(1130.*st.y+11.*sn);
   c=mix(c,ruby,f);
 }
 return max(vec3(0.),c);
}
`;
const wingVertex=featherVS+`
uniform vec4 hinge;
varying vec3 P;
varying vec2 st;
void main(){
 st=uv;
 vec3 p=wing(uv.x,uv.y,hinge.x,hinge.y,hinge.z,hinge.w);
 vec4 pos=modelMatrix*vec4(p,1.);
 P=pos.xyz;
 gl_Position=projectionMatrix*viewMatrix*pos;
}`;
const wingFrag=veins+`
varying vec3 P;varying vec2 st;
uniform vec4 hinge;uniform float milky;
void main(){
 vec3 N=unit(cross(dFdx(P),dFdy(P)));
 vec3 D=unit(cameraPosition-P);
 if(dot(N,D)<0.)N=-N;
 vec3 col=silkWing(st,P,N,D,hinge.x,hinge.y,milky,0.);
 gl_FragColor=vec4(col,1.);
}`;
const wingGrid=plane(73,225);
function makeBlade(parent,d,rear){
 return geomScene(wingGrid,shader(wingVertex,wingFrag,{hinge:uni(new T.Vector4(+rear,d,0,0)),milky:uni(.48)}),parent);
}

const spanScene=new T.Scene(),spanCam=new T.PerspectiveCamera(42,16/9,.00007,25);
const bigMotion=`
float flex(float u){
 float f=smoothstep(41.,45.,sec);
 return -.096+f*(.226*sin(1.61*min(49.8,sec-.25*sq(max(0.,min(sec-48.8,2.))))-4.1*u)+.37);
}
vec3 worldWing(float u,float w){
 vec3 p=wing(u,w,0.,1.,flex(u),-.112);
 return vec3(p.x,-p.z,p.y);
}
`;
function big(u,w,t){
 let beat=-.096+sm(41,45,t)*(.226*sin(1.61*min(49.8,t-.25*pow(max(0,min(t-48.8,2)),2))-4.1*u)+.37);
 let p=wingPt(u,w,false,1,beat,-.112);
 return V(p.x,-p.z,p.y)
}
const spanVS=featherVS+bigMotion+`
varying vec3 P;varying vec2 st;
void main(){
 st=uv;P=worldWing(st.x,st.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const spanFS=veins+`
varying vec3 P;varying vec2 st;
void main(){
 vec3 N=normalize(cross(dFdx(P),dFdy(P)));
 vec3 d=normalize(cameraPosition-P);
 if(dot(N,d)<0.)N=-N;
 float night=sg((sec-40.8-st.x*2.7)*1.13);
 vec3 c=silkWing(st,P,N,d,0.,1.,.32,1.);
 float r=marking(st);
 float f=smoothstep(1.07,1.32,r);
 float bend=.5+.5*cos(31.*st.y+9.*st.x+7.*dot(d,N));
 vec3 dark=mix(vec3(.33,.041,.14),vec3(.118,.182,.34),bend);
 vec3 lit=mix(c*vec3(.58,.68,.69),dark*c,night);
 lit+=vec3(.37,.27,.12)*peak((st.x-.982)*135.);
 lit+=vec3(.034,.12,.17)*peak((r-1.42)*9.);
 vec2 spot=(st-vec2(.814,.762))/.033;
 float glint=hill((spot-vec2(.26*sin(sec*1.9),-.38))*vec2(4.,12.));
 float wet=peak((length(spot+vec2(.2,.14))-.77)*42.)*peak((spot.y+.6)*2.5);
 c+=vec3(.71,.81,.94)*(glint+.46*wet);
 c=mix(c,lit,f);
 c=mix(mix(c,lit,f),silkWing(st,P,N,d,0.,-1.,.32,1.)*vec3(.39,.55,.57), (1.-f)*(1.-smoothstep(41.8,43.6,sec)));
 c+=.24*vec3(.69,.33,.23)*peak((r-.7)*7.)*(fb(st*570.)-.29)*smoothstep(43.,44.,sec);
 gl_FragColor=vec4(c,1.);
}`;
geomScene(plane(260,380),shader(spanVS,spanFS),spanScene);
const ranks=[],wingPose=[];
function way(i,j){
 let u=.075+i*.015;
 let w=.545+j*.039+.034*sin(u*8.6+j*.11)+.017*cos(u*21.+j*.22);
 return [u,w]
}
for(let j=-13;j<12;j++)for(let i=0;i<60;i++){
 const [u,w]=way(i,j);
 if(w<.021||w>.985)continue;
 let phase=i*.246+.59*j-.8;
 let scale=(.025+u*.023)*R(.93,1.07);
 let hole=Math.min(...marks.map(([a,b,r])=>hypot(a-u,b-w)/r));
 if(hole<1.61)continue;
 ranks.push([u,w,scale,phase]);wingPose.push([R(),j,i,hole])
}
const rowsVS=featherVS+bigMotion+`
attribute vec4 root,info;
varying vec3 P;varying vec2 st;varying vec4 density;
void main(){
 float u=root.x,w=root.y;
 float beat=root.w;
 vec3 anchor=worldWing(u,w);
 vec3 h=normalize(worldWing(u+.001,w)-anchor);
 vec3 along=normalize(worldWing(u,w-.001)-anchor);
 vec3 up=normalize(cross(h,along));along=normalize(cross(up,h));
 float darkness=smoothstep(40.9,42.4,sec-u*2.65);
 float shadow=smoothstep(40.8,41.45,sec-u*2.65);
 float twist=.18+.57*sin(beat)+.123*sin(w*7.);
 float tilt=mix(twist,1.29+.12*sin(beat),darkness);
 vec3 a=wing(uv.x,uv.y,0.,1.,tilt,.23*cos(beat));
 float wind=.52+.43*cos(beat*.41);
 float width=root.z*mix(1.,.68,darkness);
 float gap=smoothstep(.04,.44,abs(info.y)*.19);
 vec3 B=anchor+up*.002;

 B+=up*((info.y==0.? .070:0.)+.006*sin(beat*.41))*(1.-shadow);
 P=B+width*(a.x*up+a.y*h-a.z*along);
 st=uv;
 density=vec4(darkness,info.x,wind,shadow);
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const rowsFS=veins+`
varying vec3 P;varying vec2 st;varying vec4 density;
void main(){
 vec3 N=unit(cross(dFdx(P),dFdy(P)));
 vec3 D=unit(cameraPosition-P);
 if(dot(N,D)<0.)N=-N;
 float far=smoothstep(.048,.22,distance(P,cameraPosition));
 float u=st.x,w=st.y;
 float phase=.5+.5*sin(7.*u+3.*w+dot(N,D)*3.+density.y);
 float soft=smoothstep(.01,.87,u);
 float light=dot(N,normalize(vec3(-.72,.53,.45)));
 float sun=.5+.5*light;
 vec3 ivory=mix(vec3(.36,.58,.639),vec3(1.,.896,.64),.33+.63*phase);
 float end=smoothstep(.91,1.,u);
 float ribs=peak((fract(w*9.+.26*sin(u*4.))-.5)*8.);
 vec3 col=ivory*(.53+.42*sun+.21*soft+.42*end-.19*ribs+.09*density.y);
 if(far<.999){
   vec3 near=silkWing(st,P,N,D,0.,-1.,.6,0.);
   col=mix(near,col,far);
 }
 float lightEdge=smoothstep(.81,.985,u);
 float p=mix(.19,1.,soft);
 col*=.63+.38*sun;
 col+=vec3(.55,.45,.28)*lightEdge*(.69+density.z*.47);
 col*=.17+.87*p;
 vec3 plum=mix(vec3(.157,.027,.093),vec3(.117,.256,.33),phase);
 plum+=vec3(.21,.092,.032)*peak((u-.92)*28.);
 plum+=vec3(.18,.12,.136)*pow(1.-abs(dot(N,D)),3.);
 col=mix(col,col*plum*1.21,density.x);
 col*=1.-.53*max(0.,density.w-density.x);
 col*=.68+.41*density.z;
 gl_FragColor=vec4(col,1.);
}`;
geomScene(inst(plane(12,25),{root:ranks,info:wingPose}),shader(rowsVS,rowsFS),spanScene);
const dusk=quad(ink+`
void main(){
 vec2 q=coord();
 float s=sg((sec-40.)*.22),t=sec*.16;
 float f=fb(q*.79+vec2(.0,t));
 float h=q.y+.08*sin(q.x+t)+f*.27;
 vec3 a=mix(vec3(.014,.059,.096),vec3(.59,.78,.85),sg(.5+.51*h));
 a+=vec3(.86,.61,.22)*hill((q-vec2(-.91,.37))*vec2(1.33,1.6));
 vec3 b=mix(vec3(.012,.009,.046),vec3(.17,.032,.111),sg(.33+.47*h));
 b+=vec3(.65,.231,.113)*hill((q-vec2(-1.,.22))*vec2(1.32,2.1));
 b+=vec3(.24,.189,.20)*power(f,3.)*sin(3.*q.y+fb(q*3.));
 b+=vec3(.064,.168,.267)*peak((h+.4)*2.1);
 gl_FragColor=vec4(mix(a,b,s)*(.79+.42*f),1.);
}`);
function spanPose(t){
 let [i,lateral,height,a,b,c,elevation,fov,roll]=spline([
 [29,14.,0,.017,.024,-.009,.007,.0,41,.16],
 [31,14.,0,.017,.025,-.009,.008,.0,43,.12],
 [32.08,14.1,.003,.018,.024,-.021,.009,.0,45,.083],
 [33.44,15.2,.006,.02,-.029,-.05,.014,.0,48,.036],
 [34.78,19.1,.0,.019,-.063,-.08,.032,.0,49,-.054],
 [36.2,24.3,.0,.019,-.025,-.053,.011,.0,45,-.08],
 [38.32,35.6,.0,.02,-.025,-.053,.011,.0,45,-.076],
 [39.78,40.5,0,.014,-.085,-.073,.108,.0,46,-.034],
 [40.7,42.,0,.009,-.15,-.097,.164,.0,46,.04],
 [42.3,42.5,0,.003,-.158,-.103,.216,0,45,.074],
 [43.47,40.1,0,0,-.214,-.231,.266,0,44,.12],
 [44.8,36.2,0,0,-.138,-.186,.73,0,44,.153],
 [46.4,35.,0,0,.22,-.097,1.32,0,44,.124],
 [47.42,36,0,0,.432,-.046,1.294,0,43,.091],
 [48.6,37,0,0,.215,-.039,.653,0,42,.031],
 [49.92,42,0,0,.043,-.004,.243,0,42,-.036],
 [50.62,42,0,0,.008,-.002,.106,0,42,-.025],
 [52.68,42,0,0,.008,-.002,.105,0,42,-.026]],t);
 let [u,w]=way(i,0);
 let anchor=big(u,w,t).add(V(0,lateral,height));
 let axis=big(u+.001,w,t).sub(big(u,w,t)).cross(big(u,w-.001,t).sub(big(u,w,t))).normalize();
 let follow=1.-sm(39,42,t);
 anchor.addScaledVector(axis,(.07+.006*sin((i*.246-.8)*.41))*follow);
 let aim=big(.814,.762,t);
 anchor.lerp(big(.606,.476,t),sm(42.4,45,t)).lerp(aim,sm(47.07,50.28,t));
 pose(spanCam,anchor.clone().add(V(a,b,c)),anchor,fov,roll);
}
function fieldRaw(t,out){
 spanPose(t);
 draw(dusk,out);overlay(spanScene,spanCam,out);
}

const garnet=quad(optical+`
uniform sampler2D red;
vec3 scales(vec2 p,float turn){
 float r=length(p),a=atan(p.y,p.x);
 vec2 d=normalize(p);
 vec3 c=vec3(.058,.007,.038);
 for(int j=0;j<=5;j++){
   float k=float(j);
   float phase=a*(63.+k*7.)/TAU+.414*k;
   float x=fract(phase)-.5;
   float seed=hash(vec2(floor(phase),k));
   float wave=sg(1.43*turn-.19*sin(a*3.+k*.52)-.25*seed);
   float yaw=(wave-.52)*2.;
   float y=(r-.915-.145*k+.023*seed)/.211+.097*sin(a*10.);
   float tip=y-.74*x*x-.041*sin(28.*x);
   float ridge=sin(66.*x+y*4.);
   float s=1.-4.*x*x;
   float pith=.44+.26*s+.14*ridge+.26*peak((y-.51)*5.)+.35*peak((tip-.078)*33.);
   vec3 shell=mix(vec3(.942,.801,.602),vec3(.69,.041,.107),wave)*pith;
   shell*=.33+.67*sg(3.*tip);
   shell+=vec3(.43,.58,.82)*peak((tip-.021)*40.)*(.92-.68*wave);
   shell+=vec3(.46,.19,.076)*peak((x-.14*yaw)*32.)*.55;
   shell*=.33+.67*sat(dot(d,vec2(-.45,.52))+.46);
   c=mix(c,shell,sg(91.*tip));
 }
 return c;
}
void main(){
 vec2 q=coord()*liveView.z+liveView.xy;
 float lift=sg((sec-51.74)/1.47);
 float shift=sg((sec-52.)/2.);
 float time=sec-52.;
 float blink=sg((sec-50.51)*1.37);
 float tick=sg((sec-54.35)*5.)-sg((sec-55.6)*1.7);
 float slide=sg((sec-56.37)/5.04);
 float onward=sg((sec-58.17)/3.12);
 float zoom=.90+.06*shift+.08*sin(PI*shift)+.16*sg((sec-54.73)*.57)+.84*slide+5.4*onward*onward;
 vec2 p=rot(mix(-.688,-.037,shift)+.031*sin(time*1.6)*shift)*q/zoom;
 p*=vec2(1.01-.18*shift,1.35-.31*shift);
 p+=vec2(.048*tick-.027*sin(time),-.022*tick)*lift*(1.-slide);
 float f=fb(p*7.7);
 float r=length(p);
 vec3 bg=texture2D(red,v).rgb;
 float inside=0.;
 float flex=.147+.047*sin(time*2.7)-.055*tick+.63*slide;
 vec3 iris=pigment(p,.678-.067*tick+.038*sin(time),2.,flex,time,vec2(.32*sin(time),.19*cos(time)),inside);
 float scl=length(vec2(p.x/flex,p.y))-.678;
 float tendon=sin(14.*p.y+3.*p.x+f*7.+time*.27);
 float thread=peak((scl-.36-.16*tendon)*31.);
 iris*=1.-.6*thread;
 iris+=vec3(.46,.024,.044)*peak((scl-.4-.16*tendon)*50.);
 iris+=vec3(.092,.091,.31)*peak((r-.762)*7.)*sg(-p.y+.04)*(.34+.68*f);
 iris+=vec3(.81,.184,.078)*peak((inside-.018)*119.)*sg(.54+p.y);
 float y=p.y+.14*p.x*p.x+.015*f-.043+.058*sin(3.*p.x);
 float limit=1.09*lift*sqrt(sat(1.-sq(p.x*.87)))+.005*blink;
 float edge=abs(y)-limit;
 vec2 g=rot(.27)*(p+vec2(.319,-.493)+vec2(.09*sin(time*1.67),.081*cos(time)));
 float h=g.y-.41*g.x*g.x;
 vec3 wet=vec3(.84,.80,.85)*(peak(h*21.)*peak(g.x*3.1)+.57*peak((h-.078)*99.)*peak(g.x*4.8));
 wet+=vec3(1.,.51,.24)*hill((g+vec2(.24,.114))*vec2(19.,33.));
 wet+=vec3(.32,.44,.68)*peak((length(p+vec2(.021,.116))-.852)*52.)*sg(1.8*p.x);
 wet+=vec3(.87,.41,.19)*peak((r-.987)*56.)*sg(1.3*p.y)*.45;
 float s=sg((sec-53.)*.72);
 vec3 lashes=scales(p,s);
 vec3 c=mix(iris,lashes,sg((r-.898)*12.));
 if(inside<0.){
   vec3 other=texture2D(gate,v).rgb;
   c=mix(c,other,sg(onward*1.55)*(1.-sg((inside+.025)*41.)));
 }
 float shore=peak((inside-.012)*65.)*slide;
 c+=mix(vec3(.056,.067,.115),vec3(1.,.932,.81),sg(-p.x*16.))*shore;
 c+=wet*(1.-onward);
 vec3 lid=mix(bg,shell(p,abs(edge),2.,sign(y)),blink*sg((1.12-r)*4.3));
 float showEye=sg((sec-51.)*2.)*max(sg((1.12-r)*7.),shift);
 vec3 col=mix(bg,lid,blink*sg((1.-r)*8.));
 col=mix(col,c,showEye*sg((-edge+.012)*54.));
 col+=vec3(1.,.77,.57)*peak(edge*92.)*blink*sg(4.*(1.-abs(p.x)))*(.17+.71*f)*(1.-lift);
 col=mix(col,c,sg((lift-.48)*2.));
 col=mix(col,texture2D(gate,v).rgb,sg((onward-.51)*2.08));
 gl_FragColor=vec4(col,1.);
}`,{red:uni(baseWorld.texture)});
function field(t,out){
 if(t<=50.51){fieldRaw(t,out);return}
 if(t<53.24)fieldRaw(t,baseWorld);
 if(t>58.17){ocean(t,through);base.gate.value=through.texture}
 draw(garnet,out);base.gate.value=null;
}


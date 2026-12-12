const cupScene=new T.Scene(),cupCam=new T.PerspectiveCamera(42,16/9,.008,120);
const cupMath=`
float ripple(float a){return .56*sin(7.*a+.13*sec)+.22*cos(14.*a-.1*sec)+.19*sin(21.*a+.2*sec);}
vec3 wall(float a,float x){
 float w=sec-16.,flow=sin(5.*a+.2*w);
 float ph=13.*a+.245*sin(a*5.)+.222*sin(2.*a);
 float tip=power(.5+.5*cos(ph),7.);
 float ray=power(.5+.5*cos(ph),54.);
 float len=.75+.31*cos(3.*a-.2*w)+.15*sin(8.*a);
 float snap=sg((sec-19.34)*2.);
 float segment=peak(atan(sin(a),cos(a))*12.);
 float stretch=ray*(.33+.14*flow+segment*(.31-.38*snap));
 float rim=.76+.12*ripple(a)+.11*flow+len*tip+stretch;
 float s=max(0.,x);
 float radius=1.99+.46*s+.38*s*s+.041*ripple(a)+.09*flow*s+.04*sin(8.*a-4.*s+.22*w);
 radius+=.16*s*tip+.045*sin(ph*2.+4.*s)*sq(sin(PI*s))+.027*sin(ph*3.+s*9.-w*.39)*s;
 float y=s*rim+.055*ripple(a+1.6*s)*s;
 if(x<0.){
   radius+=x*1.98;
   y=.031*sin(x*40.-w*.79)*sin(x*PI)+.17*exp(x*22.)-.17;
 }else y+=.092*(1.-exp(-s*13.));
 return vec3(sin(a)*radius,y,cos(a)*radius);
}
`;
const cupVS=ink.replace("fwidth(d)",".001")+cupMath+`
varying vec3 P,N;varying vec2 id;
uniform float edge;
vec3 surface(float a,float v){
 if(edge<.5)return wall(a,v);
 vec3 pt=wall(a,1.);
 float angle=v*TAU;
 vec3 side=unit(wall(a+.0003,1.)-wall(a-.0003,1.));
 vec3 nr=unit(cross(side,vec3(0.,1.,0.)));
 float radius=.032*(1.+.39*sin(13.*a)+.15*ripple(a));
 return pt+radius*(nr*cos(angle)+cross(nr,side)*sin(angle));
}
void main(){
 float a=(uv.x-.5)*TAU,v=edge<.5?uv.y*1.36-.36:uv.y;
 P=surface(a,v);
 N=unit(cross(surface(a+.00018,v)-surface(a-.00018,v),surface(a,v+.001)-surface(a,v-.001)));
 id=vec2(a,v);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const cupFS=ink+`
varying vec3 P,N;varying vec2 id;uniform float edge;
void main(){
 vec3 d=unit(cameraPosition-P),norm=normalize(N);
 float a=id.x,y=id.y;
 vec2 p=vec2(a*13.,y*3.);
 float wave=sin(p.x+1.06*sin(y*5.+.32*sec)+.21*cos(19.*a+.24*sec));
 float field=fb(p*vec2(.7,.57)-vec2(.063,.21)*sec);
 float h=fb(p*vec2(2.,.57)+field*3.);
 float threads=peak((h-.58)*20.);
 vec3 bitan=normalize(cross(norm,vec3(.0,1.,.01)));
 norm=unit(norm+(1.-edge)*(.28*(h-.52)+.08*wave)*bitan+(1.-edge)*vec3(.0,.24*(field-.5),.0));
 if(dot(norm,d)<0.)norm=-norm;
 vec3 c=lensSurf(norm,d,.14);
 float light=sq(sat(.64+.36*sin(a+.5)));
 float ribs=peak((wave+.18)*5.);
 c+=vec3(.78,1.05,1.17)*(.41*threads+1.36*ribs)*power(field,2.)*(.25+light);
 c+=vec3(.63,.39,.189)*peak((h-.32)*61.)*smoothstep(.59,.97,y);
 c*=.47+.71*light+.28*wave+.15*field;
 c+=vec3(.42,.85,1.)*(.20*edge+.31*peak((y-.968)*132.))*(.52+.33*sin(51.*a+sec));
 c+=vec3(.52,.38,.16)*peak((y-.987)*174.);
 gl_FragColor=vec4(c,1.);
}`;
for(let edge of [0,1])geomScene(plane(1664,edge?12:126),shader(cupVS,cupFS,{edge:uni(edge)}),cupScene);
const bulbs=[],beads=[];
for(let i=0;i<13;i++){
 let a=i*TAU/13;
 for(let j=0;j<4;j++)a=(TAU*i-.245*sin(a*5)-.222*sin(2*a))/13;
 bulbs.push([a,i===0?.182:R(.083,.166),i===0?0:rand(),i]);
 for(let j=0;j<4;j++)beads.push([a+R(-.183,.183),R(.014,.064),R(.35,1.4),R(.35,1.24)])
}
const lensVS=ink.replace("fwidth(d)",".001")+cupMath+`
attribute vec4 data;varying vec3 P,N;
void main(){
 float a=data.x,r=data.y,off=data.z;
 vec3 foot=wall(a,1.);
 float loose=sg((sec-19.32)*1.78);
 vec3 expand=vec3(1.);
 if(data.w==0.){
   off=.078+.096*sg((sec-18.)*.56)+loose*.275+.64*sg((sec-19.8)*.55);
   float stretch=1.+.37*peak((sec-19.3)*2.2)-.22*peak((sec-19.91)*6.)+.085*peak((sec-20.18)*6.);
   expand=vec3(inversesqrt(stretch),stretch,inversesqrt(stretch));
 }
 vec3 center=foot+vec3(.147*off*sin(a),off,.21*off*cos(a));
 center+=vec3(.01,1.,.071)*.044*sin(4.*a+sec*.42)*off;
 if(data.w<0.)center.xz*=(-data.w);
 P=center+position*expand*r;
 N=normal/expand;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const lfs=ink+`
varying vec3 P,N;
void main(){
 vec3 d=unit(cameraPosition-P),nrm=unit(N);
 vec3 c=lensSurf(nrm,d,.15);
 c+=vec3(.84,.63,.39)*peak((nrm.y+.64)*8.)*(.35+.64*cos(nrm.x*3.1));
 gl_FragColor=vec4(c,1.);
}`;
geomScene(inst(new T.SphereGeometry(1,63,40),{data:bulbs.concat(beads.map(([a,r,h,q])=>[a,r,h,-q]))}),shader(lensVS,lfs,{}, {side:T.FrontSide}),cupScene);
function crown(t,out){
 const [az,range,high,dx,dy,dz,fov,roll]=spline([
 [10,.49,2.77,.27,.12,.43,1.87,51,.156],[13,.32,2.96,.28,.48,.43,2.1,50,.137],
 [14,.27,3.15,.42,.55,.74,2.15,46,.094],[15,.17,3.96,2.26,.39,1.01,1.92,45,.037],
 [16.4,-.23,6.12,4.78,.0,1.11,0.,43,-.042],[17.53,-.42,6.66,4.16,0,1.18,0,42,-.071],
 [18.5,-.32,5.08,3.19,-.23,1.85,1.63,41,-.04],
 [19.43,-.155,3.88,2.79,0,2.83,2.98,44,.075],
 [20.03,-.161,3.47,2.91,0,2.94,3.05,49,.09],
 [20.84,-.23,2.72,3.14,-.12,3.37,3.38,49,.055],
 [21.5,-.47,2.42,3.56,-.92,3.67,3.7,51,.01]],t);
 pose(cupCam,V(range*sin(az),high,range*cos(az)),V(dx,dy,dz),fov,roll);
 let dst=t>20.46?baseWorld:out;
 air(cupCam,dst);overlay(cupScene,cupCam,dst);
 if(t>20.46){rain(t,pass);merge(dst,pass,out,sm(20.46,21.5,t))}
}

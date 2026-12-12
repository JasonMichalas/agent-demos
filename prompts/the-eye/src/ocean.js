// Two horizons and two sheets of silver. The bright silhouette between
// the sheets exists only in projection. Move the lens sideways to split it.
const sea=quad(ink+`
uniform float offset;
const vec3 pearl=vec3(.99,.899,.768),ice=vec3(.659,.827,1.),deep=vec3(.007,.009,.019);
vec3 lightBox(vec3 d){
 vec3 l=deep+vec3(.11,.145,.19)*sg(d.z+.31);
 l+=pearl*peak((d.y-.17*d.x+.047)*9.);
 l+=ice*peak((d.y-.071+.21*d.z)*3.1)*.52;
 l+=ice*peak((d.x-.31*d.z+.28)*7.)*(.25+.75*sg(d.y+.23));
 l+=pearl*peak((d.x+.46*d.y-.715)*16.)*1.41;
 l+=vec3(.21,.23,.28)*sg(d.y*3.);
 return l;
}
float wave(vec2 p,float t){
 vec2 a=p*vec2(.78,1.81);
 float b=sin(.61*a.x+a.y-.92*t+.71*cos(a.x+.42*t));
 b+=.46*sin(2.16*a.y-a.x*.87+.55*t+.45*sin(a.x-a.y));
 b+=.24*sin(4.5*a.y+1.4*a.x+.76*t+2.*sin(a.x-.32*t));
 b+=.11*sin(7.*a.y-2.6*a.x+.93*t+.51*b);
 return .069*b;
}
float oceanHeight(vec2 p,float s,float t,float foot){
 float r=length(p);
 float w=wave(vec2(p.x*s+.03*t,p.y)*.72,t*s*.67);
 w+=.037*cos(r*11.-t*3.1)*exp(-r*.31)*foot;
 return .848+w*(1.-smoothstep(3.,9.,r))-.26*peak(r*2.7)*foot;
}
vec3 surfaceSea(vec2 q,float t,float foot){
 float side=sign(q.y);
 vec3 d=normalize(vec3(q*.52,-1.));
 vec3 ro=vec3(.14*sin(.92*t),0.,3.12);
 float dist=.848/max(.001,abs(d.y));
 for(int i=0;i<4;i++){
   vec2 pt=ro.xz+d.xz*dist;
   dist=mix(dist,oceanHeight(pt,side,t,foot)/max(.001,abs(d.y)),.63);
 }
 vec2 p=ro.xz+d.xz*dist;
 vec2 dx=vec2(.012+.0013*dist,0.);
 vec2 slope=vec2(oceanHeight(p+dx,side,t,foot)-oceanHeight(p-dx,side,t,foot),
 oceanHeight(p+dx.yx,side,t,foot)-oceanHeight(p-dx.yx,side,t,foot))/(2.*dx.x);
 vec3 N=normalize(vec3(slope.x,-side,slope.y)),r=reflect(d,N);
 vec3 c=lightBox(r);
 float w=wave(p*.38,t);
 float shine=peak((r.y+.1+.17*sin(r.x*5.))*18.)*sat(1.-dist*.022);
 if(side>0.){
   c=mix(c,pearl*(.79+.31*w+(.115*sin(p.y*5.+1.2*sin(p.x*2.+t))+.051*cos(p.y*12.-t*.63))*(1.-smoothstep(4.,12.,length(p)))),.6);
   c+=ice*.21*peak(r.x*2.-.25);
 }else {
   c=c*c*.41+.14*c+deep;
   c+=ice*.13*peak((r.z+.95)*23.);
 }
 c+=pearl*shine*.48;
 float far=sg((dist-6.)/34.);
 c=mix(c,vec3(.183,.223,.25)+ice*.26*side,far);
 c+=vec3(1.,.992,.96)*(peak(q.y*58.)+.36*peak(q.y*13.));
 c+=pearl*2.*hill((q+vec2(.67,0.))*vec2(4.,38.));
 return c;
}
float smoothUnion(float a,float b,float w){float f=max(w-abs(a-b),0.)/w;return min(a,b)-f*f*w*.25;}
float beadMap(vec3 p,float h,float neck,float squash){
 float s=sign(p.y);p.y=abs(p.y);
 float r=length(p.xz);
 float y=p.y-h;
 vec2 a=vec2(r*sqrt(squash),y/squash);
 float drop=length(a)-.167;
 float strand=max(r-neck*(.028+.122*sq(sg((p.y-.62)*4.9))),max(h-p.y,p.y-1.1));
 if(neck>.001)drop=smoothUnion(drop,strand,.069*neck);
 return drop;
}
vec3 contact(vec3 b,vec2 q,float t,float h,float neck){
 vec3 o=vec3(0.,0.,3.12);
 vec3 d=normalize(vec3(q*.52,-1.));
 float sqz=1.+.361*peak((t-2.1)*2.1)-.144*peak((t-2.8)*4.)-.27*sg((t-4.)*2.);
 if(abs(q.x)<.27){
  vec3 p;float z=2.76;
  for(int i=0;i<39;i++){
    p=o+d*z;
    float dist=beadMap(p,h,neck,sqz);
    if(dist<.00048||z>3.52)break;
    z+=dist*.85;
  }
  if(z<3.52&&beadMap(p,h,neck,sqz)<.001){
   vec2 e=vec2(.0009,0.);
   vec3 N=unit(vec3(beadMap(p+e.xyy,h,neck,sqz)-beadMap(p-e.xyy,h,neck,sqz),beadMap(p+e.yxy,h,neck,sqz)-beadMap(p-e.yxy,h,neck,sqz),beadMap(p+e.yyx,h,neck,sqz)-beadMap(p-e.yyx,h,neck,sqz)));
   vec3 l=lightBox(reflect(d,N));
   float edge=pow(1.-satdot(-d,N),2.6);
   vec3 dark=deep+.37*l*l+.12*l;
   vec3 cream=pearl*(.63+.29*satdot(N,normalize(vec3(-.5,-.4,.4))))+.34*l;
   vec3 glass=mix(dark,cream,sg(p.y*41.+.5))+edge*ice*.63;
   b=mix(b,glass,sg(t*.94)*sg((1.05-abs(p.y))*5.));
  }
 }
 return b;
}
float shape(float x,float s,float beat){
 float a=abs(x);
 float stretch=.72+.28*beat;
 float w=a/stretch;
 float limit=1.09;
 float span=sg((limit-w)*14.);
 float head=.148*peak(w/.051);
 float body=.355*peak(w/.043);
 float fore=span*(.056+.76*power(sat(w*1.07),.94)-.15*sq(w)+.038*sin(w*7.));
 fore-=.093*peak((w-.917)*57.);
 float back=.441*power(sat(1.-sq((w-.496)/.428)),.61);
 back+=.354*peak((w-.342)*20.)+.213*peak((w-.226)*39.)+.024*sin(w*32.)*sg(w*5.);
 back+=.135*peak((w-.81)*4.);
 float bottom=back+.156*peak((w-.104)*19.)-.074*peak((w-.715)*21.);
 float high=fore*(.68+.46*beat)-.21*(1.-beat)*w;
 float low=bottom*(1.15-.38*beat)+.14*(1.-beat)*w;
 float outer=sg((1.07-w)*14.);
 float result=s>0.?max(head,high):max(body,low);
 return mix(-.13,result,outer);
}
float boundary(float x,float side,float t,float align,float beat){
 float a=1.05*sin(x*3.+t*1.13+side*2.7)+.42*cos(x*8.76-t+side)+.17*sin(x*13.+t*2.);
 return mix(mix(-.12,.22+.285*a,sg(t-4.1)),shape(x,side,beat),align)+.0077*a;
}
vec4 sheet(vec2 q,float s,float t,float cx,float align,float beat,float birth){
 float depth=s>0.?2.48:5.63;
 float worldX=q.x*depth+cx;
 float u=worldX/depth;
 float y=q.y*s;
 float H=boundary(u,s,t,align,beat);
 float edge=y-H;
 vec2 p=vec2(worldX,y*depth);
 float waves=sin(.96*p.x+1.42*p.y-t*.92)+.3*cos(p.x*1.9-p.y-.716*t);
 float ribbon=sin(3.2*p.x+.47*p.y+sin(p.y*2.+t)+waves);
 float bend=.15*waves+.12*ribbon;
 float f=sin(p.x*4.+p.y*3.36+3.*waves+t*.67);
 float filigree=cos(p.y*5.11+p.x*2.7-1.5*t+1.84*bend);
 float lens=exp(-abs(edge)*7.);
 float dh=(boundary(u+.002,s,t,align,beat)-boundary(u-.002,s,t,align,beat))/.004;
 vec3 N=unit(vec3(.33*ribbon+.33*f+.49*waves+dh*lens*.57,s*(.63*waves+.21*filigree+.29*f-.96*lens),.74+.37*sin(5.*edge+3.*bend)));
 vec3 d=normalize(vec3(q*.53,-1.));
 vec3 sky=lightBox(reflect(d,N));
 float crease=peak((edge+.078*waves-.161)*28.);
 vec3 col=deep+.23*sky+.136*sky*sky;
 col*=.52+.22*waves+.12*ribbon;
 col+=mix(ice,pearl,.5+.5*waves)*(peak(edge*116.)*.82+peak((edge-.037)*59.)*.21+.16*crease);
 col+=pearl*peak((edge-.016)*190.)*sg(.5+.5*f);
 col+=ice*.29*peak((ribbon-.15)*21.)*sg(waves)*(.49+.51*(1.-align));
 // Circular expansion and drainage holes before the two sheets align.
 float reach=2.81*birth;
 float rim=length(q*vec2(.94,1.53))-reach;
 float cover=min(edge,-rim);
 float lace=sin(3.1*p.x+waves+t)+cos(4.6*p.y+.4*waves)+.38*sin(p.y*8.4-p.x*6.6);
 float hole=1.05+1.92*align+.44*birth-lace+2.*(1.-sg((birth-.23)*2.));
 cover=min(cover,hole*.16);
 col+=ice*.59*peak(hole*24.)+pearl*.72*peak(rim*65.);
 if(s>0.&&align>.2){
   float k=abs(u);
   float path=.087+.44*sqrt(max(.0,k))+.65*k+.009*sin(k*9.);
   float antenna=.011-abs(y-path);
   antenna=min(antenna,min(k-.018,.354-k));
   cover=min(cover,-antenna);
   col+=ice*.23*peak(antenna*228.)*align;
 }
 col+=pearl*.49*peak((waves-.34)*8.)*(1.-align);
 return vec4(col,sg(.5+cover*res.y*.47));
}
void main(){
 float t=sec-61.;
 float birth=sg((t-4.43)/2.29);
 float align=sg((t-5.7)/1.79)*(1.-sg((t-10.)*1.06));
 float close=sg((t-10.14)/2.36);
 float cx=(1.-sg((t-5.37)/2.07))*-1.62+sg((t-9.17)/1.74)*3.34+offset;
 float beat=.5+.5*cos((t-7.55)*3.48);
 vec2 q=rot(.061*cos(.9*t)*(1.-align)+close*.38)*(coord()*liveView.z+liveView.xy);
 q.y+=.12*close*(q.x*q.x-1.);
 q.y/=(1.-.989*close);
 float rise=sg((t-.05)/2.64);
 float h=.91-.561*rise-.357*sg((t-3.04)/1.71);
 float neck=1.-sg((t-1.72)/.89);
 vec3 c=deep;
 if(birth<1.){
   c=surfaceSea(q,t,sg(t*.91));
   vec2 mirror=vec2(q.x+.011*sin(105.*q.y+3.*t),abs(q.y)-1.04+h*.607);
   c=mix(c,c*.38+.13*ice,sg(t*.79)*hill(mirror*vec2(6.7,6.1))*.72);
   c=contact(c,q,t,h,neck);
 }
 if(birth>.0){
   vec4 a=sheet(q,1.,t,cx,align,beat,birth),b=sheet(q,-1.,t,cx,align,beat,birth);
   vec3 sun=pearl*(.856+.24*q.y+.11*cos(q.x*4.))+ice*.17;
   c=mix(c,sun,sg(birth*1.62));
   c=mix(c,b.rgb,b.a);c=mix(c,a.rgb,a.a);
 }
 vec2 u=rot(.38)*coord();u.y+=.12*(u.x*u.x-1.);
 vec3 crescent=vec3(.016,.004,.014)+vec3(.09,.08,.105)*peak((u.y+.032)*11.)+pearl*1.37*peak(u.y*82.)*peak(u.x*.74);
 crescent+=vec3(.86,.06,.02)*hill((u-vec2(.75,.0))*vec2(1.3,4.2));
 c=mix(c,crescent,sg((close-.18)/.805));
 gl_FragColor=vec4(c,1.);
}`,{offset:uni(0)});
function ocean(t,out){draw(sea,out)}


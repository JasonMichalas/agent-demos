// A cylindrical micro-relief atlas is computed once at load time. Each pixel
// stores height, tissue density, pigment and a second layer of loose fibers.
const atlas=new T.WebGLRenderTarget(touring?4096:8192,touring?896:1536,{type:T.HalfFloatType,depthBuffer:false,
 minFilter:T.LinearMipMapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,wrapS:T.RepeatWrapping});
const stroma=quad(`
vec3 strand(float u,float r,float n0,float salt){
 float k=u*n0;float i=floor(k);
 float x=fract(k)-.5;
 float seed=hash(vec2(mod(i,n0),salt));
 float spread=.123+.264*seed;
 float drift=.071*sin(r*18.+seed*13.)+.032*cos(r*44.-seed*30.);
 float t=(x-drift)/spread;
 float f=peak(t);
 float k1=smoothstep(.22,.62,n(vec2(seed*230.,r*6.+salt)));
 float h=f*(.23+.77*k1);
 return vec3(h,seed*h,peak((t+.56)*4.)*k1);
}
void main(){
 float a=v.x*TAU,r=v.y;
 vec2 D=vec2(cos(a),sin(a));
 float fold=fb(D*7.7+vec2(r*2.7,r*2.9));
 float twist=.0115*sin(6.*a+5.9*r)+.0032*cos(23.*a-r*4.)+.026*(fold-.5);
 float broad=fb(D*13.+r*3.6);
 float collar=.36+.19*(fb(D*13.8)-.5)+.063*cos(19.*a+.9)+.018*sin(53.*a);
 float z=r-collar;
 float u=v.x+twist;
 float swirl=fb(vec2(cos(TAU*u),sin(TAU*u))*28.+r*6.4);
 float d=(swirl-.5)*.021;
 float rings=.5+.5*sin(172.*r+6.*fold+4.*sin(4.*a)+1.4*swirl);
 vec3 cord= strand(u,r,64.,4.);
 vec3 weave=strand(v.x+twist*.81+d*.58,r,187.,12.);
 vec3 fine=strand(v.x+twist*.71+d*.44+.002*sin(6.*r+9.*a),r,446.,7.);
 vec3 web=strand(u+d*.57,r,793.,13.);
 float shade=fb((D*(.49+r)+vec2(swirl*.12))*15.);
 float cry=fb(vec2(cos(TAU*u),sin(TAU*u))*(18.+r*11.)+5.5*r+2.3*swirl);
 float lac=smoothstep(.544,.72,cry)*(.3+.81*peak(z*4.4));
 float fiber=.26*cord.r+.199*weave.r+.127*fine.r+.044*web.r;
 float pit=1.-.94*lac;
 float rim=peak(z*26.);
 float band=peak((r-.807)*6.)*rings;
 float n0=fb(D*2.1+vec2(4.,2.));
 float ground=.19*broad+.19*n0+.15*rim+.05*band+.16*fold;
 float height=(ground+fiber+.033*shade)*pit;
 float hue=.65*fb(D*5.7+swirl)+.19*weave.g+.28*rim+.15*cord.g+.14*(1.-r);
 float strands=pit*(.42*fine.r+.27*weave.r+.24*web.r+.13*band)+web.b*.13;
 gl_FragColor=vec4(height,(.37+.35*swirl+.25*shade+.13*rim)*pit,hue,strands);
}`);
draw(stroma,atlas);
base.fibers=uni(atlas.texture);
const optical=studio+`
uniform sampler2D fibers;
vec3 pigment(vec2 p,float pupil,float type,float width,float clock,vec2 parallax,out float inside){
 float r=max(1e-5,length(p));vec2 d=p/r;
 float a=atan(p.y,p.x);
 float pulse=sin(a*8.+clock*.81);
 float gate=type<.5?1.:type<1.5?1.+.155*cos(3.*a+clock*.12):1./length(d*vec2(1./width,1.));
 float aperture=pupil*gate*(.992+.023*(silk(d*22.)-.45)+.004*pulse);
 inside=r-aperture;
 float z=sat(inside/max(.06,1.-aperture));
 float h=z+.021*sin(z*PI)*sin(a*7.+clock*.33);
 float bend=.005*sin(a*5.+3.*z+.15*clock)+.002*type*sin(24.*a+9.*z);
 vec2 st=vec2(a/TAU+.5+bend+.162*type,h);
 vec2 rel=vec2(dot(parallax,vec2(-d.y,d.x))*.19,dot(parallax,d));
 st+=rel*.031;
 vec4 l=texture2D(fibers,st);
 st+=rel*(l.x-.39)*.048;
 l=texture2D(fibers,st);
 vec2 px=vec2(.00032,.0016);
 float dh=texture2D(fibers,st+vec2(px.x,0.)).x-texture2D(fibers,st-vec2(px.x,0.)).x;
 float dv=texture2D(fibers,st+vec2(0.,px.y)).x-texture2D(fibers,st-vec2(0.,px.y)).x;
 vec3 N=normalize(vec3((vec2(d.y,-d.x)*dh-d*dv)*6.-p*.35,1.));
 vec3 L=normalize(vec3(-.72,.79,.53));
 float diff=sat(dot(N,L));
 float rim=power(dot(N,normalize(L+vec3(0.,0.,1.))),19.);
 float side=power(dot(N,normalize(vec3(.81,-.65,.43))),4.);
 float amber=smoothstep(.49,.70,l.z);
 vec3 deep=vec3(.008,.028,.038),shallow=vec3(.086,.555,.437),rust=vec3(.76,.39,.109),white=vec3(.78,1.,.89);
 if(type>.5){deep=vec3(.02,.016,.06);shallow=vec3(.12,.43,.70);rust=vec3(.37,.69,.66);white=vec3(.66,.93,1.);}
 if(type>1.5){deep=vec3(.064,.002,.033);shallow=vec3(.654,.043,.15);rust=vec3(1.,.32,.074);white=vec3(.99,.53,.42);}
 float structure=sat(l.x*1.95-.17);
 vec3 color=mix(deep,mix(shallow,rust,amber),structure);
 color*=.44+.86*l.y;
 color+=l.w*(.27+.71*structure)*mix(white,vec3(1.,.77,.41),amber);
 color*=.58+.58*diff+.27*side;
 color+=rim*.24*white*l.y;
 float w=fb(p*35.);
 color+=white*l.w*.19*w;
 color*=.92-.22*d.y;
 float waist=smoothstep(.63,.98,z);
 color*=1.-.85*waist;
 color+=.22*white*peak((r-.946-.014*w)*67.)*l.w;
 color+=shallow*.38*peak((r-.995-.027*w)*116.)*sq(n(d*104.));
 color+=rust*(.47+.31*diff)*peak((z-.061-.028*w)*35.)*l.y;
 color*=.39+.61*smoothstep(0.,.09,z);
 // The little break where two pale fibers meet at the seven o'clock edge.
 if(type<.5){
   float delta=a+2.218;
   float gap=peak(delta*27.)*peak((r-.906)*15.);
   color+=vec3(.73,.81,.61)*gap*(.38+.43*l.x);
   float thread=peak((abs(delta)-abs(.03*sin((r-.89)*29.)))*231.);
   color+=white*thread*peak((r-.893)*13.)*.63;
 }
 return mix(vec3(.002,.006,.012),color,smoothstep(-.001,.009,inside));
}
vec3 shell(vec2 p,float dist,float kind,float signY){
 // overlapping wet nacre sheets, turned by the muscles underneath
 float field=fb(p*5.2);
 float seam=sin(4.*p.x+.41*field);
 vec2 q=vec2(p.x*11.+2.*sin(3.*dist+seam),sqrt(max(0.,dist)+.015)*10.);
 q.y+=field*1.1+.5*sin(2.6*p.x)+.05*fb(p*27.);
 q.x+=q.y*.31*signY;
 float row=floor(q.y);
 vec2 k=vec2(q.x+.52*row,q.y);
 float x=fract(k.x)-.5;
 float r=fract(k.y+1.24*x*x+.09*sin(k.x*3.));
 float cell=hash(floor(k));
 float glint=peak((r-.895)*13.);
 float flute=.5+.5*cos(84.*r+field*13.+x*3.);
 float fac=(.3+.7*sat(r*2.))*(.28+1.31*glint+.22*flute);
 float lit=power(.52+.46*sin(2.*p.x+signY*.51+1.8*dist+field*3.),2.);
 vec3 dye=mix(vec3(.06,.099,.115),vec3(.124,.256,.243),.5+.5*cos(6.*field+row+4.*cell));
 if(kind>1.5)dye=mix(vec3(.215,.028,.039),vec3(.41,.146,.1),cell);
 vec3 c=dye*fac*(.52+.67*field)*(1.-.56*sq(2.*x));
 c+=vec3(.41,.73,.75)*glint*lit*cell*.52;
 c+=vec3(.33,.26,.17)*peak((r-.73)*27.)*pow(cell,4.);
 c*=.14+.86*smoothstep(.01,.13,dist);
 return c*exp(-1.3*dist);
}
`;

const outside=quad(optical+`
uniform vec3 origin,axisX,axisY,axisZ;uniform vec4 focus,blink,life;
uniform sampler2D reflected;
void main(){
 vec2 screenP=coord();vec3 ray=unit(axisZ+axisX*screenP.x+axisY*screenP.y);
 vec3 eyeCenter=vec3(0.,-2.85,0.),ro=origin-eyeCenter;
 float b=dot(ro,ray),det=b*b-dot(ro,ro)+2.85*2.85;
 float t=life.x,descent=life.y;
 float key=smoothstep(.03,.46,blink.x);
 vec3 viewCol=vec3(.008,.025,.042)+vec3(.021,.065,.067)*fb(ray.xy*4.);
 viewCol+=vec3(.13,.25,.23)*peak((screenP.y-.04)*3.)+vec3(.03,.053,.08)*peak((screenP.y-.13)*5.);
 viewCol+=vec3(.54,.24,.065)*hill((screenP-vec2(-.87,.03))*vec2(1.13,3.8));
 viewCol*=mix(1.,.04,smoothstep(.12,1.3,origin.y));
 vec3 c=viewCol;
 float a=-b-sqrt(max(.0,det));
 float nearGround=0.;
 if(det>0.&&a>0.){
   vec3 surf=origin+ray*a;
   vec2 q=vec2(surf.x,-surf.z);
   float rr=length(q);
   vec3 ns=unit(surf-eyeCenter);
   float dotV=sat(dot(-ray,ns));
   nearGround=1.;
   vec2 uv=rot(.061)*q;
   float x=uv.x;
   float f=fb(uv*5.);
   float curve=power(sat(1.-sq((x-.06)/1.82)),.75);
   float open=blink.x*(.97+.045*sin(x*3.1))+.02*sin(2.*x)*blink.x;
   float mid=.041*x*x+.057*sin(2.*x-.47)+.009*f-.034;
   float upper=mid+(.021+.841*open)*curve;
   float lower=mid-(.014+.69*open)*curve;
   float top=uv.y-upper,bot=lower-uv.y;
   float dis=max(max(top,bot),abs(x-.06)-1.82);
   // Nicking membrane with two interfaces and a retracting wet roll
   float membrane=uv.x+2.01-4.1*blink.y+.18*uv.y*uv.y+.06*sin(2.3*uv.y+1.)+.017*f;
   float mem=smoothstep(-.012,.013,membrane);
   float lip=peak(membrane*26.);
   float motion=life.z;
   vec2 cn=vec2(.004,.003)*sin(uv.yx*23.+t*.64);
   float water=0.,press=0.;
   for(int i=0;i<2;i++){
    float m=i==0?motion:life.w;
    float rad=.006+.51*(1.-exp(-max(.0,m)*1.57));
    float diff=rr-rad;
    float amp=smoothstep(.0,.094,m)*(1.-smoothstep(.18,1.45,m));
    water+=amp*(peak(diff*92.)-.34*peak((diff-.024)*81.)+.27*peak((diff+.041)*108.));
    press+=amp*peak(rr*23.);
   }
   if(hand.w>0.){
    float age=hand.z;
    vec2 h=q-hand.xy;
    float k=length(h)-.78*age;
    float pulse=smoothstep(.0,.052,age)*(1.-smoothstep(.15,1.76,age));
    float l=pulse*(peak(k*63.)-.48*peak((k-.034)*51.)+.31*peak((k+.064)*60.));
    water+=l;
    cn+=h*.058*l;
   }
   vec2 p=uv+cn*(1.+mem*2.)+uv*(water*.031+press*.154)+vec2(.071*mem+.057*lip,.016*lip);
   vec3 N=unit(ns+vec3(uv.x,0.,-uv.y)*(water*.136+press*.41)+vec3( .46*lip,0.,0.));
   vec3 refr=refract(ray,N,1./1.337);
   vec2 dip=vec2(refr.x,-refr.z);
   vec2 under=(p+dip*.139-focus.xy)*vec2(.981,1.016);
   float d=length(under),hole=2.;
   vec3 base=vec3(.041,.091,.088);
   if(dis<.011){
     float k=fb(p*3.+4.*fb(p*3.));
     float vess=peak((k-.552)*127.);
     base+=vec3(.11,.19,.148)*k+vec3(.29,.215,.126)*vess;
     base*=.43+.75*fb(p*7.);
     if(d<1.17){
      vec3 irisCol=pigment(under,focus.z,0.,1.,t,dip,hole);
      base=mix(irisCol,base,smoothstep(.968,1.096,d));
     }
     base*=.49+.51*smoothstep(-.007,.191,-dis);
     float occlude=hill((q-blink.zw)*vec2(2.9,5.));
     base*=1.-.42*occlude;
     if(hole<.03&&descent>0.){
       vec2 flow=under*.036*(1.-descent);
       base=mix(base,texture2D(gate,v+flow).rgb,descent*(1.-smoothstep(-.02,.002,hole)));
     }
     vec3 reflectRay=reflect(ray,N);
     float fres=pow(1.-dotV,3.);
     vec3 env=environment(reflectRay);
     vec2 gl=rot(.28)*(q-vec2(-.375,.445)+vec2(.062*key+.048*sin(t),.082*ray.z));
     float band=gl.y-.28*gl.x*gl.x+.018*f;
     float splash=peak(band*18.)*peak(gl.x*3.9);
     float strip=peak((band-.073)*78.)*peak(gl.x*4.);
     float spark=hill((gl-vec2(.25,-.144))*vec2(44.,66.));
     float sheen=peak((length(gl+vec2(.04,-.2))-.355)*51.)*peak(gl.x*3.54);
     vec3 sky=(vec3(.49,.81,1.)*(splash*1.17+sheen*.23+strip*.64)+vec3(1.88,1.17,.49)*spark);
     sky+=vec3(.25,.55,.57)*hill(gl*vec2(2.7,4.7))*.36;
     sky+=env*(.05+.22*fres);
     sky+=vec3(.58,.8,.82)*peak((dis+.014)*124.)*(.44+.51*cos(6.*x+1.));
     sky+=vec3(.43,.64,.65)*peak(rr*4.)*max(0.,1.-dotV*2.9)*.35;
     sky+=vec3(.37,.69,.66)*max(.0,water)*(.57+.27*sin(4.*atan(q.y,q.x)));
     sky+=vec3(1.25,.84,.42)*press*.57;
     sky*=.28+.72*smoothstep(.0,.05,-dis);
     base=mix(base,base*.71+vec3(.148,.32,.31)*(.65+.45*f),mem);
     base+=sky*(1.-descent);
     float latch=peak((x+.93)*5.5)*peak((uv.y-mid)*93.)*(1.-smoothstep(.0,.44,open));
     base+=vec3(.76,.985,.81)*latch;
     float contact=smoothstep(7.46,7.72,sec)*(1.-smoothstep(8.84,10.36,sec))+smoothstep(80.67,82.56,sec)*(1.-smoothstep(83.52,84.24,sec));
     base+=vec3(.99,.74,.36)*contact*(.28*peak((rr-.018)*193.)+.23*peak(rr*35.));
     base+=vec3(.45,.69,.71)*max(0.,water)*peak((q.x+.115)*5.);
     base+=vec3(.5,.8,.77)*lip* .53+vec3(.67,.75,.66)*peak((membrane-.037)*188.);
     if(focus.w>.001){
      vec2 uvR=v+vec2(uv.x*.008,uv.y*.006)*water;
      vec4 image=texture2D(reflected,uvR);
      base=mix(base,image.rgb*vec3(.614,.756,.726)+.051*env,image.a*focus.w*min(1.,.55+fres*1.83));
     }
   }
   if(dis>-.021){
     float s=top>bot?1.:-1.;
     vec3 lid=shell(uv,max(.001,dis),0.,s);
     float lip2=dis-.022-.015*f;
     lid+=vec3(.046,.108,.096)*peak(lip2*23.);
     lid+=vec3(.47,.725,.68)*peak(lip2*163.)*(.11+.8*sq(sin(x*5.2+.65*s+f)));
     lid+=vec3(.23,.36,.33)*peak((dis-.091-.012*f)*126.)*sq(sin(x*3.8));
     lid+=vec3(.74,.51,.28)*peak((dis-.015)*226.)*peak((x+.61)*4.);
     base=mix(base,lid,smoothstep(-.007,.004,dis));
   }
   c=mix(viewCol,base,1.-smoothstep(1.78,2.44,rr));
   c+=vec3(.39,.73,.68)*peak(dotV*16.)*smoothstep(.0,.13,key)*(1.-smoothstep(.34,1.4,origin.y));
 }
 if(descent>.0)c=mix(c,texture2D(gate,v).rgb,smoothstep(.33,.9,descent));
 gl_FragColor=vec4(c,1.);
}`,{origin:uni(V()),axisX:uni(V()),axisY:uni(V()),axisZ:uni(V()),focus:uni(new T.Vector4()),blink:uni(new T.Vector4()),life:uni(new T.Vector4()),reflected:uni(back.texture)});


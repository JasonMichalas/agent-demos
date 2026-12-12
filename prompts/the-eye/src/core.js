import * as T from 'three';
const {min,max,abs,cos,sin,atan2,acos,asin,sqrt,exp,pow,round,floor,PI,sign,hypot}=Math;
const TAU=2*PI,clamp=(x,l=0,h=1)=>max(l,min(h,x)), mix=(a,b,t)=>a+(b-a)*t,
 sm=(a,b,x)=>{let v=clamp((x-a)/(b-a));return v*v*(3-2*v)},bell=(x,w)=>exp(-x*x/(w*w));
let seed=817;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const R=(l=0,h=1)=>mix(l,h,rand()),pick=a=>a[floor(rand()*a.length)],V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0),X=V(1,0,0),Z=V(0,0,1);
const hex=c=>c?.isColor?c:new T.Color(c).convertLinearToSRGB(), shade=(c,k)=>hex(c).clone().multiplyScalar(k);
function hash(i,j){let v=Math.imul(i,123199)+Math.imul(j,713191); v=Math.imul(v^v>>>16,0x45d9f3b);v=Math.imul(v^v>>>16,0x45d9f3b);return ((v^v>>>16)>>>0)/4294967296}
function noise(x,z,period=65536){let i=floor(x),j=floor(z),u=sm(i,i+1,x),v=sm(j,j+1,z);const g=(a,b)=>hash((i+a)&(period-1),(j+b)&(period-1));return mix(mix(g(0,0),g(1,0),u),mix(g(0,1),g(1,1),u),v)}
function fb(x,z,k=5){let y=0,a=.56;for(let i=0;i<k;i++){y+=a*(noise(x,z)-.5);[x,z]=[1.76*x-1.11*z,1.11*x+1.76*z];a*=.5}return y}
const touring=typeof LIVE_VIEW!=='undefined'&&LIVE_VIEW;
const exploreHook={eye:null,beat:0,touch:new T.Vector4(0,0,9,0),view:new T.Vector3(0,0,1)};
const renderOnly=location.search.includes('render'),S=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,.17,5200);
const renderer=new T.WebGLRenderer({powerPreference:'high-performance',antialias:false,preserveDrawingBuffer:!touring,alpha:false});
renderer.setSize(16,9,false);if(!touring)document.body.appendChild(renderer.domElement);
const gl=renderer.getContext();console.log('GPU',gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER));
const uni=value=>({value});const U={};
function tile(t){t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=1;t.generateMipmaps=true;t.needsUpdate=true;return t}
let map=new Uint8Array(512*512*4);
for(let y=0;y<512;y++)for(let x=0;x<512;x++){
 let a=y*512+x*1,b=0;
 for(let k=4;k<=256;k*=2)b+=noise(x*k/512,y*k/512,k)*2/k;
 map[a*4]=Math.min(255,b*256);map[a*4+1]=255*noise(x/16,y/16,32);map[a*4+2]=255*hash(x,y);map[a*4+3]=255*hash((x+37)&511,(y+17)&511)
}
U.cloud=uni(tile(new T.DataTexture(map,512,512)));
function grid(n,m,fn){
 const pos=[],uv=[],idx=[],colors=[];
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const u=i/n,v=j/m,pt=fn(u,v,i,j),p=pt.isVector3?pt:pt[0];
  pos.push(p.x,p.y,p.z);uv.push(u,v);
  if(!pt.isVector3){let c=hex(pt[1]);colors.push(c.r,c.g,c.b)}
  let a=j*(n+1)+i,b=a+n+1;
  if(j<m&&i<n)idx.push(a,a+1,b,b,a+1,b+1)
 }
 const g=new T.BufferGeometry();
 for(const [key,d,k] of [['position',pos,3],['uv',uv,2],['color',colors,3]])if(d.length)g.setAttribute(key,new T.Float32BufferAttribute(d,k));
 g.setIndex(idx);g.computeVertexNormals();return g
}
function spline(rows,x){
 let i=0;while(i<rows.length-2&&rows[i+1][0]<x)i++;
 const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(rows.length-1,i+2)];
 const step=c[0]-b[0],t=clamp((x-b[0])/step),u=1-t;
 return b.slice(1).map((b0,j)=>{let k=j+1;return mix(b0,c[k],t*t*(3-2*t))+step*t*u*(u*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-b0)/(d[0]-b[0]))})
}
const motions=[];


const base={hand:uni(exploreHook.touch),liveView:uni(exploreHook.view),sec:uni(0),jitter:uni(new T.Vector2()),cloud:U.cloud,res:uni(new T.Vector2(16,9)),gate:uni(null)};
const screen=new T.OrthographicCamera(-1,1,1,-1,.1,10);
const vertex=`varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const functions=`
uniform sampler2D cloud;
uniform float sec;
uniform vec2 res,jitter;uniform vec4 hand;uniform vec3 liveView;
const float TAU=6.28318530718;
const float PI=3.14159265359;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
vec2 sq(vec2 x){return x*x;}
float peak(float x){return exp(-x*x);}
float power(float x,float y){return pow(max(x,0.),y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float rnd(vec2 p){return textureLod(cloud,(p+.5)/512.,0.).b;}
float n(vec2 p){vec2 ip=floor(p),u=fract(p);return rnd(ip+u*u*(3.-2.*u));}
float fb(vec2 p){float f=0.,a=.54;for(int i=0;i<5;i++){f+=n(p)*a;p=mat2(1.73,1.19,-1.19,1.73)*p+23.4;a*=.482;}return f;}
float silk(vec2 p){return textureLod(cloud,p/128.,0.).r;}
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec3 stars(vec2 p,float freq,float density){
 vec2 a=p*freq,b=floor(a),f=fract(a)-.5;
 float h=hash(b);
 float r=length(f-.66*(vec2(hash(b+96.),hash(b-17.))-.5));
 float l=peak(r*15.)+.12*peak(r*5.);
 return step(density,h)*l*(.4+1.6*hash(b+21.))*mix(vec3(.44,.67,1.),vec3(1.,.79,.49),hash(b-5.));
}
`;
const shadeHeader=functions+`
varying vec2 v;
uniform sampler2D gate;
vec2 coord(){return (v+jitter-.5)*vec2(2.*res.x/res.y,2.);}
`;
function quad(code,extra={}){
 let m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{...base,...extra},vertexShader:vertex,fragmentShader:shadeHeader+code}));
 m.frustumCulled=false;return m
}
function draw(m,target){renderer.setRenderTarget(target);renderer.render(m,screen)}
const target=(depthBuffer=false)=>new T.WebGLRenderTarget(1,1,{depthBuffer,type:T.HalfFloatType});
const front=target(true),through=target(true);


const back=target(true),pass=target(true),baseWorld=target(true);
const origin=V(),tmp=V();
function pose(cam,at,look,fov=36,roll=0,up=Y){
 cam.position.copy(at);cam.up.copy(up);cam.lookAt(look);cam.rotateZ(roll);
 cam.aspect=base.res.value.x/base.res.value.y;cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
 cam.projectionMatrix.elements[8]+=2*base.jitter.value.x;
 cam.projectionMatrix.elements[9]+=2*base.jitter.value.y;
 return cam
}
function overlay(scene,cam,out){
 renderer.setRenderTarget(out);renderer.autoClear=false;renderer.render(scene,cam);renderer.autoClear=true
}
function paint(scene,cam,out){renderer.setRenderTarget(out);renderer.render(scene,cam)}
function geomScene(g,m,parent){
 const o=new T.Mesh(g,m);if(parent)parent.add(o);o.frustumCulled=false;return o
}
function shader(vs,fs,u={},opts={}){
 return new T.ShaderMaterial({uniforms:{...base,...u},vertexShader:functions+vs,fragmentShader:functions+fs,side:T.DoubleSide,...opts});
}
function inst(geo,arrays){
 let g=new T.InstancedBufferGeometry().copy(geo);
 for(let [key,data] of Object.entries(arrays)){
  g.instanceCount=data.length;g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data.flat()),data[0].length));
 }
 return g
}
function plane(n,m){return grid(n,m,(u,v)=>V(u,v,0))}
function ulist(o,props){for(let [k,v] of Object.entries(props))o.material.uniforms[k].value=v}
function textured(m,tex,out,props={}){ulist(m,{...props,gate:tex.texture});draw(m,out);base.gate.value=null}
const copy=quad(`void main(){gl_FragColor=texture2D(gate,v);}`);
let dissolve=quad(`uniform sampler2D other;uniform float k;
void main(){gl_FragColor=mix(texture2D(gate,v),texture2D(other,v),k);}`,{k:uni(0),other:uni(null)});
function merge(a,b,out,k){textured(dissolve,a,out,{other:b.texture,k})}
const studio=`
vec3 unit(vec3 p){return p*inversesqrt(max(dot(p,p),.0000001));}
float sg(float x){return smoothstep(0.,1.,x);}
float hill(vec2 p){return exp(-dot(p,p));}
float satdot(vec3 a,vec3 b){return max(0.,dot(a,b));}
float lineAA(float d,float w){return 1.-smoothstep(w,w+max(.00008,fwidth(d)),abs(d));}
vec3 environment(vec3 d){
 vec3 c=mix(vec3(.015,.028,.042),vec3(.225,.43,.48),sg(.5+.58*d.y));
 float horizon=d.y+.09*d.x+.065;
 c+=vec3(.22,.32,.31)*peak(horizon*7.);
 c+=vec3(.42,.64,.77)*power(1.-abs(d.x+.37*d.y+.31),12.)*sg(3.*d.y);
 c+=vec3(2.4,1.49,.71)*pow(sat(dot(normalize(vec3(.83,.19,-.44)),d)),23.);
 c+=vec3(2.,2.5,2.4)*pow(sat(dot(normalize(vec3(-.72,.47,-.41)),d)),18.);
 c+=vec3(.3,.5,.75)*power(1.-abs(d.y+.37*d.z+.53),14.);
 c*=.14+.86*smoothstep(-.49,-.25,d.z+.48*abs(d.x));
 return c;
}
`;


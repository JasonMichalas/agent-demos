const N=6;
const accum=target(),pyramid=Array.from({length:N},()=>target());
function resize(w,h){
 renderer.setSize(w,h,false);base.res.value.set(w,h);
 for(let buf of [front,through,accum,back,pass,baseWorld])buf.setSize(w,h);
 for(let i=0;i<N;i++)pyramid[i].setSize(round(w/2**(i+1)),round(h/2**(i+1)));
}
const add=quad(`uniform sampler2D col;uniform float weight;
void main(){gl_FragColor=texture2D(col,v)*weight;}`,{col:uni(front.texture),weight:uni(.25)});
Object.assign(add.material,{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation,transparent:true});
const down=quad(`uniform sampler2D col;uniform vec2 dp;
void main(){vec2 a=dp*.69,b=vec2(-a.x,a.y);
gl_FragColor=(texture2D(col,v+a)+texture2D(col,v-a)+texture2D(col,v+b)+texture2D(col,v-b))*.25;}`,{col:uni(null),dp:uni(new T.Vector2())});
const params={col:uni(null),clean:uni(0)};
for(let i=0;i<N;i++)params['b'+i]=uni(pyramid[i].texture);
const finish=quad(`
uniform sampler2D col,b0,b1,b2,b3,b4,b5;uniform float clean;
float luma(vec3 x){return dot(x,vec3(.2126,.7152,.0722));}
vec3 knee(vec3 c){
 vec3 a=max(vec3(.0),c-.72);
 return min(c,.72)+.28*(1.-exp(-a/.28));
}
void main(){
 vec3 raw=texture2D(col,v).rgb;
 vec3 a=texture2D(b0,v).rgb,b=texture2D(b1,v).rgb,c=texture2D(b2,v).rgb,d=texture2D(b3,v).rgb,e=texture2D(b4,v).rgb,f=texture2D(b5,v).rgb;
 float y=luma(raw),m=y-luma(a);
 float structure=smoothstep(.002,.021,abs(y-luma(b))+abs(luma(a-c))+abs(luma(b-d)));
 float guard=1.-smoothstep(.078,.255,abs(y-luma(c))+.56*abs(y-luma(d)));
 float tones=smoothstep(.035,.145,y)*(1.-smoothstep(.74,.97,y));
 float edge=(y-luma(b))*.185+luma((a-c)*.22+(b-d)*.17+(c-e)*.105);
 float boost=.86*tones*guard*structure*.04*tanh(edge/.04);
 float quiet=-m*.12*(1.-smoothstep(.006,.041,abs(m)));
 float lift=.009*smoothstep(.038,.16,y)*(1.-smoothstep(.21,.49,y));
 raw+=vec3(boost+quiet+lift)*(1.-clean);
 vec3 halo=.024*c+.04*d+.065*e+.084*f;
 vec3 bright=max(vec3(0.),e-.54)*.12+max(vec3(0.),d-.75)*.14;
 vec3 color=knee((raw*.926+halo+bright)*mix(1.02,.76,smoothstep(.34,1.3,length(v*2.-1.))));
 gl_FragColor=vec4(color,1.);
}`,params);
function render(t){
 base.sec.value=t;renderer.setClearColor(0x000000,0);
 base.gate.value=null;
 if(t<14||t>=73.5)landing(t,front);
 else if(t<21.5)crown(t,front);
 else if(t<31)rain(t,front);
 else if(t<61.5)field(t,front);
 else ocean(t,front)
}
const jitter4=[[-.125,.375,-.004],[.375,.125,.0013],[-.375,-.125,-.0013],[.125,-.375,.004]];
function composite(col,clean,output=null){
 let tex=col;
 for(let i=0;i<N;i++){
  const u=down.material.uniforms;
  u.col.value=tex;u.dp.value.set(1/tex.image.width,1/tex.image.height);
  draw(down,pyramid[i]);tex=pyramid[i].texture;
 }
 params.col.value=col;params.clean.value=clean?1:0;draw(finish,output);
}
function shoot(t,samples=4,clean=false,output=null){
 let offsets=samples==1?[[0,0,0]]:samples==2?[[-.25,.25,-.0028],[.25,-.25,.0028]]:jitter4;
 add.material.uniforms.weight.value=1/offsets.length;
 let i=0;
 for(let [x,y,dt] of offsets){
  base.jitter.value.set(x/base.res.value.x,y/base.res.value.y);
  render(t);
  if(offsets.length>1){
   renderer.setRenderTarget(accum);if(!i)renderer.clear();
   renderer.autoClear=false;renderer.render(add,screen);renderer.autoClear=true;
  }
  i++;
 }
 composite(offsets.length>1?accum.texture:front.texture,clean,output)
}
window.resizeFilm=resize;window.renderFrame=shoot;
window.film=t=>shoot(t,window.samples||4,window.untreated);
window.regrade=clean=>composite(window.samples===1?front.texture:accum.texture,clean);
document.querySelector('#status').remove();
if(!renderOnly){
 let w=min(1600,innerWidth*devicePixelRatio);resize(w,round(w*9/16));
 let b=document.createElement('button');document.body.appendChild(b);
 let playing=false,time=0,stamp=0;
 function loop(now){if(!playing)return;time=(now-stamp)*.001%90;shoot(time,1);requestAnimationFrame(loop)}
 b.textContent='Play Three.js preview';
 b.onclick=()=>{playing=!playing;b.textContent=playing?'Pause':'Resume';if(playing){stamp=performance.now()-time*1000;requestAnimationFrame(loop)}};
 shoot(2.8,1)
}

// For offline export pack 4:2:0 BT.709 directly on the GPU. Each RGBA group
// carries four consecutive bytes. Reading a framebuffer avoids recording a
// display and avoids any default conversion performed by a browser video codec.
const output8=new T.WebGLRenderTarget(5120,2160,{depthBuffer:false});
const packedYUV=new T.WebGLRenderTarget(5120,810,{depthBuffer:false});
const pack420=quad(`
vec3 chroma(ivec2 p){
 vec2 uv=vec2(p*2+ivec2(1))/vec2(5120.,2160.);
 uv.y=1.-uv.y;
 vec3 c=texture2D(gate,uv).rgb;
 return c-dot(c,vec3(.2126,.7152,.0722));
}
float Y709(ivec2 uv){return dot(texelFetch(gate,uv,0).rgb,vec3(.2126,.7152,.0722));}
void main(){
 ivec2 ij=ivec2(gl_FragCoord.xy);
 int idx=ij.y*5120+ij.x;
 if(idx<2764800){
    ivec2 p=ivec2(4*(idx%1280),2159-idx/1280);
    vec4 y=vec4(Y709(p),Y709(p+ivec2(1,0)),Y709(p+ivec2(2,0)),Y709(p+ivec2(3,0)));
    gl_FragColor=(16.+219.*y)/255.;
 }else{
    int k=(idx-2764800)%691200;
    ivec2 p=ivec2(4*(k%640),k/640);
    vec3 a=chroma(p),b=chroma(p+ivec2(1,0)),c=chroma(p+ivec2(2,0)),d=chroma(p+ivec2(3,0));
    vec4 val=idx>=3456000?vec4(a.r,b.r,c.r,d.r)/1.5748:vec4(a.b,b.b,c.b,d.b)/1.8556;
    gl_FragColor=(128.+224.*val)/255.;
 }
}`);
window.capture420=(frame,clean)=>{
 if(!clean)shoot(frame/30,window.samples,false,output8);
 else composite(accum.texture,true,output8);
 textured(pack420,output8,packedYUV);
 const bytes=new Uint8Array(5120*810*4);
 renderer.readRenderTargetPixels(packedYUV,0,0,5120,810,bytes);
 return bytes;
};


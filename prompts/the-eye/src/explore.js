// Interactive exposures. Each scene has its own travel limits, view and clock.
// Only loaded on demand, so none of this work competes with the film.
{
const cvs=renderer.domElement;
cvs.setAttribute('aria-label','Drag to orbit. Use the wheel or pinch to zoom. Double-click to visit the next scene.');
let run=false,stopTime=false,chapter=0,frame=0,lastPaint=0;
let width=0,height=0,scale=1,span=1,drawDirty=true,powerSum=0,events=0;
let pointer=new Map(),keys=new Set(),moved=0,lastTouch=0;
let focus=new T.Vector2(),looking=new T.Vector2(),seekTime=0;
let onNext=null;
const small=matchMedia('(pointer:coarse)').matches;
const config=[
 // radius, tilt, initial azimuth, nearest, farthest, lowest tilt, highest tilt
 [4.52,1.235,-.082,.54,6.11,.15,1.535],
 [1.73,.24,-.17,.54,3.8,.076,1.525],
 [7.56,.506,-.37,1.23,13.2,-.33,1.49],
 [4.78,0,0,2.01,8.35,-1.34,1.34],
 [1.206,.02,.31,.095,2.18,-1.06,1.09],
 [1.,0,0,.26,1.42,-.75,.75],
 [1.,0,0,.46,1.34,-.78,.78]
];
let activeView=[0,0,0],go=[0,0,0],pan=V(),newPan=V();
function home(instant=false){
 const [r,p,y]=config[chapter];
 go=[r,p,y];newPan.set(0,0,0);
 if(instant){activeView=go.slice();pan.copy(newPan)}
 drawDirty=true
}
function moveLayer(j){
 chapter=(j+config.length)%config.length;
 home(true);seekTime=0;looking.set(0,0);focus.set(0,0);exploreHook.touch.w=0;
 keys.clear();pointer.clear();lastTouch=0;events=powerSum=0;
}
function start(node,j,advance){
 node.appendChild(cvs);onNext=advance;
 moveLayer(j);run=true;lastPaint=0;width=height=0;
 cancelAnimationFrame(frame);frame=requestAnimationFrame(step);
}
function stop(){run=false;keys.clear();pointer.clear();cancelAnimationFrame(frame)}
function aim(cam,center,r,az,el,fov){
 let pos=V(sin(az)*cos(el),sin(el),cos(az)*cos(el)).multiplyScalar(r).add(center);
 pose(cam,pos,center,fov)
}
function arrange(){
 const w=cvs.clientWidth,h=cvs.clientHeight;
 const pixels=(small?810000:1780000)*scale;
 let d=min(devicePixelRatio,Math.sqrt(pixels/max(1,w*h)));
 if(w*h===0)return;
 let ww=2*round(w*d*.5),hh=2*round(h*d*.5);
 if(ww!==width||hh!==height){
   width=ww;height=hh;span=ww/hh;resize(ww,hh);drawDirty=true;
 }
}
function picture(){
 const [radius,pitch,yaw]=activeView,clock=seekTime;
 const view=exploreHook.view;
 let aspectLift=Math.max(1,Math.pow(1.33/span,.61));
 let r=radius*aspectLift;
 renderer.setClearColor(0x000000,0);
 base.gate.value=null;base.jitter.value.set(0,0);
 exploreHook.eye=null;exploreHook.beat=0;view.set(0,0,1);
 if(chapter===0||chapter===1){
   let macro=chapter===1;
   let t=macro?83.15:3.87;
   base.sec.value=macro?84:3.9;
   exploreHook.beat=(macro?.83:1.75)*clock;
   view.set(looking.x*.095,looking.y*.085,1);
   const target=macro?V(.14,.099,.056):V(.023,-.046,-.032);
   target.add(V(pan.x,0,-pan.y));
   exploreHook.eye=cam=>aim(cam,target,r,yaw+.031*sin(clock*.37),pitch,macro?34:31);
   landingRaw(t,front);
 }else if(chapter===2){
   base.sec.value=17.1+1.93*sin(clock*.35);
   const center=V(0,1.19,0).add(pan);
   aim(cupCam,center,r,yaw+.063*clock,pitch,43);
   air(cupCam,front);overlay(cupScene,cupCam,front)
 }else if(chapter===3){
   flashback();
   base.sec.value=25.57+2.01*sin(clock*.65);
   r=radius*min(1.13,aspectLift);
   let a=clamp(-yaw*3.1,-7.,7.)+.192*sin(clock*.61)+pan.x,b=pitch*1.98+pan.y;
   pose(rainCam,V(a,b,r),V(a,b,0),45);
   rainU.follow.value.set(.31*sin(clock*1.19)+.65*looking.x,.22*cos(clock*1.72)+.66*looking.y);
   air(rainCam,front);overlay(rainScene,rainCam,front)
 }else if(chapter===4){
   let t=46.43+2.38*sin(clock*.391);
   base.sec.value=t;
   const look=big(.566,.483,t).lerp(big(.809,.681,t),.83*sm(1.1,.24,radius)).add(pan);
   aim(spanCam,look,r,yaw+.11*sin(clock*.42),pitch,44);
   draw(dusk,front);overlay(spanScene,spanCam,front)
 }else if(chapter===5){
   base.sec.value=55.31+1.57*sin(clock*.595);
   view.set(-yaw*.59+pan.x,pitch+pan.y,radius*Math.min(aspectLift,1.3));
   draw(garnet,front)
 }else{
   base.sec.value=69.348+.846*sin(clock*.83);
   sea.material.uniforms.offset.value=yaw*1.88;
   view.set(pan.x,pitch*.68+pan.y,radius*Math.min(aspectLift,1.95));
   ocean(base.sec.value,front)
 }
 composite(front.texture,false);
}
function zoom(d){go[0]=clamp(go[0]*Math.exp(d),config[chapter][3],config[chapter][4]);drawDirty=true}
function rotate(dx,dy){
 go[2]-=dx;
 if(chapter===0||chapter===1)go[2]=clamp(go[2],-1.6,1.6);
 if(chapter===3)go[2]=clamp(go[2],-2.27,2.27);
 if(chapter===5||chapter===6)go[2]=clamp(go[2],-2.,2.);
 go[1]=clamp(go[1]+dy,config[chapter][5],config[chapter][6]);drawDirty=true
}
function slide(dx,dy){
 const limit=[.76,.286,1.72,1.31,.326,.71,.67][chapter];
 newPan.x=clamp(newPan.x-go[0]*dx,-limit,limit);
 newPan.y=clamp(newPan.y+go[0]*dy,-limit,limit);
 drawDirty=true;
}
function step(now){
 if(!run)return;
 frame=requestAnimationFrame(step);

 if(document.hidden)return;
 if(now-lastPaint<13)return;
 const tick=clamp((now-lastPaint)*.001,.002,.058);lastPaint=now;
 arrange();if(!height)return;
 const pressed=name=>keys.has(name)?1:0;
 if(keys.size){
  rotate((pressed('ArrowLeft')-pressed('ArrowRight'))*tick,(pressed('ArrowUp')-pressed('ArrowDown'))*tick);
  slide((pressed('a')-pressed('d'))*.42*tick,(pressed('e')-pressed('q'))*.42*tick);
  zoom((pressed('s')-pressed('w'))*tick)
 }
 const follow=1-exp(-tick*16);
 let differing=activeView.some((x,i)=>abs(x-go[i])>.00004)||newPan.distanceTo(pan)>.00003;
 activeView=activeView.map((x,i)=>mix(x,go[i],follow));
 pan.lerp(newPan,follow);looking.lerp(focus,follow);
 if(!stopTime)seekTime+=tick;
 if(exploreHook.touch.w){
   exploreHook.touch.z+=tick;
   if(exploreHook.touch.z>1.82){exploreHook.touch.w=0;drawDirty=true}
 }
 if(drawDirty||differing||!stopTime||exploreHook.touch.w){picture();drawDirty=false}
 // Keep interaction responsive on integrated GPUs. Film resolution is independent.
 if(!stopTime&&seekTime>.75){
  powerSum+=tick;events++;
  if(events>42){
    const avg=powerSum/events;
    if(avg>.033&&scale>.39)scale*=.74;
    else if(avg<.019&&scale<.96)scale=Math.min(1,scale*1.14);
    events=powerSum=0;
  }
 }
}
function locate(e){
 const b=cvs.getBoundingClientRect();
 return new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2)
}
function touch(e){
 if(chapter<=1){
   const uv=locate(e),pos=lens.position,ray=V(uv.x,uv.y,.4).unproject(lens).sub(pos).normalize();
   let hit=new T.Ray(pos,ray).intersectSphere(new T.Sphere(V(0,-2.85,0),2.85),V());
   if(hit){exploreHook.touch.set(hit.x,-hit.z,0,1);drawDirty=true}
 }
}
cvs.addEventListener('pointerdown',e=>{
 if(!run)return;
 moved=0;pointer.set(e.pointerId,locate(e));
 cvs.setPointerCapture(e.pointerId);
 if(pointer.size>1)moved=1;
});
cvs.addEventListener('pointermove',e=>{
 if(!run)return;
 const p=locate(e);focus.copy(p);
 let old=pointer.get(e.pointerId);if(!old)return;
 const d=p.clone().sub(old);
 moved+=d.length();
 if(pointer.size>1){
   const other=[...pointer.entries()].find(([id])=>id!==e.pointerId)[1];
   const dist=x=>hypot((x.x-other.x)*span,x.y-other.y);
   zoom(Math.log((dist(old)+.003)/(dist(p)+.003)));slide(d.x*.19,-d.y*.19);
 }else if(e.shiftKey||e.buttons===2)slide(d.x*.48,d.y*.48);
 else rotate(d.x*1.34,-d.y*.93);
 pointer.set(e.pointerId,p)
});
cvs.addEventListener('pointerup',e=>{
 if(moved<.025&&pointer.size===1){touch(e);const now=performance.now();if(lastTouch&&now-lastTouch<320){lastTouch=0;onNext?.()}else lastTouch=now}
 pointer.delete(e.pointerId)
});
cvs.addEventListener('pointercancel',e=>pointer.delete(e.pointerId));
cvs.addEventListener('contextmenu',e=>e.preventDefault());
cvs.addEventListener('wheel',e=>{e.preventDefault();zoom(clamp(e.deltaY*(e.deltaMode?.038:.00152),-.31,.31))},{passive:false});
window.addEventListener('keydown',e=>{
 if(!run||e.altKey||e.metaKey||e.ctrlKey||e.target.matches('input,select'))return;
 const k=e.key.length===1?e.key.toLowerCase():e.key;
 if(['w','a','s','d','q','e','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k)){keys.add(k);e.preventDefault()}
 if(k==='r')home();if(k==='='||k==='+')zoom(-.18);if(k==='-')zoom(.18);
});
window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
window.addEventListener('blur',()=>{keys.clear();pointer.clear()});
window.EyeExplorer={start,stop,select:moveLayer,reset:()=>home(),zoom,pause:value=>{stopTime=value;drawDirty=true}};
}

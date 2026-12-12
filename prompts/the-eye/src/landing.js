const lens=new T.PerspectiveCamera(36,16/9,.001,80);
const mothSize=.434;
const footX=.101,footZ=-.396;
function outerTime(t){return t<7.6?t:t<82.6?7.6+(t-7.6)*.008:t-74.4}
function bugPose(t,mirror,inside=0){
 let q=outerTime(t);
 // The reflected rig settles on frame 228. The exterior rig reaches it on 2478.
 // The reflection reaches the surface first, then waits for the real foot.
 let v=mirror?mix(q,8.2,sm(5.96,7.6,q))+(q>8.2?q-8.2:0):q;
 let away=sm(9.43,13.07,q),hover=1-sm(3.02,8.2,v);
 let load=sm(8.2,8.58,v)*(1.-sm(9.06,9.83,q));
 let phase=exploreHook.beat+1.68+v*5.5+.81*sin(1.7*v);
 let reach=sm(4.9,7.48,v)*(1.-away);
 let yaw=1.15+.34*hover+.41*away;
 let dz=.14*hover+.48*away;
 let apex=.178+reach*.07-.05*load;
 const free=sm(8.2,7.916,v);
 let lift=.13*max(0.,8.2-v)*sm(3.,6.,v)+.157*free+.93*hover+.026*sin(phase)*hover+2.7*away;
 if(!mirror&&t>=73.5&&t<=82.6)lift=.119*(1.-sm(79.13,82.6,t))+.084*(1.-sm(81.44,82.6,t));
 // Move the entire wingspan through the frame boundary on both sides of the loop.
 let delta=1.-sm(-.85,4.52,v);
 let offset=V(.51*hover+10.9*delta+11.1*away,lift+apex,dz);
 const toe=V(footX,-apex,footZ).applyEuler(new T.Euler(-.055*hover,yaw,.143*hover+.08*away,'YXZ'));
 let pos=offset.sub(toe).addScaledVector(Y,-apex).multiplyScalar(mothSize);
 let weight=mirror?sm(7.08,7.63,q):sm(8.191,8.2,q);
 articulate(phase,load,reach,.42,weight*(1-sm(9.3,9.58,q)),mirror);
 mothRig.position.copy(pos);mothRig.rotation.set(-.055*hover,yaw,.143*hover+.08*away,'YXZ');
 mothRig.scale.setScalar(mothSize);
 if(mirror){mothRig.position.y*=-1;mothRig.scale.y=-mothSize;mothRig.rotation.x*=-1;mothRig.rotation.z*=-1}
 mothRig.updateMatrixWorld(true);
 return markWorld()
}
function landingPose(t){
 const end=t>70,u=end?90-t:t;
 let q=outerTime(t);
 let [d,ang,az,x,y,z,fov,roll]=spline([
 [0,5.36,1.377,-.128,-.014,.0,-.074,29,-.022],
 [2.83,4.85,1.286,-.087,.021,.0,-.06,29,.008],
 [4,4.26,1.081,-.095,.148,.096,-.043,30,.022],
 [5.36,2.95,.681,-.146,.21,.169,.004,31,.009],
 [6.9,1.79,.262,-.16,.135,.095,.055,33,-.015],
 [7.6,1.525,.216,-.13,.124,.062,.051,33,-.022],
 [8.44,1.49,.222,-.116,.114,.063,.047,33,-.021],
 [9.5,1.015,.335,-.08,.067,.005,.009,34,0],
 [10.55,.607,.715,-.235,-.09,0.,-.032,43,.026],
 [11.65,.365,1.02,-.26,-.201,-.16,-.122,56,.036],
 [13,.26,1.38,-.16,-.036,-.202,-.015,63,.03],
 [14,.22,1.48,0,0,-.158,0,62,0]],
 end?mix(7.6,0,sm(82.65,89.94,t)):t);
 let goal=V(x,y,z),eye=V(d*sin(az)*cos(ang),d*sin(ang),d*cos(az)*cos(ang)).add(goal);
 if(end&&t<82.62){
   let mark=bugPose(t,false),approach=sm(73.5,82.58,t),near=1.-approach;
   let off=V(-.28,1.43,-1.28).normalize();
   let dist=exp(mix(Math.log(.0064),Math.log(d),approach));
   let pivot=sm(77.06,82.22,t);
   goal.lerp(mark,1.-sm(76.45,82.22,t));
   const final=eye.clone().sub(V(x,y,z)).normalize();
   off.lerp(final,pivot).addScaledVector(X,-.43*sin(PI*pivot));
   eye.copy(goal).addScaledVector(off.normalize(),dist);
   roll+=.13*near;
 }
 pose(lens,eye,goal,fov,roll);
}
function landingRaw(t,out){
 if(exploreHook.eye)exploreHook.eye(lens);else landingPose(t);
 const end=t>70,u=end?90-t:t,now=outerTime(t);
 let show=true;
 let refl=sm(2.,4.7,t)*(1-sm(9.9,11.02,t));
 if(end)refl=sm(78.1,81.5,t)*(1-sm(84.32,86.23,t));
 if(refl>0){bugPose(t,true);paint(mothScene,lens,back)}
 const g=outside.material.uniforms;
 const dirX=V(1,0,0).applyQuaternion(lens.quaternion),dirY=V(0,1,0).applyQuaternion(lens.quaternion);
 let tan=Math.tan(lens.fov*PI/360);
 g.origin.value.copy(lens.position);
 g.axisX.value.copy(dirX).multiplyScalar(tan);
 g.axisY.value.copy(dirY).multiplyScalar(tan);
 g.axisZ.value.set(0,0,-1).applyQuaternion(lens.quaternion);
 let opening=(.19+.81*sm(0,1.95,u)),slip=sm(.11,2.41,u);
 const drift=sm(.41,2.,u)*(1-sm(3.92,4.22,u));
 g.focus.value.set(-.118*drift+.04*sm(4.12,4.41,u)*(1-sm(6.,8.52,u)),-.04*drift,.424-.13*bell(u-2.85,.58)+.166*sm(7.1,12.6,u),refl);
 if(exploreHook.eye){g.focus.value.x+=exploreHook.view.x;g.focus.value.y+=exploreHook.view.y;g.focus.value.z+=.031*sin(exploreHook.beat*.27)}
 let pos=bugPose(t,false);
 g.blink.value.set(opening,slip,mothRig.position.x,-mothRig.position.z);
 const entering=!end?sm(10.27,13.63,t):0;
 g.life.value.set(14*sin(PI*t/90.),entering,t<71?t-7.6:5.8+(t-82.6)*.008,t-82.6);
 if(exploreHook.eye){
   g.life.value.x+=exploreHook.beat*.11;
   if(end)g.life.value.w=(.04+exploreHook.beat*1.1)%3.62;
 }
 if(entering>0.){crown(t,through);base.gate.value=through.texture}
 draw(outside,out);base.gate.value=null;
 if(show)overlay(mothScene,lens,out);
}

const coating=quad(`
uniform sampler2D drop;
void main(){
 float a=smoothstep(73.5,76.74,sec);
 vec2 p=coord();
 float arc=length(p*vec2(.66,1.1));
 vec2 uv=.5+(v-.5)*(1.+a*.9);
 vec3 c=texture2D(gate,v).rgb;
 vec3 lights=texture2D(drop,clamp(uv,.001,.999)).rgb;
 float damp=1.-smoothstep(.0,.54,a);
 float d=1.-smoothstep(1.-a,1.28-a,arc);
 float f=mix(1.,d,smoothstep(.02,.48,a));
 gl_FragColor=vec4(mix(c,c*(1.-damp)+lights,f*(1.-a)),1.);
}`,{drop:uni(through.texture)});
function landing(t,out){
 if(t<73.5||t>=76.74){landingRaw(t,out);return}
 ocean(t,through);landingRaw(t,baseWorld);textured(coating,baseWorld,out);
}


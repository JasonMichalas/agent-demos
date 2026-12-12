const lens=new T.PerspectiveCamera(36,16/9,.001,80);
const mothSize=.434;
const footX=.101,footZ=-.396;
function outerTime(t){return t<7.6?t:t<82.6?7.6+(t-7.6)*.008:t-74.4}
function bugPose(t,mirror,inside=0){
 let q=outerTime(t);
 // The reflected rig settles on frame 228. The exterior rig reaches it on 2478.
 let arrival=mirror?7.6:8.2;
 let v=mirror?q+.6*sm(5.93,7.6,q):q;
 let away=sm(9.2,12.7,q),hover=1-sm(3.35,8.2,v);
 let load=sm(8.13,8.45,v)*(1.-sm(9.1,9.9,q));
 let phase=1.68+v*5.5+.81*sin(1.7*v);
 let reach=sm(5.1,7.56,v)*(1.-away);
 let yaw=1.15+.46*hover+.41*away;
 let dz=.21*hover+.53*away;
 let apex=.178+reach*.07-.05*load;
 let lift=(.202*max(0.,8.2-v)+.039*sm(8.2,8.187,v))*sm(3.,6.,v)+.8*hover+.034*sin(phase)*hover+3.*away;
 let delta=1.-sm(2.28,4.7,v);
 let offset=V(.65*hover+2.9*delta+6.*away,lift+apex,dz);
 const toe=V(footX,0,footZ).applyAxisAngle(Y,yaw);
 let pos=offset.sub(toe).multiplyScalar(mothSize);
 articulate(phase,load,reach,.42);
 mothRig.position.copy(pos);mothRig.rotation.set(-.07*hover,yaw,.23*hover+.08*away,'YXZ');
 mothRig.scale.setScalar(mothSize);
 if(mirror){mothRig.position.y*=-.96;mothRig.scale.y=-.96*mothSize;mothRig.rotation.x*=-1;mothRig.rotation.z*=-1}
 mothRig.updateMatrixWorld(true);
 return markWorld()
}
function landingPose(t){
 const end=t>70,u=end?90-t:t;
 let q=outerTime(t);
 let [d,ang,az,x,y,z,fov,roll]=spline([
 [0,4.76,1.379,-.15,-.014,.0,-.074,28,-.022],
 [2.83,4.31,1.286,-.087,.021,.0,-.06,28,.008],
 [4,3.8,1.096,-.095,.148,.086,-.043,28,.024],
 [5.36,2.38,.698,-.146,.21,.091,.004,29,.009],
 [6.9,1.27,.286,-.16,.141,.04,.055,31,-.015],
 [7.6,1.112,.205,-.13,.124,.022,.051,32,-.022],
 [8.44,1.046,.202,-.116,.114,.021,.047,32,-.021],
 [9.5,.786,.32,-.08,.047,.005,.009,33,0],
 [10.55,.44,.861,-.31,-.03,0.,-.032,43,.056],
 [11.65,.35,1.18,-.36,-.143,-.217,-.129,59,.062],
 [13,.26,1.38,-.16,-.036,-.202,-.015,63,.03],
 [14,.22,1.48,0,0,-.158,0,62,0]],
 end?mix(7.6,0,sm(82.65,89.94,t)):t);
 let goal=V(x,y,z),eye=V(d*sin(az)*cos(ang),d*sin(ang),d*cos(az)*cos(ang)).add(goal);
 if(end&&t<82.62){
   let mark=bugPose(t,false),approach=sm(73.5,82.58,t),near=1.-approach;
   let off=V(-.28,1.43,-1.28).normalize();
   let dist=exp(mix(Math.log(.0064),Math.log(d),approach));
   let pivot=sm(77.8,82.48,t);
   goal.lerp(mark,1.-sm(77.,82.63,t));eye.copy(goal).addScaledVector(off.lerp(V(-.127,.203,.971),pivot).normalize(),dist);
   roll+=.13*near;
 }
 pose(lens,eye,goal,fov,roll);
}
function landingRaw(t,out){
 landingPose(t);
 const end=t>70,u=end?90-t:t,now=outerTime(t);
 let show=t>2.06&&t<12.62||t>73&&t<87.91;
 let refl=sm(3.,5.42,t)*(1-sm(9.9,11.02,t));
 if(end)refl=sm(78.1,81.92,t)*(1-sm(84.32,86.23,t));
 if(refl>0){bugPose(t,true);paint(mothScene,lens,back)}
 const g=outside.material.uniforms;
 const dirX=V(1,0,0).applyQuaternion(lens.quaternion),dirY=V(0,1,0).applyQuaternion(lens.quaternion);
 let tan=Math.tan(lens.fov*PI/360);
 g.origin.value.copy(lens.position);
 g.axisX.value.copy(dirX).multiplyScalar(tan);
 g.axisY.value.copy(dirY).multiplyScalar(tan);
 g.axisZ.value.set(0,0,-1).applyQuaternion(lens.quaternion);
 let opening=sm(.02,1.71,u),slip=sm(.67,2.68,u);
 const drift=sm(.41,2.,u)*(1-sm(3.92,4.22,u));
 g.focus.value.set(-.118*drift+.04*sm(4.12,4.41,u)*(1-sm(6.,8.52,u)),-.04*drift,.424-.13*bell(u-2.85,.58)+.166*sm(7.1,12.6,u),refl);
 let pos=bugPose(t,false);
 g.blink.value.set(opening,slip,mothRig.position.x,-mothRig.position.z);
 const entering=!end?sm(10.27,13.63,t):0;
 g.life.value.set(14*sin(PI*t/90.),entering,t<71?t-7.6:.63+(t-82.6)*mix(.008,1.,sm(82.6,83.5,t)),t-82.6);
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


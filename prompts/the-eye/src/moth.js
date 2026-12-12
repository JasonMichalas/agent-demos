// Puppet coordinates. The head points along -Z. +X carries the three red scales.
const litVS=`varying vec3 P,N,Q;varying vec2 st;
void main(){
 vec4 p=vec4(position,1.);vec3 no=normal;
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;no=mat3(instanceMatrix)*normal;
 #endif
 P=(modelMatrix*p).xyz;N=normalMatrix*no;Q=p.xyz;st=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const litFS=studio+`
varying vec3 P,N,Q;varying vec2 st;
uniform vec3 pigment;uniform float gloss;
void main(){
 vec3 nn=normalize(N);
 if(!gl_FrontFacing)nn=-nn;
 vec3 L=normalize(vec3(-.72,.5,.56));
 float pearl=power(dot(nn,normalize(L+vec3(0.,0.,1.))),33.);
 float stripes=n(st*vec2(180.,21.));
 vec3 c=pigment*(.23+.65*satdot(nn,L)+.21*fb(st*7.)+.08*stripes);
 c*=.81+.21*smoothstep(-.46,.56,nn.y);
 c+=vec3(.09,.078,.028)*power(1.-abs(nn.z),2.);
 c+=.25*vec3(.69,.85,.85)*pow(1.-abs(nn.z),3.);
 c+=gloss*(.76*pearl+.1*peak(nn.y*6.));
 gl_FragColor=vec4(c,1.);
}`;
const paintBody=(c,gloss=.18)=>shader(litVS,litFS,{pigment:uni(hex(c)),gloss:uni(gloss)});
const cream=paintBody(0xffedc2),dark=paintBody(0x121c25,1.05),joint=paintBody(0xbfa77d,.43),tooth=paintBody(0xfdf4ce,.82);
const ball=new T.SphereGeometry(1,28,21),leg=new T.CylinderGeometry(.63,1,1,10);
function globe(parent,c,p,a,b,d){
 let m=geomScene(ball,c,parent);m.position.copy(p);m.scale.set(a,b,d);return m
}
function placeStick(m,a,b,r){
 m.position.copy(a).lerp(b,.5);
 let vec=b.clone().sub(a);m.scale.set(r,vec.length(),r);m.quaternion.setFromUnitVectors(Y,vec.normalize());
}
function stem(parent,c,a,b,r){let o=geomScene(leg,c,parent);placeStick(o,a,b,r);return o}
const mothRig=new T.Group(),mothScene=new T.Scene();mothScene.add(mothRig);
const feathers=[],antennae=[],limbs=[];
globe(mothRig,cream,V(0,0,-.045),.092,.084,.173);
globe(mothRig,tooth,V(0,.01,-.208),.078,.077,.081);
for(let i=0;i<11;i++){
 let radius=.064*sqrt(1-.077*i);
 globe(mothRig,i%4?cream:joint,V(0,-.032-i*.006,.081+.035*i),radius,radius,.06)
}
for(let s of [1,-1]){
 globe(mothRig,dark,V(s*.057,.018,-.255),.033,.038,.033);
 globe(mothRig,cream,V(s*.043,-.021,-.266),.026,.028,.05);
 for(let rear of [false,true])feathers.push({m:makeBlade(mothRig,s,rear),s,rear});
 let feel=new T.Group();mothRig.add(feel);feel.position.set(s*.025,.055,-.24);antennae.push(feel);
 const pt=(t)=>V(s*(.055*t+.175*t*t),.15*sin(t*2.35)+.052*t,-t*.31);
 for(let j=0;j<28;j++){
  const t=j/28,a=pt(t),b=pt((j+1)/28);
  stem(feel,j%3?cream:joint,a,b,.0055-.001*t);
  for(let f of [-1,1])stem(feel,cream,a,a.clone().add(V(s*f*.026*sin(t*PI),.006,-.039*sin(t*PI))),.0017);
 }
 for(let i=0;i<3;i++){
  const group=new T.Group();mothRig.add(group);
  let segments=[cream,tooth,joint,tooth,cream].map(k=>geomScene(leg,k,group));
  let joints=[joint,cream,joint,cream].map(m=>globe(group,m,V(),.010,.010,.010));
  limbs.push({s,i,segments,joints})
 }
}
// Short tapered bristles define the silhouette against the shadowed iris.
{
 const v=[],idx=[];
 for(let i=0;i<12500;i++){
  let head=i<3500,az=R(0,TAU),z=R(-1,1),h=sqrt(1-z*z);
  let normal=V(h*cos(az),h*sin(az),z);
  let p=normal.clone().multiply(head?V(.077,.076,.08):V(.093,.084,.173)).add(V(0,head?.01:0,head?-.208:-.045));
  let dest=p.clone().addScaledVector(normal,R(.005,.024)).add(V(R(-.006,.006),R(-.002,.01),head?.005:.028));
  let d=normal.clone().cross(Z).multiplyScalar(.00145);
  v.push(...p.clone().add(d).toArray(),...dest.toArray(),...p.clone().sub(d).toArray());
  idx.push(i*3,i*3+1,i*3+2)
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();geomScene(g,cream,mothRig);
}
function articulate(phase,settle,stretch=1,illum=.49,weight=0,mirror=false){
 for(let f of feathers){
  let wave=phase-(f.rear?.118:0)+f.s*.047;
  f.beat=.70+.48*sin(wave)+.08*sin(wave*2.)+(f.rear?-.09:.045)+.24*settle;
  f.twist=-.24*cos(wave);
  f.m.material.uniforms.hinge.value.set(+f.rear,f.s,f.beat,f.twist);
  f.m.material.uniforms.milky.value=illum
 }
 for(let i=0;i<2;i++)antennae[i].rotation.x=.075*cos(phase+i*.4)-.25*settle;
 for(let {s,i,segments,joints} of limbs){
   let ext=stretch*.07,front=i===0;
   let x=s*(.101+.038*(i===1?2:i));
   let z=[-.396,.027,.316][i]+(s<0?.045:0);
   let footY=-.178-ext+.05*settle+(front?0:.036+.014*i);
   // Conform the other feet to the spherical cornea as the insect settles.
   const radius=2.85/mothSize, radius2=(x-footX)**2+(z-footZ)**2;
   let ground=-(radius-Math.sqrt(radius*radius-radius2));
   let contact=-.178-ext+.05*settle+(mirror?-ground:ground);
   footY=mix(footY,contact,weight);
   let heel=V(x*1.14,footY+.033+.04*(1.-weight),z+.035);
   let toe=V(x,footY,z);
   let points=[V(s*.046,-.034,-.14+.11*i),V(x*.89,-.067+.04*settle,-.242+.264*i),
   heel,V(x*.99,footY+.008,z+.012),toe,V(x*.91,footY+.008-.005*weight,z-(front?.042:.024))];
   for(let j=0;j<5;j++){placeStick(segments[j],points[j],points[j+1],[.015,.012,.008,.009,.0065][j]);if(j<4)joints[j].position.copy(points[j])}
 }
}
function markWorld(){
 const f=feathers[0];return mothRig.localToWorld(wingPt(tip[0],tip[1],false,1,f.beat,f.twist));
}


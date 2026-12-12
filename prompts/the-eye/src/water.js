const ink=studio+`
vec3 space(vec3 dir){
 vec3 d=normalize(dir);vec2 p=d.xy;
 float a=fb(p*2.7+vec2(.2,d.z*.48));
 float b=pow(sat(.28+.26*d.z+.53*a-.32*d.y+.26*d.x),2.);
 vec3 sky=mix(vec3(.006,.009,.021),vec3(.11,.37,.407),b);
 sky+=vec3(.13,.25,.32)*peak((d.y-.17*d.x+.21)*2.65)*a;
 sky+=vec3(.77,.394,.156)*hill((d.xy+vec2(.59,.195))*vec2(2.4,6.6))*(.36+a);
 sky+=vec3(.24,.51,.51)*power(dot(d,normalize(vec3(.69,.5,-.51))),5.)*a;
 return sky;
}
vec3 glassSky(vec3 d){
 vec3 c=space(d);
 c+=vec3(1.,.72,.46)*power(dot(d,normalize(vec3(-.69,.13,-.32))),34.)*2.;
 c+=vec3(.68,1.04,1.25)*power(dot(d,normalize(vec3(.6,.6,-.52))),13.);
 c+=vec3(.53,.98,1.33)*peak((d.x+d.y*.55-.28)*13.)*sq(sat(d.y+1.));
 c+=vec3(1.75,1.85,1.95)*peak((d.y-.35+.06*d.z)*24.)*sg(d.z+.42);
 c+=vec3(.95,.654,.23)*peak((d.x-.44*d.y+.75)*37.)*peak(d.z*2.);
 c+=vec3(.84,.72,.47)*peak((d.y+.27)*66.);
 return c;
}
vec3 lensSurf(vec3 N,vec3 D,float thick){
 float cosNV=sat(dot(N,D)),f=pow(1.-cosNV,3.);
 vec3 r=reflect(-D,N),t=refract(-D,N,.748);
 vec3 h=glassSky(r),u=glassSky(refract(t,N,1.11));
 vec3 c=mix(u*vec3(.56,.94,1.03),h,.115+.76*f);
 c*=.93-.3*thick;
 c+=vec3(.67,.89,1.)*pow(1.-cosNV,9.);
 c+=vec3(.13,.35,.357)*power(abs(dot(N,normalize(vec3(-.21,.56,.63)))),7.);
 c+=.17*h*h;
 return c;
}
`;
const ether=quad(ink+`
uniform mat3 basis;
void main(){
 vec3 d=normalize(basis*vec3(coord(),1.));
 vec3 c=space(d);
 gl_FragColor=vec4(c,1.);
}`,{basis:uni(new T.Matrix3())});
function air(cam,out){
 const tan=Math.tan(cam.fov*PI/360);
 ether.material.uniforms.basis.value.setFromMatrix4(cam.matrixWorld).multiply(new T.Matrix3().set(tan,0,0,0,tan,0,0,0,-1));
 draw(ether,out)
}

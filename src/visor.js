import * as T from 'three';

// The headset is fitted to the edited portrait in its 967 x 1626 pixel frame.
// The glass runs between the temples. All dimensions are visual estimates.
export function visor(parent,toLocal){
 const strength={value:1},center=toLocal([500.1,929.35]);
 const step=toLocal([501.1,929.35]).x-center.x;
 const mount=new T.Group();parent.add(mount);
 mount.name='Apple Vision Pro';mount.position.set(center.x,center.y,0);
 // Profile from the centre of the forehead to the nose, then mirrored.
 const line=new T.Path();
 line.moveTo(0,1);
 line.bezierCurveTo(.28,1,.58,.944,.742,.784);
 line.bezierCurveTo(.919,.61,1,.292,1,-.034);
 line.bezierCurveTo(1,-.345,.923,-.624,.792,-.827);
 line.bezierCurveTo(.683,-.994,.554,-1.039,.413,-.974);
 line.bezierCurveTo(.259,-.914,.106,-.547,0,-.547);
 const half=line.getSpacedPoints(78);
 const ring=half.concat(half.slice(1,-1).reverse().map(v=>new T.Vector2(-v.x,v.y)));
 const points=[],coords=[],rings=[],idx=[];
 const stations=[.00001,.085,.18,.27,.36,.45,.54,.63,.72,.8,.86,.90,.924,.944,.954,.964,.972,.984,.994,1];
 for(let j=0;j<stations.length;j++){
  const f=stations[j];
  for(let i=0;i<ring.length;i++){
   const x=f*ring[i].x,y=f*ring[i].y;
   const bevel=T.MathUtils.smoothstep(f,.88,.971);
   const z=.032-.0205*x*x-.005*y*y-.0046*bevel;
   points.push(33.57*step*x,18.47*step*y,z);
   coords.push(x,y);rings.push(f);
   if(j){
    const k=j*ring.length+i,m=j*ring.length+(i+1)%ring.length;
    idx.push(k-ring.length,m,k,m,m-ring.length,k-ring.length)
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
 geo.setAttribute('ring',new T.Float32BufferAttribute(rings,1));geo.setIndex(idx);
 const mat=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:true,
  uniforms:{strength},
  vertexShader:`attribute float ring;varying float rad;varying vec2 s;
    varying vec3 incident;varying vec3 surface;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      incident=p.xyz-cameraPosition;
      rad=ring;s=uv;
      float bevel=smoothstep(.86,.975,ring);
      surface=mat3(modelMatrix)*vec3(uv*vec2(.51,.23)+bevel*uv*.59,1.);
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
  fragmentShader:`varying vec2 s;varying float rad;
    varying vec3 incident;varying vec3 surface;
    uniform float strength;
    float sq(float a){return a*a;}
    float spot(vec2 t, vec2 k){return exp(-dot(t*k,t*k));}
    float lens(vec2 d,float size) {
      float q=length(d)/size;
      return .035*exp(-sq((q-.88)*7.))+.057*spot(d/size+vec2(.18,-.24),vec2(4.));
    }
    void main(){
     vec3 r=reflect(normalize(incident),normalize(surface));
     float u=s.x,v=s.y;
     float aa=.5*max(fwidth(rad),.003);
     // Opaque front display in immersive mode. The reflection and display
     // have no dependency on facial pixels or on a transparent eye layer.
     float arc=.062-.23*u*u+.097*sin(3.1*u+1.6*r.x-.42);
     float glow=exp(-sq((v-arc)*2.74))*(1.-smoothstep(.51,.91,rad));
     vec3 c=vec3(.0031,.0049,.009);
     vec3 sheen=mix(vec3(.021,.082,.18),vec3(.128,.042,.196),smoothstep(-.6,.6,u+.15*r.x));
     c+=glow*sheen*.68;
     c+=.034*vec3(.28,.47,1.)*exp(-sq((v-arc+.1)*6.))*spot(s,vec2(1.8,.4));
     // Two pairs of recessed downward-facing sensors below the display.
     vec2 q=vec2(abs(u),v*.55);
     c+=vec3(.53,.72,1.)*(lens(q-vec2(.395,-.366),.053)+lens(q-vec2(.555,-.421),.066));
     c+=vec3(.07,.094,.161)*pow(clamp(rad,0.,1.),6.)*(.27+.73*abs(u));
     float upper=.804-.20*u*u+.033*r.x;
     float strip=exp(-pow(abs(v-upper)/.102,4.))*(1.-smoothstep(.53,.70,abs(u+.025)));
     float sky=smoothstep(.11,.54,r.y);
     c+=sky*vec3(.042,.069,.125)*(.71+.21*r.x);
     c+=strip*vec3(.56,.68,.83)*(.94-.66*abs(u))*(.82+.17*r.y);
     c+=vec3(.115,.16,.215)*exp(-sq((rad-.935)*67.))*(.51+.31*sin(6.*u+v));
     float sparkle=pow(max(dot(r,normalize(vec3(-.61,.28,.79))),0.),550.);
     c+=vec3(.88,.81,.67)*sparkle*.5;
     // Black seam separating display glass and the satin metal housing.
     c*=1.-.71*smoothstep(.926,.954,rad);
     float rim=smoothstep(.965-aa,.965+aa,rad);
     vec3 metal=mix(vec3(.143,.185,.236),vec3(.74,.79,.82),.5+.5*sin(5.2*v-1.1*u+.95*r.y));
     metal+=vec3(.19,.21,.22)*exp(-sq((rad-.978)*92.));
     c=mix(c,metal*(.54+.12*v),rim);
     gl_FragColor=vec4(c,strength);
     #include <colorspace_fragment>
    }`
 });
 const panel=new T.Mesh(geo,mat);
 panel.name='Vision Pro · laminated glass';panel.renderOrder=6;mount.add(panel);
 // Ceramic side pieces, aluminium dial and crown. Scale the accessories
 // with the same projection used for the head and fade with the subject.
 const fittings=[];
 function part(g,c,x,y,z){
   const m=new T.MeshStandardMaterial({color:c,roughness:.37,metalness:.17,transparent:true});
   const a=new T.Mesh(g,m);
   a.position.set(x*step,y*step,z*step);
   a.renderOrder=5;mount.add(a);fittings.push(m);return a
 }
 for(let d of [-1,1]){
   const side=part(new T.CapsuleGeometry(1.41*step,8.4*step,6,12),0xe5e7e8,33.29*d,3.05,1.84);
   side.rotation.z=d*.057;
   const hinge=part(new T.CapsuleGeometry(.52*step,5.9*step,5,10),0xa5acb1,34.31*d,3.5,2.25);
   hinge.rotation.z=d*.057;
 }
 const dial=part(new T.CylinderGeometry(2.1*step,2.21*step,1.55*step,40),0xc5c9c8,-24.1,14.2,3.65);
 dial.rotation.z=.22;
 const cap=part(new T.CapsuleGeometry(.56*step,4.84*step,4,12),0xc6c9cc,23.76,14.09,3.65);
 cap.rotation.z=1.34;
 // Short visible length of the power lead, routed behind the shoulder.
 const lead=new T.CatmullRomCurve3([[31.94,-3.2,0],[31.62,-15.8,-1],[30.5,-29.2,-1.6],[30.98,-43.4,-1.7],[32,-62,-2.6],[33,-70,-3.2]].map(p=>new T.Vector3(...p).multiplyScalar(step)));
 const cable=part(new T.TubeGeometry(lead,24,step*.63,8,false),0xb1bac2,0,0,0);
 cable.renderOrder=2; cable.name='Power lead';
 return {set value(a){strength.value=a;for(const m of fittings)m.opacity=a}}
}

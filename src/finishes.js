import * as T from 'three';
import limestone from '../assets/concrete_wall_007.jpg';
import skyFile from '../assets/sky.jpg';
import leafFile from '../assets/grass.jpg';
import grassFile from '../assets/grass_ground.jpg';
import visionPhoto from '../assets/vision-pro.png';
export const maps={};
const cache=new Map();
export const PI=Math.PI;
export async function resources(){
 const loader=new T.TextureLoader();
 await Promise.all(Object.entries({limestone,skyFile,leafFile,grassFile,visionPhoto}).map(async ([key,url])=>{
  let m=await loader.loadAsync(url);
  m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;
  m.anisotropy=key==='visionPhoto'?4:8;
  if(key==='visionPhoto')m.wrapS=m.wrapT=T.ClampToEdgeWrapping;
  maps[key]=m;
 }))
}
export function tex(w,h,fn){
 let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
export function seed(val){return ()=>{val=(Math.imul(1664525,val)+1013904223)>>>0;return val/4294967296}}
export function make(parent,geo,material,x,y,z,sh=true){
 const o=new T.Mesh(geo,material);o.position.set(x,y,z);parent.add(o);
 o.receiveShadow=true;o.castShadow=sh;return o
}
const cube=new T.BoxGeometry();
export function box(p,m,x,y,z,w,h,d,sh=true){let o=make(p,cube,m,x,y,z,sh);o.scale.set(w,h,d);return o}
export function tile(p,m,x,y,z,w,h){return make(p,new T.PlaneGeometry(w,h),m,x,y,z,false)}
export function metal(color=0x494443){const k='m'+color;if(!cache.has(k))cache.set(k,new T.MeshStandardMaterial({color,roughness:.62,metalness:.22}));return cache.get(k)}
export function glass(color=0x466072){const k='g'+color;if(!cache.has(k))cache.set(k,new T.MeshStandardMaterial({color,roughness:.16,metalness:.27,emissive:color,emissiveIntensity:.46}));return cache.get(k)}
export function stone(color=0xe8dfcd,scale=3,grain=.2){
 const k=['s',color,scale,grain].join('_');if(cache.has(k))return cache.get(k);
 const m=new T.MeshStandardMaterial({color,roughness:.88});
 m.onBeforeCompile=s=>{
  s.uniforms.rock={value:maps.limestone};
  s.uniforms.widthM={value:scale};s.uniforms.grain={value:grain};
  s.vertexShader='varying vec3 P; varying vec3 N;\n'+s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n P=(modelMatrix*vec4(transformed,1.)).xyz; N=normalize(mat3(modelMatrix)*objectNormal);');
  s.fragmentShader='uniform sampler2D rock;uniform float widthM;uniform float grain; varying vec3 P;varying vec3 N;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 co=P/widthM,nn=abs(normalize(N));
    vec2 A=nn.y>.7?co.xz:vec2(nn.x>.71?co.z:co.x,co.y);
    float a=texture2D(rock,A).g;
    float b=texture2D(rock,A*vec2(.193,.117)).g;
    float w=texture2D(rock,A*vec2(1.19,.08)+.4).g;
    float grit=clamp((a-.204)*4.+(b-.21)*2.9+(w-.21)*2.,-.96,1.5);
    float weathering=smoothstep(0.,3.6,P.y);
    diffuseColor.rgb*=max(.34,1.+grit*grain*1.46)*mix(vec3(.68,.65,.59),vec3(1.),weathering);
    diffuseColor.rgb*=mix(.73,1.,smoothstep(0.,.8,1.+N.y));
    float high=smoothstep(16.8,21.4,P.y);
    float low=(1.-smoothstep(14.,16.,P.y));
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.17,1.068,1.015),high);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.935,1.03,1.11),low);
    float oblique=smoothstep(23.,30.,P.y)*(1.-smoothstep(-9.,2.,P.x));
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.24,1.088,.828),oblique);
    
  `);
 };cache.set(k,m);return m
}
export function batch(root){
 root.updateMatrixWorld(true);
 const buckets=new Map(),dead=[];
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||o.material.transparent||o.userData.preserve||o.isSkinnedMesh)return;
  const g=o.geometry;if(!g.attributes.position||!g.attributes.normal)return;
  const key=[o.material.uuid,!!g.attributes.uv,!!g.attributes.color,o.castShadow,o.receiveShadow,o.renderOrder].join(':');
  if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(o);
 });
 for(let objs of buckets.values()){
  if(objs.length<2)continue;
  let v=0,n=0;
  for(let o of objs){let g=o.geometry;v+=g.attributes.position.count;n+=g.index?g.index.count:g.attributes.position.count}
  const geo=new T.BufferGeometry(),o0=objs[0],idx=v>65535?new Uint32Array(n):new Uint16Array(n);
  for(let name of ['position','normal','color','uv']){
    const a=o0.geometry.attributes[name];if(!a)continue;
    geo.setAttribute(name,new T.BufferAttribute(new Float32Array(v*a.itemSize),a.itemSize))
  }
  let v0=0,i0=0;
  for(let o of objs){
    const g=o.geometry.clone().applyMatrix4(o.matrixWorld),l=g.attributes.position.count;
    for(let name of Object.keys(geo.attributes)){
      let a=g.attributes[name],t=geo.attributes[name];if(a.isInterleavedBufferAttribute||a.normalized){
       for(let j=0;j<l;j++)for(let k=0;k<a.itemSize;k++)t.array[(v0+j)*a.itemSize+k]=a.getComponent(j,k)
      }else t.array.set(a.array,v0*a.itemSize)
    }
    if(g.index){for(let q of g.index.array)idx[i0++]=v0+q}else for(let q=0;q<l;q++)idx[i0++]=v0+q;
    v0+=l;dead.push(o);g.dispose()
  }
  geo.setIndex(new T.BufferAttribute(idx,1));
  let out=make(root,geo,o0.material,0,0,0,o0.castShadow);out.name='batch '+(o0.material.name||'');out.receiveShadow=o0.receiveShadow;out.renderOrder=o0.renderOrder
 }
 for(let o of dead)o.removeFromParent();
}
export function sky(scene){
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{dome:{value:maps.skyFile},photo:{value:maps.visionPhoto}},
 vertexShader:`varying vec3 D;void main(){D=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:`varying vec3 D;uniform sampler2D dome,photo;
 void main(){
 vec3 d=normalize(D);
 vec2 uv=vec2(.6+(atan(d.x,d.z)+1.04)/6.2831853,.5+asin(d.y)/3.141593);
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 dx.x-=round(dx.x);dy.x-=round(dy.x);
 vec3 sky=textureGrad(dome,uv,dx,dy).rgb;
 float h=max(0.,d.y);
 sky*=vec3(1.12,1.06,1.06);
 sky+=vec3(.051,.098,.191)*smoothstep(.01,.36,h);
 vec2 f=vec2(279.5,608.)+vec2(d.x,-d.y)*752./max(.00001,-d.z);
 vec2 q=vec2(f.x/559.,1.-f.y/939.);
 float mask=smoothstep(0.,.26,min(q.x,1.-q.x))*smoothstep(0.,.09,1.-q.y)*smoothstep(.705,.741,q.y)*step(.1,-d.z);
 sky=mix(sky,texture2D(photo,q).rgb,mask*.92);
 sky=mix(vec3(.79,.835,.878),sky,smoothstep(-.045,.082,d.y));
 gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
 }`});
 const s=new T.Mesh(new T.SphereGeometry(2200,56,32),m);s.frustumCulled=false;s.renderOrder=-100;scene.add(s)
}

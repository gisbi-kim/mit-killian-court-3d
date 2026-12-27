import * as T from 'three';
// A shallow depth-aware ambient-shadow pass and a gentle film response.
export function lens(renderer,scene,cam){
 const rt=new T.WebGLRenderTarget(2,2,{type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace,depthBuffer:true,samples:4});
 rt.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType);
 const drift=new T.WebGLRenderTarget(2,2,{type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace,depthBuffer:true,samples:0});
 drift.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType);
 const compose=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2);
 const mat=new T.ShaderMaterial({depthWrite:false,depthTest:false,
  uniforms:{frame:{value:rt.texture},depth:{value:rt.depthTexture},near:{value:cam.near},far:{value:cam.far},focus:{value:0}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   uniform sampler2D frame,depth;
   uniform float near,far,focus;
   varying vec2 v;
   float distanceAt(ivec2 pt){
     float d=texelFetch(depth,pt,0).r;
     return near*far/(far-d*(far-near));
   }
   float gr(vec2 p){return fract(52.982*fract(dot(p,vec2(0.06711056,0.00583715))));}
   float delta(float z, ivec2 coords,float rad){
     float h=(z-distanceAt(coords))/rad;
     return clamp(h,-1.,1.)*(1.-smoothstep(1.8,6.,abs(h)));
   }
   void main(){
    vec3 tone=texture2D(frame,v).rgb;
    // Color is interpolated, but the depth grid must stay symmetric even
    // when the motion buffer is smaller than the output canvas.
    ivec2 dims=textureSize(depth,0);
    ivec2 center=clamp(ivec2(v*vec2(dims)),ivec2(0),dims-1);
    ivec2 extent=min(center,dims-1-center);
    float z=distanceAt(center),n=gr(gl_FragCoord.xy);
    float amount=0.;
    if(z<300.){
      float k=min(1.76,.046*z+.064);
      float radius=clamp(k*focus/z,3.,35.);
      float phi=6.28318*n;
      vec2 dir=vec2(cos(phi),sin(phi));
      for(int j=0;j<7;j++){
        float l=(float(j)+.95)/8.;
        ivec2 offset=ivec2(round(dir*(radius*l*l)));
        if(any(notEqual(offset,ivec2(0))) && all(lessThanEqual(abs(offset),extent))){
          float r=max(.018,k*l*l);
          float d=delta(z,center+offset,r)+delta(z,center-offset,r);
          amount+=max(0.,d-.065);
        }
        dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
      }
      amount*=1./7.;
    }
    float a=clamp(amount*.76,0.,.48)*smoothstep(4.,9.,z);
    tone*=1.-a;
    float y=dot(tone,vec3(.26,.66,.08));
    vec3 fill=mix(vec3(.96,1.015,1.092), vec3(1.033,1.01,1.),smoothstep(.105,.68,y));
    tone=mix(vec3(y),tone,.982)*fill;
    tone*=.93+.127*smoothstep(.033,.386,y);
    tone+=.0017;
    tone*=1.-.30*dot(v-.5,v-.5);
    gl_FragColor=vec4(tone,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(n-.5)*.011;
   }`
 });
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);quad.frustumCulled=false;compose.add(quad);
 return (moving)=>{
   const target=moving?drift:rt;
   const ratio=moving?Math.min(1,Math.sqrt(1480000/(renderer.domElement.width*renderer.domElement.height))):1;
   const w=Math.floor(renderer.domElement.width*ratio),h=Math.floor(renderer.domElement.height*ratio);
   target.setSize(w,h);
   mat.uniforms.frame.value=target.texture;mat.uniforms.depth.value=target.depthTexture;
   mat.uniforms.focus.value=h/(2*Math.tan(cam.fov*Math.PI/360));
   renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(compose,flat);
 }
}

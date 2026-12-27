import * as T from 'three';
import {resources,sky,batch,maps,PI} from './finishes.js';
import {lens} from './lens.js';
import {dome} from './dome.js';
import {cambridge} from './cambridge.js';
import {wings} from './wings.js';
import {river} from './river.js';
import {trees} from './trees.js';
import {ground,person} from './land.js';
const $=s=>document.querySelector(s),canvas=$('#world'),intro=$('#intro'),clamp=T.MathUtils.clamp;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const presets=[{x:1.35,y:1.35,z:61.4,yaw:0,pitch:0,shift:.554,fov:64},
 {x:-15.7,y:4.36,z:38.36,yaw:-.336,pitch:.214,shift:.525,fov:52},
 {x:0,y:22,z:103,yaw:PI,pitch:-.066,shift:.489,fov:43},
 {x:-40.68,y:83,z:139.94,yaw:-.374,pitch:-.633,shift:.52,fov:55}];
async function start(){
 let ren=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:false});
 ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;ren.shadowMap.needsUpdate=true;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.145,2600);
 const sun=new T.DirectionalLight(0xffdfad,2.35);
 sun.position.set(-136,46,102.5);sun.target.position.set(0,0,45);
 sun.castShadow=true;
 const quality=window.innerWidth>650&&ren.capabilities.maxTextureSize>=4096?4096:2048;
 sun.shadow.mapSize.set(quality,quality);
 Object.assign(sun.shadow.camera,{left:-104,right:104,top:77,bottom:-66,near:1,far:315});
 sun.shadow.normalBias=.04;sun.shadow.bias=-.000076;
 scene.add(sun,sun.target,new T.HemisphereLight(0xd7e9ff,0xbbbdbb,1.72));
 scene.fog=new T.FogExp2(0xb4c8d6,.00086);
 await resources();
 $('#source img').src=maps.visionPhoto.image.src;
 const court=new T.Group();scene.add(court);
 dome(court);wings(court);
 const plantation=trees(scene);
 ground(court,plantation);batch(court);cambridge(scene);
 sky(scene);river(scene);
 const subject=person(scene),compose=lens(ren,scene,cam);
 let spin=false,orbit=false,enabled=true,W,H,idx=0,p={...presets[0]},goal={...p},held=new Set(),pointers=new Map(),flight=null;
 let queued=false,last=0,now=0,timer=0;
 const nav=[...document.querySelectorAll('nav button')];
 function size(){
  W=canvas.clientWidth;H=canvas.clientHeight;
  ren.setPixelRatio(Math.min(devicePixelRatio,2.15,Math.sqrt(3600000/(W*H))));
  ren.setSize(W,H,false);cam.aspect=W/H;
  const bottom=H<=520?62:W<560?95:W<=820?83:Math.max(72+H*.04,99);
  presets[0].shift=clamp(1-bottom/H-(H<550?.29:W<560?.307:.325),.46,W<560?.545:.557);
  presets[0].fov=H<550?70:W<560?67:64;
  if(idx===0&&!flight)goal.shift=presets[0].shift;
  wake()
 }
 function notify(text){
  const el=$('#note');el.textContent=text;el.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('on'),1600)
 }
 function wake(){if(!queued){last=performance.now();queued=true;requestAnimationFrame(frame)}}
 function choose(n,immediate=false){
  rotating(false);idx=n;orbit=n===3;held.clear();
  if(!immediate&&n===3)notify('드래그로 캠퍼스 주위를 회전하세요');
  else $('#note').classList.remove('on');
  pointers.clear();
  nav.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
  goal={...presets[n]};
  goal.yaw+=Math.round((p.yaw-goal.yaw)/(PI*2))*2*PI;
  if(immediate||reduce){flight=null;p={...goal}}
  else flight={start:{...p},time:0,duration:n===3||p.y>50?1.84:1.22};
  wake()
 }
 function rotating(on){
  spin=on;
  const btn=$('#spin');
  btn.setAttribute('aria-pressed',String(on));btn.title=on?'회전 멈추기 (Space)':'자동 회전 (Space)';
  btn.setAttribute('aria-label',on?'회전 멈추기':'자동 회전');
  btn.querySelector('svg').innerHTML=on?'<path d="M9 6v12m6-12v12" stroke-width="3"/>':'<path d="M14.3 3a9.3 9.3 0 1 1-8.5 2.1M2 4h5v5"/><path d="m10 8.7 5 3.3-5 3.3z" fill="currentColor" stroke="none"/>';
  if(on)wake()
 }
 function free(){
  if(spin)rotating(false);
  if(flight){if(orbit)p={...goal};flight=null;goal={...p}}
  wake()
 }
 function render(active=false){
  cam.position.set(p.x,p.y,p.z);cam.rotation.set(p.pitch,p.yaw,0,'YXZ');
  cam.fov=p.fov;cam.setViewOffset(W,H,0,(.5-p.shift)*H,W,H);cam.updateMatrixWorld();
  subject.update(cam,enabled);compose(active)
 }
 const key=c=>Number(held.has(c));
 function walk(x,z){
  goal.x=clamp(x,-48,48);goal.z=clamp(z,5.65,123.8);
  if(goal.y<4)goal.y=1.61
 }
 function frame(ts){
  let dt=clamp((ts-last)*.001,.002,.18);last=ts;now+=dt;queued=false;
  if(flight){
    flight.time+=dt;let t=clamp(flight.time/flight.duration,0,1),f=t*t*(3-2*t);
    for(let k in p)p[k]=T.MathUtils.lerp(flight.start[k],goal[k],f);
    if(goal.y>45||flight.start.y>45)p.y+=43*Math.sin(PI*f);
    if(t===1){flight=null;if(spin)queued=true}else queued=true
  }else{
    let f=key('KeyW')-key('KeyS'),s=key('KeyD')-key('KeyA');
    if(orbit){goal.yaw+=dt*s*.96;goal.fov=clamp(goal.fov-dt*f*22,16,85)}else if(s||f){
      let m=(key('ShiftLeft')?12:4.3)*dt/Math.max(1,Math.hypot(f,s));
      walk(goal.x+m*(Math.cos(p.yaw)*s-Math.sin(p.yaw)*f),goal.z-m*(Math.cos(p.yaw)*f+Math.sin(p.yaw)*s))
    }
    if(spin){goal.yaw-=dt*(orbit?.164:.202);queued=true}
    goal.yaw+=dt*1.25*(key('ArrowLeft')-key('ArrowRight'));
    goal.pitch=clamp(goal.pitch+dt*.92*(key('ArrowUp')-key('ArrowDown')),orbit?-1.42:-1.52,orbit?-.345:1.48);
    let r=reduce?1:1-Math.exp(-dt*16);
    for(let k in p){
       let d=goal[k]-p[k];if(Math.abs(d)<.00008)p[k]=goal[k];else{p[k]+=d*r;queued=true}
    }
    if(orbit){
      const q=138.12*Math.cos(p.pitch);
      goal.x=p.x=q*Math.sin(p.yaw);goal.y=p.y=1.29-138.12*Math.sin(p.pitch);goal.z=p.z=36.2+q*Math.cos(p.yaw);
    }
    if(held.size)queued=true
  }
  render(queued);
  if(queued)requestAnimationFrame(frame)
 }
 function zoom(mult){free();goal.fov=clamp(goal.fov*mult,13,93)}
 function look(dx,dy){
  free();
  const k=p.fov*PI/180/Math.min(H,Math.max(W,390)) *1.29;
  goal.yaw+=dx*k;goal.pitch=clamp(goal.pitch+dy*k,-1.52,1.49)
 }
 function point(x,y){
   const ray=new T.Raycaster();
   ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),cam);
   let t=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
   if(!t||t.z<0||t.z>135||Math.abs(t.x)>55)return;
   free();orbit=false;walk(t.x,t.z);goal.y=1.62;goal.fov=65;goal.shift=.536;goal.pitch=0;
   flight=reduce?null:{start:{...p},time:0,duration:1.05}
 }
 let tap=null;
 canvas.onpointerdown=e=>{
   if(spin){rotating(false);wake()}
   canvas.setPointerCapture(e.pointerId);
   const x=e.clientX,y=e.clientY;
   pointers.set(e.pointerId,{x,y,u:x,v:y,drag:false});
   if(pointers.size>1)pointers.forEach(o=>o.drag=true)
 };
 canvas.onpointermove=e=>{
   let o=pointers.get(e.pointerId);if(!o)return;
   const x=e.clientX,y=e.clientY,dx=x-o.x,dy=y-o.y;
   if(Math.hypot(x-o.u,y-o.v)>3)o.drag=true;
   if(pointers.size===2){
    let b=[...pointers.values()].find(k=>k!==o);
    zoom(Math.max(2,Math.hypot(b.x-o.x,b.y-o.y))/Math.max(2,Math.hypot(b.x-x,b.y-y)))
   }else if(o.drag){
    // Mouse steers the view. A finger moves the scene under it.
    const sign=e.pointerType==='mouse' ? -1 : 1;
    look(sign*dx,sign*dy)
   }
   o.x=x;o.y=y
 };
 canvas.onpointerup=e=>{
   let o=pointers.get(e.pointerId);
   if(o&&!o.drag){
     if(tap&&performance.now()-tap.t<340&&Math.hypot(o.x-tap.x,o.y-tap.y)<25){point(o.x,o.y);tap=null}
     else tap={t:performance.now(),x:o.x,y:o.y};
   }
   pointers.delete(e.pointerId)
 };
 canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode===1?.048:.0013),-.25,.25)))},{passive:false});
 canvas.oncontextmenu=e=>e.preventDefault();
 nav.forEach((b,i)=>b.onclick=()=>choose(i));
 $('#spin').onclick=()=>rotating(!spin);
 $('#reset').onclick=()=>choose(0);$('#more').onclick=()=>zoom(.82);$('#less').onclick=()=>zoom(1/.82);
 $('#person').onclick=()=>{enabled=!enabled;$('#person').setAttribute('aria-pressed',String(enabled));if(enabled)choose(0);else wake()};
 $('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
 if(!document.fullscreenEnabled)$('#full').style.display='none';
 $('#compare').onclick=()=>{held.clear();$('#source').hidden=false;$('#close').focus()};
 $('#source').onclick=()=>{$('#source').hidden=true;$('#compare').focus()};
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   const c=e.code;if(!$('#source').hidden){if(c==='Escape')$('#source').click();return}
   if(['KeyW','KeyS','KeyA','KeyD','ShiftLeft','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(c)){
     free();held.add(c);if(c!=='ShiftLeft')e.preventDefault();return
   }
   if(e.repeat)return;
   if(/^Digit[1-4]$/.test(c))choose(Number(c.at(-1))-1);
   if(c==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();rotating(!spin)}
   if(c==='KeyR')choose(0);if(c==='KeyP')$('#person').click();if(c==='KeyF')$('#full').click();
   if(c==='KeyH'){document.body.classList.toggle('clean')}
   if(c==='Escape')document.body.classList.remove('clean');
   if(c==='Minus')zoom(1.2);if(c==='Equal')zoom(1/1.2)
 });
 window.addEventListener('keyup',e=>held.delete(e.code));window.addEventListener('blur',()=>{held.clear();pointers.clear()});
 window.addEventListener('resize',size);
 canvas.addEventListener('webglcontextrestored',()=>location.reload());
 size();choose(0,true);render();
 if(__QA__)window.qa={renderer:ren,scene,cam,show:n=>{choose(n,true);render()},pose:(v,active=false)=>{flight=null;Object.assign(p,v);goal={...p};render(active)},get:()=>p};
 requestAnimationFrame(()=>{intro.classList.add('done');setTimeout(()=>intro.remove(),500)})
}
start().catch(err=>{console.error(err);intro.querySelector('strong').innerText='3D 화면을 열 수 없습니다';intro.querySelector('span').innerText='WebGL 2와 그래픽 가속을 확인해 주세요';intro.querySelector('i').remove()});

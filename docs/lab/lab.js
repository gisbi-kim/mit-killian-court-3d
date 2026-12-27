'use strict';
// The lab uses a fixed v5 view, with all coordinates expressed in reference pixels.
const el=id=>document.getElementById(id);
const scene=el('scene'), base=el('base');
const W=1500,H=960,cx=W/2,cy=H*.557,f=H/(2*Math.tan(32*Math.PI/180));
let u=600,v=680;
const fmt=(x,n=3)=>x.toFixed(n);
function update(){
 const B=Number(base.value),x=u/W*100,y=v/H*100;
 el('mark').style.left=x+'%';el('mark').style.top=y+'%';
 const tag=el('coord');tag.textContent='('+u+', '+v+')';
 tag.style.left=x+'%';tag.style.top=y+'%';
 tag.style.transform='translate('+(x>62?'calc(-100% - 12px)':'12px')+', '+(y<12?'8px':'calc(-100% - 6px)')+')';
 el('guide').setAttribute('d','M '+cx+' '+cy+' H '+u+' V '+v);
 document.querySelectorAll('[data-point]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.point===u+','+v)));
 el('bout').textContent=fmt(B,2)+' m';
 const dv=v-cy,valid=dv>0;
 let depth=0;
 if(valid){
   depth=f*1.35/dv;
   const dx=(u-cx)*depth/f;
   const X=1.35+dx, Z=61.4-depth;
   const dist=Math.hypot(dx,1.35,depth);
   const allowed=Z>=0 && Z<=135 && Math.abs(X)<=55;
   el('status').textContent='카메라에서 지면 교점까지';
   el('range').textContent=fmt(dist)+' m';
   el('depth').textContent=fmt(depth)+' m';
   el('world').textContent=[X,0,Z].map(t=>fmt(t)).join('  ·  ');
   el('change').textContent='−'+fmt(depth-f*1.35/(dv+1),4)+' m';
   el('calc').textContent='Z_C = 768.16 × 1.35 / '+fmt(dv,2)+' = '+fmt(depth)+' m';
   el('note').textContent=allowed?'높이 0 m인 평면과의 교점입니다. 나무와 건물의 가림은 무시합니다.':'평면과 만나지만 3D 뷰어의 이동 허용 영역 밖입니다. 광선이 수평에 가까우면 먼 곳을 가리킵니다.';
 }else{
   el('status').textContent='전방 지면 교점 없음'; el('range').textContent='—';
   for(const key of ['depth','world','change']) el(key).textContent='—';
   el('calc').textContent='v ≤ 534.72 px';
   el('note').textContent='광선이 수평이거나 위를 향합니다. 건물의 깊이를 알려면 건물 표면과의 교점이 필요합니다. 점선을 지나 아래로 내려 보세요.';
 }
 const d=valid?f*B/depth:0;
 // Fixed 320 px reference span so changing B alters the visible lengths.
 for(const [id,value] of [['p',d],['q',d/2]]){
   const bar=el(id+'bar');
   bar.style.width=(value/320*100)+'%';bar.hidden=!valid;
   el(id+'val').textContent=valid?fmt(value,2)+' px':'—';
 }
 el('disparity').textContent=!valid?'지면점을 선택하면 시차를 계산합니다.':B===0?'두 카메라의 위치가 같으면 시차가 0이므로 깊이를 복원할 수 없습니다.':
   'd = fB / Z_C. 깊이가 두 배면 시차는 절반입니다.'+(u-d<0?' P는 오른쪽 영상의 왼쪽 경계를 벗어납니다.':'');
}
function choose(a,b){
 u=Math.min(W-1,Math.max(0,Math.round(a)));
 v=Math.min(H-1,Math.max(0,Math.round(b)));
 update();
}
function point(event){
 const rect=scene.getBoundingClientRect();
 choose((event.clientX-rect.left)*W/rect.width,(event.clientY-rect.top)*H/rect.height);
}
scene.addEventListener('pointerdown',e=>{
 if(e.button===0 && e.isPrimary){scene.setPointerCapture(e.pointerId);point(e)}
});
scene.addEventListener('pointermove',e=>{if(scene.hasPointerCapture(e.pointerId))point(e)});
scene.addEventListener('keydown',e=>{
 const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
 if(d){e.preventDefault();const step=e.shiftKey?10:1;choose(u+d[0]*step,v+d[1]*step)}
});
document.querySelectorAll('[data-point]').forEach(b=>b.onclick=()=>choose(...b.dataset.point.split(',').map(Number)));
base.oninput=update;
el('reset').onclick=()=>{base.value=.5;choose(600,680)};
update();

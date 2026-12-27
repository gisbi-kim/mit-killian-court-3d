import * as T from 'three';
import {make,box,tile,PI,stone,metal,glass,tex,seed,maps} from './finishes.js';
const tau=PI*2;
export function dome(p){
 const cream=stone(0xece3d5,2.65,.25),pearl=stone(0xfff4e3,2.7,.155),gray=stone(0xbfb7ab,3,.29),soot=stone(0x81786c),shale=stone(0x635c54),stoneBase=stone(0xb8b5ae,2.4,.21),buff=stone(0xddd0b9,3.51,.28),brown=metal(0x463932),ebony=metal(0x272726),bronze=metal(0xb5975c),madeira=metal(0x533933);
 const rs=seed(1861);
 const cube=(m,x,y,z,w,h,d,sh=true)=>box(p,m,x,y,z,w,h,d,sh);
 const ring=(m,x,z,list,n=72)=>{
    const geo=new T.LatheGeometry(list.map(([y,r])=>new T.Vector2(r,y)),n);
    return make(p,geo,m,x,0,z);
 };
 const cylinder=(m,x,z,y0,y1,r,n=64)=>make(p,new T.CylinderGeometry(r,r,y1-y0,n),m,x,(y0+y1)/2,z);
 const disc=(m,x,y,z,r,d)=>make(p,new T.CylinderGeometry(r,r,d,28),m,x,y,z).rotateX(PI/2);
 const frieze=(m,y,h,d,w=46.4,z=-1.79)=>cube(m,0,y,z,w,h,d);
 // Steps and the portico slab
 cube(soot,0,.55,-18.92,46.08,1.1,35.99);
 for(let i=0;i<9;i++){
  const y=.147*i,edge=4.98-.347*i;
  cube(stoneBase,0,y+.068,edge-.21,46.5-i*.095,.145,.51);
  cube(gray,0,y+.135,edge+.002,46.5-i*.095,.035,.109);
  for(let j=-10;j<=10;j++)cube(soot,j*2.12+(i%2)*1.06,y+.101,edge+.027,.014,.082,.039,false)
 }
 cube(stoneBase,0,.662,-1.05,45.7,1.321,6.3);
 cube(soot,0,1.33,-2.84,45.1,.027,1.85);
 const bays=4.55;
 // Deep steel and bronze glazed screen. Assign reflections by pane and by floor.
 const grille=metal(0x58544c),fine=metal(0x958777);
 const wall=stone(0xada89a,2.2,.24);
 const glassmap=tex(1536,1024,(c,w,h)=>{
   const img=maps.skyFile.image;
   c.drawImage(img,50,517,2000,550,0,0,w,h);
   let g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#3a4f60');g.addColorStop(.32,'#475057');g.addColorStop(.53,'#7698a8');g.addColorStop(.78,'#34434c');g.addColorStop(1,'#222224');c.fillStyle=g;c.fillRect(0,0,w,h);
   let mirror=c.createLinearGradient(500,0,1040,0);mirror.addColorStop(0,'#ffffff00');mirror.addColorStop(.13,'#accfe2bc');mirror.addColorStop(.5,'#8fc2dfd9');mirror.addColorStop(.82,'#c0d5dfb3');mirror.addColorStop(1,'#acdbf200');
   c.fillStyle=mirror;c.fillRect(497,165,542,631);
   c.fillStyle='#f6ddabeb';
   for(let l=0;l<5;l++)c.fillRect(584+l*85,724,51,6);
   c.fillStyle='#17232dcc';c.fillRect(0,94,1536,16);c.fillRect(0,751,1536,25);
   c.fillStyle='#2825266e';c.fillRect(0,0,w,140);c.fillRect(0,900,w,124);
   for(let j=0;j<200;j++){let x=rs()*w;c.fillStyle=rs()>.7?'#97a6a80e':'#0a0b0e0e';c.fillRect(x,0,rs()*47,h)}
   for(let x=0;x<w;x+=29){c.fillStyle='#0f181d65';c.fillRect(x,0,2,h);c.fillStyle='#f5f4d528';c.fillRect(x+2,0,1,h)}
   for(let y=0;y<h;y+=52){c.fillStyle='#22272780';c.fillRect(0,y,w,3);c.fillStyle='#070b1352';c.fillRect(0,y+1,w,1);for(let x=0;x<w;x+=29){
    c.fillStyle=rs()>.7?'rgba(255,237,197,'+rs()*.15+')':'rgba(10,14,18,'+rs()*.42+')';c.fillRect(x,y,29,52);
    if(rs()<.09&&y>320){c.fillStyle='#ffeabcad';c.fillRect(x+2,y+35,22,2)}
   }}
   for(let k=0;k<165;k++){let x=rs()*w,hh=rs()**3*275+51;c.fillStyle='#15232132';c.beginPath();c.ellipse(x,h-hh,rs()*22+2,rs()*86,rs(),0,tau);c.fill()}
 });
 const reflection=new T.MeshBasicMaterial({map:glassmap,color:0xe0edee});
 cube(shale,0,11,-20.43,45.55,19.9,31.5);
 cube(cream,0,21.14,-20.43,45.48,3.2,31.5);
 tile(p,reflection,0,8.39,-4.56,45.81,14.23);
 for(let i=-4;i<=4;i++){
   const x=i*bays;
   for(let j=-3;j<=3;j++){
    let v=x+j*bays/7;
    cube(j===0?ebony:grille,v,8.31,-4.427,.07,14.05,.09,false);
    cube(fine,v+.04,8.31,-4.38,.016,14.05,.031,false)
   }
   for(let j=0;j<=11;j++)cube(ebony,x,1.5+j*1.228,-4.445,bays,.072,.113,false);
   if(Math.abs(i)>=3){
      for(let y of [1.95,6.28,11.02,14.83]){
       cube(wall,x,y,-4.24,bays,1.34,.48);cube(gray,x,y+.67,-4.15,bays,.097,.43)
      }
      for(let s of [-1,1])cube(wall,x+s*1.89,8.45,-4.27,.91,14.24,.65)
   }
   if(Math.abs(i)<=1){
    cube(ebony,x,2.87,-4.275,4.38,3.12,.125);
    for(let j of [-1.5,-.5,.5,1.5]){
      const at=x+j*1.035;
      cube(madeira,at,2.747,-4.15,1.006,2.77,.204);
      cube(glass(0x384042),at,3.061,-4.036,.753,1.763,.044);
      cube(bronze,at+Math.sign(j)*.29,2.491,-3.963,.048,.55,.09);
      cube(soot,at,1.565,-4.028,.931,.263,.04)
    }
    cube(grille,x,4.22,-4.09,4.34,.288,.47);
    cube(newmat,x,4.383,-4.09,3.7,.038,.503,false)
   }
 }
 function column(x) {
  const z=0;
  cube(stoneBase,x,1.45,z,2.33,.263,2.33);
  ring(cream,x,z,[[1.565,1.164],[1.63,1.164],[1.67,1.08],[1.72,1.13],[1.79,1.14],[1.875,1.06],[1.89,.998],[1.934,1.009],[1.95,1.044],[1.991,1.012],[2.05,.968],[2.102,1.022],[2.177,1.012],[2.23,.94],[2.28,.932]]);
  const n=24*7,geo=new T.BufferGeometry(),pos=[],uv=[],ix=[];
  const levels=[[2.23,.94,0],[2.34,.91,.5],[2.52,.903,1],[4.3,.898,1],[6.1,.89,1],[8.1,.874,1],[10.1,.849,1],[12,.81,1],[13.39,.787,1],[13.93,.78,1],[14.04,.784,.48],[14.08,.808,0]];
  for(let j=0;j<levels.length;j++){
    let [y,R,f]=levels[j];
    for(let k=0;k<=n;k++){
      let t=tau*k/n,r=R-.058*f*(Math.sin(PI*(k%7)/7)**.72);
      pos.push(Math.sin(t)*r,y,Math.cos(t)*r);uv.push(k/n,y/14);
      let m=j*(n+1)+k;if(j&&k)ix.push(m-n-2,m-n-1,m,m-n-2,m,m-1)
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
  make(p,geo,pearl,x,0,0);
  ring(cream,x,z,[[14.076,.816],[14.13,.863],[14.16,.872],[14.195,.815],[14.29,.813],[14.36,.89],[14.445,.985],[14.53,.995],[14.62,.958],[14.65,1.065],[14.707,1.065],[14.765,1.024],[14.84,1.07]]);
  for(let j=0;j<24;j++){
    const a=j/24*tau;
    make(p,egg,cream,x+Math.sin(a)*.914,14.46,Math.cos(a)*.914).scale.set(.102,.142,.102)
  }
  cube(cream,x,14.817,z,1.79,.232,1.8);
  for(let s of [-1,1]){
    let vx=x+s*.871;
    disc(cream,vx,14.644,0,.329,1.925);
    disc(soot,vx,14.644,.969,.278,.016);
    disc(gray,vx,14.644,.985,.223,.039);
    disc(pearl,vx,14.644,1.027,.064,.075);
    const pts=[];
    for(let i=0;i<=73;i++){
      const q=i/73,a=q*4.9*PI,r=.044+q*.27;
      pts.push(new T.Vector3(s*Math.cos(a)*r,Math.sin(a)*r,0))
    }
    make(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts),76,.032,6,false),pearl,vx,14.644,1.052);
    cube(cream,vx,14.974,0,.638,.094,1.95);
  }
  cube(cream,x,15.068,0,2.29,.137,2.1);
  cube(cream,x,15.192,0,2.419,.131,2.22);
  cube(gray,x,15.276,0,2.5,.062,2.27);
 }
 const egg=new T.SphereGeometry(1,8,5);
 for(let i=-4.5;i<5;i++){
   column(i*bays);
   cube(soot,i*bays,8.44,-4.25,.52,14.33,.78)
 }
 // Entablature, weathered stone courses, egg-and-dart moulding and modillions.
 frieze(shale,15.33,.108,6.75);
 for(const [y,h,d,m,w=46.7] of [
  [15.52,.31,6.48,cream],[15.73,.114,6.68,pearl],[15.85,.13,6.8,gray],[16.025,.205,6.93,cream],
  [16.197,.116,7.05,cream],[16.88,1.28,6.78,cream],[17.56,.085,7.023,gray],[17.65,.133,7.19,pearl],
  [17.97,.518,6.87,soot],[18.32,.214,7.405,gray],[18.577,.323,7.78,pearl,47.12],
  [18.826,.13,7.89,gray,47.32],[18.94,.142,7.99,cream,47.54],[19.12,.237,7.365,buff,46.78],
  [20.37,2.324,6.67,buff,46.49],[21.592,.137,6.872,cream],[21.742,.21,7.153,gray],
  [22.03,.353,6.734,buff],[22.29,.202,6.93,cream],[22.585,.43,6.31,buff,32.2],
  [22.846,.117,6.42,gray,32.25]
 ])frieze(m,y,h,d,w);
 for(let j=-70;j<=70;j++)cube(cream,j*.331,18.023,1.673,.188,.308,.21);
 for(let j=-5;j<=5;j++){
   let x=j*bays;
   cube(cream,x,18.355,1.94,.387,.455,.715);
   disc(cream,x,18.242,2.246,.162,.182);disc(soot,x,18.239,2.35,.078,.025);
 }
 for(let j=0;j<3;j++){
  const y=19.217+j*.764;
  cube(gray,0,y,1.55,46.2,.021,.02,false);
  for(let i=-8;i<=7;i++)cube(gray,i*2.86+j%2*1.43,y+.38,1.549,.016,.757,.022,false);
 }
 const word=tex(4096,148,(c,w,h)=>{
   const s='MASSACHVSETTS  INSTITVTE  OF  TECHNOLOGY';
   c.font='122px "Times New Roman",serif';c.textBaseline='middle';c.textAlign='left';
   let extra=(w-60-c.measureText(s).width)/(s.length-1),x=30;
   for(let l of s){for(const [f,dx,dy] of [['#ffeedc',2,4],['#51493d',-2,-1],['#877863',0,1]]){
    c.fillStyle=f;c.fillText(l,x+dx,80+dy)}x+=c.measureText(l).width+extra}
 });
 const label=new T.MeshLambertMaterial({map:word,transparent:true,depthWrite:false});
 tile(p,label,0,16.849,1.616,36.9,1.211);
 for(let s of [-1,1]){
   const x=s*20.41;
   disc(gray,x,16.857,1.604,.563,.187);disc(pearl,x,16.857,1.677,.484,.093);disc(cream,x,16.857,1.735,.402,.064)
 }
 // Extend the side elevations and the roof behind the colonnade.
 for(let s of [-1,1]){
   cube(cream,s*22.837,19.01,-19.465,.56,6.36,32.7);
   cube(cream,s*22.523,8.293,-2.57,.632,14.72,4.09);
   cube(gray,s*22.713,22.142,-19.272,1.019,.298,33.5)
 }
 cube(gray,0,22.384,-18.964,44.4,.85,32.448);
 cube(soot,0,22.94,-17.9,40.3,.44,30.477);
 for(let l of [1.48,6.14,10.46,15.07,19.462,22.45])cube(cream,0,l,-36.203,46.25,.444,.426);
 for(let j=-6;j<=6;j++)for(let l=0;l<4;l++){
   let x=j*3.35,y=3.77+l*4.454;
   cube(wall,x,y,-36.179,2.443,3.753,.383);cube(glass(0x53626a),x,y,-36.38,2.19,3.53,.052);
   for(let k=-1;k<=1;k++)cube(ebony,x+k*.56,y,-36.424,.049,3.55,.05,false);
   for(let k=-2;k<=2;k++)cube(ebony,x,y+k*.656,-36.444,2.2,.046,.045,false)
 }
 // Great Dome: drum, projecting rims, staggered limestone courses, glazed oculus.
 const dz=-21.94;
 cylinder(cream,0,dz,22.815,29.52,15.04,160);
 ring(buff,0,dz,[[23,15.53],[23.51,15.53],[23.65,15.38],[24.1,15.38],[24.31,15.08],[25.01,15.08],[25.09,15.329],[25.18,15.329],[25.276,15.12],[27.268,15.12],[27.371,15.2],[27.441,15.45],[27.628,15.45],[27.763,15.52],[27.875,15.53],[27.936,15.23],[29.1,15.23],[29.178,15.31],[29.284,15.48],[29.4,15.48],[29.539,15.158]],192);
 for(let j=0;j<96;j++){
  let a=j/96*tau;function rib(r,y,w,h,d,m){cube(m,Math.sin(a)*r,y,dz+Math.cos(a)*r,w,h,d).rotation.y=a}
  rib(15.116,26.314,.145,2.04,.24,cream);
  rib(15.142,26.26,.073,1.886,.235,pearl);
  rib(15.38,27.385,.506,.26,.186,buff);
  rib(15.364,29.136,.355,.188,.27,cream);
  rib(15.234,28.55,.017,1.07,.023,gray)
 }
 const R=20.33, yc=29.41-Math.sqrt(R*R-15.18*15.18);
 const y=r=>yc+Math.sqrt(R*R-r*r);
 const n=17;
 for(let j=0;j<n;j++){
  let r0=15.18-j*(15.18-4.138)/n,r1=15.18-(j+1)*(15.18-4.138)/n;
  ring(j%4===0?buff:cream,0,dz,[[y(r0)-.025,r0],[y(r0),r0],[y(r1)-.006,r1]],160);
  ring(gray,0,dz,[[y(r1)-.03,r1+.032],[y(r1)+.004,r1]],160);
  if(j%2===0)for(let k=0;k<68;k++){
   let a=(k+(j%4)*.27)*tau/68,r=(r1+r0)/2;
   const rib=cube(gray,Math.sin(a)*r,y(r)+.012,dz+Math.cos(a)*r,.023,.017,Math.hypot(r0-r1,y(r1)-y(r0)),false);
   rib.rotation.order='YXZ';rib.rotation.set(Math.asin(r/R),a,0,'YXZ')
  }
 }
 const cap=y(4.138);
 cylinder(gray,0,dz,cap-.09,cap+.19,4.25);cylinder(glass(0x748695),0,dz,cap+.16,cap+.239,4.09);
 for(let i=0;i<18;i++)cube(grille,0,cap+.248,dz,8.24,.045,.076).rotation.y=i*PI/18;
 ring(pearl,0,dz,[[cap+.239,4.193],[cap+.31,4.19],[cap+.32,3.99],[cap+.26,3.942]]);
}
const newmat=new T.MeshBasicMaterial({color:0xffe3b6});
